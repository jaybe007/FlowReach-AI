// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE ANALYTICS SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { BadRequestException, Injectable } from '@nestjs/common';
import {
  CohortRetentionRow,
  MrrMovementSeriesPoint,
  REVENUE_INTELLIGENCE_DEFAULTS,
  RevenueIntelligenceOverview,
  RevenueRecognitionRow,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';

function normalizeCurrency(currency?: string): string {
  return (currency || REVENUE_INTELLIGENCE_DEFAULTS.DEFAULT_CURRENCY).trim().toUpperCase();
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toMonthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function toUtcDateOnly(input?: string | Date): Date {
  if (!input) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid snapshotDate '${String(input)}'. Expected ISO YYYY-MM-DD.`);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function decimalToMinorUnits(value: any): bigint {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return BigInt(0);
  return BigInt(Math.round(num * 100));
}

@Injectable()
export class RevenueIntelligenceService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeToMonthlyMinorUnits(priceDecimal: any, billingCycle?: string): bigint {
    const priceCents = decimalToMinorUnits(priceDecimal);
    if (priceCents <= BigInt(0)) return BigInt(0);
    const cycle = String(billingCycle || 'monthly').toLowerCase();
    if (cycle === 'annual' || cycle === 'yearly') {
      return priceCents / BigInt(12);
    }
    if (cycle === 'quarterly') {
      return priceCents / BigInt(3);
    }
    return priceCents;
  }

  private async computeMetrics(currency?: string): Promise<{
    overview: RevenueIntelligenceOverview;
    newSubscriptionsCount: number;
    churnedSubscriptionsCount: number;
  }> {
    const cur = normalizeCurrency(currency);
    const now = new Date();
    const windowStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const currentPeriod = toMonthKey(now);

    const [
      subscriptions,
      historyEvents,
      invoices,
      refunds,
      operatingCosts,
      activeEnterpriseLicencesCount,
    ] = await Promise.all([
      this.prisma.saasSubscription.findMany({
        where: { currency: { equals: cur, mode: 'insensitive' } },
        select: {
          id: true,
          organisationId: true,
          status: true,
          billingCycle: true,
          currentPrice: true,
          startDate: true,
          createdAt: true,
        },
        take: 5000,
      }),
      this.prisma.saasSubscriptionHistory.findMany({
        where: { createdAt: { gte: windowStart } },
        include: {
          subscription: {
            select: { currency: true, currentPrice: true, billingCycle: true },
          },
        },
        take: 5000,
      }),
      this.prisma.saasInvoice.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: { notIn: ['draft', 'DRAFT', 'voided', 'VOIDED'] },
        },
        select: {
          id: true,
          status: true,
          subtotalMinorUnits: true,
          taxMinorUnits: true,
          totalMinorUnits: true,
          amountPaidMinorUnits: true,
          balanceDueMinorUnits: true,
          paidAmount: true,
          taxAmount: true,
          createdAt: true,
        },
        take: 5000,
      }),
      this.prisma.paymentRefund.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: { in: ['SUCCEEDED', 'succeeded'] },
        },
        select: { refundAmountMinorUnits: true, refundAmountDecimal: true },
        take: 2000,
      }),
      this.prisma.saasOperatingCost.findMany({
        where: {
          period: currentPeriod,
          currency: { equals: cur, mode: 'insensitive' },
        },
        select: { measuredCost: true, estimatedCost: true },
      }),
      this.prisma.enterpriseLicence.count({ where: { status: 'ACTIVE' } }),
    ]);

    let totalMrrMinor = BigInt(0);
    let activeSubscriptionsCount = 0;
    let trialingSubscriptionsCount = 0;
    const activeOrgIds = new Set<string>();

    for (const sub of subscriptions || []) {
      const statusLower = String(sub.status || '').toLowerCase();
      if (statusLower === 'active') {
        activeSubscriptionsCount += 1;
        activeOrgIds.add(sub.organisationId);
        totalMrrMinor += this.normalizeToMonthlyMinorUnits(sub.currentPrice, sub.billingCycle);
      } else if (statusLower === 'trial' || statusLower === 'trialing') {
        trialingSubscriptionsCount += 1;
      }
    }

    let newMrrMinor = BigInt(0);
    let expansionMrrMinor = BigInt(0);
    let contractionMrrMinor = BigInt(0);
    let churnedMrrMinor = BigInt(0);
    let reactivationMrrMinor = BigInt(0);
    let newSubscriptionsCount = 0;
    let churnedSubscriptionsCount = 0;

    for (const ev of historyEvents || []) {
      if (ev.subscription?.currency && ev.subscription.currency.toUpperCase() !== cur) {
        continue;
      }
      const action = String(ev.action || '').toLowerCase();
      const subMonthly = this.normalizeToMonthlyMinorUnits(
        ev.subscription?.currentPrice,
        ev.subscription?.billingCycle,
      );
      const proratedAbs = BigInt(Math.round(Math.abs(Number(ev.proratedAmount || 0)) * 100));

      if (action === 'created') {
        newMrrMinor += subMonthly;
        newSubscriptionsCount += 1;
      } else if (action === 'upgraded') {
        expansionMrrMinor += proratedAbs > BigInt(0) ? proratedAbs : subMonthly;
      } else if (action === 'downgraded') {
        contractionMrrMinor += proratedAbs > BigInt(0) ? proratedAbs : subMonthly;
      } else if (action === 'cancelled' || action === 'expired' || action === 'suspended') {
        churnedMrrMinor += subMonthly > BigInt(0) ? subMonthly : proratedAbs;
        churnedSubscriptionsCount += 1;
      } else if (action === 'reactivated') {
        reactivationMrrMinor += subMonthly > BigInt(0) ? subMonthly : proratedAbs;
      }
    }

    const netNewMrrMinor =
      newMrrMinor +
      expansionMrrMinor +
      reactivationMrrMinor -
      contractionMrrMinor -
      churnedMrrMinor;

    let collectedRevenueMinor = BigInt(0);
    let taxCollectedMinor = BigInt(0);

    for (const inv of invoices || []) {
      const paidMinor =
        BigInt(inv.amountPaidMinorUnits || 0) > BigInt(0)
          ? BigInt(inv.amountPaidMinorUnits)
          : decimalToMinorUnits(inv.paidAmount);
      collectedRevenueMinor += paidMinor;

      if (paidMinor > BigInt(0) || String(inv.status || '').toLowerCase() === 'paid') {
        const invTaxMinor =
          BigInt(inv.taxMinorUnits || 0) > BigInt(0)
            ? BigInt(inv.taxMinorUnits)
            : decimalToMinorUnits(inv.taxAmount);
        taxCollectedMinor += invTaxMinor;
      }
    }

    let refundedMinor = BigInt(0);
    for (const ref of refunds || []) {
      const rMinor =
        BigInt(ref.refundAmountMinorUnits || 0) > BigInt(0)
          ? BigInt(ref.refundAmountMinorUnits)
          : decimalToMinorUnits(ref.refundAmountDecimal);
      refundedMinor += rMinor;
    }

    let operatingCostMinor = BigInt(0);
    for (const cost of operatingCosts || []) {
      const measured = decimalToMinorUnits(cost.measuredCost);
      const estimated = decimalToMinorUnits(cost.estimatedCost);
      operatingCostMinor += measured > BigInt(0) ? measured : estimated;
    }

    const netCollectedMinor = collectedRevenueMinor - taxCollectedMinor - refundedMinor;
    const grossProfitMinor = netCollectedMinor - operatingCostMinor;

    const arpaDenominator = activeOrgIds.size > 0 ? activeOrgIds.size : activeSubscriptionsCount;
    const arpaMinor =
      arpaDenominator > 0 ? totalMrrMinor / BigInt(arpaDenominator) : BigInt(0);

    const startingMrrMinor = totalMrrMinor - netNewMrrMinor;
    let grrPercent = 100;
    let nrrPercent = 100;
    if (startingMrrMinor > BigInt(0)) {
      const grossRetained =
        startingMrrMinor > contractionMrrMinor + churnedMrrMinor
          ? startingMrrMinor - contractionMrrMinor - churnedMrrMinor
          : BigInt(0);
      const netRetained = grossRetained + expansionMrrMinor + reactivationMrrMinor;

      grrPercent = Math.min(
        100,
        Math.max(0, round2((Number(grossRetained) / Number(startingMrrMinor)) * 100)),
      );
      nrrPercent = Math.max(0, round2((Number(netRetained) / Number(startingMrrMinor)) * 100));
    }

    const startingLogos = activeSubscriptionsCount + churnedSubscriptionsCount;
    const monthlyLogoChurnPercent =
      startingLogos > 0 ? round2((churnedSubscriptionsCount / startingLogos) * 100) : 0;

    const grossMarginPercent =
      netCollectedMinor > BigInt(0)
        ? round2((Number(grossProfitMinor) / Number(netCollectedMinor)) * 100)
        : 100;

    const effectiveChurnFraction =
      Math.max(
        monthlyLogoChurnPercent,
        REVENUE_INTELLIGENCE_DEFAULTS.LTV_MIN_CHURN_FLOOR_PCT,
      ) / 100;
    const estimatedLtvMinor =
      arpaMinor > BigInt(0)
        ? BigInt(Math.round(Number(arpaMinor) / effectiveChurnFraction))
        : BigInt(0);

    return {
      overview: {
        currency: cur,
        calculatedAt: now.toISOString(),
        totalMrrMinorUnits: totalMrrMinor.toString(),
        totalArrMinorUnits: (totalMrrMinor * BigInt(12)).toString(),
        newMrrMinorUnits: newMrrMinor.toString(),
        expansionMrrMinorUnits: expansionMrrMinor.toString(),
        contractionMrrMinorUnits: contractionMrrMinor.toString(),
        churnedMrrMinorUnits: churnedMrrMinor.toString(),
        reactivationMrrMinorUnits: reactivationMrrMinor.toString(),
        netNewMrrMinorUnits: netNewMrrMinor.toString(),
        collectedRevenueMinorUnits: collectedRevenueMinor.toString(),
        refundedMinorUnits: refundedMinor.toString(),
        taxCollectedMinorUnits: taxCollectedMinor.toString(),
        operatingCostMinorUnits: operatingCostMinor.toString(),
        grossProfitMinorUnits: grossProfitMinor.toString(),
        arpaMinorUnits: arpaMinor.toString(),
        estimatedLtvMinorUnits: estimatedLtvMinor.toString(),
        nrrPercent,
        grrPercent,
        monthlyLogoChurnPercent,
        grossMarginPercent,
        activeSubscriptionsCount,
        trialingSubscriptionsCount,
        activeEnterpriseLicencesCount,
      },
      newSubscriptionsCount,
      churnedSubscriptionsCount,
    };
  }

  async getOverview(currency?: string): Promise<RevenueIntelligenceOverview> {
    const { overview } = await this.computeMetrics(currency);
    return overview;
  }

  async computeDailySnapshot(input?: { snapshotDate?: string; currency?: string }) {
    const cur = normalizeCurrency(input?.currency);
    const snapshotDate = toUtcDateOnly(input?.snapshotDate);
    const { overview, newSubscriptionsCount, churnedSubscriptionsCount } =
      await this.computeMetrics(cur);

    const payload = {
      totalMrrMinorUnits: BigInt(overview.totalMrrMinorUnits),
      totalArrMinorUnits: BigInt(overview.totalArrMinorUnits),
      newMrrMinorUnits: BigInt(overview.newMrrMinorUnits),
      expansionMrrMinorUnits: BigInt(overview.expansionMrrMinorUnits),
      contractionMrrMinorUnits: BigInt(overview.contractionMrrMinorUnits),
      churnedMrrMinorUnits: BigInt(overview.churnedMrrMinorUnits),
      reactivationMrrMinorUnits: BigInt(overview.reactivationMrrMinorUnits),
      collectedRevenueMinorUnits: BigInt(overview.collectedRevenueMinorUnits),
      refundedMinorUnits: BigInt(overview.refundedMinorUnits),
      taxCollectedMinorUnits: BigInt(overview.taxCollectedMinorUnits),
      operatingCostMinorUnits: BigInt(overview.operatingCostMinorUnits),
      activeSubscriptionsCount: overview.activeSubscriptionsCount,
      trialingSubscriptionsCount: overview.trialingSubscriptionsCount,
      newSubscriptionsCount,
      churnedSubscriptionsCount,
      activeEnterpriseLicencesCount: overview.activeEnterpriseLicencesCount,
      arpaMinorUnits: BigInt(overview.arpaMinorUnits),
      nrrPercent: overview.nrrPercent,
      grrPercent: overview.grrPercent,
      grossMarginPercent: overview.grossMarginPercent,
      calculatedAt: new Date(),
      metadata: {
        monthlyLogoChurnPercent: overview.monthlyLogoChurnPercent,
        estimatedLtvMinorUnits: overview.estimatedLtvMinorUnits,
      },
    };

    const row = await this.prisma.revenueDailySnapshot.upsert({
      where: {
        snapshotDate_currency: {
          snapshotDate,
          currency: cur,
        },
      },
      create: {
        snapshotDate,
        currency: cur,
        ...payload,
      },
      update: payload,
    });

    return this.serializeSnapshot(row);
  }

  private serializeSnapshot(row: any): MrrMovementSeriesPoint & Record<string, any> {
    const totalMrr = BigInt(row.totalMrrMinorUnits || 0);
    const netNew =
      BigInt(row.newMrrMinorUnits || 0) +
      BigInt(row.expansionMrrMinorUnits || 0) +
      BigInt(row.reactivationMrrMinorUnits || 0) -
      BigInt(row.contractionMrrMinorUnits || 0) -
      BigInt(row.churnedMrrMinorUnits || 0);

    return {
      id: row.id,
      snapshotDate:
        row.snapshotDate instanceof Date
          ? row.snapshotDate.toISOString().slice(0, 10)
          : String(row.snapshotDate).slice(0, 10),
      currency: row.currency,
      totalMrrMinorUnits: totalMrr.toString(),
      totalArrMinorUnits: BigInt(row.totalArrMinorUnits || 0).toString(),
      newMrrMinorUnits: BigInt(row.newMrrMinorUnits || 0).toString(),
      expansionMrrMinorUnits: BigInt(row.expansionMrrMinorUnits || 0).toString(),
      contractionMrrMinorUnits: BigInt(row.contractionMrrMinorUnits || 0).toString(),
      churnedMrrMinorUnits: BigInt(row.churnedMrrMinorUnits || 0).toString(),
      reactivationMrrMinorUnits: BigInt(row.reactivationMrrMinorUnits || 0).toString(),
      netNewMrrMinorUnits: netNew.toString(),
      collectedRevenueMinorUnits: BigInt(row.collectedRevenueMinorUnits || 0).toString(),
      refundedMinorUnits: BigInt(row.refundedMinorUnits || 0).toString(),
      taxCollectedMinorUnits: BigInt(row.taxCollectedMinorUnits || 0).toString(),
      operatingCostMinorUnits: BigInt(row.operatingCostMinorUnits || 0).toString(),
      arpaMinorUnits: BigInt(row.arpaMinorUnits || 0).toString(),
      activeSubscriptionsCount: row.activeSubscriptionsCount,
      trialingSubscriptionsCount: row.trialingSubscriptionsCount,
      newSubscriptionsCount: row.newSubscriptionsCount,
      churnedSubscriptionsCount: row.churnedSubscriptionsCount,
      activeEnterpriseLicencesCount: row.activeEnterpriseLicencesCount,
      nrrPercent: Number(row.nrrPercent || 0),
      grrPercent: Number(row.grrPercent || 0),
      grossMarginPercent: Number(row.grossMarginPercent || 0),
      calculatedAt: row.calculatedAt,
    };
  }

  async listDailySnapshots(
    currency?: string,
    days: number = REVENUE_INTELLIGENCE_DEFAULTS.DEFAULT_WINDOW_DAYS,
  ): Promise<MrrMovementSeriesPoint[]> {
    const cur = normalizeCurrency(currency);
    const clampedDays = Math.min(Math.max(Number(days) || 30, 1), 365);
    const since = new Date(Date.now() - clampedDays * 24 * 60 * 60 * 1000);

    const rows = await this.prisma.revenueDailySnapshot.findMany({
      where: {
        currency: cur,
        snapshotDate: { gte: since },
      },
      orderBy: { snapshotDate: 'asc' },
      take: clampedDays,
    });

    return rows.map((r) => this.serializeSnapshot(r));
  }

  async getCohortRetention(
    currency?: string,
    months: number = REVENUE_INTELLIGENCE_DEFAULTS.DEFAULT_COHORT_MONTHS,
  ): Promise<CohortRetentionRow[]> {
    const cur = normalizeCurrency(currency);
    const monthCount = Math.min(Math.max(Number(months) || 6, 1), 24);
    const cutoff = new Date();
    cutoff.setUTCMonth(cutoff.getUTCMonth() - monthCount);

    const subscriptions = await this.prisma.saasSubscription.findMany({
      where: {
        currency: { equals: cur, mode: 'insensitive' },
        startDate: { gte: cutoff },
      },
      select: {
        organisationId: true,
        status: true,
        billingCycle: true,
        currentPrice: true,
        startDate: true,
      },
      take: 5000,
    });

    const buckets = new Map<
      string,
      {
        startOrgs: Set<string>;
        retainedOrgs: Set<string>;
        startingMrr: bigint;
        currentMrr: bigint;
      }
    >();

    for (const sub of subscriptions || []) {
      const cohortMonth = toMonthKey(new Date(sub.startDate));
      const bucket = buckets.get(cohortMonth) || {
        startOrgs: new Set<string>(),
        retainedOrgs: new Set<string>(),
        startingMrr: BigInt(0),
        currentMrr: BigInt(0),
      };
      const monthly = this.normalizeToMonthlyMinorUnits(sub.currentPrice, sub.billingCycle);
      bucket.startOrgs.add(sub.organisationId);
      bucket.startingMrr += monthly;

      const statusLower = String(sub.status || '').toLowerCase();
      if (statusLower === 'active' || statusLower === 'trial' || statusLower === 'trialing') {
        bucket.retainedOrgs.add(sub.organisationId);
        bucket.currentMrr += monthly;
      }

      buckets.set(cohortMonth, bucket);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([cohortMonth, b]) => {
        const startingOrganisations = b.startOrgs.size;
        const retainedOrganisations = b.retainedOrgs.size;
        const logoRetentionPercent =
          startingOrganisations > 0
            ? round2((retainedOrganisations / startingOrganisations) * 100)
            : 0;
        const netDollarRetentionPercent =
          b.startingMrr > BigInt(0)
            ? round2((Number(b.currentMrr) / Number(b.startingMrr)) * 100)
            : 100;
        const grossDollarRetentionPercent = Math.min(100, netDollarRetentionPercent);

        return {
          cohortMonth,
          startingOrganisations,
          startingMrrMinorUnits: b.startingMrr.toString(),
          retainedOrganisations,
          currentMrrMinorUnits: b.currentMrr.toString(),
          logoRetentionPercent,
          netDollarRetentionPercent,
          grossDollarRetentionPercent,
        };
      });
  }

  async getRevenueRecognitionSchedule(
    currency?: string,
    months: number = REVENUE_INTELLIGENCE_DEFAULTS.DEFAULT_COHORT_MONTHS,
  ): Promise<RevenueRecognitionRow[]> {
    const cur = normalizeCurrency(currency);
    const monthCount = Math.min(Math.max(Number(months) || 6, 1), 24);
    const cutoff = new Date();
    cutoff.setUTCMonth(cutoff.getUTCMonth() - monthCount);

    const [invoices, creditNotes] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: { notIn: ['draft', 'DRAFT', 'voided', 'VOIDED'] },
          createdAt: { gte: cutoff },
        },
        select: {
          subtotalMinorUnits: true,
          taxMinorUnits: true,
          amountPaidMinorUnits: true,
          balanceDueMinorUnits: true,
          subtotal: true,
          taxAmount: true,
          paidAmount: true,
          issuedAt: true,
          createdAt: true,
        },
        take: 5000,
      }),
      this.prisma.creditNote.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: { in: ['ISSUED', 'APPLIED'] },
          createdAt: { gte: cutoff },
        },
        select: {
          subtotalMinorUnits: true,
          totalMinorUnits: true,
          issuedAt: true,
          createdAt: true,
        },
        take: 2000,
      }),
    ]);

    const periods = new Map<
      string,
      {
        invoicedSubtotal: bigint;
        taxLiability: bigint;
        recognized: bigint;
        deferred: bigint;
        credits: bigint;
        invoiceCount: number;
      }
    >();

    const getBucket = (period: string) => {
      let b = periods.get(period);
      if (!b) {
        b = {
          invoicedSubtotal: BigInt(0),
          taxLiability: BigInt(0),
          recognized: BigInt(0),
          deferred: BigInt(0),
          credits: BigInt(0),
          invoiceCount: 0,
        };
        periods.set(period, b);
      }
      return b;
    };

    for (const inv of invoices || []) {
      const period = toMonthKey(new Date(inv.issuedAt || inv.createdAt));
      const b = getBucket(period);
      const subMinor =
        BigInt(inv.subtotalMinorUnits || 0) > BigInt(0)
          ? BigInt(inv.subtotalMinorUnits)
          : decimalToMinorUnits(inv.subtotal);
      const taxMinor =
        BigInt(inv.taxMinorUnits || 0) > BigInt(0)
          ? BigInt(inv.taxMinorUnits)
          : decimalToMinorUnits(inv.taxAmount);
      const paidTotalMinor =
        BigInt(inv.amountPaidMinorUnits || 0) > BigInt(0)
          ? BigInt(inv.amountPaidMinorUnits)
          : decimalToMinorUnits(inv.paidAmount);

      const recognizedExTax =
        paidTotalMinor > taxMinor ? paidTotalMinor - taxMinor : paidTotalMinor;
      const deferredExTax =
        subMinor > recognizedExTax ? subMinor - recognizedExTax : BigInt(0);

      b.invoicedSubtotal += subMinor;
      b.taxLiability += taxMinor;
      b.recognized += recognizedExTax;
      b.deferred += deferredExTax;
      b.invoiceCount += 1;
    }

    for (const cn of creditNotes || []) {
      const period = toMonthKey(new Date(cn.issuedAt || cn.createdAt));
      const b = getBucket(period);
      const creditMinor =
        BigInt(cn.subtotalMinorUnits || 0) > BigInt(0)
          ? BigInt(cn.subtotalMinorUnits)
          : BigInt(cn.totalMinorUnits || 0);
      b.credits += creditMinor;
    }

    return Array.from(periods.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([fiscalPeriod, b]) => {
        const netRecognized = b.recognized - b.credits;
        return {
          fiscalPeriod,
          currency: cur,
          invoicedSubtotalMinorUnits: b.invoicedSubtotal.toString(),
          taxLiabilityMinorUnits: b.taxLiability.toString(),
          recognizedRevenueMinorUnits: b.recognized.toString(),
          deferredRevenueMinorUnits: b.deferred.toString(),
          refundsAndCreditsMinorUnits: b.credits.toString(),
          netRecognizedRevenueMinorUnits: netRecognized.toString(),
          invoiceCount: b.invoiceCount,
        };
      });
  }
}
