import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  RequestPortalAccessDto,
  PortalSubmitTicketDto,
} from '../dto/customer-success.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class CustomerPortalService {
  private readonly logger = new Logger(CustomerPortalService.name);

  constructor(private readonly prisma: PrismaService) {}

  async requestPortalSession(dto: RequestPortalAccessDto) {
    const customer = await this.prisma.customerAccount.findUnique({
      where: { customerNumber: dto.customerNumber },
      include: {
        contacts: {
          where: {
            email: dto.email.toLowerCase().trim(),
          },
        },
      },
    });

    if (!customer || customer.contacts.length === 0) {
      throw new UnauthorizedException('Invalid customer number or authorized contact email');
    }

    const contact = customer.contacts[0];
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const session = await this.prisma.customerPortalSession.create({
      data: {
        customerId: customer.id,
        contactEmail: contact.email,
        token,
        expiresAt,
      },
    });

    this.logger.log(`Created portal session for ${contact.email} (${customer.companyName})`);
    return {
      sessionToken: session.token,
      expiresAt: session.expiresAt,
      companyName: customer.companyName,
      contactName: `${contact.firstName} ${contact.lastName}`,
    };
  }

  async validateSession(token: string) {
    const session = await this.prisma.customerPortalSession.findUnique({
      where: { token },
      include: {
        customer: {
          include: {
            contacts: true,
          },
        },
      },
    });

    if (!session || new Date().getTime() > new Date(session.expiresAt).getTime()) {
      throw new UnauthorizedException('Invalid or expired customer portal session token');
    }

    const contact = session.customer.contacts.find(
      (c) => c.email.toLowerCase() === session.contactEmail.toLowerCase(),
    );

    return { session, customer: session.customer, contact };
  }

  async getPortalDashboard(token: string) {
    const { customer, contact } = await this.validateSession(token);

    const [onboarding, tickets, articles] = await Promise.all([
      this.prisma.customerOnboardingRecord.findFirst({
        where: { customerId: customer.id },
        include: {
          tasks: {
            where: { status: { not: 'skipped' } },
            orderBy: { stageIndex: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customerSupportTicket.findMany({
        where: { customerId: customer.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          // Strictly client-visible comments only!
          comments: {
            where: { isInternal: false },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      this.prisma.customerKnowledgeArticle.findMany({
        where: {
          organisationId: customer.organisationId,
          isPublished: true,
          isCustomerVisible: true,
        },
        orderBy: { viewCount: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          viewCount: true,
        },
      }),
    ]);

    return {
      customer: {
        companyName: customer.companyName,
        customerNumber: customer.customerNumber,
        status: customer.customerStatus,
        contractRenewalDate: customer.contractRenewalDate,
      },
      contact: contact
        ? {
            firstName: contact.firstName,
            lastName: contact.lastName,
            email: contact.email,
          }
        : null,
      onboarding: onboarding
        ? {
            title: onboarding.title,
            currentStageIndex: onboarding.currentStageIndex,
            progressPercent: onboarding.progressPercent,
            status: onboarding.status,
            targetCompletionDate: onboarding.targetCompletionDate,
            tasks: onboarding.tasks,
          }
        : null,
      tickets,
      featuredArticles: articles,
    };
  }

  async portalSubmitTicket(token: string, dto: PortalSubmitTicketDto) {
    const { customer, contact } = await this.validateSession(token);

    const hex = randomBytes(4).toString('hex').toUpperCase();
    const ticketNumber = `TICK-${hex}`;

    const ticket = await this.prisma.customerSupportTicket.create({
      data: {
        organisationId: customer.organisationId,
        customerId: customer.id,
        contactId: contact?.id || null,
        ticketNumber,
        subject: dto.subject,
        description: dto.description,
        category: dto.category || 'technical_support',
        priority: dto.priority || 'medium',
        status: 'new',
        channel: 'portal',
        slaHours: 24,
        slaDueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    return ticket;
  }

  async portalAddTicketComment(token: string, ticketId: string, content: string) {
    const { customer, contact } = await this.validateSession(token);

    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, customerId: customer.id },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const authorName = contact ? `${contact.firstName} ${contact.lastName}` : 'Client Representative';

    const comment = await this.prisma.customerSupportComment.create({
      data: {
        ticketId,
        authorType: 'customer',
        authorName,
        content,
        isInternal: false,
      },
    });

    if (ticket.status === 'waiting_customer') {
      await this.prisma.customerSupportTicket.update({
        where: { id: ticketId },
        data: { status: 'open' },
      });
    }

    return comment;
  }
}
