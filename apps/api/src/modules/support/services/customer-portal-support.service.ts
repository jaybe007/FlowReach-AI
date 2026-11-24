import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TicketManagementService } from './ticket-management.service';
import { AiSupportHelpdeskService } from './ai-support-helpdesk.service';

export interface CustomerPortalSubmitTicketDto {
  subject: string;
  description: string;
  category?: string;
  priority?: string;
}

@Injectable()
export class CustomerPortalSupportService {
  private readonly logger = new Logger(CustomerPortalSupportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketManagementService: TicketManagementService,
    private readonly aiSupportHelpdeskService: AiSupportHelpdeskService,
  ) {}

  /**
   * Submit ticket through self-service customer portal
   */
  async submitPortalTicket(
    organisationId: string,
    customerId: string,
    contactId: string | null,
    dto: CustomerPortalSubmitTicketDto,
  ) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer account ${customerId} not found`);
    }

    const ticket = await this.ticketManagementService.createTicket(
      organisationId,
      {
        customerId,
        contactId: contactId || undefined,
        subject: dto.subject,
        description: dto.description,
        category: dto.category || 'general_inquiry',
        priority: dto.priority || 'medium',
        channel: 'portal',
      },
      undefined,
    );

    // Trigger AI classification & triage pipeline asynchronously
    this.aiSupportHelpdeskService
      .processIncomingTicketAiWorkflow(organisationId, ticket.id)
      .catch((err) => {
        this.logger.error(`AI triage failed for portal ticket ${ticket.id}: ${err.message}`);
      });

    return ticket;
  }

  /**
   * List customer's own tickets in the portal
   */
  async listCustomerTickets(organisationId: string, customerId: string, status?: string) {
    const where: any = {
      organisationId,
      customerId,
    };

    if (status) {
      where.status = status;
    }

    return this.prisma.customerSupportTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        status: true,
        priority: true,
        category: true,
        channel: true,
        slaDueAt: true,
        isSlaBreached: true,
        createdAt: true,
        updatedAt: true,
        resolvedAt: true,
      },
    });
  }

  /**
   * Get specific ticket details for customer view
   * Only returns external (non-internal) comments and relevant timeline events
   */
  async getCustomerTicketDetails(organisationId: string, customerId: string, ticketId: string) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId, customerId },
      include: {
        comments: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            content: true,
            authorName: true,
            createdAt: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const attachments = await this.prisma.supportTicketAttachment.findMany({
      where: { ticketId },
      select: {
        id: true,
        fileName: true,
        fileSize: true,
        mimeType: true,
        storageUrl: true,
        uploadedAt: true,
      },
    });

    return {
      ...ticket,
      attachments,
    };
  }

  /**
   * Customer replies to an existing ticket
   */
  async replyToTicketAsCustomer(
    organisationId: string,
    customerId: string,
    ticketId: string,
    messageText: string,
  ) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId, customerId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // Add public comment
    const comment = await this.prisma.customerSupportComment.create({
      data: {
        ticketId,
        content: messageText,
        authorType: 'customer',
        authorName: 'Customer',
        isInternal: false,
      },
    });

    // Reopen or set to in_progress if waiting
    const newStatus =
      ticket.status === 'resolved' || ticket.status === 'closed'
        ? 'open'
        : ticket.status === 'waiting_customer'
        ? 'in_progress'
        : ticket.status;

    await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: { status: newStatus },
    });

    // Record timeline event
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId,
        actorType: 'customer',
        eventType: 'REPLIED_CUSTOMER',
        eventDetails: {
          snippet: messageText.substring(0, 100),
          statusTransition: { from: ticket.status, to: newStatus },
        },
      },
    });

    return comment;
  }

  /**
   * Retrieve portal branding config (supporting Phase 18 White-Label customization)
   */
  async getPortalBranding(organisationId: string) {
    const [organisation, whiteLabel] = await Promise.all([
      this.prisma.organisation.findUnique({
        where: { id: organisationId },
        select: { id: true, name: true, settings: true },
      }),
      this.prisma.whiteLabelAccount.findFirst({
        where: { organisationId, status: 'active' },
        include: { branding: true },
      }),
    ]);

    if (!organisation) {
      throw new NotFoundException(`Organisation ${organisationId} not found`);
    }

    const orgSettings = (organisation.settings as Record<string, any>) || {};
    const defaultLogo = orgSettings.logoUrl || null;

    if (whiteLabel && whiteLabel.branding) {
      const b = whiteLabel.branding;
      return {
        brandName: b.brandName || organisation.name,
        tagline: b.tagline || 'Customer Support & Helpdesk',
        logoUrl: b.logoUrl || defaultLogo,
        primaryColor: b.primaryColor || '#4F46E5',
        accentColor: b.accentColor || '#06B6D4',
        supportEmail: b.supportEmail || 'support@flowreach.ai',
        helpCentreUrl: b.helpCentreUrl || null,
        customCss: b.customCss || null,
      };
    }

    return {
      brandName: organisation.name,
      tagline: 'Enterprise Customer Support',
      logoUrl: defaultLogo,
      primaryColor: '#4F46E5',
      accentColor: '#06B6D4',
      supportEmail: 'support@flowreach.ai',
      helpCentreUrl: null,
      customCss: null,
    };
  }
}
