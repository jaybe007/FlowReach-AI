import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordAttributionEventDto } from '../dto/marketing.dto';
import {
  MARKETING_ATTRIBUTION_MODEL,
  MarketingAttributionModel,
} from '@flowreach/shared';

@Injectable()
export class MarketingAttributionService {
  private readonly logger = new Logger(MarketingAttributionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Record a marketing touchpoint event linked to a lead or customer
   */
  async recordTouchpoint(
    organisationId: string,
    dto: RecordAttributionEventDto,
  ) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: dto.campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${dto.campaignId} not found`);
    }

    const attributionModel = MARKETING_ATTRIBUTION_MODEL.LINEAR;
    const attributedRevenue = dto.attributedRevenue ?? 0;

    const event = await this.prisma.marketingAttributionEvent.create({
      data: {
        organisationId,
        campaignId: dto.campaignId,
        leadId: dto.leadId || null,
        customerId: dto.customerId || null,
        opportunityId: dto.opportunityId || null,
        touchpointType: dto.touchpointType,
        channel: dto.channel,
        attributionModel,
        attributedRevenue,
        attributedWeight: 1.0,
      },
    });

    if (attributedRevenue > 0) {
      await this.prisma.marketingCampaign.update({
        where: { id: dto.campaignId },
        data: {
          revenueAttributed: { increment: attributedRevenue },
          convertedCount: { increment: 1 },
        },
      });
    }

    this.logger.log(`Recorded attribution touchpoint ${event.id} for campaign ${dto.campaignId}`);
    return event;
  }

  /**
   * Compute multi-touch attribution distribution across touchpoints for an opportunity
   */
  async calculateOpportunityAttribution(
    organisationId: string,
    opportunityId: string,
    model: MarketingAttributionModel = MARKETING_ATTRIBUTION_MODEL.LINEAR,
  ) {
    const touchpoints = await this.prisma.marketingAttributionEvent.findMany({
      where: { organisationId, opportunityId },
      include: { campaign: { select: { id: true, name: true, channels: true } } },
      orderBy: { touchpointTimestamp: 'asc' },
    });

    if (touchpoints.length === 0) {
      return {
        opportunityId,
        model,
        totalTouchpoints: 0,
        totalRevenue: 0,
        campaignAllocations: [],
      };
    }

    const opp = await (this.prisma.salesOpportunity.findFirst
      ? this.prisma.salesOpportunity.findFirst({
          where: { id: opportunityId, organisationId },
        })
      : this.prisma.salesOpportunity.findUnique({
          where: { id: opportunityId },
        }));
    const totalDealValue = Number(opp?.estimatedValue || 0);

    const n = touchpoints.length;
    const allocations: Array<{
      touchpointId: string;
      campaignId: string;
      campaignName: string;
      channel: string;
      weight: number;
      allocatedRevenue: number;
    }> = [];

    touchpoints.forEach((tp, idx) => {
      let weight = 0;

      if (model === MARKETING_ATTRIBUTION_MODEL.FIRST_TOUCH) {
        weight = idx === 0 ? 1.0 : 0;
      } else if (model === MARKETING_ATTRIBUTION_MODEL.LAST_TOUCH) {
        weight = idx === n - 1 ? 1.0 : 0;
      } else if (model === MARKETING_ATTRIBUTION_MODEL.LINEAR) {
        weight = 1.0 / n;
      } else if (model === MARKETING_ATTRIBUTION_MODEL.POSITION_BASED) {
        if (n === 1) {
          weight = 1.0;
        } else if (n === 2) {
          weight = 0.5;
        } else {
          if (idx === 0 || idx === n - 1) {
            weight = 0.4;
          } else {
            weight = 0.2 / (n - 2);
          }
        }
      } else {
        weight = 1.0 / n;
      }

      allocations.push({
        touchpointId: tp.id,
        campaignId: tp.campaignId,
        campaignName: tp.campaign.name,
        channel: tp.channel,
        weight: Math.round(weight * 1000) / 1000,
        allocatedRevenue: Math.round(totalDealValue * weight * 100) / 100,
      });
    });

    return {
      opportunityId,
      model,
      totalTouchpoints: n,
      totalDealValue,
      allocations,
    };
  }

  /**
   * Get tenant-level marketing attribution summary and ROMI
   */
  async getAttributionSummary(organisationId: string) {
    const campaigns = await this.prisma.marketingCampaign.findMany({
      where: { organisationId },
      select: {
        id: true,
        name: true,
        objective: true,
        budget: true,
        actualSpend: true,
        revenueAttributed: true,
        convertedCount: true,
      },
      orderBy: { revenueAttributed: 'desc' },
      take: 20,
    });

    const totalSpend = campaigns.reduce((sum, c) => sum + Number(c.actualSpend || 0), 0);
    const totalAttributedRevenue = campaigns.reduce((sum, c) => sum + Number(c.revenueAttributed || 0), 0);

    const romiPercent = totalSpend > 0
      ? ((totalAttributedRevenue - totalSpend) / totalSpend) * 100
      : 0;

    const roasMultiple = totalSpend > 0
      ? totalAttributedRevenue / totalSpend
      : 0;

    return {
      totalSpend,
      totalAttributedRevenue,
      romiPercent: Math.round(romiPercent * 100) / 100,
      roasMultiple: Math.round(roasMultiple * 100) / 100,
      topPerformingCampaigns: campaigns.map((c) => ({
        ...c,
        budget: c.budget ? Number(c.budget) : null,
        actualSpend: Number(c.actualSpend),
        revenueAttributed: Number(c.revenueAttributed),
      })),
    };
  }
}
