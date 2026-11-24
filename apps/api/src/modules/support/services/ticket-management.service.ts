import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateEnterpriseTicketDto,
  UpdateEnterpriseTicketDto,
  AddTicketAttachmentDto,
  MergeTicketsDto,
} from '../dto/support.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class TicketManagementService {
  private readonly logger = new Logger(TicketManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  public generateTicketNumber(): string {
    return `TICK-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private calculateSlaHours(priority: string): number {
    switch (priority) {
      case 'urgent':
      case 'critical':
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

  // ==========================================
  // Ticket Lifecycle Operations
  // ==========================================

  async createTicket(organisationId: string, dto: CreateEnterpriseTicketDto, actorUserId?: string) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer account ${dto.customerId} not found`);
    }

    const priority = dto.priority || 'medium';
    const slaHours = this.calculateSlaHours(priority);
    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);
    const ticketNumber = this.generateTicketNumber();

    // Check for potential duplicate tickets in the past 24 hours
    const duplicateWindow = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const potentialDuplicate = await this.prisma.customerSupportTicket.findFirst({
      where: {
        organisationId,
        customerId: dto.customerId,
        subject: { equals: dto.subject, mode: 'insensitive' },
        createdAt: { gte: duplicateWindow },
        status: { notIn: ['resolved', 'closed'] },
      },
    });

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
      },
    });

    // Record timeline creation event
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId: ticket.id,
        actorUserId: actorUserId || null,
        actorType: actorUserId ? 'agent' : 'customer',
        eventType: 'CREATED',
        eventDetails: {
          ticketNumber,
          channel: dto.channel || 'web',
          priority,
          category: dto.category || 'technical_support',
          potentialDuplicateOf: potentialDuplicate ? potentialDuplicate.ticketNumber : null,
        },
      },
    });

    // Handle initial tags if provided
    if (dto.tags && dto.tags.length > 0) {
      for (const tagName of dto.tags) {
        const tag = await this.prisma.supportTicketTag.upsert({
          where: {
            organisationId_name: {
              organisationId,
              name: tagName.toLowerCase().trim(),
            },
          },
          create: {
            organisationId,
            name: tagName.toLowerCase().trim(),
          },
          update: {},
        });

        await this.prisma.supportTicketTagAssignment.upsert({
          where: {
            ticketId_tagId: {
              ticketId: ticket.id,
              tagId: tag.id,
            },
          },
          create: {
            ticketId: ticket.id,
            tagId: tag.id,
          },
          update: {},
        });
      }
    }

    return ticket;
  }

  async getTicketById(organisationId: string, ticketId: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
      include: {
        customer: { select: { id: true, companyName: true, customerNumber: true, customerStatus: true } },
        contact: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        assignedAgent: { select: { id: true, firstName: true, lastName: true, email: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // Fetch attachments and events
    const [attachments, events, tags] = await Promise.all([
      this.prisma.supportTicketAttachment.findMany({
        where: { ticketId },
        orderBy: { uploadedAt: 'desc' },
      }),
      this.prisma.supportTicketEvent.findMany({
        where: { ticketId },
        orderBy: { timestamp: 'desc' },
      }),
      this.prisma.supportTicketTagAssignment.findMany({
        where: { ticketId },
        include: { tag: true },
      }),
    ]);

    return {
      ...ticket,
      attachments,
      timelineEvents: events,
      tags: tags.map((t) => t.tag.name),
    };
  }

  async listTickets(
    organisationId: string,
    filters?: {
      status?: string;
      priority?: string;
      category?: string;
      assignedAgentId?: string;
      customerId?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    if (filters?.status) where.status = filters.status;
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.category) where.category = filters.category;
    if (filters?.assignedAgentId) where.assignedAgentId = filters.assignedAgentId;
    if (filters?.customerId) where.customerId = filters.customerId;

    if (filters?.search) {
      where.OR = [
        { ticketNumber: { contains: filters.search, mode: 'insensitive' } },
        { subject: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [total, tickets] = await Promise.all([
      this.prisma.customerSupportTicket.count({ where }),
      this.prisma.customerSupportTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, companyName: true } },
          assignedAgent: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
    ]);

    return {
      data: tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateTicket(
    organisationId: string,
    ticketId: string,
    dto: UpdateEnterpriseTicketDto,
    actorUserId?: string,
  ) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const isResolving = dto.status === 'resolved' && ticket.status !== 'resolved';
    const isClosing = dto.status === 'closed' && ticket.status !== 'closed';

    const updated = await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.category ? { category: dto.category } : {}),
        ...(dto.assignedAgentId !== undefined ? { assignedAgentId: dto.assignedAgentId } : {}),
        ...(dto.resolutionNotes ? { resolutionNotes: dto.resolutionNotes } : {}),
        ...(isResolving ? { resolvedAt: new Date() } : {}),
      },
    });

    // Record status change event
    if (dto.status && dto.status !== ticket.status) {
      await this.prisma.supportTicketEvent.create({
        data: {
          ticketId,
          actorUserId: actorUserId || null,
          actorType: 'agent',
          eventType: 'STATUS_CHANGED',
          eventDetails: {
            from: ticket.status,
            to: dto.status,
            notes: dto.resolutionNotes || null,
          },
        },
      });
    }

    return updated;
  }

  async addComment(
    organisationId: string,
    ticketId: string,
    commentText: string,
    isInternal = false,
    actorUserId?: string,
  ) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const comment = await this.prisma.customerSupportComment.create({
      data: {
        ticketId,
        userId: actorUserId || null,
        authorType: actorUserId ? 'agent' : 'customer',
        authorName: actorUserId ? 'Support Agent' : 'Customer',
        content: commentText,
        isInternal,
      },
    });

    // Timeline event
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId,
        actorUserId: actorUserId || null,
        actorType: actorUserId ? 'agent' : 'customer',
        eventType: isInternal ? 'NOTE_ADDED' : 'REPLIED_AGENT',
        eventDetails: {
          isInternal,
          snippet: commentText.substring(0, 100),
        },
      },
    });

    return comment;
  }

  async addAttachment(
    organisationId: string,
    ticketId: string,
    dto: AddTicketAttachmentDto,
    actorUserId?: string,
  ) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    return this.prisma.supportTicketAttachment.create({
      data: {
        ticketId,
        commentId: dto.commentId || null,
        fileName: dto.fileName,
        fileSize: dto.fileSize,
        mimeType: dto.mimeType,
        storageUrl: dto.storageUrl,
        uploadedBy: actorUserId || 'system',
      },
    });
  }

  async mergeTickets(organisationId: string, dto: MergeTicketsDto, actorUserId?: string) {
    const [targetTicket, sourceTicket] = await Promise.all([
      this.prisma.customerSupportTicket.findFirst({
        where: { id: dto.targetTicketId, organisationId },
      }),
      this.prisma.customerSupportTicket.findFirst({
        where: { id: dto.sourceTicketId, organisationId },
      }),
    ]);

    if (!targetTicket) {
      throw new NotFoundException(`Target ticket ${dto.targetTicketId} not found`);
    }
    if (!sourceTicket) {
      throw new NotFoundException(`Source ticket ${dto.sourceTicketId} not found`);
    }

    if (targetTicket.id === sourceTicket.id) {
      throw new BadRequestException('Cannot merge a ticket into itself');
    }

    // Mark source ticket as resolved/closed and link to target
    await this.prisma.customerSupportTicket.update({
      where: { id: sourceTicket.id },
      data: {
        status: 'closed',
        resolutionNotes: `Merged into ${targetTicket.ticketNumber}. Reason: ${dto.reason || 'Duplicate inquiry'}`,
        resolvedAt: new Date(),
      },
    });

    // Record merge events
    await Promise.all([
      this.prisma.supportTicketEvent.create({
        data: {
          ticketId: sourceTicket.id,
          actorUserId: actorUserId || null,
          actorType: 'agent',
          eventType: 'MERGED',
          eventDetails: {
            mergedIntoTicketId: targetTicket.id,
            mergedIntoTicketNumber: targetTicket.ticketNumber,
            reason: dto.reason,
          },
        },
      }),
      this.prisma.supportTicketEvent.create({
        data: {
          ticketId: targetTicket.id,
          actorUserId: actorUserId || null,
          actorType: 'agent',
          eventType: 'MERGED',
          eventDetails: {
            mergedFromTicketId: sourceTicket.id,
            mergedFromTicketNumber: sourceTicket.ticketNumber,
            reason: dto.reason,
          },
        },
      }),
    ]);

    return {
      success: true,
      targetTicketNumber: targetTicket.ticketNumber,
      sourceTicketNumber: sourceTicket.ticketNumber,
      message: `Ticket ${sourceTicket.ticketNumber} successfully merged into ${targetTicket.ticketNumber}`,
    };
  }
}
