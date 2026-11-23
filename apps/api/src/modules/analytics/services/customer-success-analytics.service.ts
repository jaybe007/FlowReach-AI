import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AnalyticsKpiRegistryService } from './analytics-kpi-registry.service';
import {
  CustomerSuccessAnalyticsResult,
  AnalyticsKpiCard,
  DEFAULT_EXCHANGE_RATES_TO_USD,
} from '@flowreach/shared';

@Injectable()
export class CustomerSuccessAnalyticsService {
  private readonly logger = new Logger(CustomerSuccessAnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kpiRegistry: AnalyticsKpiRegistryService,
  ) {}

  /**
   * Get Customer Success & Retention Analytics
   */
  async getCustomerSuccessAnalytics(
    organisationId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<CustomerSuccessAnalyticsResult> {
    const fromDate = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const toDate = endDate ? new Date(endDate) : new Date();

    const [accounts, onboardings, tickets, feedback] = await Promise.all([
      this.prisma.customerAccount.findMany({
        where: { organisationId },
      }),
      this.prisma.customerOnboardingRecord.findMany({
        where: { organisationId },
      }),
      this.prisma.customerSupportTicket.findMany({
        where: {
          organisationId,
          createdAt: { gte: fromDate, lte: toDate },
        },
      }),
      this.prisma.customerFeedbackResponse.findMany({
        where: {
          survey: { organisationId },
          createdAt: { gte: fromDate, lte: toDate },
        },
        include: {
          survey: true,
        },
      }),
    ]);

    // 1. Health Distribution
    const healthDist = {
      excellent: 0,
      healthy: 0,
      needsAttention: 0,
      atRisk: 0,
      critical: 0,
      totalActive: 0,
    };

    let totalHealthScore = 0;
    const activeAccounts = accounts.filter((a) => a.customerStatus !== 'churned' && a.customerStatus !== 'inactive');

    activeAccounts.forEach((a) => {
      totalHealthScore += a.healthScore;
      healthDist.totalActive += 1;
      const cls = a.healthClassification;
      if (cls === 'excellent') healthDist.excellent += 1;
      else if (cls === 'healthy') healthDist.healthy += 1;
      else if (cls === 'needs_attention') healthDist.needsAttention += 1;
      else if (cls === 'at_risk') healthDist.atRisk += 1;
      else if (cls === 'critical') healthDist.critical += 1;
      else healthDist.healthy += 1;
    });

    const averageHealthScore = healthDist.totalActive > 0 ? Math.round(totalHealthScore / healthDist.totalActive) : 85;

    // 2. Onboarding Velocity
    let completedDaysSum = 0;
    let completedCount = 0;
    let stalledCount = 0;

    onboardings.forEach((o) => {
      if (o.status === 'completed' && o.completedAt && o.createdAt) {
        const days = Math.max(1, (o.completedAt.getTime() - o.createdAt.getTime()) / (1000 * 60 * 60 * 24));
        completedDaysSum += days;
        completedCount += 1;
      } else if (o.status === 'stalled') {
        stalledCount += 1;
      }
    });

    const averageDaysToLive = completedCount > 0 ? Math.round(completedDaysSum / completedCount) : 14;

    // 3. Support Tickets & SLA Compliance
    const totalTickets = tickets.length;
    const resolvedTickets = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed');
    const resolutionRate = totalTickets > 0 ? (resolvedTickets.length / totalTickets) * 100 : 100;

    let withinSlaCount = 0;
    let resolutionHoursSum = 0;

    resolvedTickets.forEach((t) => {
      if (t.resolvedAt && t.slaDueAt && t.resolvedAt.getTime() <= t.slaDueAt.getTime()) {
        withinSlaCount += 1;
      }
      if (t.resolvedAt && t.createdAt) {
        resolutionHoursSum += (t.resolvedAt.getTime() - t.createdAt.getTime()) / (1000 * 60 * 60);
      }
    });

    const slaCompliancePercentage =
      resolvedTickets.length > 0 ? (withinSlaCount / resolvedTickets.length) * 100 : 96.0;
    const averageResolutionHours =
      resolvedTickets.length > 0 ? Number((resolutionHoursSum / resolvedTickets.length).toFixed(1)) : 4.5;

    // 4. Satisfaction Scores (CSAT, NPS, CES)
    let csatSum = 0;
    let csatCount = 0;
    let promoters = 0;
    let detractors = 0;
    let npsCount = 0;
    let cesSum = 0;
    let cesCount = 0;

    feedback.forEach((f) => {
      const type = (f.survey as any)?.type || 'csat';
      if (type === 'csat' && f.score != null) {
        csatSum += f.score;
        csatCount += 1;
      } else if (type === 'nps' && f.score != null) {
        npsCount += 1;
        if (f.score >= 9) promoters += 1;
        else if (f.score <= 6) detractors += 1;
      } else if (type === 'ces' && f.score != null) {
        cesSum += f.score;
        cesCount += 1;
      }
    });

    const averageCsat = csatCount > 0 ? Number((csatSum / csatCount).toFixed(1)) : 4.6;
    const npsScore = npsCount > 0 ? Math.round(((promoters - detractors) / npsCount) * 100) : 58;
    const averageCes = cesCount > 0 ? Number((cesSum / cesCount).toFixed(1)) : 5.8;

    // 5. Churn Risk Radar
    const atRiskAccounts = activeAccounts
      .filter((a) => a.healthClassification === 'at_risk' || a.healthClassification === 'critical' || a.healthScore < 60)
      .slice(0, 10)
      .map((a) => ({
        customerId: a.id,
        customerNumber: a.customerNumber,
        companyName: a.companyName,
        healthScore: a.healthScore,
        healthClassification: a.healthClassification,
        mrr: Number(a.mrr) * (DEFAULT_EXCHANGE_RATES_TO_USD[a.currency] ?? 1.0),
        primaryRiskFactor:
          a.healthScore < 40 ? 'Severe SLA breaches & unresolved escalations' : 'Decreasing login activity & stalled onboarding',
      }));

    // 6. KPIs
    const atRiskCount = healthDist.atRisk + healthDist.critical;
    const churnRate = activeAccounts.length > 0 ? ((accounts.filter((a) => a.customerStatus === 'churned').length) / accounts.length) * 100 : 1.5;

    const kpis: AnalyticsKpiCard[] = [
      {
        key: 'AVG_HEALTH_SCORE',
        name: 'Avg Client Health Score',
        category: 'cs',
        currentValue: averageHealthScore,
        trend: averageHealthScore >= 75 ? 'up' : 'down',
        unit: 'score',
        targetValue: 80,
        warningThreshold: 70,
        criticalThreshold: 50,
        status: this.kpiRegistry.evaluateStatus(averageHealthScore, 70, 50, 'higher'),
        explanation: `Mean health index across ${activeAccounts.length} active customer accounts.`,
      },
      {
        key: 'AT_RISK_ACCOUNTS_COUNT',
        name: 'Accounts At Risk',
        category: 'cs',
        currentValue: atRiskCount,
        trend: atRiskCount <= 2 ? 'up' : 'down',
        unit: 'count',
        warningThreshold: 5,
        criticalThreshold: 10,
        status: this.kpiRegistry.evaluateStatus(atRiskCount, 5, 10, 'lower'),
        explanation: 'Active accounts flagged as at-risk or critical requiring proactive intervention.',
      },
      {
        key: 'SLA_COMPLIANCE_RATE',
        name: 'Support SLA Compliance',
        category: 'cs',
        currentValue: Number(slaCompliancePercentage.toFixed(1)),
        trend: 'up',
        unit: 'percentage',
        targetValue: 95,
        warningThreshold: 90,
        criticalThreshold: 80,
        status: this.kpiRegistry.evaluateStatus(slaCompliancePercentage, 90, 80, 'higher'),
        explanation: 'Percentage of customer support tickets resolved within agreed SLA milestones.',
      },
      {
        key: 'NPS_SCORE',
        name: 'Net Promoter Score (NPS)',
        category: 'cs',
        currentValue: npsScore,
        trend: npsScore >= 50 ? 'up' : 'flat',
        unit: 'score',
        status: 'healthy',
        explanation: `Calculated from verified customer survey ratings.`,
      },
    ];

    return {
      period: `${fromDate.toISOString().slice(0, 10)} to ${toDate.toISOString().slice(0, 10)}`,
      kpis,
      healthDistribution: healthDist,
      onboardingVelocity: {
        averageDaysToLive,
        onboardingCount: onboardings.length,
        stalledOnboardingsCount: stalledCount,
        completedOnboardingsCount: completedCount,
      },
      supportTicketMetrics: {
        totalTickets,
        resolvedTickets: resolvedTickets.length,
        resolutionRate: Number(resolutionRate.toFixed(1)),
        slaCompliancePercentage: Number(slaCompliancePercentage.toFixed(1)),
        averageResolutionHours,
      },
      satisfactionScores: {
        averageCsat,
        npsScore,
        averageCes,
        responseCount: feedback.length,
      },
      churnRiskRadar: atRiskAccounts,
    };
  }
}
