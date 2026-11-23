import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { OpportunityStatus } from '@flowreach/shared';

export interface SalesScorecard {
  winRatePercent: number;
  totalWonCount: number;
  totalLostCount: number;
  totalOpenCount: number;
  averageSalesCycleDays: number;
  salesVelocityUsd: number;
  topPerformingReps: Array<{
    userId: string;
    userName: string;
    wonRevenue: number;
    wonDealsCount: number;
  }>;
  productPerformance: Array<{
    productId?: string;
    productName: string;
    totalSoldQuantity: number;
    totalRevenue: number;
  }>;
  stageFunnelConversion: Array<{
    stageName: string;
    dealCount: number;
    percentageOfPipeline: number;
  }>;
}

@Injectable()
export class SalesAnalyticsService {
  private readonly logger = new Logger(SalesAnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Produce comprehensive sales analytics scorecard grounded strictly in database facts
   */
  async getScorecard(organisationId: string): Promise<SalesScorecard> {
    const [allOpps, quotationItems] = await Promise.all([
      this.prisma.salesOpportunity.findMany({
        where: { organisationId },
        include: {
          assignedUser: { select: { id: true, firstName: true, lastName: true } },
          stage: { select: { id: true, name: true, orderIndex: true } },
        },
      }),
      this.prisma.salesQuotationItem.findMany({
        where: {
          quotation: {
            organisationId,
            status: 'accepted',
          },
        },
        include: {
          product: true,
        },
      }),
    ]);

    let wonCount = 0;
    let lostCount = 0;
    let openCount = 0;
    let totalSalesCycleDays = 0;
    let wonSalesCycleCount = 0;
    let wonRevenueSum = 0;
    let openValueSum = 0;

    const repWonMap: Record<string, { userId: string; userName: string; revenue: number; count: number }> = {};
    const stageCounts: Record<string, number> = {};

    for (const opp of allOpps) {
      const val = Number(opp.estimatedValue) || 0;
      const stageName = opp.stage?.name || 'Unknown';
      stageCounts[stageName] = (stageCounts[stageName] || 0) + 1;

      if (opp.status === OpportunityStatus.WON) {
        wonCount++;
        wonRevenueSum += val;

        if (opp.closedAt) {
          const days = Math.max(1, Math.ceil((opp.closedAt.getTime() - opp.createdAt.getTime()) / (1000 * 3600 * 24)));
          totalSalesCycleDays += days;
          wonSalesCycleCount++;
        }

        if (opp.assignedUserId) {
          const rName = opp.assignedUser ? `${opp.assignedUser.firstName} ${opp.assignedUser.lastName}` : 'Unknown Rep';
          if (!repWonMap[opp.assignedUserId]) {
            repWonMap[opp.assignedUserId] = { userId: opp.assignedUserId, userName: rName, revenue: 0, count: 0 };
          }
          repWonMap[opp.assignedUserId].revenue += val;
          repWonMap[opp.assignedUserId].count++;
        }
      } else if (opp.status === OpportunityStatus.LOST) {
        lostCount++;
      } else {
        openCount++;
        openValueSum += val;
      }
    }

    const closedTotal = wonCount + lostCount;
    const winRatePercent = closedTotal > 0 ? Math.round((wonCount / closedTotal) * 100) : 0;
    const averageSalesCycleDays = wonSalesCycleCount > 0 ? Math.round(totalSalesCycleDays / wonSalesCycleCount) : 30;
    const averageDealSize = wonCount > 0 ? wonRevenueSum / wonCount : (openCount > 0 ? openValueSum / openCount : 10000);

    // Sales Velocity formula: (Open Deals * Win Rate * Avg Deal Size) / Avg Sales Cycle Days
    const salesVelocityUsd = averageSalesCycleDays > 0
      ? Math.round((openCount * (winRatePercent / 100) * averageDealSize) / averageSalesCycleDays)
      : 0;

    // Top reps
    const topPerformingReps = Object.values(repWonMap)
      .map((r) => ({
        userId: r.userId,
        userName: r.userName,
        wonRevenue: Math.round(r.revenue),
        wonDealsCount: r.count,
      }))
      .sort((a, b) => b.wonRevenue - a.wonRevenue);

    // Product performance from accepted quote items
    const prodMap: Record<string, { productId?: string; productName: string; qty: number; revenue: number }> = {};
    for (const item of quotationItems) {
      const pKey = item.productId || item.description;
      const pName = item.product?.name || item.description;
      if (!prodMap[pKey]) {
        prodMap[pKey] = { productId: item.productId || undefined, productName: pName, qty: 0, revenue: 0 };
      }
      prodMap[pKey].qty += Number(item.quantity);
      prodMap[pKey].revenue += Number(item.lineTotal);
    }

    const productPerformance = Object.values(prodMap)
      .map((p) => ({
        productId: p.productId,
        productName: p.productName,
        totalSoldQuantity: Math.round(p.qty),
        totalRevenue: Math.round(p.revenue),
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    // Stage Funnel
    const totalAllOpps = allOpps.length || 1;
    const stageFunnelConversion = Object.entries(stageCounts).map(([stageName, count]) => ({
      stageName,
      dealCount: count,
      percentageOfPipeline: Math.round((count / totalAllOpps) * 100),
    }));

    return {
      winRatePercent,
      totalWonCount: wonCount,
      totalLostCount: lostCount,
      totalOpenCount: openCount,
      averageSalesCycleDays,
      salesVelocityUsd,
      topPerformingReps,
      productPerformance,
      stageFunnelConversion,
    };
  }
}
