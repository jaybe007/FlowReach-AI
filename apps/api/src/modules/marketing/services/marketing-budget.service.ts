import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateBudgetAllocationDto,
  RecordMarketingCostDto,
} from '../dto/marketing.dto';

@Injectable()
export class MarketingBudgetService {
  private readonly logger = new Logger(MarketingBudgetService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a fiscal marketing budget ceiling
   */
  async createBudgetAllocation(
    organisationId: string,
    dto: CreateBudgetAllocationDto,
  ) {
    const currentYear = new Date().getFullYear();

    return this.prisma.marketingBudgetAllocation.create({
      data: {
        organisationId,
        period: dto.fiscalPeriod,
        year: currentYear,
        allocatedAmount: dto.allocatedAmount,
        campaignId: dto.campaignId || null,
        channel: dto.channel || null,
        currency: dto.currency || 'USD',
        alertThresholdPercent: Math.round(dto.alertThresholdPercent || 85),
      },
    });
  }

  /**
   * Record actual marketing expenditure
   */
  async recordCost(
    organisationId: string,
    dto: RecordMarketingCostDto,
  ) {
    const campaign = await this.prisma.marketingCampaign.findFirst({
      where: { id: dto.campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${dto.campaignId} not found`);
    }

    return this.prisma.$transaction(async (tx) => {
      const record = await tx.marketingCostRecord.create({
        data: {
          organisationId,
          campaignId: dto.campaignId,
          costType: dto.costCategory,
          amount: dto.amount,
          currency: dto.currency || campaign.currency || 'USD',
          invoiceReference: dto.invoiceReference || null,
          notes: dto.vendorOrProvider ? `Vendor: ${dto.vendorOrProvider}` : null,
        },
      });

      await tx.marketingCampaign.update({
        where: { id: dto.campaignId },
        data: { actualSpend: { increment: dto.amount } },
      });

      this.logger.log(
        `Recorded marketing cost $${dto.amount} (${dto.costCategory}) for campaign ${dto.campaignId}`,
      );

      return record;
    });
  }

  /**
   * Get budget utilization analytics with threshold warning detection
   */
  async getBudgetUtilization(organisationId: string, fiscalPeriod?: string) {
    const allocations = await this.prisma.marketingBudgetAllocation.findMany({
      where: {
        organisationId,
        ...(fiscalPeriod ? { period: fiscalPeriod } : {}),
      },
      include: {
        campaign: { select: { id: true, name: true, actualSpend: true } },
      },
    });

    const costRecords = await this.prisma.marketingCostRecord.findMany({
      where: { organisationId },
      orderBy: { recordedAt: 'desc' },
      take: 100,
    });

    const totalAllocated = allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
    const totalSpent = costRecords.reduce((sum, c) => sum + Number(c.amount), 0);

    const utilizationPercent = totalAllocated > 0
      ? (totalSpent / totalAllocated) * 100
      : 0;

    const allocationsWithAlerts = allocations.map((alloc) => {
      const spent = alloc.campaign ? Number(alloc.campaign.actualSpend) : 0;
      const budget = Number(alloc.allocatedAmount);
      const pct = budget > 0 ? (spent / budget) * 100 : 0;
      const threshold = Number(alloc.alertThresholdPercent || 85);
      const isExceeded = pct >= threshold;

      return {
        id: alloc.id,
        fiscalPeriod: alloc.period,
        campaignId: alloc.campaignId,
        campaignName: alloc.campaign?.name || 'All Campaigns',
        allocatedAmount: budget,
        spentAmount: spent,
        utilizationPercent: Math.round(pct * 100) / 100,
        alertThresholdPercent: threshold,
        isAlertTriggered: isExceeded,
        currency: alloc.currency,
      };
    });

    return {
      totalAllocated,
      totalSpent,
      utilizationPercent: Math.round(utilizationPercent * 100) / 100,
      allocations: allocationsWithAlerts,
      recentCostRecords: costRecords.slice(0, 10),
    };
  }
}
