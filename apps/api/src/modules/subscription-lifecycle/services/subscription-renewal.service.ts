// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION RENEWAL ENGINE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { Prisma } from '@prisma/client';
import {
  SUBSCRIPTION_STATUS,
  RENEWAL_SCHEDULE_STATUS,
} from '@flowreach/shared';

@Injectable()
export class SubscriptionRenewalService {
  private readonly logger = new Logger(SubscriptionRenewalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
  ) {}

  /**
   * Executes a scheduled or manual renewal for a subscription.
   */
  async renewSubscription(
    subscriptionId: string,
    context?: { userId?: string; isManual?: boolean },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (
      sub.status !== SUBSCRIPTION_STATUS.ACTIVE &&
      sub.status !== SUBSCRIPTION_STATUS.PAST_DUE
    ) {
      throw new BadRequestException(
        `Cannot renew subscription in status "${sub.status}". Only ACTIVE or PAST_DUE subscriptions can be renewed.`,
      );
    }

    const now = new Date();
    const cycle = sub.billingCycle || 'monthly';
    const cycleDays = cycle === 'annual' ? 365 : cycle === 'quarterly' ? 90 : 30;

    // Period calculation
    const baseDate = sub.currentPeriodEnd && sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
    const newPeriodStart = baseDate;
    const newPeriodEnd = new Date(baseDate.getTime() + cycleDays * 86400000);

    // Grandfathered pricing check
    let renewedPriceDecimal = Number(sub.currentPrice ?? sub.plan.monthlyPrice);

    if (!sub.isGrandfathered && sub.priceId) {
      const activePrice = await this.prisma.commercialPrice.findUnique({
        where: { id: sub.priceId },
      });
      if (activePrice && activePrice.status === 'ACTIVE') {
        renewedPriceDecimal = Number(activePrice.amountDecimal);
      }
    }

    const updatedSub = await this.prisma.$transaction(async (tx) => {
      // 1. Advance period on subscription
      const updated = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: SUBSCRIPTION_STATUS.ACTIVE,
          currentPeriodStart: newPeriodStart,
          currentPeriodEnd: newPeriodEnd,
          renewedAt: now,
          renewalCount: (sub.renewalCount || 0) + 1,
          currentPrice: new Prisma.Decimal(renewedPriceDecimal),
        },
      });

      // 2. Mark existing renewal schedule as PROCESSED
      await tx.subscriptionRenewalSchedule.updateMany({
        where: {
          subscriptionId: sub.id,
          status: 'SCHEDULED',
        },
        data: {
          status: 'PROCESSED',
          processedAt: now,
        },
      });

      // 3. Create next renewal schedule
      await tx.subscriptionRenewalSchedule.create({
        data: {
          organisationId: sub.organisationId,
          subscriptionId: sub.id,
          scheduledRenewalDate: newPeriodEnd,
          billingInterval: cycle,
          lockedPriceAmount: new Prisma.Decimal(renewedPriceDecimal),
          lockedPriceCurrency: sub.currency,
          lockedPlanVersion: sub.planVersionNumber || sub.plan.version || 1,
          autoRenew: Boolean(sub.autoRenew),
          status: 'SCHEDULED',
        },
      });

      // 4. Record history
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'renewed',
          previousStatus: sub.status,
          newStatus: SUBSCRIPTION_STATUS.ACTIVE,
          reason: `Subscription renewed for cycle ${cycle} (Renewal #${updated.renewalCount}). Period: ${newPeriodStart.toISOString()} -> ${newPeriodEnd.toISOString()}`,
          performedById: context?.userId || null,
        },
      });

      return updated;
    });

    // 5. Refresh workflow quotas for new period
    await this.provisioningService.provisionSubscription(sub.id, {
      userId: context?.userId,
      force: true,
    });

    // 6. Audit log
    await this.auditService.log({
      action: 'subscription.renewed',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        renewalCount: updatedSub.renewalCount,
        newPeriodStart,
        newPeriodEnd,
        cycle,
        isManual: Boolean(context?.isManual),
      },
    });

    this.logger.log(
      `Subscription ${sub.id} renewed successfully for org ${sub.organisationId}. Next renewal: ${newPeriodEnd.toISOString()}`,
    );

    return {
      success: true,
      subscriptionId: sub.id,
      renewalCount: updatedSub.renewalCount,
      currentPeriodStart: newPeriodStart,
      currentPeriodEnd: newPeriodEnd,
      renewedAt: now,
      status: updatedSub.status,
    };
  }

  /**
   * Sets or updates the auto-renew preference for a subscription.
   */
  async setAutoRenew(subscriptionId: string, autoRenew: boolean, context?: { userId?: string }) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    const updated = await this.prisma.saasSubscription.update({
      where: { id: subscriptionId },
      data: { autoRenew },
    });

    await this.auditService.log({
      action: 'subscription.renewed',
      resource: 'SaasSubscription',
      resourceId: subscriptionId,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: { autoRenew },
    });

    return {
      success: true,
      subscriptionId,
      autoRenew: updated.autoRenew,
    };
  }

  /**
   * Retrieves renewal schedules for a subscription.
   */
  async getRenewalSchedule(subscriptionId: string) {
    const schedules = await this.prisma.subscriptionRenewalSchedule.findMany({
      where: { subscriptionId },
      orderBy: { scheduledRenewalDate: 'desc' },
    });
    return schedules;
  }
}
