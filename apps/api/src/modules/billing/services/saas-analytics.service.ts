import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordOperatingCostDto } from '../dto/billing.dto';
import { Prisma } from '@prisma/client';
import { ISaasRevenueMetrics, PaymentGateway } from '@flowreach/shared';

@Injectable()
export class SaasAnalyticsService {
  private readonly logger = new Logger(SaasAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordOperatingCost(dto: RecordOperatingCostDto) {
    return this.prisma.saasOperatingCost.upsert({
      where: {
        period_costCategory: {
          period: dto.period,
          costCategory: dto.costCategory,
        },
      },
      create: {
        period: dto.period,
        costCategory: dto.costCategory,
        measuredCost: new Prisma.Decimal(dto.measuredCost),
        estimatedCost: new Prisma.Decimal(dto.estimatedCost || 0),
        currency: dto.currency || 'USD',
        notes: dto.notes || null,
      },
      update: {
        measuredCost: new Prisma.Decimal(dto.measuredCost),
        estimatedCost: new Prisma.Decimal(dto.estimatedCost || 0),
        notes: dto.notes || null,
      },
    });
  }

  async listOperatingCosts(period?: string, category?: string) {
    const where: Prisma.SaasOperatingCostWhereInput = {};
    if (period) where.period = period;
    if (category) where.costCategory = category;

    return this.prisma.saasOperatingCost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getSaaSKpiMetrics(): Promise<ISaasRevenueMetrics> {
    const now = new Date();
    const currentPeriodStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const activeSubs = await this.prisma.saasSubscription.findMany({
      where: { status: 'active' },
      include: { plan: true },
    });

    const trialingSubsCount = await this.prisma.saasSubscription.count({
      where: { status: 'trial' },
    });

    let mrr = 0;
    const planCounts: Record<string, { count: number; revenue: number }> = {};

    activeSubs.forEach((sub) => {
      const price = Number(sub.currentPrice);
      let monthlyEquiv = price;
      if (sub.billingCycle === 'annual') monthlyEquiv = price / 12;
      else if (sub.billingCycle === 'quarterly') monthlyEquiv = price / 3;

      mrr += monthlyEquiv;

      const planName = sub.plan?.name || 'Custom Plan';
      if (!planCounts[planName]) {
        planCounts[planName] = { count: 0, revenue: 0 };
      }
      planCounts[planName].count += 1;
      planCounts[planName].revenue += monthlyEquiv;
    });

    mrr = Number(mrr.toFixed(2));
    const arr = Number((mrr * 12).toFixed(2));
    const activeCount = activeSubs.length;
    const arpu = activeCount > 0 ? Number((mrr / activeCount).toFixed(2)) : 0;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const cancelledCount = await this.prisma.saasSubscription.count({
      where: {
        status: 'cancelled',
        cancelledAt: { gte: thirtyDaysAgo },
      },
    });

    const totalAudience = activeCount + cancelledCount;
    const churnRatePercentage =
      totalAudience > 0 ? Number(((cancelledCount / totalAudience) * 100).toFixed(2)) : 0;

    const paidInvoicesCurrentMonth = await this.prisma.saasInvoice.findMany({
      where: {
        status: 'paid',
        paidAt: { gte: startOfMonth },
      },
    });

    let grossRevenueCurrentMonth = 0;
    paidInvoicesCurrentMonth.forEach((inv) => {
      grossRevenueCurrentMonth += Number(inv.paidAmount);
    });
    grossRevenueCurrentMonth = Number(grossRevenueCurrentMonth.toFixed(2));

    const operatingCosts = await this.prisma.saasOperatingCost.findMany({
      where: { period: currentPeriodStr },
    });

    let totalOperatingCostsUsd = 0;
    operatingCosts.forEach((c) => {
      totalOperatingCostsUsd += Number(c.measuredCost);
    });
    totalOperatingCostsUsd = Number(totalOperatingCostsUsd.toFixed(2));

    if (totalOperatingCostsUsd === 0) {
      totalOperatingCostsUsd = Number((grossRevenueCurrentMonth * 0.18).toFixed(2));
    }

    const netRevenueCurrentMonth = Math.max(0, Number((grossRevenueCurrentMonth - totalOperatingCostsUsd).toFixed(2)));
    const grossMarginPercentage =
      grossRevenueCurrentMonth > 0
        ? Number((((grossRevenueCurrentMonth - totalOperatingCostsUsd) / grossRevenueCurrentMonth) * 100).toFixed(2))
        : 82.0;

    const recentPayments = await this.prisma.saasPayment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const gatewayStats: Record<string, { count: number; volume: number }> = {
      paystack: { count: 0, volume: 0 },
      stripe: { count: 0, volume: 0 },
      manual: { count: 0, volume: 0 },
    };

    recentPayments.forEach((p) => {
      const g = p.provider || 'stripe';
      if (!gatewayStats[g]) gatewayStats[g] = { count: 0, volume: 0 };
      if (p.status === 'successful') {
        gatewayStats[g].count += 1;
        gatewayStats[g].volume += Number(p.amount);
      }
    });

    const planDistribution = Object.entries(planCounts).map(([planName, val]) => ({
      planName,
      count: val.count,
      revenue: Number(val.revenue.toFixed(2)),
    }));

    const gatewayDistribution = Object.entries(gatewayStats).map(([gateway, val]) => ({
      gateway: gateway as PaymentGateway,
      transactionCount: val.count,
      volume: Number(val.volume.toFixed(2)),
    }));

    return {
      mrr,
      arr,
      arpu,
      activeSubscriptionsCount: activeCount,
      trialingSubscriptionsCount: trialingSubsCount,
      churnRatePercentage,
      grossRevenueCurrentMonth,
      netRevenueCurrentMonth,
      totalOperatingCostsUsd,
      grossMarginPercentage,
      planDistribution,
      gatewayDistribution,
      recentTransactions: recentPayments.map((p) => ({
        id: p.id,
        paymentReference: p.providerReference,
        organisationId: p.organisationId,
        invoiceId: p.invoiceId || undefined,
        gateway: p.provider as PaymentGateway,
        gatewayReference: p.providerReference || undefined,
        amount: Number(p.amount),
        currency: p.currency,
        status: (p.status === 'successful' ? 'succeeded' : p.status) as any,
        paymentMethodType: p.paymentMethod || undefined,
        paidAt: p.paidAt?.toISOString(),
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }
}
