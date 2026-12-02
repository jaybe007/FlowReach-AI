import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  GenerateAiRecommendationDto,
  ApplyAiRecommendationDto,
} from '../dto/marketing.dto';
import {
  MARKETING_RECOMMENDATION_TYPE,
  MARKETING_RECOMMENDATION_STATUS,
} from '@flowreach/shared';

@Injectable()
export class AiMarketingOptimisationService {
  private readonly logger = new Logger(AiMarketingOptimisationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Analyze campaign performance telemetry and generate explainable AI optimization advice
   */
  async generateOptimizationRecommendations(
    organisationId: string,
    dto: GenerateAiRecommendationDto,
  ) {
    const campaigns = await this.prisma.marketingCampaign.findMany({
      where: {
        organisationId,
        ...(dto.campaignId ? { id: dto.campaignId } : {}),
      },
      include: { campaignChannels: true },
    });

    const recommendationsToCreate: any[] = [];

    for (const campaign of campaigns) {
      const openRate = campaign.deliveredCount > 0
        ? (campaign.openedCount / campaign.deliveredCount) * 100
        : 0;

      // 1. Subject Line Recommendation if open rate is below 20%
      if (campaign.deliveredCount >= 50 && openRate < 20.0) {
        recommendationsToCreate.push({
          organisationId,
          campaignId: campaign.id,
          recommendationType: MARKETING_RECOMMENDATION_TYPE.SUBJECT_LINE_IMPROVEMENT,
          title: `Optimize Subject Line Urgency for "${campaign.name}"`,
          rationale: `Current open rate is ${Math.round(openRate)}% (below the 22% B2B benchmark). Testing benefit-driven questions can improve opens by an estimated 15-28%.`,
          expectedImpact: 'Estimated +15-28% increase in unique open rates',
          confidenceScore: 0.88,
          suggestedAction: {
            suggestedVariants: [
              `[Action Needed] Quick perspective on ${campaign.name}`,
              `How leading teams are navigating ${campaign.name} challenges`,
            ],
            requiresHumanApproval: true,
          },
          status: MARKETING_RECOMMENDATION_STATUS.PENDING,
        });
      }

      // 2. Budget Reallocation if campaign has high ROAS
      const spend = Number(campaign.actualSpend || 0);
      const revenue = Number(campaign.revenueAttributed || 0);
      if (spend > 0 && revenue > spend * 2.5) {
        const roas = Math.round((revenue / spend) * 10) / 10;
        recommendationsToCreate.push({
          organisationId,
          campaignId: campaign.id,
          recommendationType: MARKETING_RECOMMENDATION_TYPE.BUDGET_REALLOCATION,
          title: `Increase Budget Allocation for High-ROAS Campaign "${campaign.name}"`,
          rationale: `Campaign "${campaign.name}" generated ${roas}x ROAS with $${revenue.toLocaleString()} attributed revenue. Recommend proposing a $1,500 budget increase in the next cycle.`,
          expectedImpact: 'Projected additional $3,750 net revenue at current efficiency',
          confidenceScore: 0.93,
          suggestedAction: {
            recommendedBudgetAdjustment: 1500,
            expectedRevenueGainEstimate: 3750,
            requiresHumanApproval: true,
            warning: 'AI cannot execute budget adjustments automatically. An authorized manager must confirm.',
          },
          status: MARKETING_RECOMMENDATION_STATUS.PENDING,
        });
      }
    }

    if (recommendationsToCreate.length === 0) {
      recommendationsToCreate.push({
        organisationId,
        campaignId: null,
        recommendationType: MARKETING_RECOMMENDATION_TYPE.SEND_TIME_OPTIMIZATION,
        title: 'Optimize Mid-Week Dispatch Windows',
        rationale: 'Historical engagement across B2B audiences indicates highest open rates occur Tuesdays and Thursdays between 09:30 and 11:15 local recipient time.',
        expectedImpact: 'Projected +8-12% lift in email opens and WhatsApp interactions',
        confidenceScore: 0.85,
        suggestedAction: {
          recommendedScheduleShift: 'Schedule upcoming campaigns for Tuesday 10:00 AM',
          requiresHumanApproval: true,
        },
        status: MARKETING_RECOMMENDATION_STATUS.PENDING,
      });
    }

    const created: any[] = [];
    for (const rec of recommendationsToCreate) {
      const item = await this.prisma.marketingAiRecommendation.create({
        data: rec,
      });
      created.push(item);
    }

    this.logger.log(`Generated ${created.length} AI marketing recommendations for org ${organisationId}`);
    return created;
  }

  /**
   * Apply or dismiss an AI recommendation with human audit trail
   */
  async applyRecommendation(
    organisationId: string,
    recommendationId: string,
    userId: string,
    dto: ApplyAiRecommendationDto,
  ) {
    const rec = await this.prisma.marketingAiRecommendation.findFirst({
      where: { id: recommendationId, organisationId },
    });

    if (!rec) {
      throw new NotFoundException(`Recommendation ${recommendationId} not found`);
    }

    const newStatus = dto.action === 'apply'
      ? MARKETING_RECOMMENDATION_STATUS.APPLIED
      : MARKETING_RECOMMENDATION_STATUS.DISMISSED;

    return this.prisma.marketingAiRecommendation.update({
      where: { id: recommendationId },
      data: {
        status: newStatus,
        appliedAt: new Date(),
        appliedByUserId: userId,
      },
    });
  }

  /**
   * List recommendations for organisation
   */
  async listRecommendations(organisationId: string, status?: string) {
    return this.prisma.marketingAiRecommendation.findMany({
      where: {
        organisationId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
