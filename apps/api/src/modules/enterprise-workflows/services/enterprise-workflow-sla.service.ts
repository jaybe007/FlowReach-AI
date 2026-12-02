import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SLA_STATUS, SlaStatus } from '@flowreach/shared';
import { CreateSlaInstanceDto } from '../dto/enterprise-workflow-approval.dto';

@Injectable()
export class EnterpriseWorkflowSlaService {
  private readonly logger = new Logger(EnterpriseWorkflowSlaService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an SLA instance with business calendar and timezone deadline calculation
   */
  async createSlaInstance(orgId: string, dto: CreateSlaInstanceDto) {
    const calendar = dto.businessCalendar || 'DEFAULT';
    const timeZone = dto.timeZone || 'UTC';
    const now = new Date();

    const deadlineAt = this.calculateBusinessDeadline(
      now,
      dto.targetDurationMinutes,
      calendar,
      timeZone,
    );

    const warningThresholdPct = dto.warningThresholdPct || 80;
    const warningMinutes = Math.floor((dto.targetDurationMinutes * warningThresholdPct) / 100);
    const warningAt = this.calculateBusinessDeadline(
      now,
      warningMinutes,
      calendar,
      timeZone,
    );

    this.logger.log(
      `Created SLA instance for exec "${dto.executionId}" [Target: ${dto.targetDurationMinutes}m, Cal: ${calendar}, TZ: ${timeZone}, Deadline: ${deadlineAt.toISOString()}]`,
    );

    return this.prisma.enterpriseWorkflowSlaInstance.create({
      data: {
        organisationId: orgId,
        executionId: dto.executionId,
        requestId: dto.requestId || null,
        policyId: dto.policyId || null,
        status: SLA_STATUS.RUNNING,
        deadlineAt,
        warningAt,
        targetDurationMinutes: dto.targetDurationMinutes,
        businessCalendar: calendar,
        timeZone,
        totalPausedDurationMs: 0,
      },
    });
  }

  /**
   * Pause an active SLA timer (e.g. waiting for customer response or external blocker)
   */
  async pauseSla(orgId: string, slaInstanceId: string) {
    const instance = await this.prisma.enterpriseWorkflowSlaInstance.findFirst({
      where: { id: slaInstanceId, organisationId: orgId },
    });
    if (!instance) {
      throw new NotFoundException(`SLA instance "${slaInstanceId}" not found`);
    }
    if (instance.status === SLA_STATUS.PAUSED || instance.status === SLA_STATUS.COMPLETED) {
      return instance;
    }

    return this.prisma.enterpriseWorkflowSlaInstance.update({
      where: { id: slaInstanceId },
      data: {
        status: SLA_STATUS.PAUSED,
        pausedAt: new Date(),
      },
    });
  }

  /**
   * Resume a paused SLA timer, extending the deadline by the exact paused duration
   */
  async resumeSla(orgId: string, slaInstanceId: string) {
    const instance = await this.prisma.enterpriseWorkflowSlaInstance.findFirst({
      where: { id: slaInstanceId, organisationId: orgId },
    });
    if (!instance) {
      throw new NotFoundException(`SLA instance "${slaInstanceId}" not found`);
    }
    if (instance.status !== SLA_STATUS.PAUSED || !instance.pausedAt) {
      return instance;
    }

    const now = new Date();
    const pausedDurationMs = now.getTime() - instance.pausedAt.getTime();
    const newDeadline = new Date(instance.deadlineAt.getTime() + pausedDurationMs);
    const newWarning = instance.warningAt
      ? new Date(instance.warningAt.getTime() + pausedDurationMs)
      : null;

    return this.prisma.enterpriseWorkflowSlaInstance.update({
      where: { id: slaInstanceId },
      data: {
        status: SLA_STATUS.RUNNING,
        pausedAt: null,
        totalPausedDurationMs: (instance.totalPausedDurationMs || 0) + pausedDurationMs,
        deadlineAt: newDeadline,
        warningAt: newWarning,
      },
    });
  }

  /**
   * Mark an SLA instance completed
   */
  async completeSla(orgId: string, slaInstanceId: string) {
    return this.prisma.enterpriseWorkflowSlaInstance.updateMany({
      where: { id: slaInstanceId, organisationId: orgId },
      data: {
        status: SLA_STATUS.COMPLETED,
        completedAt: new Date(),
      },
    });
  }

  /**
   * Check all active SLA instances for warnings and breaches
   */
  async checkSlaBreaches(orgId?: string) {
    const now = new Date();
    const baseWhere: any = {
      status: { in: [SLA_STATUS.RUNNING, SLA_STATUS.WARNING] },
    };
    if (orgId) baseWhere.organisationId = orgId;

    // 1. Detect Breaches: deadlineAt <= now
    const breached = await this.prisma.enterpriseWorkflowSlaInstance.findMany({
      where: {
        ...baseWhere,
        deadlineAt: { lte: now },
      },
    });

    if (breached.length > 0) {
      await this.prisma.enterpriseWorkflowSlaInstance.updateMany({
        where: { id: { in: breached.map((b) => b.id) } },
        data: {
          status: SLA_STATUS.BREACHED,
          breachedAt: now,
        },
      });
    }

    // 2. Detect Warnings: warningAt <= now < deadlineAt AND status is RUNNING
    const warnings = await this.prisma.enterpriseWorkflowSlaInstance.findMany({
      where: {
        ...baseWhere,
        status: SLA_STATUS.RUNNING,
        warningAt: { lte: now },
        deadlineAt: { gt: now },
      },
    });

    if (warnings.length > 0) {
      await this.prisma.enterpriseWorkflowSlaInstance.updateMany({
        where: { id: { in: warnings.map((w) => w.id) } },
        data: { status: SLA_STATUS.WARNING },
      });
    }

    return {
      breachedCount: breached.length,
      breachedInstances: breached,
      warningCount: warnings.length,
      warningInstances: warnings,
    };
  }

  /**
   * Calculate business deadlines supporting 24x7 and Standard Business Hours (Mon-Fri 09:00-17:00)
   */
  calculateBusinessDeadline(
    startDate: Date,
    durationMinutes: number,
    calendar: string = 'DEFAULT',
    timeZone: string = 'UTC',
  ): Date {
    // 24x7 or simple continuous calendar
    if (calendar === '24x7' || calendar === 'CONTINUOUS') {
      return new Date(startDate.getTime() + durationMinutes * 60 * 1000);
    }

    // Standard Business Hours (Mon-Fri 09:00 to 17:00 = 8 working hours / 480 mins per day)
    let current = new Date(startDate);
    let remainingMinutes = durationMinutes;

    while (remainingMinutes > 0) {
      const dayOfWeek = current.getUTCDay(); // 0 = Sun, 6 = Sat

      // If weekend, advance to next Monday 09:00 UTC
      if (dayOfWeek === 0) {
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(9, 0, 0, 0);
        continue;
      }
      if (dayOfWeek === 6) {
        current.setUTCDate(current.getUTCDate() + 2);
        current.setUTCHours(9, 0, 0, 0);
        continue;
      }

      // Check current hour in working day (09:00 - 17:00)
      const currentHour = current.getUTCHours();
      const currentMinute = current.getUTCMinutes();

      if (currentHour < 9) {
        current.setUTCHours(9, 0, 0, 0);
        continue;
      }
      if (currentHour >= 17) {
        // After hours: advance to next day 09:00
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(9, 0, 0, 0);
        continue;
      }

      // We are in business hours: calculate minutes left in today's window
      const minutesLeftToday = (17 - currentHour) * 60 - currentMinute;

      if (remainingMinutes <= minutesLeftToday) {
        current = new Date(current.getTime() + remainingMinutes * 60 * 1000);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= minutesLeftToday;
        // Advance to next day 09:00
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(9, 0, 0, 0);
      }
    }

    return current;
  }
}
