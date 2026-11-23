import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateSupportTicketDto,
  UpdateSupportTicketDto,
  AddTicketCommentDto,
} from '../dto/customer-success.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class CustomerSupportService {
  private readonly logger = new Logger(CustomerSupportService.name);

  constructor(private readonly prisma: PrismaService) {}

  private generateTicketNumber(): string {
    return `TICK-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  getSlaHours(priority: string): number {
    switch (priority) {
      case 'urgent':
        return 4;
      case 'high':
        return 12;
      case 'medium':
        return 24;
      case 'low':
      default:
        return 72;
    }
  }

  async createTicket(organisationId: string, dto: CreateSupportTicketDto) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${dto.customerId} not found`);
    }

    const priority = dto.priority || 'medium';
    const slaHours = this.getSlaHours(priority);
    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);
    const ticketNumber = this.generateTicketNumber();

    const ticket = await this.prisma.customerSupportTicket.create({
      data: {
        organisationId,
        customerId: dto.customerId,
        contactId: dto.contactId || null,
        ticketNumber,
        subject: dto.subject,
        description: dto.description,
        category: dto.category || 'technical_support',
        priority,
        status: 'new',
        channel: dto.channel || 'web',
        assignedAgentId: dto.assignedAgentId || null,
        slaHours,
        slaDueAt,
        isSlaBreached: false,
      },
      include: {
        customer: { select: { id: true, companyName: true, customerNumber: true } },
        contact: true,
        assignedAgent: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    this.logger.log(`Created support ticket ${ticket.ticketNumber} for ${customer.companyName}`);
    return ticket;
  }

  async listTickets(
    organisationId: string,
    params?: {
      customerId?: string;
      status?: string;
      priority?: string;
      category?: string;
      assignedAgentId?: string;
      search?: string;
      skip?: number;
      take?: number;
    },
  ) {
    const {
      customerId,
      status,
      priority,
      category,
      assignedAgentId,
      search,
      skip = 0,
      take = 50,
    } = params || {};

    const where: any = { organisationId };

    if (customerId) where.customerId = customerId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;
    if (assignedAgentId) where.assignedAgentId = assignedAgentId;

    if (search) {
      where.OR = [
        { ticketNumber: { contains: search, mode: 'insensitive' } },
        { subject: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.customerSupportTicket.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, companyName: true, customerNumber: true } },
          contact: true,
          assignedAgent: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: { select: { comments: true } },
        },
      }),
      this.prisma.customerSupportTicket.count({ where }),
    ]);

    return { items, total, skip, take };
  }

  async getTicketById(organisationId: string, id: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id, organisationId },
      include: {
        customer: true,
        contact: true,
        assignedAgent: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }

    return ticket;
  }

  async updateTicket(
    organisationId: string,
    id: string,
    dto: UpdateSupportTicketDto,
  ) {
    const current = await this.getTicketById(organisationId, id);

    let resolvedAt = current.resolvedAt;
    let isSlaBreached = current.isSlaBreached;

    if (dto.status === 'resolved' && current.status !== 'resolved') {
      resolvedAt = new Date();
      if (current.slaDueAt && resolvedAt.getTime() > new Date(current.slaDueAt).getTime()) {
        isSlaBreached = true;
      }
    }

    const updated = await this.prisma.customerSupportTicket.update({
      where: { id },
      data: {
        subject: dto.subject,
        description: dto.description,
        category: dto.category,
        priority: dto.priority,
        status: dto.status,
        assignedAgentId: dto.assignedAgentId,
        resolutionNotes: dto.resolutionNotes,
        resolvedAt,
        isSlaBreached,
      },
      include: {
        customer: true,
        assignedAgent: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    return updated;
  }

  async addComment(
    organisationId: string,
    ticketId: string,
    userId: string,
    dto: AddTicketCommentDto,
  ) {
    const ticket = await this.getTicketById(organisationId, ticketId);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true },
    });

    const authorName = dto.authorName || (user ? `${user.firstName} ${user.lastName}` : 'Support Agent');

    const comment = await this.prisma.customerSupportComment.create({
      data: {
        ticketId,
        userId,
        authorType: 'agent',
        authorName,
        content: dto.content,
        isInternal: dto.isInternal ?? false,
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    if (ticket.status === 'new') {
      await this.prisma.customerSupportTicket.update({
        where: { id: ticketId },
        data: { status: 'in_progress' },
      });
    }

    return comment;
  }

  async scanSlaBreaches(organisationId: string) {
    const now = new Date();

    const openTickets = await this.prisma.customerSupportTicket.findMany({
      where: {
        organisationId,
        status: { notIn: ['resolved', 'closed'] },
        isSlaBreached: false,
        slaDueAt: { lte: now },
      },
    });

    let newlyBreachedCount = 0;

    for (const ticket of openTickets) {
      await this.prisma.customerSupportTicket.update({
        where: { id: ticket.id },
        data: { isSlaBreached: true },
      });
      newlyBreachedCount++;
    }

    return { scanned: openTickets.length, newlyBreachedCount };
  }
}
