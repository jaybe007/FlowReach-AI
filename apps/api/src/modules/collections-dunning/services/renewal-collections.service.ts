// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: RENEWAL & COLLECTIONS ORCHESTRATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AGING_BUCKET_LABELS,
  AgingBucketKey,
  ArAgingReportResponse,
  CollectionsOverviewMetrics,
  OverdueInvoiceCollectionItem,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { SubscriptionRenewalService } from '../../subscription-lifecycle/services/subscription-renewal.service';
import { CommercialNotificationService } from './commercial-notification.service';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RenewalCollectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly renewalService: SubscriptionRenewalService,
    private readonly notificationService: CommercialNotificationService,
  ) {}

  private classifyAgingBucket(daysOverdue: number): AgingBucketKey {
    if (daysOverdue <= 0) return 'CURRENT';
    if (daysOverdue <= 15) return 'DAYS_1_15';
    if (daysOverdue <= 30) return 'DAYS_16_30';
    if (daysOverdue <= 60) return 'DAYS_31_60';
    return 'DAYS_60_PLUS';
  }

  async getCollectionsOverview(): Promise<CollectionsOverviewMetrics> {
    const now = new Date();
    const in7d = new Date(now.getTime() + 7 * DAY_MS);
    const in14d = new Date(now.getTime() + 14 * DAY_MS);
    const since30d = new Date(now.getTime() - 30 * DAY_MS);

    const [
      dunningRecords,
      openInvoices,
      upcomingRenewals7dCount,
      upcomingRenewals14dCount,
      notificationsSent30dCount,
    ] = await Promise.all([
      this.prisma.dunningExecutionRecord.findMany({
        select: { status: true, amountDueMinorUnits: true },
        take: 5000,
      }),
      this.prisma.saasInvoice.findMany({
        where: {
          status: { notIn: ['paid', 'PAID', 'voided', 'VOIDED', 'draft', 'DRAFT'] },
        },
        select: { balanceDueMinorUnits: true, dueDate: true },
        take: 5000,
      }),
      this.prisma.subscriptionRenewalSchedule.count({
        where: {
          status: 'SCHEDULED',
          scheduledRenewalDate: { lte: in7d },
        },
      }),
      this.prisma.subscriptionRenewalSchedule.count({
        where: {
          status: 'SCHEDULED',
          scheduledRenewalDate: { lte: in14d },
        },
      }),
      this.prisma.commercialNotificationLog.count({
        where: {
          status: 'SENT',
          createdAt: { gte: since30d },
        },
      }),
    ]);

    let activeDunningCount = 0;
    let pausedDunningCount = 0;
    let recoveredDunningCount = 0;
    let exhaustedDunningCount = 0;
    let amountInDunning = BigInt(0);
    let recoveredAmount = BigInt(0);

    for (const d of dunningRecords || []) {
      const amt = BigInt(d.amountDueMinorUnits || 0);
      if (d.status === 'ACTIVE') {
        activeDunningCount += 1;
        amountInDunning += amt;
      } else if (d.status === 'PAUSED') {
        pausedDunningCount += 1;
        amountInDunning += amt;
      } else if (d.status === 'RECOVERED') {
        recoveredDunningCount += 1;
        recoveredAmount += amt;
      } else if (d.status === 'EXHAUSTED') {
        exhaustedDunningCount += 1;
      }
    }

    let overdueInvoicesCount = 0;
    let overdueBalance = BigInt(0);

    for (const inv of openInvoices || []) {
      const bal = BigInt(inv.balanceDueMinorUnits || 0);
      if (bal <= BigInt(0)) continue;
      if (inv.dueDate && new Date(inv.dueDate) < now) {
        overdueInvoicesCount += 1;
        overdueBalance += bal;
      }
    }

    return {
      activeDunningCount,
      pausedDunningCount,
      recoveredDunningCount,
      exhaustedDunningCount,
      amountInDunningMinorUnits: amountInDunning.toString(),
      recoveredAmountMinorUnits: recoveredAmount.toString(),
      overdueInvoicesCount,
      overdueBalanceMinorUnits: overdueBalance.toString(),
      upcomingRenewals7dCount,
      upcomingRenewals14dCount,
      notificationsSent30dCount,
      calculatedAt: now.toISOString(),
    };
  }

  async getOverdueAgingQueue(currency?: string): Promise<ArAgingReportResponse> {
    const cur = (currency || 'USD').trim().toUpperCase();
    const now = new Date();

    const [openInvoices, activeDunning] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: { notIn: ['paid', 'PAID', 'voided', 'VOIDED', 'draft', 'DRAFT'] },
        },
        include: {
          organisation: { select: { id: true, name: true } },
        },
        take: 2000,
      }),
      this.prisma.dunningExecutionRecord.findMany({
        where: { status: { in: ['ACTIVE', 'PAUSED'] } },
        select: { subscriptionId: true },
      }),
    ]);

    const dunningSubIds = new Set(activeDunning.map((d) => d.subscriptionId));
    const bucketKeys: AgingBucketKey[] = [
      'CURRENT',
      'DAYS_1_15',
      'DAYS_16_30',
      'DAYS_31_60',
      'DAYS_60_PLUS',
    ];
    const bucketAgg = new Map<AgingBucketKey, { count: number; total: bigint }>(
      bucketKeys.map((k) => [k, { count: 0, total: BigInt(0) }]),
    );

    const items: OverdueInvoiceCollectionItem[] = [];
    let totalOverdueCount = 0;
    let totalOverdueMinor = BigInt(0);

    for (const inv of openInvoices || []) {
      const balanceMinor = BigInt(inv.balanceDueMinorUnits || 0);
      if (balanceMinor <= BigInt(0)) continue;

      const due = new Date(inv.dueDate);
      const diffMs = now.getTime() - due.getTime();
      const daysOverdue = diffMs > 0 ? Math.floor(diffMs / DAY_MS) : 0;
      const bucket = this.classifyAgingBucket(daysOverdue);

      const agg = bucketAgg.get(bucket)!;
      agg.count += 1;
      agg.total += balanceMinor;

      if (daysOverdue > 0) {
        totalOverdueCount += 1;
        totalOverdueMinor += balanceMinor;
      }

      items.push({
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        organisationId: inv.organisationId,
        organisationName: inv.organisation?.name || inv.organisationId,
        currency: inv.currency,
        balanceDueMinorUnits: balanceMinor.toString(),
        dueDate: due.toISOString(),
        daysOverdue,
        agingBucket: bucket,
        subscriptionId: inv.subscriptionId || null,
        hasActiveDunning: inv.subscriptionId ? dunningSubIds.has(inv.subscriptionId) : false,
      });
    }

    items.sort((a, b) => b.daysOverdue - a.daysOverdue);

    return {
      currency: cur,
      totalOverdueCount,
      totalOverdueMinorUnits: totalOverdueMinor.toString(),
      buckets: bucketKeys.map((k) => {
        const agg = bucketAgg.get(k)!;
        return {
          bucket: k,
          label: AGING_BUCKET_LABELS[k],
          invoiceCount: agg.count,
          balanceDueMinorUnits: agg.total.toString(),
        };
      }),
      items,
    };
  }

  async listUpcomingRenewals(daysAhead = 14) {
    const clampedDays = Math.min(Math.max(Number(daysAhead) || 14, 1), 90);
    const cutoff = new Date(Date.now() + clampedDays * DAY_MS);

    return this.prisma.subscriptionRenewalSchedule.findMany({
      where: {
        status: 'SCHEDULED',
        scheduledRenewalDate: { lte: cutoff },
      },
      orderBy: { scheduledRenewalDate: 'asc' },
      take: 200,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        subscription: {
          select: {
            id: true,
            status: true,
            billingCycle: true,
            currentPrice: true,
            currency: true,
          },
        },
      },
    });
  }

  async dispatchUpcomingRenewalReminders(windowDays = 7, dryRun = false) {
    const clampedDays = Math.min(Math.max(Number(windowDays) || 7, 1), 60);
    const cutoff = new Date(Date.now() + clampedDays * DAY_MS);

    const candidates = await this.prisma.subscriptionRenewalSchedule.findMany({
      where: {
        status: 'SCHEDULED',
        reminderSentAt: null,
        scheduledRenewalDate: { lte: cutoff },
      },
      orderBy: { scheduledRenewalDate: 'asc' },
      take: 200,
      include: {
        organisation: { select: { id: true, name: true } },
      },
    });

    if (dryRun) {
      return {
        dryRun: true,
        windowDays: clampedDays,
        candidateCount: candidates.length,
        dispatchedCount: 0,
        deduplicatedCount: 0,
        candidates: candidates.map((c) => ({
          scheduleId: c.id,
          organisationId: c.organisationId,
          organisationName: c.organisation?.name || c.organisationId,
          subscriptionId: c.subscriptionId,
          scheduledRenewalDate: c.scheduledRenewalDate,
          lockedPriceAmount: Number(c.lockedPriceAmount || 0),
          lockedPriceCurrency: c.lockedPriceCurrency,
        })),
      };
    }

    const eventType =
      clampedDays <= 3
        ? 'RENEWAL_UPCOMING_3D'
        : clampedDays <= 7
          ? 'RENEWAL_UPCOMING_7D'
          : 'RENEWAL_UPCOMING_14D';

    let dispatchedCount = 0;
    let deduplicatedCount = 0;

    for (const item of candidates) {
      const renewalDateStr = new Date(item.scheduledRenewalDate).toISOString().slice(0, 10);
      const res = await this.notificationService.dispatch({
        organisationId: item.organisationId,
        subscriptionId: item.subscriptionId,
        eventType,
        channel: 'EMAIL',
        idempotencyKey: `renewal:${item.id}:window:${clampedDays}d`,
        subject: `Upcoming Subscription Renewal (${renewalDateStr}) — FlowReach AI`,
        bodyPreview: `Your ${item.billingInterval} subscription for ${item.organisation?.name || 'your organisation'} is scheduled to renew on ${renewalDateStr} for ${item.lockedPriceCurrency} ${Number(item.lockedPriceAmount || 0).toFixed(2)}.`,
      });

      if (res.deduplicated) {
        deduplicatedCount += 1;
      } else {
        dispatchedCount += 1;
      }

      await this.prisma.subscriptionRenewalSchedule.update({
        where: { id: item.id },
        data: { reminderSentAt: new Date() },
      });
    }

    return {
      dryRun: false,
      windowDays: clampedDays,
      candidateCount: candidates.length,
      dispatchedCount,
      deduplicatedCount,
    };
  }

  async processDueRenewal(scheduleId: string, actorUserId?: string) {
    const schedule = await this.prisma.subscriptionRenewalSchedule.findUnique({
      where: { id: scheduleId },
      include: { organisation: { select: { id: true, name: true } } },
    });
    if (!schedule) {
      throw new NotFoundException(`Renewal schedule '${scheduleId}' not found.`);
    }

    const renewalResult = await this.renewalService.renewSubscription(schedule.subscriptionId, {
      userId: actorUserId,
      isManual: false,
    });

    await this.notificationService.dispatch({
      organisationId: schedule.organisationId,
      subscriptionId: schedule.subscriptionId,
      eventType: 'RENEWAL_SUCCEEDED',
      channel: 'EMAIL',
      idempotencyKey: `renewal-succeeded:${schedule.id}`,
      subject: `Subscription Renewed Successfully — ${schedule.organisation?.name || 'FlowReach AI'}`,
      bodyPreview: `Your ${schedule.billingInterval} subscription has been renewed smoothly for ${schedule.lockedPriceCurrency} ${Number(schedule.lockedPriceAmount || 0).toFixed(2)}.`,
    });

    return renewalResult;
  }
}
