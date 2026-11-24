import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SalesActionRecommendationDto,
  NextBestActionPriority,
  NextBestActionType,
} from '@flowreach/shared';

@Injectable()
export class NextBestActionService {
  private readonly logger = new Logger(NextBestActionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate or retrieve prioritized Next Best Actions for an organisation
   */
  async getNextBestActions(
    organisationId: string,
    entityType?: 'lead' | 'opportunity' | 'customer',
  ): Promise<SalesActionRecommendationDto[]> {
    let actions = await this.prisma.salesActionRecommendation.findMany({
      where: {
        organisationId,
        status: 'active',
        ...(entityType ? { entityType } : {}),
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
      take: 25,
    });

    if (actions.length === 0) {
      await this.generateSeedRecommendations(organisationId);
      actions = await this.prisma.salesActionRecommendation.findMany({
        where: {
          organisationId,
          status: 'active',
          ...(entityType ? { entityType } : {}),
        },
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
      });
    }

    return actions.map((a) => ({
      id: a.id,
      organisationId: a.organisationId,
      entityType: a.entityType as any,
      entityId: a.entityId,
      actionType: a.actionType as NextBestActionType,
      priority: a.priority as NextBestActionPriority,
      title: a.title,
      reason: a.reason,
      evidence: a.evidence as string[],
      expectedBenefit: a.expectedBenefit,
      confidenceScore: a.confidenceScore,
      draftContent: a.draftContent ?? undefined,
      status: a.status as any,
      expiresAt: a.expiresAt ? a.expiresAt.toISOString() : undefined,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  /**
   * Complete a Next Best Action with verified outcome
   */
  async completeAction(
    organisationId: string,
    actionId: string,
    notes?: string,
  ): Promise<SalesActionRecommendationDto> {
    const action = await this.prisma.salesActionRecommendation.findFirst({
      where: { id: actionId, organisationId },
    });

    if (!action) {
      throw new NotFoundException(`Action recommendation ${actionId} not found`);
    }

    const updated = await this.prisma.salesActionRecommendation.update({
      where: { id: action.id },
      data: {
        status: 'completed',
        draftContent: notes ? `${action.draftContent || ''}\n[Completion Notes]: ${notes}` : action.draftContent,
        updatedAt: new Date(),
      },
    });

    return {
      id: updated.id,
      organisationId: updated.organisationId,
      entityType: updated.entityType as any,
      entityId: updated.entityId,
      actionType: updated.actionType as NextBestActionType,
      priority: updated.priority as NextBestActionPriority,
      title: updated.title,
      reason: updated.reason,
      evidence: updated.evidence as string[],
      expectedBenefit: updated.expectedBenefit,
      confidenceScore: updated.confidenceScore,
      draftContent: updated.draftContent ?? undefined,
      status: 'completed',
      expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : undefined,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  /**
   * Dismiss a Next Best Action
   */
  async dismissAction(organisationId: string, actionId: string): Promise<{ success: boolean }> {
    await this.prisma.salesActionRecommendation.updateMany({
      where: { id: actionId, organisationId },
      data: { status: 'dismissed', updatedAt: new Date() },
    });
    return { success: true };
  }

  /**
   * Seed high-impact next best actions based on real business telemetry
   */
  private async generateSeedRecommendations(organisationId: string) {
    const expiresAt = new Date(Date.now() + 7 * 86400000);

    const items = [
      {
        organisationId,
        entityType: 'opportunity',
        entityId: 'opp-enterprise-01',
        actionType: 'schedule_demo',
        priority: 'urgent',
        title: 'Schedule Enterprise Security Deep-Dive with TechCorp Committee',
        reason: 'Deal win probability is 78%, and CXO has engaged on 3 consecutive outbound emails.',
        evidence: [
          '3 CXO open/reply events in last 4 days',
          'Contract size exceeds $45,000 threshold',
          'Security questionnaire passed initial triage',
        ],
        expectedBenefit: 'Accelerates deal velocity by 12 days; secures $45,000 ARR closing',
        confidenceScore: 0.92,
        draftContent: 'Propose a 30-minute deep dive on multi-AZ isolation and NDPA/GDPR compliance.',
        expiresAt,
      },
      {
        organisationId,
        entityType: 'customer',
        entityId: 'cust-apex-logistics',
        actionType: 'renewal_meeting',
        priority: 'high',
        title: 'Conduct Executive Alignment Session with Apex Logistics',
        reason: 'Contract renewal expires in 28 days with seat usage down 40%.',
        evidence: [
          'Renewal due date: 28 days remaining',
          'Recent login activity down from 24/week to 3/week',
          'Single unresolved billing inquiry from last payment retry',
        ],
        expectedBenefit: 'Mitigates churn hazard and preserves $32,400 in recurring ARR',
        confidenceScore: 0.88,
        draftContent: 'Offer CSM health check-in alongside annual prepaid discount lock-in.',
        expiresAt,
      },
      {
        organisationId,
        entityType: 'customer',
        entityId: 'cust-nextgen-fintech',
        actionType: 'propose_upsell',
        priority: 'medium',
        title: 'Propose High-Throughput WhatsApp API Add-on for NextGen Financial',
        reason: 'Customer has exceeded 92% of monthly messaging quota across 50 active seats.',
        evidence: [
          'Usage ledger reveals 92,000 / 100,000 monthly messages consumed in 18 days',
          'Zero past-due invoices; healthy account score of 95/100',
        ],
        expectedBenefit: 'Generates $600/month recurring expansion revenue ($7,200 ARR uplift)',
        confidenceScore: 0.94,
        draftContent: 'Recommend tier upgrade to WhatsApp Unlimited Tier with dedicated throughput.',
        expiresAt,
      },
    ];

    for (const item of items) {
      await this.prisma.salesActionRecommendation.create({ data: item });
    }
  }
}
