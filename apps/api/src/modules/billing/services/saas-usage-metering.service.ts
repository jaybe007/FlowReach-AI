import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordUsageDto } from '../dto/billing.dto';
import { Prisma } from '@prisma/client';
import { UsageMetricType, ISaasUsageSummary } from '@flowreach/shared';

@Injectable()
export class SaasUsageMeteringService {
  private readonly logger = new Logger(SaasUsageMeteringService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordUsage(
    organisationId: string,
    dto: RecordUsageDto,
    userId?: string,
  ) {
    const now = new Date();
    const billingPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Check idempotency if provided
    if (dto.idempotencyKey) {
      const existing = await this.prisma.saasUsageLedger.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (existing) {
        return existing;
      }
    }

    // Determine unit cost from active subscription plan metadata/overage rates
    const subscription = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: ['active', 'trial', 'grace_period'] },
      },
      include: { plan: true },
    });

    const rates = (subscription?.plan?.metadata as Record<string, any>) || {};
    const unitRate = this.resolveUnitRate(dto.metric, rates);
    const totalCost = unitRate > 0 ? Number((unitRate * dto.quantity).toFixed(4)) : 0;

    // 1. Create Ledger entry
    const ledger = await this.prisma.saasUsageLedger.create({
      data: {
        organisationId,
        userId: userId || null,
        category: dto.category || 'core',
        metric: dto.metric,
        quantity: new Prisma.Decimal(dto.quantity),
        unit: 'count',
        idempotencyKey: dto.idempotencyKey || null,
        billingPeriod,
        isBillable: true,
        unitCostUsd: new Prisma.Decimal(unitRate),
        totalCostUsd: new Prisma.Decimal(totalCost),
      },
    });

    // 2. Aggregate into SaasUsageSummary
    await this.aggregateSummary(
      organisationId,
      dto.metric,
      dto.quantity,
      billingPeriod,
      dto.category || 'core',
      subscription,
    );

    return ledger;
  }

  private resolveUnitRate(metric: UsageMetricType, rates: Record<string, any>): number {
    switch (metric) {
      case 'discovery_searches':
        return rates.discoverySearchUnitCost ?? 0.05;
      case 'leads_generated':
        return rates.leadUnitCost ?? 0.10;
      case 'ai_tokens':
        return (rates.aiTokenUnitCost1k ?? 0.004) / 1000;
      case 'ai_agent_executions':
        return rates.agentExecutionUnitCost ?? 0.15;
      case 'emails_sent':
        return rates.emailUnitCost ?? 0.005;
      case 'whatsapp_sent':
        return rates.whatsappUnitCost ?? 0.03;
      case 'api_calls':
        return (rates.apiCallUnitCost1k ?? 0.05) / 1000;
      default:
        return 0;
    }
  }

  private mapMetricToPlanLimitKey(metric: UsageMetricType): string {
    switch (metric) {
      case 'discovery_searches': return 'maxDiscoverySearchesMonth';
      case 'leads_generated': return 'maxLeadsMonth';
      case 'ai_tokens': return 'maxAiTokensMonth';
      case 'ai_agent_executions': return 'maxAgentExecutionsMonth';
      case 'emails_sent': return 'maxEmailsMonth';
      case 'whatsapp_sent': return 'maxWhatsappMonth';
      case 'telegram_messages': return 'maxTelegramMessagesMonth';
      case 'workflow_runs': return 'maxWorkflows';
      case 'storage_mb': return 'maxStorageMb';
      case 'api_calls': return 'maxApiCallsMonth';
      default: return '';
    }
  }

  private async aggregateSummary(
    organisationId: string,
    metric: UsageMetricType,
    quantity: number,
    billingPeriod: string,
    category: string,
    subscription?: any,
  ) {
    const limits = (subscription?.plan?.limits as Record<string, any>) || {};
    const limitKey = this.mapMetricToPlanLimitKey(metric);
    const allowedLimit = limits[limitKey] ?? 1000;

    let summary = await this.prisma.saasUsageSummary.findUnique({
      where: {
        organisationId_billingPeriod_metric: {
          organisationId,
          billingPeriod,
          metric,
        },
      },
    });

    const rates = (subscription?.plan?.metadata as Record<string, any>) || {};
    const unitRate = this.resolveUnitRate(metric, rates);

    if (!summary) {
      const consumed = quantity;
      const overage = Math.max(0, consumed - allowedLimit);
      const charge = Number((overage * unitRate).toFixed(2));

      summary = await this.prisma.saasUsageSummary.create({
        data: {
          organisationId,
          billingPeriod,
          category,
          metric,
          consumedQuantity: new Prisma.Decimal(consumed),
          includedAllowance: new Prisma.Decimal(allowedLimit),
          overageQuantity: new Prisma.Decimal(overage),
          overageRate: new Prisma.Decimal(unitRate),
          overageCharge: new Prisma.Decimal(charge),
          currency: 'USD',
          isThresholdAlertSent: false,
        },
      });
    } else {
      const newTotal = Number(summary.consumedQuantity) + quantity;
      const overage = Math.max(0, newTotal - allowedLimit);
      const charge = Number((overage * unitRate).toFixed(2));

      summary = await this.prisma.saasUsageSummary.update({
        where: { id: summary.id },
        data: {
          consumedQuantity: new Prisma.Decimal(newTotal),
          includedAllowance: new Prisma.Decimal(allowedLimit),
          overageQuantity: new Prisma.Decimal(overage),
          overageRate: new Prisma.Decimal(unitRate),
          overageCharge: new Prisma.Decimal(charge),
        },
      });
    }

    // Check alerts
    if (allowedLimit > 0 && !summary.isThresholdAlertSent) {
      const percentage = (Number(summary.consumedQuantity) / allowedLimit) * 100;
      if (percentage >= 90) {
        this.logger.warn(`[USAGE ALERT 90%] Org: ${organisationId}, Metric: ${metric}, Usage: ${summary.consumedQuantity}/${allowedLimit}`);
        await this.prisma.saasUsageSummary.update({
          where: { id: summary.id },
          data: { isThresholdAlertSent: true },
        });
      }
    }
  }

  async getMonthlyUsageSummary(
    organisationId: string,
    billingPeriodStr?: string,
  ): Promise<ISaasUsageSummary[]> {
    const now = new Date();
    const period =
      billingPeriodStr || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const subscription = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['active', 'trial', 'grace_period'] } },
      include: { plan: true },
    });

    const planLimits = (subscription?.plan?.limits as Record<string, any>) || {};
    const planOverageRates = (subscription?.plan?.metadata as Record<string, any>) || {};

    const metrics: UsageMetricType[] = [
      'discovery_searches',
      'leads_generated',
      'ai_tokens',
      'ai_agent_executions',
      'emails_sent',
      'whatsapp_sent',
      'telegram_messages',
      'workflow_runs',
      'storage_mb',
      'api_calls',
    ];

    const summaries = await this.prisma.saasUsageSummary.findMany({
      where: {
        organisationId,
        billingPeriod: period,
      },
    });

    const summaryMap = new Map<string, any>();
    summaries.forEach((s) => summaryMap.set(s.metric, s));

    return metrics.map((metric) => {
      const limitKey = this.mapMetricToPlanLimitKey(metric);
      const limit = planLimits[limitKey] ?? 1000;
      const consumed = Number(summaryMap.get(metric)?.consumedQuantity ?? 0);
      const remaining = Math.max(0, limit - consumed);
      const percentageUsed = limit > 0 ? Math.min(100, Math.round((consumed / limit) * 100)) : 0;
      const overageQuantity = Math.max(0, consumed - limit);
      const unitCost = this.resolveUnitRate(metric, planOverageRates);
      const overageTotalCost = Number((overageQuantity * unitCost).toFixed(2));

      return {
        metric,
        allowedLimit: limit,
        consumed,
        remaining,
        percentageUsed,
        overageQuantity,
        overageUnitCost: unitRateForDisplay(metric, unitCost),
        overageTotalCost,
        isExceeded: consumed > limit,
      };
    });
  }

  async calculateOverageLineItems(organisationId: string, billingPeriod: string) {
    const summaries = await this.getMonthlyUsageSummary(organisationId, billingPeriod);
    return summaries
      .filter((s) => s.overageQuantity > 0 && s.overageTotalCost > 0)
      .map((s) => ({
        description: `Overage: ${s.metric.replace(/_/g, ' ')} (${s.overageQuantity.toLocaleString()} units)`,
        quantity: s.overageQuantity,
        unitPrice: s.overageUnitCost,
        amount: s.overageTotalCost,
        metricType: s.metric,
        isOverage: true,
      }));
  }
}

function unitRateForDisplay(metric: UsageMetricType, cost: number): number {
  if (metric === 'ai_tokens' || metric === 'api_calls') {
    return Number((cost * 1000).toFixed(4));
  }
  return Number(cost.toFixed(4));
}
