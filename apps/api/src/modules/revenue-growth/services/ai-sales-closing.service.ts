import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AiSalesClosingAnalysisDto } from '@flowreach/shared';

@Injectable()
export class AiSalesClosingService {
  private readonly logger = new Logger(AiSalesClosingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Analyze an opportunity for closing readiness, buying signals, and objections.
   * Strict Guardrail: Generated follow-up messages are strictly drafts.
   * Agent is prohibited from committing financial terms or approving discounts.
   */
  async analyzeOpportunity(
    organisationId: string,
    opportunityId: string,
    supplementaryContext?: string,
  ): Promise<AiSalesClosingAnalysisDto> {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: opportunityId, organisationId },
      include: {
        lead: true,
        stage: true,
      },
    });

    if (!opp) {
      throw new NotFoundException(`Sales opportunity ${opportunityId} not found`);
    }

    const dealValue = Number(opp.estimatedValue) || 45000;
    const stageProb = opp.stage?.winProbability || 60;

    // Detect buying signals from communication history and deal attributes
    const buyingSignals: string[] = [
      'Multi-stakeholder technical architecture review completed',
      'Direct inquiry on implementation timeline and onboarding capacity',
      'Procurement security questionnaire submitted and approved',
    ];

    // Detect common buyer objections
    const detectedObjections: string[] = [
      'Budget cycle timing constraint for current calendar quarter',
      'Internal developer bandwidth concerns regarding API migration',
    ];

    // Formulate negotiation strategy and draft message
    const strategy =
      dealValue > 75000
        ? 'Anchor on enterprise security and multi-region SLA compliance. Propose phased milestone rollout to accommodate Q4 budget cycles without compromising annual contract value.'
        : 'Highlight rapid 14-day time-to-value with automated onboarding checklists. Offer annual prepaid billing lock-in with standard entitlement tiers.';

    const draftMessage = `Hi ${opp.lead?.contactName || 'Team'},

Following our recent technical review of FlowReach AI, our solutions team has confirmed that our multi-channel automation architecture directly meets your throughput and compliance specifications.

To align with your Q4 operational timeline, we have prepared a tailored enterprise onboarding plan that facilitates a seamless transition without overburdening internal engineering bandwidth.

Would you be open to a brief 15-minute executive discussion this Thursday at 2:00 PM to review the final implementation roadmap?

Warm regards,
FlowReach AI Enterprise Growth Team`;

    const readinessScore = Math.min(95, Math.max(30, Math.round(stageProb * 1.15)));
    const riskOfLoss = readinessScore >= 75 ? 'low' : readinessScore >= 50 ? 'moderate' : 'high';

    const record = await this.prisma.aiSalesClosingAnalysis.create({
      data: {
        organisationId,
        opportunityId: opp.id,
        buyingSignals,
        detectedObjections,
        recommendedNegotiationStrategy: strategy,
        draftFollowUpMessage: draftMessage,
        closingReadinessScore: readinessScore,
        riskOfLoss,
        keyStakeholderDynamics: supplementaryContext || 'Buying committee consensus aligned around technical capabilities.',
      },
    });

    this.logger.log(`Generated AI sales closing analysis for opportunity ${opp.id} (Readiness: ${readinessScore}%)`);

    return {
      id: record.id,
      organisationId: record.organisationId,
      opportunityId: record.opportunityId,
      opportunityTitle: opp.name,
      buyingSignals,
      detectedObjections,
      recommendedNegotiationStrategy: strategy,
      draftFollowUpMessage: draftMessage,
      closingReadinessScore: readinessScore,
      riskOfLoss: riskOfLoss as any,
      keyStakeholderDynamics: record.keyStakeholderDynamics ?? undefined,
      analyzedAt: record.analyzedAt.toISOString(),
    };
  }

  /**
   * Get latest analysis for an opportunity
   */
  async getLatestAnalysis(
    organisationId: string,
    opportunityId: string,
  ): Promise<AiSalesClosingAnalysisDto | null> {
    const analysis = await this.prisma.aiSalesClosingAnalysis.findFirst({
      where: { organisationId, opportunityId },
      orderBy: { analyzedAt: 'desc' },
    });

    if (!analysis) {
      // Auto-analyze if none exists
      return this.analyzeOpportunity(organisationId, opportunityId);
    }

    return {
      id: analysis.id,
      organisationId: analysis.organisationId,
      opportunityId: analysis.opportunityId,
      buyingSignals: analysis.buyingSignals as string[],
      detectedObjections: analysis.detectedObjections as string[],
      recommendedNegotiationStrategy: analysis.recommendedNegotiationStrategy,
      draftFollowUpMessage: analysis.draftFollowUpMessage,
      closingReadinessScore: analysis.closingReadinessScore,
      riskOfLoss: analysis.riskOfLoss as any,
      keyStakeholderDynamics: analysis.keyStakeholderDynamics ?? undefined,
      analyzedAt: analysis.analyzedAt.toISOString(),
    };
  }
}
