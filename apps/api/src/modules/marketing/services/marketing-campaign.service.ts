import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateMarketingCampaignDto,
  UpdateMarketingCampaignDto,
  FilterMarketingCampaignsDto,
  ScheduleCampaignDto,
  DuplicateCampaignDto,
} from '../dto/marketing.dto';
import {
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_APPROVAL_STATUS,
  MarketingCampaignStatus,
  MarketingChannel,
} from '@flowreach/shared';

@Injectable()
export class MarketingCampaignService {
  private readonly logger = new Logger(MarketingCampaignService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new marketing campaign with associated channel records and audit log
   */
  async createCampaign(
    organisationId: string,
    ownerUserId: string,
    dto: CreateMarketingCampaignDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({
        where: {
          id: ownerUserId,
          memberships: { some: { organisationId } },
        },
      });
      if (!user) {
        throw new ForbiddenException('User is not authorized in this organisation');
      }

      const requiresApproval = dto.requiresApproval ?? false;
      const initialStatus = MARKETING_CAMPAIGN_STATUS.DRAFT;
      const initialApprovalStatus = requiresApproval
        ? MARKETING_APPROVAL_STATUS.PENDING
        : MARKETING_APPROVAL_STATUS.NOT_REQUIRED;

      const campaign = await tx.marketingCampaign.create({
        data: {
          organisationId,
          ownerUserId,
          name: dto.name,
          description: dto.description || null,
          objective: dto.objective,
          category: dto.category || 'promotional',
          status: initialStatus,
          targetAudienceId: dto.targetAudienceId || null,
          channels: dto.channels as any,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          endDate: dto.endDate ? new Date(dto.endDate) : null,
          scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
          timezone: dto.timezone || 'UTC',
          budget: dto.budget !== undefined && dto.budget !== null ? dto.budget : null,
          currency: dto.currency || 'USD',
          requiresApproval,
          approvalStatus: initialApprovalStatus,
          trackingConfig: dto.trackingConfig || { utm_source: 'flowreach', utm_medium: 'campaign' },
        },
      });

      // Create channel configuration rows
      if (dto.channels && dto.channels.length > 0) {
        for (const ch of dto.channels) {
          await tx.marketingCampaignChannel.create({
            data: {
              campaignId: campaign.id,
              channel: ch,
              status: 'pending',
              scheduleOffsetMinutes: 0,
              dailyRateLimit: 500,
              channelConfig: {},
            },
          });
        }
      }

      // Record audit event
      await tx.marketingCampaignEvent.create({
        data: {
          campaignId: campaign.id,
          actorUserId: ownerUserId,
          actorType: 'user',
          eventType: 'CREATED',
          eventDetails: {
            objective: dto.objective,
            channels: dto.channels,
            name: dto.name,
          },
        },
      });

      this.logger.log(`Created campaign ${campaign.id} for organisation ${organisationId}`);
      return campaign;
    });
  }

  /**
   * Update campaign details with state validation
   */
  async updateCampaign(
    organisationId: string,
    campaignId: string,
    dto: UpdateMarketingCampaignDto,
  ) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (
      campaign.status === MARKETING_CAMPAIGN_STATUS.COMPLETED ||
      campaign.status === MARKETING_CAMPAIGN_STATUS.CANCELLED
    ) {
      throw new BadRequestException(
        `Cannot update a campaign in "${campaign.status}" status`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.marketingCampaign.update({
        where: { id: campaignId },
        data: {
          ...(dto.name ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.objective ? { objective: dto.objective } : {}),
          ...(dto.category ? { category: dto.category } : {}),
          ...(dto.targetAudienceId !== undefined ? { targetAudienceId: dto.targetAudienceId } : {}),
          ...(dto.channels ? { channels: dto.channels as any } : {}),
          ...(dto.startDate !== undefined ? { startDate: dto.startDate ? new Date(dto.startDate) : null } : {}),
          ...(dto.endDate !== undefined ? { endDate: dto.endDate ? new Date(dto.endDate) : null } : {}),
          ...(dto.scheduledAt !== undefined ? { scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null } : {}),
          ...(dto.timezone ? { timezone: dto.timezone } : {}),
          ...(dto.budget !== undefined ? { budget: dto.budget } : {}),
          ...(dto.currency ? { currency: dto.currency } : {}),
          ...(dto.requiresApproval !== undefined ? { requiresApproval: dto.requiresApproval } : {}),
          ...(dto.trackingConfig ? { trackingConfig: dto.trackingConfig } : {}),
        },
      });

      if (dto.channels && dto.channels.length > 0) {
        const existingChannels = await tx.marketingCampaignChannel.findMany({
          where: { campaignId },
        });
        const existingSet = new Set(existingChannels.map((c) => c.channel));

        for (const ch of dto.channels) {
          if (!existingSet.has(ch)) {
            await tx.marketingCampaignChannel.create({
              data: {
                campaignId,
                channel: ch,
                status: 'pending',
                channelConfig: {},
              },
            });
          }
        }
      }

      await tx.marketingCampaignEvent.create({
        data: {
          campaignId,
          actorType: 'user',
          eventType: 'CAMPAIGN_UPDATED',
          eventDetails: { changes: Object.keys(dto) },
        },
      });

      return updated;
    });
  }

  /**
   * Duplicate a campaign without carrying over stale recipients (enforcing fresh consent)
   */
  async duplicateCampaign(
    organisationId: string,
    ownerUserId: string,
    campaignId: string,
    dto: DuplicateCampaignDto,
  ) {
    const source = await this.getCampaign(organisationId, campaignId);
    const clonedName = dto.newName || `${source.name} (Copy)`;

    return this.prisma.$transaction(async (tx) => {
      const cloned = await tx.marketingCampaign.create({
        data: {
          organisationId,
          ownerUserId,
          name: clonedName,
          description: source.description,
          objective: source.objective,
          category: source.category,
          status: MARKETING_CAMPAIGN_STATUS.DRAFT,
          targetAudienceId: source.targetAudienceId,
          channels: source.channels as any,
          timezone: source.timezone,
          budget: source.budget,
          currency: source.currency,
          requiresApproval: source.requiresApproval,
          approvalStatus: source.requiresApproval
            ? MARKETING_APPROVAL_STATUS.PENDING
            : MARKETING_APPROVAL_STATUS.NOT_REQUIRED,
          trackingConfig: (source.trackingConfig as any) || {},
          clonedFromId: source.id,
          totalRecipientsCount: 0,
          sentCount: 0,
          deliveredCount: 0,
          openedCount: 0,
          clickedCount: 0,
          convertedCount: 0,
          revenueAttributed: 0,
          actualSpend: 0,
        },
      });

      if (dto.includeChannelConfigs !== false && source.campaignChannels?.length) {
        for (const ch of source.campaignChannels) {
          await tx.marketingCampaignChannel.create({
            data: {
              campaignId: cloned.id,
              channel: ch.channel,
              templateId: ch.templateId,
              channelAccountId: ch.channelAccountId,
              senderIdentifier: ch.senderIdentifier,
              scheduleOffsetMinutes: ch.scheduleOffsetMinutes,
              dailyRateLimit: ch.dailyRateLimit,
              channelConfig: (ch.channelConfig as any) || {},
              status: 'pending',
            },
          });
        }
      }

      await tx.marketingCampaignEvent.create({
        data: {
          campaignId: cloned.id,
          actorUserId: ownerUserId,
          actorType: 'user',
          eventType: 'DUPLICATED',
          eventDetails: { sourceCampaignId: source.id, sourceName: source.name },
        },
      });

      this.logger.log(`Campaign ${campaignId} duplicated as ${cloned.id}`);
      return cloned;
    });
  }

  /**
   * Retrieve single campaign by ID with tenant isolation
   */
  async getCampaign(organisationId: string, campaignId: string) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: campaignId, organisationId },
      include: {
        campaignChannels: true,
        approvals: { orderBy: { requestedAt: 'desc' }, take: 5 },
        experiments: { include: { variants: true } },
        events: { orderBy: { timestamp: 'desc' }, take: 10 },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found in this organisation`);
    }

    return campaign;
  }

  /**
   * List campaigns with multi-criteria filtering and pagination
   */
  async listCampaigns(organisationId: string, filter: FilterMarketingCampaignsDto) {
    const page = Math.max(1, filter.page || 1);
    const limit = Math.min(100, Math.max(1, filter.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    if (filter.status) {
      where.status = filter.status;
    }
    if (filter.objective) {
      where.objective = filter.objective;
    }
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.marketingCampaign.count({ where }),
      this.prisma.marketingCampaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          campaignChannels: true,
          _count: {
            select: {
              recipients: true,
              approvals: true,
              experiments: true,
            },
          },
        },
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Schedule campaign for future execution
   */
  async scheduleCampaign(
    organisationId: string,
    campaignId: string,
    dto: ScheduleCampaignDto,
  ) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (campaign.requiresApproval && campaign.approvalStatus !== MARKETING_APPROVAL_STATUS.APPROVED) {
      throw new BadRequestException(
        `Campaign requires approval before scheduling. Current approval status: "${campaign.approvalStatus}"`,
      );
    }

    const scheduleDate = new Date(dto.scheduledAt);
    if (scheduleDate.getTime() <= Date.now()) {
      throw new BadRequestException('Scheduled date must be in the future');
    }

    const updated = await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: {
        status: MARKETING_CAMPAIGN_STATUS.SCHEDULED,
        scheduledAt: scheduleDate,
        ...(dto.timezone ? { timezone: dto.timezone } : {}),
      },
    });

    await this.prisma.marketingCampaignEvent.create({
      data: {
        campaignId,
        actorType: 'user',
        eventType: 'SCHEDULED',
        eventDetails: { scheduledAt: scheduleDate.toISOString() },
      },
    });

    return updated;
  }

  /**
   * Pause a currently running campaign
   */
  async pauseCampaign(organisationId: string, campaignId: string) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (campaign.status !== MARKETING_CAMPAIGN_STATUS.RUNNING) {
      throw new BadRequestException(`Cannot pause a campaign that is in "${campaign.status}" status`);
    }

    const updated = await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: { status: MARKETING_CAMPAIGN_STATUS.PAUSED },
    });

    await this.prisma.marketingCampaignEvent.create({
      data: {
        campaignId,
        actorType: 'user',
        eventType: 'PAUSED',
        eventDetails: { description: 'Campaign paused by user' },
      },
    });

    return updated;
  }

  /**
   * Resume a paused campaign
   */
  async resumeCampaign(organisationId: string, campaignId: string) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (campaign.status !== MARKETING_CAMPAIGN_STATUS.PAUSED) {
      throw new BadRequestException(`Cannot resume a campaign that is in "${campaign.status}" status`);
    }

    const updated = await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: { status: MARKETING_CAMPAIGN_STATUS.RUNNING },
    });

    await this.prisma.marketingCampaignEvent.create({
      data: {
        campaignId,
        actorType: 'user',
        eventType: 'RESUMED',
        eventDetails: { description: 'Campaign execution resumed' },
      },
    });

    return updated;
  }

  /**
   * Cancel campaign and stop any pending delivery
   */
  async cancelCampaign(organisationId: string, campaignId: string, reason?: string) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (campaign.status === MARKETING_CAMPAIGN_STATUS.COMPLETED) {
      throw new BadRequestException('Cannot cancel an already completed campaign');
    }

    const updated = await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: { status: MARKETING_CAMPAIGN_STATUS.CANCELLED },
    });

    await this.prisma.marketingCampaignEvent.create({
      data: {
        campaignId,
        actorType: 'user',
        eventType: 'CANCELLED',
        eventDetails: { reason: reason || 'User cancelled' },
      },
    });

    return updated;
  }

  /**
   * Get campaign performance funnel metrics
   */
  async getCampaignAnalytics(organisationId: string, campaignId: string) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    const actualSpend = Number(campaign.actualSpend);
    const revenueAttributed = Number(campaign.revenueAttributed);

    const openRate = campaign.deliveredCount > 0
      ? (campaign.openedCount / campaign.deliveredCount) * 100
      : 0;

    const clickRate = campaign.openedCount > 0
      ? (campaign.clickedCount / campaign.openedCount) * 100
      : 0;

    const conversionRate = campaign.deliveredCount > 0
      ? (campaign.convertedCount / campaign.deliveredCount) * 100
      : 0;

    const romi = actualSpend > 0
      ? ((revenueAttributed - actualSpend) / actualSpend) * 100
      : 0;

    return {
      campaignId: campaign.id,
      name: campaign.name,
      status: campaign.status,
      totalRecipients: campaign.totalRecipientsCount,
      sentCount: campaign.sentCount,
      deliveredCount: campaign.deliveredCount,
      openedCount: campaign.openedCount,
      clickedCount: campaign.clickedCount,
      convertedCount: campaign.convertedCount,
      deliveryRatePercent: campaign.sentCount > 0 ? (campaign.deliveredCount / campaign.sentCount) * 100 : 0,
      openRatePercent: Math.round(openRate * 100) / 100,
      clickRatePercent: Math.round(clickRate * 100) / 100,
      conversionRatePercent: Math.round(conversionRate * 100) / 100,
      budget: campaign.budget ? Number(campaign.budget) : null,
      actualSpend,
      revenueAttributed,
      romiPercent: Math.round(romi * 100) / 100,
      currency: campaign.currency,
    };
  }

  /**
   * Delete campaign with tenant isolation enforcement
   */
  async deleteCampaign(organisationId: string, campaignId: string) {
    const campaign = await this.getCampaign(organisationId, campaignId);

    if (campaign.status === MARKETING_CAMPAIGN_STATUS.RUNNING) {
      throw new BadRequestException(
        'Cannot delete an active running campaign. Please pause or cancel it first.',
      );
    }

    return this.prisma.marketingCampaign.delete({
      where: { id: campaignId },
    });
  }
}
