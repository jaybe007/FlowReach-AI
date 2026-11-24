import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AssignTicketDto } from '../dto/support.dto';

@Injectable()
export class TicketAssignmentService {
  private readonly logger = new Logger(TicketAssignmentService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Intelligently assign a ticket to the best available agent based on
   * department skills, active workload, and shift availability
   */
  async autoAssignTicket(organisationId: string, ticketId: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // 1. Find suitable department based on ticket category
    const category = ticket.category;
    let targetDepartmentCode = 'tier1_general';

    if (['technical_support', 'bug_report', 'integrations'].includes(category)) {
      targetDepartmentCode = 'tier2_technical';
    } else if (['billing_enquiry', 'invoicing'].includes(category)) {
      targetDepartmentCode = 'billing_finance';
    } else if (ticket.priority === 'urgent' || ticket.priority === 'critical') {
      targetDepartmentCode = 'tier3_engineering';
    }

    const department = await this.prisma.supportDepartment.findFirst({
      where: {
        organisationId,
        code: targetDepartmentCode,
        isActive: true,
      },
      include: {
        members: true,
      },
    });

    // If department exists and has members, evaluate member capacities
    if (department && department.members.length > 0) {
      const memberUserIds = department.members.map((m) => m.userId);

      // Find availabilities of these members
      const availabilities = await this.prisma.supportAgentAvailability.findMany({
        where: {
          organisationId,
          userId: { in: memberUserIds },
          status: { in: ['online', 'available'] },
        },
      });

      // Map member limits
      const memberLimitMap = new Map<string, number>();
      for (const m of department.members) {
        memberLimitMap.set(m.userId, m.maxConcurrentTickets);
      }

      // Filter agents who haven't reached maxConcurrentTickets and pick the one with lowest active count
      const eligibleAgents = availabilities
        .filter((a) => a.activeTicketsCount < (memberLimitMap.get(a.userId) || 10))
        .sort((a, b) => a.activeTicketsCount - b.activeTicketsCount);

      if (eligibleAgents.length > 0) {
        const selectedAgent = eligibleAgents[0];
        return this.assignTicket(
          organisationId,
          ticketId,
          {
            assignedAgentId: selectedAgent.userId,
            departmentId: department.id,
            reason: `Auto-assigned to ${department.name} agent with lowest workload (${selectedAgent.activeTicketsCount} active)`,
          },
          'system',
        );
      }
    }

    // Fallback: Check all online agents in organisation regardless of department
    const anyAvailableAgent = await this.prisma.supportAgentAvailability.findFirst({
      where: {
        organisationId,
        status: { in: ['online', 'available'] },
      },
      orderBy: { activeTicketsCount: 'asc' },
    });

    if (anyAvailableAgent) {
      return this.assignTicket(
        organisationId,
        ticketId,
        {
          assignedAgentId: anyAvailableAgent.userId,
          reason: `Auto-assigned to available agent across organisation (${anyAvailableAgent.activeTicketsCount} active)`,
        },
        'system',
      );
    }

    this.logger.warn(`No online agents available for auto-assignment of ticket ${ticket.ticketNumber}`);
    return {
      success: false,
      message: 'No available online agents found to accept new tickets. Ticket queued in unassigned pool.',
      ticketId,
    };
  }

  /**
   * Manually or programmatically assign a ticket to an agent
   */
  async assignTicket(
    organisationId: string,
    ticketId: string,
    dto: AssignTicketDto,
    actorUserId?: string,
  ) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const previousAgentId = ticket.assignedAgentId;

    // Update ticket assigned agent and status to 'assigned' or 'in_progress'
    const updated = await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: {
        assignedAgentId: dto.assignedAgentId,
        status: ticket.status === 'new' ? 'assigned' : ticket.status,
      },
      include: {
        assignedAgent: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // Update workload counters
    if (previousAgentId && previousAgentId !== dto.assignedAgentId) {
      await this.prisma.supportAgentAvailability.updateMany({
        where: { userId: previousAgentId },
        data: { activeTicketsCount: { decrement: 1 } },
      });
    }

    await this.prisma.supportAgentAvailability.upsert({
      where: { userId: dto.assignedAgentId },
      create: {
        userId: dto.assignedAgentId,
        organisationId,
        status: 'online',
        activeTicketsCount: 1,
        lastStatusChange: new Date(),
        lastSeenAt: new Date(),
      },
      update: {
        activeTicketsCount: { increment: 1 },
        lastSeenAt: new Date(),
      },
    });

    // Record assignment event in timeline
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId,
        actorUserId: actorUserId || null,
        actorType: actorUserId === 'system' ? 'system' : 'agent',
        eventType: 'ASSIGNED',
        eventDetails: {
          previousAgentId,
          newAgentId: dto.assignedAgentId,
          agentName: updated.assignedAgent
            ? `${updated.assignedAgent.firstName} ${updated.assignedAgent.lastName}`
            : dto.assignedAgentId,
          departmentId: dto.departmentId || null,
          reason: dto.reason || 'Assigned to specialist agent',
        },
      },
    });

    return {
      success: true,
      ticket: updated,
      message: `Ticket successfully assigned to ${
        updated.assignedAgent
          ? `${updated.assignedAgent.firstName} ${updated.assignedAgent.lastName}`
          : dto.assignedAgentId
      }`,
    };
  }

  /**
   * Escalate ticket to higher tier
   */
  async escalateTicket(organisationId: string, ticketId: string, reason: string, actorUserId?: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // Determine target escalation tier
    const targetDeptCode =
      ticket.category === 'billing_enquiry' ? 'billing_finance' : 'tier3_engineering';

    const escalatedDept = await this.prisma.supportDepartment.findFirst({
      where: { organisationId, code: targetDeptCode },
    });

    const updated = await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: {
        status: 'escalated',
        priority: 'urgent',
      },
    });

    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId,
        actorUserId: actorUserId || null,
        actorType: actorUserId ? 'agent' : 'system',
        eventType: 'ESCALATED',
        eventDetails: {
          previousPriority: ticket.priority,
          newPriority: 'urgent',
          escalatedToDepartment: escalatedDept ? escalatedDept.name : targetDeptCode,
          reason,
        },
      },
    });

    return updated;
  }
}
