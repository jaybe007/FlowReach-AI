import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  OpportunityStatus,
  OpportunityPriority,
  DEFAULT_DEAL_PIPELINE_STAGES,
} from '@flowreach/shared';
import {
  CreateOpportunityDto,
  UpdateOpportunityDto,
  TransitionOpportunityStageDto,
  QueryOpportunitiesDto,
} from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SalesOpportunityService {
  private readonly logger = new Logger(SalesOpportunityService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new sales opportunity for a lead
   */
  async createOpportunity(
    organisationId: string,
    createdById: string,
    dto: CreateOpportunityDto,
  ) {
    // 1. Verify lead belongs to organisation
    const lead = await this.prisma.lead.findFirst({
      where: { id: dto.leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead ${dto.leadId} not found in this organisation`);
    }

    // 2. Prevent accidental duplicate open opportunity with exact same name on this lead
    const duplicate = await this.prisma.salesOpportunity.findFirst({
      where: {
        organisationId,
        leadId: dto.leadId,
        name: { equals: dto.name, mode: 'insensitive' },
        status: OpportunityStatus.OPEN,
      },
    });

    if (duplicate) {
      throw new BadRequestException(
        `An open opportunity with name "${dto.name}" already exists for this lead.`,
      );
    }

    // 3. Resolve or verify Pipeline and Stage
    let pipelineId = dto.pipelineId || lead.pipelineId;
    let stageId = dto.stageId || lead.stageId;

    if (!pipelineId || !stageId) {
      const defaultPipeline = await this.resolveDefaultPipeline(organisationId);
      pipelineId = defaultPipeline.id;
      stageId = defaultPipeline.stages[0].id;
    }

    const stage = await this.prisma.pipelineStage.findFirst({
      where: { id: stageId, pipelineId },
    });

    if (!stage) {
      throw new BadRequestException(`Stage ${stageId} does not belong to pipeline ${pipelineId}`);
    }

    const winProbability = dto.winProbability !== undefined ? dto.winProbability : stage.winProbability;

    // 4. Create Opportunity
    const opportunity = await this.prisma.salesOpportunity.create({
      data: {
        organisationId,
        leadId: dto.leadId,
        pipelineId,
        stageId,
        name: dto.name,
        description: dto.description || null,
        estimatedValue: new Prisma.Decimal(dto.estimatedValue || 0),
        currency: dto.currency || 'USD',
        winProbability,
        priority: dto.priority || OpportunityPriority.MEDIUM,
        status: OpportunityStatus.OPEN,
        assignedUserId: dto.assignedUserId || lead.assignedUserId || createdById,
        expectedCloseDate: dto.expectedCloseDate ? new Date(dto.expectedCloseDate) : null,
        requirements: dto.requirements || [],
        budget: dto.budget ? new Prisma.Decimal(dto.budget) : null,
        competitors: dto.competitors || [],
        nextAction: dto.nextAction || 'Schedule introductory discovery meeting',
        nextFollowUpDate: new Date(Date.now() + 48 * 3600 * 1000), // Default 48h
      },
      include: {
        lead: {
          select: {
            id: true,
            businessName: true,
            businessEmail: true,
            businessPhone: true,
            industry: true,
            city: true,
            countryCode: true,
          },
        },
        stage: true,
        pipeline: true,
        assignedUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    // 5. Record initial history
    await this.prisma.salesOpportunityHistory.create({
      data: {
        opportunityId: opportunity.id,
        toStageId: stageId,
        changedById: createdById,
        reason: 'Initial Opportunity Creation',
        notes: `Opportunity "${opportunity.name}" created with value ${opportunity.currency} ${opportunity.estimatedValue}`,
        dealValue: opportunity.estimatedValue,
      },
    });

    // 6. Update Lead estimated value
    await this.prisma.lead.update({
      where: { id: dto.leadId },
      data: {
        estimatedValue: Number(opportunity.estimatedValue),
        currency: opportunity.currency,
        lastInteractionAt: new Date(),
      },
    });

    this.logger.log(
      `Created opportunity ${opportunity.id} ("${opportunity.name}") in org ${organisationId}`,
    );

    return opportunity;
  }

  /**
   * Transition opportunity to another stage with audit trail
   */
  async transitionStage(
    organisationId: string,
    userId: string,
    opportunityId: string,
    dto: TransitionOpportunityStageDto,
  ) {
    const opportunity = await this.prisma.salesOpportunity.findFirst({
      where: { id: opportunityId, organisationId },
      include: { stage: true },
    });

    if (!opportunity) {
      throw new NotFoundException(`Opportunity ${opportunityId} not found`);
    }

    const targetStage = await this.prisma.pipelineStage.findFirst({
      where: { id: dto.toStageId, pipelineId: opportunity.pipelineId },
    });

    if (!targetStage) {
      throw new BadRequestException(
        `Target stage ${dto.toStageId} does not belong to pipeline ${opportunity.pipelineId}`,
      );
    }

    // Determine status from target stage
    let newStatus: string = opportunity.status;
    if (targetStage.isWon) newStatus = OpportunityStatus.WON;
    else if (targetStage.isLost) newStatus = OpportunityStatus.LOST;
    else if (targetStage.code === 'on_hold') newStatus = OpportunityStatus.ON_HOLD;
    else newStatus = OpportunityStatus.OPEN;

    const updated = await this.prisma.salesOpportunity.update({
      where: { id: opportunityId },
      data: {
        stageId: targetStage.id,
        winProbability: targetStage.winProbability,
        status: newStatus,
        closedAt: targetStage.isWon || targetStage.isLost ? new Date() : null,
      },
      include: {
        stage: true,
        pipeline: true,
        lead: true,
        assignedUser: true,
      },
    });

    // Record stage history
    await this.prisma.salesOpportunityHistory.create({
      data: {
        opportunityId,
        fromStageId: opportunity.stageId,
        toStageId: targetStage.id,
        changedById: userId,
        reason: dto.reason || 'Pipeline drag-and-drop movement',
        notes: dto.notes || `Moved from ${opportunity.stage.name} to ${targetStage.name}`,
        dealValue: opportunity.estimatedValue,
      },
    });

    // Update Lead stage
    await this.prisma.lead.update({
      where: { id: opportunity.leadId },
      data: {
        stageId: targetStage.id,
        status: newStatus === OpportunityStatus.WON ? 'won' : newStatus === OpportunityStatus.LOST ? 'lost' : 'in_progress',
        lastInteractionAt: new Date(),
      },
    });

    return updated;
  }

  /**
   * Get single opportunity by ID with all related entities
   */
  async getOpportunityById(organisationId: string, id: string) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id, organisationId },
      include: {
        lead: {
          include: {
            contacts: true,
          },
        },
        stage: true,
        pipeline: {
          include: {
            stages: { orderBy: { orderIndex: 'asc' } },
          },
        },
        assignedUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        history: {
          orderBy: { createdAt: 'desc' },
          include: {
            changedByUser: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          take: 30,
        },
        products: {
          include: { product: true },
        },
        proposals: {
          orderBy: { createdAt: 'desc' },
        },
        quotations: {
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        },
        negotiations: {
          orderBy: { createdAt: 'desc' },
        },
        contracts: {
          orderBy: { createdAt: 'desc' },
        },
        onboardingRecord: true,
      },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity with ID ${id} not found`);
    }

    return opp;
  }

  /**
   * List opportunities with filtering and pagination
   */
  async getOpportunities(organisationId: string, query: QueryOpportunitiesDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 50;
    const skip = (page - 1) * limit;

    const where: any = {
      organisationId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.pipelineId ? { pipelineId: query.pipelineId } : {}),
      ...(query.stageId ? { stageId: query.stageId } : {}),
      ...(query.assignedUserId ? { assignedUserId: query.assignedUserId } : {}),
    };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { lead: { businessName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.salesOpportunity.count({ where }),
      this.prisma.salesOpportunity.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: {
          lead: {
            select: {
              id: true,
              businessName: true,
              industry: true,
              city: true,
              countryCode: true,
              businessEmail: true,
              businessPhone: true,
            },
          },
          stage: true,
          pipeline: true,
          assignedUser: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: items,
    };
  }

  /**
   * Update opportunity properties
   */
  async updateOpportunity(
    organisationId: string,
    opportunityId: string,
    dto: UpdateOpportunityDto,
  ) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: opportunityId, organisationId },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${opportunityId} not found`);
    }

    return this.prisma.salesOpportunity.update({
      where: { id: opportunityId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.estimatedValue !== undefined
          ? { estimatedValue: new Prisma.Decimal(dto.estimatedValue) }
          : {}),
        ...(dto.currency ? { currency: dto.currency } : {}),
        ...(dto.winProbability !== undefined ? { winProbability: dto.winProbability } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.assignedUserId ? { assignedUserId: dto.assignedUserId } : {}),
        ...(dto.expectedCloseDate ? { expectedCloseDate: new Date(dto.expectedCloseDate) } : {}),
        ...(dto.requirements ? { requirements: dto.requirements } : {}),
        ...(dto.budget !== undefined ? { budget: new Prisma.Decimal(dto.budget) } : {}),
        ...(dto.competitors ? { competitors: dto.competitors } : {}),
        ...(dto.nextAction !== undefined ? { nextAction: dto.nextAction } : {}),
        ...(dto.nextFollowUpDate ? { nextFollowUpDate: new Date(dto.nextFollowUpDate) } : {}),
      },
    });
  }

  /**
   * Resolve default pipeline or create with default 13 stages
   */
  private async resolveDefaultPipeline(organisationId: string) {
    let pipeline = await this.prisma.salesPipeline.findFirst({
      where: { organisationId, isDefault: true },
      include: { stages: { orderBy: { orderIndex: 'asc' } } },
    });

    if (!pipeline || pipeline.stages.length === 0) {
      pipeline = await this.prisma.salesPipeline.findFirst({
        where: { organisationId },
        include: { stages: { orderBy: { orderIndex: 'asc' } } },
      });
    }

    if (!pipeline) {
      pipeline = await this.prisma.salesPipeline.create({
        data: {
          organisationId,
          name: 'Standard B2B Sales Pipeline',
          code: 'standard_b2b_pipeline',
          isDefault: true,
          isActive: true,
        },
        include: { stages: true },
      });

      for (const st of DEFAULT_DEAL_PIPELINE_STAGES) {
        await this.prisma.pipelineStage.create({
          data: {
            pipelineId: pipeline.id,
            name: st.name,
            code: st.code,
            orderIndex: st.orderIndex,
            winProbability: st.winProbability,
            color: st.color,
            isWon: st.isWon,
            isLost: st.isLost,
          },
        });
      }

      pipeline = await this.prisma.salesPipeline.findUnique({
        where: { id: pipeline.id },
        include: { stages: { orderBy: { orderIndex: 'asc' } } },
      }) as any;
    }

    return pipeline!;
  }
}
