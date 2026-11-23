import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CustomerSuccessAnalyticsService {
  private readonly logger = new Logger(CustomerSuccessAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getExecutiveScorecard(organisationId: string) {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const [
      customers,
      tickets,
      feedbackResponses,
      renewals30d,
      renewals90d,
      expansionOpportunities,
    ] = await Promise.all([
      this.prisma.customerAccount.findMany({
        where: { organisationId },
        select: {
          id: true,
          customerStatus: true,
          healthScore: true,
          healthClassification: true,
        },
      }),
      this.prisma.customerSupportTicket.findMany({
        where: { organisationId },
        select: {
          id: true,
          status: true,
          priority: true,
          isSlaBreached: true,
        },
      }),
      this.prisma.customerFeedbackResponse.findMany({
        where: { customer: { organisationId } },
        select: { score: true },
      }),
      this.prisma.customerRenewal.count({
        where: {
          organisationId,
          renewalDate: { lte: in30Days },
          renewalStatus: { in: ['upcoming', 'in_negotiation'] },
        },
      }),
      this.prisma.customerRenewal.count({
        where: {
          organisationId,
          renewalDate: { lte: in90Days },
          renewalStatus: { in: ['upcoming', 'in_negotiation'] },
        },
      }),
      this.prisma.customerExpansionOpportunity.findMany({
        where: {
          customer: { organisationId },
          status: { in: ['identified', 'recommended'] },
        },
        select: { estimatedValue: true },
      }),
    ]);

    const totalCustomers = customers.length;
    const activeCustomers = customers.filter((c) => c.customerStatus === 'active').length;
    const onboardingCustomers = customers.filter((c) => c.customerStatus === 'onboarding').length;
    const atRiskCustomers = customers.filter(
      (c) => c.customerStatus === 'at_risk' || c.healthClassification === 'at_risk' || c.healthClassification === 'critical',
    ).length;

    const avgHealth =
      totalCustomers > 0
        ? Math.round(customers.reduce((sum, c) => sum + c.healthScore, 0) / totalCustomers)
        : 85;

    const healthDistribution = {
      excellent: customers.filter((c) => c.healthClassification === 'excellent').length,
      healthy: customers.filter((c) => c.healthClassification === 'healthy').length,
      needsAttention: customers.filter((c) => c.healthClassification === 'needs_attention').length,
      atRisk: customers.filter((c) => c.healthClassification === 'at_risk').length,
      critical: customers.filter((c) => c.healthClassification === 'critical').length,
    };

    const openTickets = tickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed').length;
    const criticalTickets = tickets.filter((t) => t.priority === 'urgent' && t.status !== 'closed').length;
    const breachedCount = tickets.filter((t) => t.isSlaBreached).length;
    const slaBreachRate = tickets.length > 0 ? Math.round((breachedCount / tickets.length) * 100) : 0;

    const avgScore =
      feedbackResponses.length > 0
        ? Number((feedbackResponses.reduce((sum, r) => sum + r.score, 0) / feedbackResponses.length).toFixed(1))
        : 4.5;

    const totalExpansionPipeline = expansionOpportunities.reduce(
      (sum, e) => sum + Number(e.estimatedValue),
      0,
    );

    return {
      totalCustomers,
      activeCustomers,
      onboardingCustomers,
      atRiskCustomers,
      averageHealthScore: avgHealth,
      healthDistribution,
      openTickets,
      criticalTickets,
      slaBreachRate,
      averageCsat: avgScore,
      averageNps: Math.min(10, Math.round(avgScore * 2)),
      upcomingRenewals30d: renewals30d,
      upcomingRenewals90d: renewals90d,
      totalExpansionPipeline,
    };
  }
}
