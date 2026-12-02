// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW SCHEDULE SERVICE
// Cron parsing, timezone-aware recurring schedules, and next-run evaluation.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class EnterpriseWorkflowScheduleService {
  private readonly logger = new Logger(EnterpriseWorkflowScheduleService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validates a 5-part cron expression (minute hour day-of-month month day-of-week).
   */
  validateCronExpression(cron: string): boolean {
    if (!cron || typeof cron !== 'string') return false;
    const parts = cron.trim().split(/\s+/);
    if (parts.length !== 5) return false;

    // Basic regex check for standard cron fields
    const fieldRegex = /^(\*|\d+|\*\/\d+|\d+-\d+|\d+(,\d+)*)$/;
    return parts.every((p) => fieldRegex.test(p));
  }

  /**
   * Computes the next scheduled execution timestamp from a cron expression.
   */
  calculateNextRun(cronExpression: string, timezone = 'UTC', fromDate = new Date()): Date {
    if (!this.validateCronExpression(cronExpression)) {
      throw new BadRequestException(`Invalid cron expression: '${cronExpression}'. Format must be: '* * * * *'`);
    }

    const parts = cronExpression.trim().split(/\s+/);
    const [minPart, hourPart, domPart, monPart, dowPart] = parts;

    // Search up to 366 days into future in 1-minute steps
    const next = new Date(fromDate.getTime());
    next.setSeconds(0, 0);

    const isUtc = timezone.toUpperCase() === 'UTC';
    if (isUtc) {
      next.setUTCMinutes(next.getUTCMinutes() + 1);
    } else {
      next.setMinutes(next.getMinutes() + 1);
    }

    const maxIterations = 60 * 24 * 366; // 1 year limit
    let iterations = 0;

    while (iterations < maxIterations) {
      const minutes = isUtc ? next.getUTCMinutes() : next.getMinutes();
      const hours = isUtc ? next.getUTCHours() : next.getHours();
      const dayOfMonth = isUtc ? next.getUTCDate() : next.getDate();
      const month = isUtc ? next.getUTCMonth() + 1 : next.getMonth() + 1; // 1-12
      const dayOfWeek = isUtc ? next.getUTCDay() : next.getDay(); // 0-6 (0=Sun)

      const matchMin = this.matchesCronField(minPart, minutes, 0, 59);
      const matchHour = this.matchesCronField(hourPart, hours, 0, 23);
      const matchDom = this.matchesCronField(domPart, dayOfMonth, 1, 31);
      const matchMon = this.matchesCronField(monPart, month, 1, 12);
      const matchDow = this.matchesCronField(dowPart, dayOfWeek, 0, 6);

      if (matchMin && matchHour && matchDom && matchMon && matchDow) {
        return next;
      }

      if (isUtc) {
        next.setUTCMinutes(next.getUTCMinutes() + 1);
      } else {
        next.setMinutes(next.getMinutes() + 1);
      }
      iterations++;
    }

    // Fallback: 24 hours from now if no match found within 1 year
    return new Date(fromDate.getTime() + 24 * 60 * 60 * 1000);
  }

  private matchesCronField(field: string, value: number, min: number, max: number): boolean {
    if (field === '*') return true;

    // Step: */n
    if (field.startsWith('*/')) {
      const step = parseInt(field.slice(2), 10);
      return !isNaN(step) && step > 0 && value % step === 0;
    }

    // Range: a-b
    if (field.includes('-')) {
      const [start, end] = field.split('-').map((v) => parseInt(v, 10));
      return !isNaN(start) && !isNaN(end) && value >= start && value <= end;
    }

    // List: a,b,c
    if (field.includes(',')) {
      const items = field.split(',').map((v) => parseInt(v, 10));
      return items.includes(value);
    }

    // Exact number
    const exact = parseInt(field, 10);
    return !isNaN(exact) && exact === value;
  }

  /**
   * Processes all schedules that are currently due for execution.
   */
  async processDueSchedules(
    onDispatch: (schedule: any) => Promise<any>,
    now = new Date(),
  ): Promise<number> {
    const dueSchedules = await this.prisma.enterpriseWorkflowSchedule.findMany({
      where: {
        isActive: true,
        nextRunAt: { lte: now },
        OR: [{ endTime: null }, { endTime: { gt: now } }],
        workflow: {
          status: 'active',
        },
      },
      include: {
        workflow: {
          select: {
            id: true,
            organisationId: true,
            status: true,
            name: true,
          },
        },
      },
      take: 50,
    });

    let processedCount = 0;

    for (const schedule of dueSchedules) {
      try {
        await onDispatch(schedule);

        // Calculate next run
        const nextRunAt = this.calculateNextRun(
          schedule.cronExpression,
          schedule.timezone,
          now,
        );

        await this.prisma.enterpriseWorkflowSchedule.update({
          where: { id: schedule.id },
          data: {
            lastRunAt: now,
            nextRunAt,
          },
        });

        processedCount++;
      } catch (err: any) {
        this.logger.error(`Error processing due schedule '${schedule.id}': ${err.message}`);
      }
    }

    return processedCount;
  }
}
