import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PipelinesService } from '../pipelines/pipelines.service';
import {
  CreateLeadDto,
  ConvertDiscoveryLeadDto,
  BulkConvertDiscoveryDto,
  ChangeLeadStageDto,
  AssignLeadDto,
} from '../dto/crm.dto';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pipelinesService: PipelinesService,
  ) {}

  async create(organisationId: string, userId: string, dto: CreateLeadDto) {
    // 1. Resolve pipeline & stage
    let pipelineId = dto.pipelineId;
    let stageId = dto.stageId;

    if (!pipelineId || !stageId) {
      const defaultPipeline = await this.pipelinesService.ensureDefaultPipeline(organisationId);
      pipelineId = defaultPipeline.id;
      stageId = stageId || defaultPipeline.stages[0]?.id;
    }

    if (!stageId) {
      throw new BadRequestException('Pipeline has no stages configured');
    }

    // 2. Create Lead
    const lead = await this.prisma.lead.create({
      data: {
        organisationId,
        businessProfileId: dto.businessProfileId,
        pipelineId,
        stageId,
        title: dto.title,
        businessName: dto.businessName,
        contactName: dto.contactName,
        businessEmail: dto.businessEmail,
        businessPhone: dto.businessPhone,
        website: dto.website,
        industry: dto.industry,
        categoryCode: dto.categoryCode,
        countryCode: dto.countryCode || 'NG',
        stateOrRegion: dto.stateOrRegion,
        city: dto.city,
        physicalAddress: dto.physicalAddress,
        source: dto.source || 'manual',
        status: 'open',
        priority: dto.priority || 'medium',
        leadScore: 50,
        scoreClassification: 'moderate',
        estimatedValue: dto.estimatedValue || 0.0,
        currency: dto.currency || 'USD',
        assignedUserId: dto.assignedUserId,
        createdById: userId,
        notes: dto.notes,
        tags: dto.tags || [],
        customFields: dto.customFields || {},
      },
      include: {
        pipeline: true,
        stage: true,
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // 3. Create Primary Contact if contactName or businessEmail provided
    if (dto.contactName || dto.businessEmail) {
      const names = (dto.contactName || 'Primary Contact').trim().split(' ');
      const firstName = names[0];
      const lastName = names.slice(1).join(' ') || 'Representative';

      await this.prisma.leadContact.create({
        data: {
          organisationId,
          leadId: lead.id,
          firstName,
          lastName,
          email: dto.businessEmail,
          phone: dto.businessPhone,
          isPrimary: true,
          preferredChannel: dto.businessEmail ? 'email' : 'phone',
        },
      });
    }

    // 4. Record initial Timeline interaction
    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId: lead.id,
        userId,
        interactionType: 'note',
        summary: `Lead created (${dto.source || 'manual'})`,
        details: { initialValue: dto.estimatedValue, priority: dto.priority },
      },
    });

    return this.findById(organisationId, lead.id);
  }

  async convertFromDiscovery(
    organisationId: string,
    userId: string,
    dto: ConvertDiscoveryLeadDto,
  ) {
    // 1. Fetch Discovery BusinessProfile
    const profile = await this.prisma.businessProfile.findFirst({
      where: { id: dto.businessProfileId, organisationId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Business Profile '${dto.businessProfileId}' not found in this organisation`,
      );
    }

    // 2. Prevent duplicate import for same business profile
    const existingLead = await this.prisma.lead.findFirst({
      where: {
        organisationId,
        businessProfileId: dto.businessProfileId,
        deletedAt: null,
      },
    });

    if (existingLead) {
      this.logger.warn(`Business Profile ${dto.businessProfileId} already converted to Lead ${existingLead.id}`);
      return this.findById(organisationId, existingLead.id);
    }

    // 3. Resolve Pipeline & Stage
    let pipelineId = dto.pipelineId;
    let stageId = dto.stageId;

    if (!pipelineId || !stageId) {
      const defaultPipeline = await this.pipelinesService.ensureDefaultPipeline(organisationId);
      pipelineId = defaultPipeline.id;
      stageId = stageId || defaultPipeline.stages[0]?.id;
    }

    // 4. Create Lead
    const lead = await this.prisma.lead.create({
      data: {
        organisationId,
        businessProfileId: profile.id,
        pipelineId: pipelineId!,
        stageId: stageId!,
        title: profile.name,
        businessName: profile.name,
        contactName: null,
        businessEmail: profile.publicEmail,
        businessPhone: profile.phoneE164 || profile.phoneRaw,
        website: profile.website,
        industry: profile.primaryCategoryCode?.replace(/_/g, ' '),
        categoryCode: profile.primaryCategoryCode,
        countryCode: profile.countryCode,
        stateOrRegion: profile.stateOrRegion,
        city: profile.city,
        physicalAddress: profile.formattedAddress,
        source: 'discovery',
        status: 'open',
        priority: 'medium',
        leadScore: profile.confidenceScore || 65,
        scoreClassification: profile.confidenceScore && profile.confidenceScore >= 80 ? 'high' : 'good',
        scoreReasoning: `Imported from FlowReach AI Business Discovery Engine. Provider verification: ${profile.verificationStatus}`,
        estimatedValue: dto.estimatedValue || 0.0,
        assignedUserId: dto.assignedUserId,
        createdById: userId,
        notes: dto.customNotes || 'Imported from FlowReach AI Discovery Engine',
        tags: ['Discovered Lead', profile.countryCode],
      },
    });

    // 5. Create Initial Primary Contact if public email/phone exists
    if (profile.publicEmail || profile.phoneE164) {
      await this.prisma.leadContact.create({
        data: {
          organisationId,
          leadId: lead.id,
          firstName: profile.name.split(' ')[0],
          lastName: 'Executive Office',
          email: profile.publicEmail,
          phone: profile.phoneE164 || profile.phoneRaw,
          isPrimary: true,
          preferredChannel: profile.publicEmail ? 'email' : 'phone',
        },
      });
    }

    // 6. Record Initial Timeline & Stage History
    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId: lead.id,
        userId,
        interactionType: 'proposal',
        summary: 'Converted from Phase 2 Discovery Engine into CRM Pipeline',
        details: {
          providerConfidence: profile.confidenceScore,
          verificationStatus: profile.verificationStatus,
        },
      },
    });

    await this.prisma.leadStageHistory.create({
      data: {
        leadId: lead.id,
        toStageId: stageId!,
        changedById: userId,
        reason: 'Initial conversion into sales pipeline',
      },
    });

    return this.findById(organisationId, lead.id);
  }

  async bulkConvertFromDiscovery(
    organisationId: string,
    userId: string,
    dto: BulkConvertDiscoveryDto,
  ) {
    let convertedCount = 0;
    let skippedCount = 0;
    const leads: any[] = [];

    for (const bizId of dto.businessProfileIds) {
      try {
        const lead = await this.convertFromDiscovery(organisationId, userId, {
          businessProfileId: bizId,
          pipelineId: dto.pipelineId,
          assignedUserId: dto.assignedUserId,
        });
        leads.push(lead);
        convertedCount++;
      } catch (err: any) {
        skippedCount++;
        this.logger.debug(`Skipped conversion for profile ${bizId}: ${err.message}`);
      }
    }

    return {
      totalRequested: dto.businessProfileIds.length,
      convertedCount,
      skippedCount,
      leads,
    };
  }

  async findAll(
    organisationId: string,
    filters?: {
      pipelineId?: string;
      stageId?: string;
      status?: string;
      priority?: string;
      assignedUserId?: string;
      minScore?: number;
      countryCode?: string;
      search?: string;
      isSuppressed?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 25;
    const skip = (page - 1) * limit;

    const where: any = {
      organisationId,
      deletedAt: null,
    };

    if (filters?.pipelineId) where.pipelineId = filters.pipelineId;
    if (filters?.stageId) where.stageId = filters.stageId;
    if (filters?.status) where.status = filters.status;
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.assignedUserId) where.assignedUserId = filters.assignedUserId;
    if (filters?.minScore !== undefined) where.leadScore = { gte: filters.minScore };
    if (filters?.countryCode) where.countryCode = filters.countryCode.toUpperCase();
    if (filters?.isSuppressed !== undefined) where.isSuppressed = filters.isSuppressed;

    if (filters?.search) {
      where.OR = [
        { businessName: { contains: filters.search, mode: 'insensitive' } },
        { title: { contains: filters.search, mode: 'insensitive' } },
        { contactName: { contains: filters.search, mode: 'insensitive' } },
        { businessEmail: { contains: filters.search, mode: 'insensitive' } },
        { businessPhone: { contains: filters.search, mode: 'insensitive' } },
        { city: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        include: {
          pipeline: true,
          stage: true,
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          contacts: { where: { isPrimary: true }, take: 1 },
          _count: {
            select: { tasks: true, timeline: true, documents: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      leads,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId, deletedAt: null },
      include: {
        pipeline: true,
        stage: true,
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        contacts: { orderBy: { isPrimary: 'desc' } },
        tasks: { orderBy: { dueDate: 'asc' } },
        timeline: { orderBy: { createdAt: 'desc' }, take: 25 },
        stageHistory: {
          orderBy: { createdAt: 'desc' },
          include: {
            fromStage: true,
            toStage: true,
            changedByUser: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        documents: { orderBy: { createdAt: 'desc' } },
        assessments: { orderBy: { evaluatedAt: 'desc' }, take: 1 },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found in this organisation`);
    }

    return lead;
  }

  async update(organisationId: string, leadId: string, data: Partial<CreateLeadDto>) {
    await this.findById(organisationId, leadId);

    return this.prisma.lead.update({
      where: { id: leadId },
      data: {
        title: data.title,
        businessName: data.businessName,
        contactName: data.contactName,
        businessEmail: data.businessEmail,
        businessPhone: data.businessPhone,
        website: data.website,
        industry: data.industry,
        countryCode: data.countryCode,
        city: data.city,
        stateOrRegion: data.stateOrRegion,
        physicalAddress: data.physicalAddress,
        priority: data.priority,
        estimatedValue: data.estimatedValue,
        currency: data.currency,
        notes: data.notes,
        tags: data.tags,
        customFields: data.customFields,
      },
    });
  }

  async changeStage(
    organisationId: string,
    userId: string,
    leadId: string,
    dto: ChangeLeadStageDto,
  ) {
    const lead = await this.findById(organisationId, leadId);
    const targetStage = await this.prisma.pipelineStage.findUnique({
      where: { id: dto.toStageId },
    });

    if (!targetStage) {
      throw new NotFoundException(`Pipeline Stage '${dto.toStageId}' not found`);
    }

    const fromStageId = lead.stageId;
    if (fromStageId === dto.toStageId) {
      return lead; // No change needed
    }

    // Determine status update if won or lost
    let status = lead.status;
    if (targetStage.isWon) status = 'won';
    else if (targetStage.isLost) status = 'lost';
    else if (status === 'won' || status === 'lost') status = 'open';

    const updatedLead = await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        stageId: targetStage.id,
        status,
        lastInteractionAt: new Date(),
      },
      include: { stage: true, pipeline: true },
    });

    // Record stage history audit
    await this.prisma.leadStageHistory.create({
      data: {
        leadId,
        fromStageId,
        toStageId: targetStage.id,
        changedById: userId,
        reason: dto.reason || `Stage changed to ${targetStage.name}`,
      },
    });

    // Record interaction timeline event
    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId,
        userId,
        interactionType: 'stage_change',
        summary: `Moved deal to ${targetStage.name}`,
        details: {
          fromStage: lead.stage?.name,
          toStage: targetStage.name,
          reason: dto.reason,
        },
      },
    });

    return updatedLead;
  }

  async assignLead(
    organisationId: string,
    userId: string,
    leadId: string,
    dto: AssignLeadDto,
  ) {
    const lead = await this.findById(organisationId, leadId);

    if (dto.assignedUserId) {
      // Verify user is member of organization
      const member = await this.prisma.organisationMember.findUnique({
        where: {
          organisationId_userId: {
            organisationId,
            userId: dto.assignedUserId,
          },
        },
        include: { user: true },
      });

      if (!member) {
        throw new BadRequestException('Assigned user must be an active member of this organisation');
      }

      await this.prisma.crmNotification.create({
        data: {
          organisationId,
          userId: dto.assignedUserId,
          leadId,
          title: 'New Lead Assigned',
          message: `You have been assigned to lead: ${lead.businessName}`,
          type: 'lead_assigned',
        },
      });
    }

    const updated = await this.prisma.lead.update({
      where: { id: leadId },
      data: { assignedUserId: dto.assignedUserId },
      include: {
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId,
        userId,
        interactionType: 'assignment',
        summary: dto.assignedUserId ? `Assigned lead to rep` : 'Unassigned lead',
        details: { assignedUserId: dto.assignedUserId },
      },
    });

    return updated;
  }

  async suppressLead(
    organisationId: string,
    userId: string,
    leadId: string,
    reason: string,
  ) {
    await this.findById(organisationId, leadId);

    const updated = await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        isSuppressed: true,
        suppressionReason: reason || 'Customer requested opt-out (NDPA/GDPR compliance)',
        status: 'suppressed',
      },
    });

    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId,
        userId,
        interactionType: 'note',
        summary: `Lead suppressed for compliance: ${reason}`,
      },
    });

    return updated;
  }

  async delete(organisationId: string, leadId: string) {
    await this.findById(organisationId, leadId);

    return this.prisma.lead.update({
      where: { id: leadId },
      data: { deletedAt: new Date() },
    });
  }
}
