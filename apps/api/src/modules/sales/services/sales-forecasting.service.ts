import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { OpportunityStatus } from '@flowreach/shared';
import { Prisma } from '@prisma/client';
import { CreateSalesTargetDto } from '../dto/sales.dto';

export interface CurrencyForecast {
  currency: string;
  totalDeals: number;
  openDeals: number;
  wonDeals: number;
  lostDeals: number;
  unweightedOpenValue: number;
  weightedExpectedRevenue: number;
  wonRevenue: number;
  lostRevenue: number;
  averageDealSize: number;
}

export interface PipelineForecastResult {
  organisationId: string;
  calculatedAt: string;
  byCurrency: Record<string, CurrencyForecast>;
  stageBreakdown: Array<{
    stageId: string;
    stageName: string;
    dealCount: number;
    winProbability: number;
    currency: string;
    unweightedValue: number;
    weightedValue: number;
  }>;
  monthlyProjection: Array<{
    month: string;
    currency: string;
    projectedExpectedValue: number;
    dealCount: number;
  }>;
}

@Injectable()
export class SalesForecastingService {
  private readonly logger = new Logger(SalesForecastingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Calculate Multi-Currency Probability-Weighted Forecast
   * Note: Multi-currency values are NEVER combined without explicit conversion.
   * They are partitioned strictly by ISO currency code.
   */
  async getForecast(organisationId: string, pipelineId?: string): Promise<PipelineForecastResult> {
    const where: Prisma.SalesOpportunityWhereInput = { organisationId };
    if (pipelineId) where.pipelineId = pipelineId;

    const opps = await this.prisma.salesOpportunity.findMany({
      where,
      include: {
        stage: true,
      },
    });

    const byCurrency: Record<string, CurrencyForecast> = {};
    const stageMap: Record<string, any> = {};
    const monthMap: Record<string, Record<string, { expected: number; count: number }>> = {};

    for (const opp of opps) {
      const curr = opp.currency || 'USD';
      if (!byCurrency[curr]) {
        byCurrency[curr] = {
          currency: curr,
          totalDeals: 0,
          openDeals: 0,
          wonDeals: 0,
          lostDeals: 0,
          unweightedOpenValue: 0,
          weightedExpectedRevenue: 0,
          wonRevenue: 0,
          lostRevenue: 0,
          averageDealSize: 0,
        };
      }

      const cData = byCurrency[curr];
      cData.totalDeals++;

      const val = Number(opp.estimatedValue) || 0;
      const prob = opp.winProbability || 0;
      const weightedVal = Math.round((val * prob) / 100);

      if (opp.status === OpportunityStatus.OPEN) {
        cData.openDeals++;
        cData.unweightedOpenValue += val;
        cData.weightedExpectedRevenue += weightedVal;

        // Stage breakdown
        const stageKey = `${opp.stageId}_${curr}`;
        if (!stageMap[stageKey]) {
          stageMap[stageKey] = {
            stageId: opp.stageId,
            stageName: opp.stage.name,
            winProbability: opp.stage.winProbability,
            currency: curr,
            dealCount: 0,
            unweightedValue: 0,
            weightedValue: 0,
          };
        }
        stageMap[stageKey].dealCount++;
        stageMap[stageKey].unweightedValue += val;
        stageMap[stageKey].weightedValue += weightedVal;

        // Monthly projection
        const monthKey = opp.expectedCloseDate
          ? opp.expectedCloseDate.toISOString().slice(0, 7)
          : new Date().toISOString().slice(0, 7);

        if (!monthMap[monthKey]) monthMap[monthKey] = {};
        if (!monthMap[monthKey][curr]) monthMap[monthKey][curr] = { expected: 0, count: 0 };
        monthMap[monthKey][curr].expected += weightedVal;
        monthMap[monthKey][curr].count++;
      } else if (opp.status === OpportunityStatus.WON) {
        cData.wonDeals++;
        cData.wonRevenue += val;
      } else if (opp.status === OpportunityStatus.LOST) {
        cData.lostDeals++;
        cData.lostRevenue += val;
      }
    }

    // Compute average deal size
    for (const curr of Object.keys(byCurrency)) {
      const cData = byCurrency[curr];
      if (cData.totalDeals > 0) {
        cData.averageDealSize = Math.round((cData.unweightedOpenValue + cData.wonRevenue) / cData.totalDeals);
      }
    }

    // Flatten monthly projections
    const monthlyProjection: Array<{ month: string; currency: string; projectedExpectedValue: number; dealCount: number }> = [];
    for (const month of Object.keys(monthMap).sort()) {
      for (const curr of Object.keys(monthMap[month])) {
        monthlyProjection.push({
          month,
          currency: curr,
          projectedExpectedValue: monthMap[month][curr].expected,
          dealCount: monthMap[month][curr].count,
        });
      }
    }

    return {
      organisationId,
      calculatedAt: new Date().toISOString(),
      byCurrency,
      stageBreakdown: Object.values(stageMap),
      monthlyProjection,
    };
  }

  /**
   * Capture a point-in-time forecast snapshot for pipeline historical reporting
   */
  async captureSnapshot(organisationId: string, pipelineId: string) {
    const period = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
    const forecast = await this.getForecast(organisationId, pipelineId);

    const primaryCurrency = Object.keys(forecast.byCurrency)[0] || 'USD';
    const cData = forecast.byCurrency[primaryCurrency] || {
      unweightedOpenValue: 0,
      weightedExpectedRevenue: 0,
      wonRevenue: 0,
      lostRevenue: 0,
    };

    return this.prisma.salesForecastSnapshot.upsert({
      where: {
        organisationId_pipelineId_period: {
          organisationId,
          pipelineId,
          period,
        },
      },
      update: {
        unweightedValue: new Prisma.Decimal(cData.unweightedOpenValue),
        weightedValue: new Prisma.Decimal(cData.weightedExpectedRevenue),
        wonRevenue: new Prisma.Decimal(cData.wonRevenue),
        lostRevenue: new Prisma.Decimal(cData.lostRevenue),
        currency: primaryCurrency,
        snapshotDate: new Date(),
      },
      create: {
        organisationId,
        pipelineId,
        period,
        unweightedValue: new Prisma.Decimal(cData.unweightedOpenValue),
        weightedValue: new Prisma.Decimal(cData.weightedExpectedRevenue),
        wonRevenue: new Prisma.Decimal(cData.wonRevenue),
        lostRevenue: new Prisma.Decimal(cData.lostRevenue),
        confidenceScore: 75,
        currency: primaryCurrency,
        snapshotDate: new Date(),
      },
    });
  }

  /**
   * Manage Sales Targets and Rep Quotas
   */
  async setSalesTarget(organisationId: string, dto: CreateSalesTargetDto) {
    return this.prisma.salesTarget.upsert({
      where: {
        organisationId_userId_period_periodDate: {
          organisationId,
          userId: dto.userId,
          period: dto.period,
          periodDate: dto.periodDate,
        },
      },
      update: {
        targetRevenue: new Prisma.Decimal(dto.targetRevenue),
        targetDeals: dto.targetDeals || 0,
        currency: dto.currency || 'USD',
      },
      create: {
        organisationId,
        userId: dto.userId,
        period: dto.period,
        periodDate: dto.periodDate,
        targetRevenue: new Prisma.Decimal(dto.targetRevenue),
        targetDeals: dto.targetDeals || 0,
        currency: dto.currency || 'USD',
      },
    });
  }

  async getSalesTargets(organisationId: string, periodDate?: string) {
    const where: Prisma.SalesTargetWhereInput = { organisationId };
    if (periodDate) where.periodDate = periodDate;

    return this.prisma.salesTarget.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { periodDate: 'desc' },
    });
  }
}
