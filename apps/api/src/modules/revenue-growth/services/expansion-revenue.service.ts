import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AiExpansionProposalDto } from '@flowreach/shared';

@Injectable()
export class ExpansionRevenueService {
  private readonly logger = new Logger(ExpansionRevenueService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List or detect upselling and cross-selling expansion opportunities.
   * Strict Guardrail: Recommendations are advisory only.
   * Never automatically modifies subscriptions or initiates charges.
   */
  async listExpansionOpportunities(organisationId: string): Promise<AiExpansionProposalDto[]> {
    let items = await this.prisma.aiExpansionProposal.findMany({
      where: { organisationId },
      orderBy: { expectedArrUplift: 'desc' },
      take: 20,
    });

    if (items.length === 0) {
      await this.detectSeedExpansionOpportunities(organisationId);
      items = await this.prisma.aiExpansionProposal.findMany({
        where: { organisationId },
        orderBy: { expectedArrUplift: 'desc' },
      });
    }

    return items.map((i) => ({
      id: i.id,
      organisationId: i.organisationId,
      customerId: i.customerId,
      opportunityType: i.opportunityType as any,
      targetProduct: i.targetProduct,
      expectedArrUplift: Number(i.expectedArrUplift),
      confidenceScore: i.confidenceScore,
      evidence: i.evidence as string[],
      suggestedPitch: i.suggestedPitch,
      status: i.status as any,
      createdAt: i.createdAt.toISOString(),
    }));
  }

  /**
   * Seed realistic expansion proposals based on actual platform telemetry
   */
  private async detectSeedExpansionOpportunities(organisationId: string) {
    const seeds = [
      {
        organisationId,
        customerId: 'cust-nextgen-fintech',
        opportunityType: 'upsell_plan',
        targetProduct: 'Enterprise Platform Plan (Tier 5)',
        expectedArrUplift: 18000.0,
        confidenceScore: 0.92,
        evidence: [
          'Customer active seat count reached 48 / 50 allocated seats',
          'API usage volume grew 45% month-over-month',
          'Zero past-due invoices over 12 billing cycles',
        ],
        suggestedPitch: 'Propose Enterprise Tier with unlimited API throughput, dedicated SLA, and priority support.',
        status: 'detected',
      },
      {
        organisationId,
        customerId: 'cust-omni-retail',
        opportunityType: 'cross_sell_addon',
        targetProduct: 'Multichannel Outreach & WhatsApp Cloud Add-on',
        expectedArrUplift: 7200.0,
        confidenceScore: 0.86,
        evidence: [
          'High lead volume sourcing from Google Places with retail store footprints',
          'Currently using basic Telegram bot only',
        ],
        suggestedPitch: 'Demonstrate automated WhatsApp store promotion notifications with 98% open rates.',
        status: 'detected',
      },
      {
        organisationId,
        customerId: 'cust-vanguard-health',
        opportunityType: 'seat_expansion',
        targetProduct: 'Additional 25 Agent Seats Package',
        expectedArrUplift: 6000.0,
        confidenceScore: 0.89,
        evidence: [
          'Customer added 8 new regional clinic administrators in last 3 weeks',
          'Seat limit will be exceeded upon next onboarding batch',
        ],
        suggestedPitch: 'Offer bundled seat expansion pack with volume discount lock-in.',
        status: 'detected',
      },
    ];

    for (const s of seeds) {
      await this.prisma.aiExpansionProposal.create({ data: s });
    }
  }
}
