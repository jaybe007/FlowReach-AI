import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  HEALTH_SCORE_WEIGHTS,
  HEALTH_THRESHOLDS,
  HealthClassification,
} from '@flowreach/shared';

@Injectable()
export class CustomerHealthService {
  private readonly logger = new Logger(CustomerHealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  classifyScore(score: number): HealthClassification {
    if (score >= HEALTH_THRESHOLDS.EXCELLENT.min) return 'excellent';
    if (score >= HEALTH_THRESHOLDS.HEALTHY.min) return 'healthy';
    if (score >= HEALTH_THRESHOLDS.NEEDS_ATTENTION.min) return 'needs_attention';
    if (score >= HEALTH_THRESHOLDS.AT_RISK.min) return 'at_risk';
    return 'critical';
  }

  async calculateCustomerHealth(organisationId: string, customerId: string) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: customerId, organisationId },
      include: {
        supportTickets: {
          where: {
            createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
        },
        feedbackResponses: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        onboardingRecords: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        renewals: {
          where: {
            renewalStatus: { in: ['upcoming', 'in_negotiation'] },
          },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }

    const reasons: string[] = [];

    // 1. Support Health Score (20% weight)
    let ticketScore = 95;
    const openTickets = customer.supportTickets.filter(
      (t) => t.status !== 'resolved' && t.status !== 'closed',
    );
    const urgentTickets = customer.supportTickets.filter((t) => t.priority === 'urgent');
    const breachedTickets = customer.supportTickets.filter((t) => t.isSlaBreached);

    if (urgentTickets.length > 0) {
      ticketScore -= urgentTickets.length * 20;
      reasons.push(`${urgentTickets.length} urgent priority ticket(s) recorded`);
    }
    if (breachedTickets.length > 0) {
      ticketScore -= breachedTickets.length * 15;
      reasons.push(`${breachedTickets.length} SLA breach(es) detected`);
    }
    if (openTickets.length > 5) {
      ticketScore -= 10;
      reasons.push(`High open ticket volume (${openTickets.length} tickets)`);
    }
    ticketScore = Math.max(10, Math.min(100, ticketScore));

    // 2. Feedback / Sentiment Score (15% weight)
    let sentimentScore = 80;
    if (customer.feedbackResponses.length > 0) {
      const normalized = customer.feedbackResponses.map((r) => (r.score > 5 ? (r.score / 10) * 100 : (r.score / 5) * 100));
      sentimentScore = Math.round(
        normalized.reduce((acc, curr) => acc + curr, 0) / normalized.length,
      );
      if (sentimentScore < 60) {
        reasons.push(`Low customer satisfaction score (${sentimentScore}/100)`);
      }
    } else {
      reasons.push('No recent feedback responses submitted');
    }

    // 3. Onboarding Progress Score (10% weight)
    let onboardingScore = 85;
    const latestOnboarding = customer.onboardingRecords[0];
    if (latestOnboarding) {
      if (latestOnboarding.status === 'completed') {
        onboardingScore = 100;
      } else if (latestOnboarding.status === 'blocked') {
        onboardingScore = 30;
        reasons.push('Onboarding is blocked');
      } else {
        onboardingScore = latestOnboarding.progressPercent;
      }
    }

    // 4. Contract Stability Score (10% weight)
    let contractScore = 90;
    if (customer.contractRenewalDate) {
      const daysUntilRenewal = Math.ceil(
        (new Date(customer.contractRenewalDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
      );
      if (daysUntilRenewal < 30 && daysUntilRenewal > 0) {
        contractScore = 75;
        reasons.push(`Contract renewal due in ${daysUntilRenewal} days`);
      } else if (daysUntilRenewal <= 0) {
        contractScore = 40;
        reasons.push('Contract renewal date is overdue');
      }
    }

    // 5. Usage & Activity Score (25% weight)
    let usageScore = 80;
    if (customer.customerStatus === 'active') {
      usageScore = 90;
    } else if (customer.customerStatus === 'needs_attention') {
      usageScore = 55;
      reasons.push('Account marked as needing attention');
    } else if (customer.customerStatus === 'at_risk') {
      usageScore = 35;
      reasons.push('Account flagged as at-risk');
    }

    // 6. Communication Cadence Score (20% weight)
    const communicationScore = customer.customerStatus === 'active' ? 85 : 65;

    // Weighted Overall Score
    const weightedScore = Math.round(
      usageScore * HEALTH_SCORE_WEIGHTS.USAGE_ACTIVITY +
        communicationScore * HEALTH_SCORE_WEIGHTS.COMMUNICATION_CADENCE +
        ticketScore * HEALTH_SCORE_WEIGHTS.SUPPORT_HEALTH +
        sentimentScore * HEALTH_SCORE_WEIGHTS.SENTIMENT_FEEDBACK +
        onboardingScore * HEALTH_SCORE_WEIGHTS.ONBOARDING_PROGRESS +
        contractScore * HEALTH_SCORE_WEIGHTS.CONTRACT_STABILITY,
    );

    const finalScore = Math.max(0, Math.min(100, weightedScore));
    const classification = this.classifyScore(finalScore);

    // Record health snapshot
    const historyEntry = await this.prisma.customerHealthHistory.create({
      data: {
        customerId,
        healthScore: finalScore,
        healthClassification: classification,
        factors: {
          usageScore,
          communicationScore,
          ticketScore,
          sentimentScore,
          onboardingScore,
          contractScore,
        },
        reason: reasons.join('; ') || 'Standard regular health assessment',
      },
    });

    // Update customer account
    await this.prisma.customerAccount.update({
      where: { id: customerId },
      data: {
        healthScore: finalScore,
        healthClassification: classification,
      },
    });

    this.logger.log(`Customer ${customer.customerNumber} health evaluated: ${finalScore} (${classification})`);

    return {
      customerId,
      healthScore: finalScore,
      healthClassification: classification,
      factors: {
        usageScore,
        communicationScore,
        ticketScore,
        sentimentScore,
        onboardingScore,
        contractScore,
      },
      reasons,
      historyId: historyEntry.id,
    };
  }

  async recalculateAllHealth(organisationId: string) {
    const customers = await this.prisma.customerAccount.findMany({
      where: { organisationId, customerStatus: { not: 'churned' } },
      select: { id: true },
    });

    const results = [];
    for (const customer of customers) {
      try {
        const res = await this.calculateCustomerHealth(organisationId, customer.id);
        results.push(res);
      } catch (err: any) {
        this.logger.error(`Error calculating health for customer ${customer.id}: ${err.message}`);
      }
    }

    return {
      processedCount: results.length,
      totalCount: customers.length,
      customers: results,
    };
  }
}
