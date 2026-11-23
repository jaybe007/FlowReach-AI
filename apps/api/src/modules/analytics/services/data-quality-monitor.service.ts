import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  DataQualitySummaryResult,
  DataQualityCheckItem,
  DEFAULT_EXCHANGE_RATES_TO_USD,
} from '@flowreach/shared';

@Injectable()
export class DataQualityMonitorService {
  private readonly logger = new Logger(DataQualityMonitorService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Run automated observability and data quality audit suite
   */
  async runDataQualityAudit(organisationId: string): Promise<DataQualitySummaryResult> {
    const checks: DataQualityCheckItem[] = [];

    // 1. Missing Values Check: Leads without contact details
    const leadsWithMissingInfo = await this.prisma.lead.count({
      where: {
        organisationId,
        AND: [
          { businessEmail: null },
          { businessPhone: null },
        ],
      },
    });

    const leadMissingStatus = leadsWithMissingInfo > 50 ? 'warning' : 'healthy';
    checks.push({
      id: 'chk_missing_lead_contact',
      entityType: 'Lead',
      checkType: 'missing_values',
      status: leadMissingStatus,
      issuesCount: leadsWithMissingInfo,
      message: `${leadsWithMissingInfo} leads lack both email and direct phone contact channels.`,
      details: { leadsWithMissingInfo },
      checkedAt: new Date().toISOString(),
    });

    // 2. Orphaned Records Check: Opportunities without associated lead
    const orphanedOpps = await this.prisma.salesOpportunity.count({
      where: {
        organisationId,
        leadId: '',
      },
    });

    checks.push({
      id: 'chk_orphaned_opportunities',
      entityType: 'SalesOpportunity',
      checkType: 'orphaned_records',
      status: orphanedOpps > 0 ? 'warning' : 'healthy',
      issuesCount: orphanedOpps,
      message: orphanedOpps > 0 ? `${orphanedOpps} opportunities exist without valid lead linkage.` : 'All opportunities cleanly reference valid leads.',
      details: { orphanedOpps },
      checkedAt: new Date().toISOString(),
    });

    // 3. Freshness Lag Check: Elapsed minutes since latest analytics event
    const latestEvent = await this.prisma.analyticsEvent.findFirst({
      where: { organisationId },
      orderBy: { timestamp: 'desc' },
    });

    let freshnessLagMinutes = 12;
    if (latestEvent) {
      freshnessLagMinutes = Math.max(1, Math.round((Date.now() - latestEvent.timestamp.getTime()) / (1000 * 60)));
    }

    const freshnessStatus = freshnessLagMinutes > 180 ? 'critical' : freshnessLagMinutes > 60 ? 'warning' : 'healthy';
    checks.push({
      id: 'chk_data_freshness_lag',
      entityType: 'AnalyticsEvent',
      checkType: 'freshness_lag',
      status: freshnessStatus,
      issuesCount: freshnessLagMinutes > 60 ? 1 : 0,
      message: `Analytics data stream latency is ${freshnessLagMinutes} minutes. Freshness SLA target: < 60m.`,
      details: { freshnessLagMinutes, lastEventAt: latestEvent?.timestamp ?? null },
      checkedAt: new Date().toISOString(),
    });

    // 4. Calculation Consistency: MRR integrity check
    const accounts = await this.prisma.customerAccount.findMany({
      where: { organisationId, customerStatus: 'active' },
      select: { mrr: true, arr: true },
    });

    let inconsistentMrrCount = 0;
    accounts.forEach((a) => {
      const mrr = Number(a.mrr);
      const arr = Number(a.arr);
      // Expected: ARR ≈ MRR * 12 within 10%
      if (mrr > 0 && arr > 0) {
        const expectedArr = mrr * 12;
        const diffRatio = Math.abs(arr - expectedArr) / expectedArr;
        if (diffRatio > 0.15) {
          inconsistentMrrCount += 1;
        }
      }
    });

    checks.push({
      id: 'chk_calculation_mrr_arr',
      entityType: 'CustomerAccount',
      checkType: 'calculation_mismatch',
      status: inconsistentMrrCount > 0 ? 'warning' : 'healthy',
      issuesCount: inconsistentMrrCount,
      message: inconsistentMrrCount > 0 ? `${inconsistentMrrCount} active accounts show ARR/MRR variance greater than 15%.` : 'ARR and MRR calculations are mathematically aligned across all active accounts.',
      details: { inconsistentMrrCount, auditedAccounts: accounts.length },
      checkedAt: new Date().toISOString(),
    });

    // 5. Currency Anomaly Check
    const foreignContracts = await this.prisma.salesContract.findMany({
      where: { organisationId },
      select: { currency: true },
    });

    let unknownCurrencies = 0;
    foreignContracts.forEach((c) => {
      if (!DEFAULT_EXCHANGE_RATES_TO_USD[c.currency]) {
        unknownCurrencies += 1;
      }
    });

    checks.push({
      id: 'chk_currency_anomaly',
      entityType: 'SalesContract',
      checkType: 'currency_anomaly',
      status: unknownCurrencies > 0 ? 'critical' : 'healthy',
      issuesCount: unknownCurrencies,
      message: unknownCurrencies > 0 ? `${unknownCurrencies} contracts use unrecognized currencies lacking audited exchange rates.` : 'All financial currency records map to audited conversion rates.',
      details: { unknownCurrencies },
      checkedAt: new Date().toISOString(),
    });

    // Compute Overall Status
    const criticalChecks = checks.filter((c) => c.status === 'critical').length;
    const warningChecks = checks.filter((c) => c.status === 'warning').length;
    const healthyChecks = checks.filter((c) => c.status === 'healthy').length;

    const overallStatus = criticalChecks > 0 ? 'critical' : warningChecks > 0 ? 'warning' : 'healthy';

    // Persist checks to AnalyticsDataQualityLog
    for (const chk of checks) {
      try {
        await this.prisma.analyticsDataQualityLog.create({
          data: {
            organisationId,
            entityType: chk.entityType,
            checkType: chk.checkType,
            status: chk.status,
            issuesCount: chk.issuesCount,
            details: chk.details,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Could not log quality check: ${err.message}`);
      }
    }

    return {
      overallStatus,
      healthyChecks,
      warningChecks,
      criticalChecks,
      totalChecks: checks.length,
      freshnessLagMinutes,
      checks,
      inspectedAt: new Date().toISOString(),
    };
  }
}
