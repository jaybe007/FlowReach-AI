// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION TRIAL ENGINE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { Prisma } from '@prisma/client';
import {
  SUBSCRIPTION_STATUS,
} from '@flowreach/shared';

@Injectable()
export class SubscriptionTrialService {
  private readonly logger = new Logger(SubscriptionTrialService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
  ) {}

  /**
   * Starts a free trial for an organization on a given plan.
   */
  async startTrial(
    organisationId: string,
    planId: string,
    trialDays = 14,
    context?: { userId?: string; isAdminOverride?: boolean },
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });
    if (!org) throw new NotFoundException(`Organisation "${organisationId}" not found.`);

    // 1. Prevent duplicate active subscriptions
    const existing = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: [SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.TRIALING] },
      },
    });

    if (existing && !context?.isAdminOverride) {
      throw new ConflictException(
        `Organisation already has an active subscription or trial (${existing.id}).`,
      );
    }

    const plan = await this.prisma.saasPlan.findFirst({
      where: { OR: [{ id: planId }, { code: planId.toLowerCase() }] },
    });
    if (!plan || !plan.isActive) {
      throw new NotFoundException(`Plan "${planId}" not found or inactive.`);
    }

    const now = new Date();
    const trialEndDate = new Date(now.getTime() + trialDays * 86400000);

    const subscription = await this.prisma.saasSubscription.create({
      data: {
        organisationId,
        planId: plan.id,
        planVersionNumber: plan.version || 1,
        status: SUBSCRIPTION_STATUS.TRIALING,
        billingCycle: 'monthly',
        currency: 'USD',
        currentPrice: new Prisma.Decimal(0),
        currentPeriodStart: now,
        currentPeriodEnd: trialEndDate,
        trialStartDate: now,
        trialEndDate,
        autoRenew: false,
        provisioningStatus: 'PENDING',
      },
    });

    // Provision trial quotas
    await this.provisioningService.provisionSubscription(subscription.id, {
      userId: context?.userId,
      force: true,
    });

    // History & Audit
    await this.prisma.saasSubscriptionHistory.create({
      data: {
        subscriptionId: subscription.id,
        organisationId,
        fromPlanId: null,
        toPlanId: plan.id,
        action: 'trial_started',
        previousStatus: 'none',
        newStatus: SUBSCRIPTION_STATUS.TRIALING,
        reason: `Started ${trialDays}-day free trial of plan ${plan.name}`,
        performedById: context?.userId || null,
      },
    });

    await this.auditService.log({
      action: 'subscription.trial_started',
      resource: 'SaasSubscription',
      resourceId: subscription.id,
      organisationId,
      userId: context?.userId,
      details: { planCode: plan.code, trialDays, trialEndDate },
    });

    this.logger.log(`Trial started for org ${organisationId} on plan ${plan.code}`);

    return {
      success: true,
      subscriptionId: subscription.id,
      planName: plan.name,
      trialDays,
      trialEndDate,
      status: SUBSCRIPTION_STATUS.TRIALING,
    };
  }

  /**
   * Evaluates the status of an ongoing trial.
   */
  async getTrialStatus(subscriptionId: string) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status !== SUBSCRIPTION_STATUS.TRIALING) {
      return {
        isTrialing: false,
        status: sub.status,
        planName: sub.plan.name,
      };
    }

    const now = new Date();
    const trialEndDate = sub.trialEndDate || sub.currentPeriodEnd || now;
    const remainingMs = Math.max(0, trialEndDate.getTime() - now.getTime());
    const daysRemaining = Math.ceil(remainingMs / 86400000);
    const isExpired = now > trialEndDate;

    return {
      isTrialing: true,
      subscriptionId: sub.id,
      planName: sub.plan.name,
      trialEndDate,
      daysRemaining,
      isExpired,
      canConvert: true,
    };
  }

  /**
   * Converts a trialing subscription to a full paid active subscription.
   */
  async convertTrialToPaid(
    subscriptionId: string,
    targetBillingInterval?: string,
    context?: { userId?: string },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status !== SUBSCRIPTION_STATUS.TRIALING) {
      throw new BadRequestException(`Subscription is in status "${sub.status}", not TRIALING.`);
    }

    const now = new Date();
    const interval = targetBillingInterval || sub.billingCycle || 'monthly';
    const durationDays = interval === 'annual' ? 365 : interval === 'quarterly' ? 90 : 30;
    const newPeriodEnd = new Date(now.getTime() + durationDays * 86400000);

    const price = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: sub.planId,
        currency: sub.currency,
        billingInterval: interval,
        status: 'ACTIVE',
      },
      orderBy: { version: 'desc' },
    });

    const currentPriceDecimal = price
      ? Number(price.amountDecimal)
      : interval === 'annual'
      ? Number(sub.plan.annualPrice)
      : Number(sub.plan.monthlyPrice);

    const updated = await this.prisma.saasSubscription.update({
      where: { id: sub.id },
      data: {
        status: SUBSCRIPTION_STATUS.ACTIVE,
        billingCycle: interval,
        priceId: price?.id,
        currentPrice: new Prisma.Decimal(currentPriceDecimal),
        currentPeriodStart: now,
        currentPeriodEnd: newPeriodEnd,
        trialEndDate: null,
        autoRenew: true,
      },
    });

    await this.prisma.saasSubscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        organisationId: sub.organisationId,
        fromPlanId: sub.planId,
        toPlanId: sub.planId,
        action: 'trial_converted',
        previousStatus: SUBSCRIPTION_STATUS.TRIALING,
        newStatus: SUBSCRIPTION_STATUS.ACTIVE,
        reason: `Trial converted to active subscription on ${interval} interval.`,
        performedById: context?.userId || null,
      },
    });

    // Re-provision full quotas
    await this.provisioningService.provisionSubscription(sub.id, {
      userId: context?.userId,
      force: true,
    });

    await this.auditService.log({
      action: 'subscription.trial_converted',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: { planCode: sub.plan.code, interval, newPeriodEnd },
    });

    return {
      success: true,
      subscriptionId: sub.id,
      status: updated.status,
      currentPeriodStart: now,
      currentPeriodEnd: newPeriodEnd,
      currentPrice: currentPriceDecimal,
    };
  }

  /**
   * Expires overdue trials that have not converted.
   */
  async expireOverdueTrials() {
    const now = new Date();
    const overdueTrials = await this.prisma.saasSubscription.findMany({
      where: {
        status: SUBSCRIPTION_STATUS.TRIALING,
        trialEndDate: { lt: now },
      },
    });

    const expiredIds: string[] = [];
    for (const trial of overdueTrials) {
      await this.prisma.saasSubscription.update({
        where: { id: trial.id },
        data: { status: SUBSCRIPTION_STATUS.EXPIRED },
      });

      await this.prisma.saasSubscriptionHistory.create({
        data: {
          subscriptionId: trial.id,
          organisationId: trial.organisationId,
          fromPlanId: trial.planId,
          toPlanId: trial.planId,
          action: 'trial_expired',
          previousStatus: SUBSCRIPTION_STATUS.TRIALING,
          newStatus: SUBSCRIPTION_STATUS.EXPIRED,
          reason: 'Trial period expired without conversion to paid plan.',
        },
      });

      expiredIds.push(trial.id);
    }

    if (expiredIds.length > 0) {
      this.logger.log(`Expired ${expiredIds.length} overdue trials.`);
    }

    return { expiredCount: expiredIds.length, expiredSubscriptionIds: expiredIds };
  }
}
