import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  OpenApiQueryDto,
  CreateOpenApiLeadDto,
  UpdateOpenApiLeadDto,
  CreateOpenApiOpportunityDto,
  CreateOpenApiTicketDto,
} from '../dto/integrations.dto';
import { WebhookManagementService } from './webhook-management.service';
import { STANDARD_WEBHOOK_TOPICS } from '@flowreach/shared';

@Injectable()
export class OpenApiResourceService {
  private readonly logger = new Logger(OpenApiResourceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly webhookService: WebhookManagementService,
  ) {}

  // =========================================================================
  // LEADS RESOURCE
  // =========================================================================

  async listLeads(organisationId: string, query: OpenApiQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { businessName: { contains: query.search, mode: 'insensitive' } },
        { businessEmail: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, leads] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [query.sortBy || 'createdAt']: query.sortOrder || 'desc' },
        select: {
          id: true,
          title: true,
          businessName: true,
          businessEmail: true,
          businessPhone: true,
          website: true,
          city: true,
          countryCode: true,
          status: true,
          leadScore: true,
          contactName: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return {
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getLead(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
      include: {
        contacts: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            jobTitle: true,
            isPrimary: true,
          },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead with ID ${leadId} not found.`);
    }

    return lead;
  }

  async createLead(organisationId: string, dto: CreateOpenApiLeadDto) {
    // Check if duplicate business name exists in this organisation
    const existing = await this.prisma.lead.findFirst({
      where: {
        organisationId,
        businessName: { equals: dto.businessName, mode: 'insensitive' },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `A lead with business name "${dto.businessName}" already exists (ID: ${existing.id}).`,
      );
    }

    // Find default pipeline and first stage
    let pipeline = await this.prisma.salesPipeline.findFirst({
      where: { organisationId, isDefault: true },
      include: { stages: { orderBy: { orderIndex: 'asc' }, take: 1 } },
    });

    if (!pipeline) {
      pipeline = await this.prisma.salesPipeline.findFirst({
        where: { organisationId },
        include: { stages: { orderBy: { orderIndex: 'asc' }, take: 1 } },
      });
    }

    if (!pipeline || pipeline.stages.length === 0) {
      throw new BadRequestException('No sales pipeline found for organisation.');
    }

    const lead = await this.prisma.lead.create({
      data: {
        organisationId,
        pipelineId: pipeline.id,
        stageId: pipeline.stages[0].id,
        title: dto.businessName,
        businessName: dto.businessName,
        businessEmail: dto.businessEmail || null,
        businessPhone: dto.businessPhone || null,
        website: dto.website || null,
        city: dto.city || null,
        countryCode: dto.country || 'NG',
        contactName: dto.decisionMakerName || null,
        scoreReasoning: dto.notes || null,
        status: 'open',
        leadScore: 50,
        createdById: organisationId,
      },
    });

    // Publish outbound webhook event
    this.webhookService.publishEvent(
      organisationId,
      STANDARD_WEBHOOK_TOPICS.LEAD_CREATED,
      {
        leadId: lead.id,
        businessName: lead.businessName,
        businessEmail: lead.businessEmail,
        status: lead.status,
        createdAt: lead.createdAt,
      },
      'crm',
    );

    return lead;
  }

  async updateLead(organisationId: string, leadId: string, dto: UpdateOpenApiLeadDto) {
    await this.getLead(organisationId, leadId);

    const updated = await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        businessName: dto.businessName,
        businessEmail: dto.businessEmail,
        businessPhone: dto.businessPhone,
        status: dto.status as any,
        contactName: dto.decisionMakerName,
      },
    });

    // Publish webhook event
    this.webhookService.publishEvent(
      organisationId,
      STANDARD_WEBHOOK_TOPICS.LEAD_UPDATED,
      {
        leadId: updated.id,
        businessName: updated.businessName,
        status: updated.status,
        updatedAt: updated.updatedAt,
      },
      'crm',
    );

    return updated;
  }

  // =========================================================================
  // OPPORTUNITIES RESOURCE
  // =========================================================================

  async listOpportunities(organisationId: string, query: OpenApiQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    const [total, opps] = await Promise.all([
      this.prisma.salesOpportunity.count({ where }),
      this.prisma.salesOpportunity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lead: { select: { id: true, businessName: true, businessEmail: true } },
          pipeline: { select: { id: true, name: true } },
          stage: { select: { id: true, name: true, orderIndex: true } },
        },
      }),
    ]);

    return {
      data: opps,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createOpportunity(organisationId: string, dto: CreateOpenApiOpportunityDto) {
    // Find default pipeline and first stage if not supplied
    let pipeline = await this.prisma.salesPipeline.findFirst({
      where: { organisationId, isDefault: true },
      include: { stages: { orderBy: { orderIndex: 'asc' }, take: 1 } },
    });

    if (!pipeline) {
      pipeline = await this.prisma.salesPipeline.findFirst({
        where: { organisationId },
        include: { stages: { orderBy: { orderIndex: 'asc' }, take: 1 } },
      });
    }

    if (!pipeline || pipeline.stages.length === 0) {
      throw new BadRequestException('No sales pipeline found for organisation.');
    }

    const stageId = dto.pipelineStage || pipeline.stages[0].id;

    let targetLeadId = dto.leadId;
    if (!targetLeadId) {
      let firstLead = await this.prisma.lead.findFirst({ where: { organisationId } });
      if (!firstLead) {
        firstLead = await this.createLead(organisationId, { businessName: `${dto.title} Lead` });
      }
      targetLeadId = firstLead.id;
    }

    const opp = await this.prisma.salesOpportunity.create({
      data: {
        organisationId,
        leadId: targetLeadId,
        pipelineId: pipeline.id,
        stageId,
        name: dto.title,
        estimatedValue: dto.value,
        currency: dto.currency || 'USD',
        winProbability: dto.probabilityPercent || 50,
        expectedCloseDate: dto.expectedCloseDate ? new Date(dto.expectedCloseDate) : null,
        status: 'open',
      },
    });

    this.webhookService.publishEvent(
      organisationId,
      STANDARD_WEBHOOK_TOPICS.OPPORTUNITY_CREATED,
      {
        opportunityId: opp.id,
        title: opp.name,
        value: opp.estimatedValue,
        currency: opp.currency,
        createdAt: opp.createdAt,
      },
      'sales',
    );

    return opp;
  }

  // =========================================================================
  // CUSTOMER ACCOUNTS RESOURCE
  // =========================================================================

  async listCustomers(organisationId: string, query: OpenApiQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    const [total, customers] = await Promise.all([
      this.prisma.customerAccount.count({ where }),
      this.prisma.customerAccount.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          companyName: true,
          customerNumber: true,
          customerStatus: true,
          healthScore: true,
          classification: true,
          mrr: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      data: customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================================================
  // SUPPORT TICKETS RESOURCE
  // =========================================================================

  async listTickets(organisationId: string, query: OpenApiQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    const [total, tickets] = await Promise.all([
      this.prisma.customerSupportTicket.count({ where }),
      this.prisma.customerSupportTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          ticketNumber: true,
          subject: true,
          priority: true,
          status: true,
          category: true,
          channel: true,
          createdAt: true,
          resolvedAt: true,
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

  async createTicket(organisationId: string, dto: CreateOpenApiTicketDto) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: dto.customerId, organisationId },
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${dto.customerId} not found.`);
    }

    const ticketCount = await this.prisma.customerSupportTicket.count({
      where: { organisationId },
    });
    const ticketNumber = `TICK-${(ticketCount + 1).toString().padStart(5, '0')}`;

    const ticket = await this.prisma.customerSupportTicket.create({
      data: {
        organisationId,
        customerId: dto.customerId,
        ticketNumber,
        subject: dto.subject,
        description: dto.description,
        priority: dto.priority || 'medium',
        category: dto.category || 'technical_support',
        channel: 'api',
        status: 'new',
      },
    });

    this.webhookService.publishEvent(
      organisationId,
      STANDARD_WEBHOOK_TOPICS.SUPPORT_TICKET_CREATED,
      {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        priority: ticket.priority,
        customerId: ticket.customerId,
      },
      'customer_success',
    );

    return ticket;
  }
}
