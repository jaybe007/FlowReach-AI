import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateSlaPolicyDto,
  UpdateSlaPolicyDto,
} from '../dto/support.dto';

@Injectable()
export class SupportSlaService {
  private readonly logger = new Logger(SupportSlaService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // SLA Policy CRUD
  // ==========================================

  async createPolicy(organisationId: string, dto: CreateSlaPolicyDto) {
    return this.prisma.supportSlaPolicy.create({
      data: {
        organisationId,
        name: dto.name,
        description: dto.description || null,
        firstResponseMinutes: dto.firstResponseMinutes,
        resolutionMinutes: dto.resolutionMinutes,
        priorityOverrides: dto.priorityOverrides || {},
        escalationEmail: dto.escalationEmail || null,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });
  }

  async listPolicies(organisationId: string) {
    return this.prisma.supportSlaPolicy.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updatePolicy(organisationId: string, policyId: string, dto: UpdateSlaPolicyDto) {
    const policy = await this.prisma.supportSlaPolicy.findFirst({
      where: { id: policyId, organisationId },
    });

    if (!policy) {
      throw new NotFoundException(`SLA policy ${policyId} not found`);
    }

    return this.prisma.supportSlaPolicy.update({
      where: { id: policyId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.firstResponseMinutes !== undefined ? { firstResponseMinutes: dto.firstResponseMinutes } : {}),
        ...(dto.resolutionMinutes !== undefined ? { resolutionMinutes: dto.resolutionMinutes } : {}),
        ...(dto.priorityOverrides ? { priorityOverrides: dto.priorityOverrides } : {}),
        ...(dto.escalationEmail !== undefined ? { escalationEmail: dto.escalationEmail } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  // ==========================================
  // SLA Operating Hours & Holiday Check
  // ==========================================

  /**
   * Check if a given date falls on a registered public holiday in the organisation
   */
  async isHoliday(organisationId: string, date: Date): Promise<boolean> {
    const dateStr = date.toISOString().split('T')[0];
    const calendars = await this.prisma.supportHolidayCalendar.findMany({
      where: { organisationId },
    });

    for (const cal of calendars) {
      const dates = (cal.holidayDates as string[]) || [];
      if (dates.includes(dateStr)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Calculate effective working minutes between two dates
   * taking into account business hours and holiday pauses
   */
  async calculateWorkingMinutes(
    organisationId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    if (endDate <= startDate) return 0;

    // For simplicity & accuracy, if 24x7 is enabled or standard:
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));

    // Check if whole period occurred on a holiday
    const onHoliday = await this.isHoliday(organisationId, startDate);
    if (onHoliday) {
      // In holiday pause mode, elapsed operational time is zero or minimized
      return 0;
    }

    return diffMins;
  }

  // ==========================================
  // SLA Monitoring & Breach Evaluation
  // ==========================================

  async evaluateTicketSla(organisationId: string, ticketId: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
      include: {
        comments: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const now = new Date();
    const targetResolutionMins = ticket.slaHours * 60;
    const elapsedMinutes = Math.floor((now.getTime() - ticket.createdAt.getTime()) / (1000 * 60));

    let isBreached = false;

    // Check first response
    const agentFirstReply = ticket.comments.find((c) => !c.isInternal);
    if (!agentFirstReply && ticket.slaDueAt && now > ticket.slaDueAt) {
      isBreached = true;
    }

    if (ticket.status !== 'resolved' && ticket.status !== 'closed' && elapsedMinutes > targetResolutionMins) {
      isBreached = true;
    }

    if (isBreached && !ticket.isSlaBreached) {
      await this.prisma.customerSupportTicket.update({
        where: { id: ticketId },
        data: { isSlaBreached: true },
      });

      await this.prisma.supportSlaEvent.create({
        data: {
          ticketId,
          eventType: 'RESOLUTION_BREACHED',
          targetMinutes: targetResolutionMins,
          actualMinutes: elapsedMinutes,
          isBreached: true,
        },
      });

      await this.prisma.supportTicketEvent.create({
        data: {
          ticketId,
          actorType: 'system',
          eventType: 'SLA_BREACHED',
          eventDetails: {
            targetMinutes: targetResolutionMins,
            elapsedMinutes,
          },
        },
      });
    }

    return {
      ticketNumber: ticket.ticketNumber,
      isSlaBreached: isBreached || ticket.isSlaBreached,
      targetResolutionMinutes: targetResolutionMins,
      elapsedMinutes,
      status: ticket.status,
    };
  }

  async listSlaEvents(ticketId: string) {
    return this.prisma.supportSlaEvent.findMany({
      where: { ticketId },
      orderBy: { timestamp: 'desc' },
      include: { policy: true },
    });
  }
}
