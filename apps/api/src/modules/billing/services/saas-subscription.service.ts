import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SaasPlanService } from './saas-plan.service';
import { SaasEntitlementService } from './saas-entitlement.service';
import { SaasInvoiceService } from './saas-invoice.service';
import { SaasCouponService } from './saas-coupon.service';
import { SaasTaxService } from './saas-tax.service';
import {
  SubscribeDto,
  ChangePlanDto,
  CancelSubscriptionDto,
  BillingPreviewDto,
} from '../dto/billing.dto';
import { Prisma } from '@prisma/client';
import { BillingCycle, SubscriptionStatus } from '@flowreach/shared';

@Injectable()
export class SaasSubscriptionService {
  private readonly logger = new Logger(SaasSubscriptionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly planService: SaasPlanService,
    private readonly entitlementService: SaasEntitlementService,
    private readonly invoiceService: SaasInvoiceService,
    private readonly couponService: SaasCouponService,
    private readonly taxService: SaasTaxService,
  ) {}

  async getActiveSubscription(organisationId: string) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { notIn: ['cancelled', 'expired'] },
      },
      include: {
        plan: true,
        history: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!sub) {
      const freePlan = await this.prisma.saasPlan.findUnique({ where: { code: 'free' } });
      if (freePlan) {
        return this.createDefaultFreeSubscription(organisationId, freePlan);
      }
    }

    return sub;
  }

  private async createDefaultFreeSubscription(organisationId: string, freePlan: any) {
    const now = new Date();
    const periodEnd = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate());

    const sub = await this.prisma.saasSubscription.create({
      data: {
        organisationId,
        planId: freePlan.id,
        status: 'active',
        billingCycle: 'monthly',
        currency: freePlan.currency,
        currentPrice: new Prisma.Decimal(0),
        startDate: now,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        paymentProvider: 'stripe',
      },
      include: { plan: true },
    });

    await this.entitlementService.syncEntitlementsFromPlan(organisationId, freePlan.id, sub.id);
    return sub;
  }

  async subscribe(organisationId: string, dto: SubscribeDto, userId?: string) {
    const plan = await this.planService.getPlanById(dto.planId);
    const cycle = dto.billingCycle || 'monthly';
    const now = new Date();

    let cycleDurationDays = 30;
    let basePrice = Number(plan.monthlyPrice);
    if (cycle === 'annual') {
      cycleDurationDays = 365;
      basePrice = Number(plan.annualPrice);
    } else if (cycle === 'quarterly') {
      cycleDurationDays = 90;
      basePrice = Number(plan.quarterlyPrice || Number(plan.monthlyPrice) * 3);
    }

    let discountAmount = 0;
    let couponId: string | undefined;
    if (dto.couponCode) {
      const couponResult = await this.couponService.validateAndApplyCoupon(
        { code: dto.couponCode, planId: plan.id },
        basePrice,
      );
      discountAmount = couponResult.discountAmount;
      couponId = couponResult.couponId;
    }

    const tax = await this.taxService.getTaxForCountry('US');
    const taxRate = tax ? Number(tax.taxRate) : 0;

    const hasTrial = (plan.trialDurationDays ?? 14) > 0 && plan.category !== 'free';
    const trialDays = plan.trialDurationDays ?? 14;
    const trialEndDate = hasTrial
      ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000)
      : undefined;

    const periodEndDate = new Date(
      now.getTime() + (hasTrial ? trialDays : cycleDurationDays) * 24 * 60 * 60 * 1000,
    );

    const initialStatus: SubscriptionStatus =
      plan.category === 'free' ? 'active' : hasTrial ? 'trial' : 'pending_payment';

    const existingSub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { notIn: ['cancelled', 'expired'] } },
    });

    let subscription;
    if (existingSub) {
      subscription = await this.prisma.saasSubscription.update({
        where: { id: existingSub.id },
        data: {
          planId: plan.id,
          status: initialStatus,
          billingCycle: cycle,
          currency: plan.currency,
          currentPrice: new Prisma.Decimal(basePrice),
          trialStartDate: hasTrial ? now : null,
          trialEndDate: trialEndDate || null,
          currentPeriodStart: now,
          currentPeriodEnd: periodEndDate,
          paymentProvider: dto.preferredGateway || 'stripe',
        },
      });

      await this.prisma.saasSubscriptionHistory.create({
        data: {
          subscriptionId: subscription.id,
          organisationId,
          fromPlanId: existingSub.planId,
          toPlanId: plan.id,
          action: 'upgraded',
          previousStatus: existingSub.status,
          newStatus: initialStatus,
          reason: 'Subscription plan change or initial checkout',
          performedById: userId || null,
        },
      });
    } else {
      subscription = await this.prisma.saasSubscription.create({
        data: {
          organisationId,
          planId: plan.id,
          status: initialStatus,
          billingCycle: cycle,
          currency: plan.currency,
          currentPrice: new Prisma.Decimal(basePrice),
          startDate: now,
          trialStartDate: hasTrial ? now : null,
          trialEndDate: trialEndDate || null,
          currentPeriodStart: now,
          currentPeriodEnd: periodEndDate,
          paymentProvider: dto.preferredGateway || 'stripe',
        },
      });

      await this.prisma.saasSubscriptionHistory.create({
        data: {
          subscriptionId: subscription.id,
          organisationId,
          fromPlanId: null,
          toPlanId: plan.id,
          action: 'created',
          previousStatus: 'none',
          newStatus: initialStatus,
          reason: 'Initial subscription creation',
          performedById: userId || null,
        },
      });
    }

    await this.entitlementService.syncEntitlementsFromPlan(organisationId, plan.id, subscription.id);

    const invoice = await this.invoiceService.generateInvoice({
      organisationId,
      subscriptionId: subscription.id,
      lineItems: [
        {
          description: `${plan.name} (${cycle.toUpperCase()} Cycle)`,
          quantity: dto.seatCount || 1,
          unitPrice: basePrice,
          amount: basePrice * (dto.seatCount || 1),
          isOverage: false,
        },
      ],
      currency: plan.currency,
      discountAmount,
      taxRatePercentage: taxRate,
      billingReason: hasTrial ? 'trial_creation' : 'subscription_cycle',
      periodStart: now,
      periodEnd: periodEndDate,
    });

    if (couponId) {
      await this.couponService.recordRedemption(couponId, organisationId, discountAmount);
    }

    return {
      subscription,
      invoice,
    };
  }

  async calculateProration(
    currentSub: any,
    newPlan: any,
    newCycle: BillingCycle,
  ): Promise<{
    daysRemaining: number;
    totalDays: number;
    unusedCredit: number;
    newCycleAmount: number;
    proratedDue: number;
  }> {
    const now = new Date();
    const periodEnd = new Date(currentSub.currentPeriodEnd);
    const periodStart = new Date(currentSub.currentPeriodStart);

    const totalDays = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / (1000 * 3600 * 24)));
    const daysRemaining = Math.max(0, Math.round((periodEnd.getTime() - now.getTime()) / (1000 * 3600 * 24)));

    const currentPrice = Number(currentSub.currentPrice);
    const unusedCredit = Number(((daysRemaining / totalDays) * currentPrice).toFixed(2));

    let newCycleAmount = Number(newPlan.monthlyPrice);
    if (newCycle === 'annual') newCycleAmount = Number(newPlan.annualPrice);
    else if (newCycle === 'quarterly') newCycleAmount = Number(newPlan.quarterlyPrice || Number(newPlan.monthlyPrice) * 3);

    const proratedDue = Math.max(0, Number((newCycleAmount - unusedCredit).toFixed(2)));

    return {
      daysRemaining,
      totalDays,
      unusedCredit,
      newCycleAmount,
      proratedDue,
    };
  }

  async calculatePreview(organisationId: string, dto: BillingPreviewDto) {
    const newPlan = await this.planService.getPlanById(dto.planId);
    const cycle = dto.billingCycle || 'monthly';
    const currentSub = await this.getActiveSubscription(organisationId);

    let baseAmount = Number(newPlan.monthlyPrice);
    if (cycle === 'annual') baseAmount = Number(newPlan.annualPrice);
    else if (cycle === 'quarterly') baseAmount = Number(newPlan.quarterlyPrice || Number(newPlan.monthlyPrice) * 3);

    let discountAmount = 0;
    if (dto.couponCode) {
      const couponResult = await this.couponService.validateAndApplyCoupon(
        { code: dto.couponCode, planId: newPlan.id },
        baseAmount,
      );
      discountAmount = couponResult.discountAmount;
    }

    let proration = null;
    let amountToPay = baseAmount;

    if (currentSub && currentSub.status === 'active' && currentSub.planId !== newPlan.id) {
      proration = await this.calculateProration(currentSub, newPlan, cycle);
      amountToPay = proration.proratedDue;
    }

    const subtotal = Math.max(0, amountToPay - discountAmount);
    const taxRate = 7.5;
    const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    return {
      plan: {
        id: newPlan.id,
        name: newPlan.name,
        code: newPlan.code,
        tier: newPlan.category,
      },
      billingCycle: cycle,
      currency: newPlan.currency,
      baseAmount,
      discountAmount,
      proration,
      subtotal,
      taxRate,
      taxAmount,
      totalAmount,
    };
  }

  async changePlan(organisationId: string, dto: ChangePlanDto, userId?: string) {
    const currentSub = await this.getActiveSubscription(organisationId);
    if (!currentSub) {
      throw new NotFoundException('No active subscription found to modify');
    }

    const newPlan = await this.planService.getPlanById(dto.newPlanId);
    const cycle = dto.billingCycle || (currentSub.billingCycle as BillingCycle);

    const proration = await this.calculateProration(currentSub, newPlan, cycle);
    const now = new Date();
    const cycleDays = cycle === 'annual' ? 365 : cycle === 'quarterly' ? 90 : 30;
    const periodEnd = new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);

    const updatedSub = await this.prisma.saasSubscription.update({
      where: { id: currentSub.id },
      data: {
        planId: newPlan.id,
        billingCycle: cycle,
        currentPrice: new Prisma.Decimal(proration.newCycleAmount),
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
      include: { plan: true },
    });

    await this.prisma.saasSubscriptionHistory.create({
      data: {
        subscriptionId: currentSub.id,
        organisationId,
        fromPlanId: currentSub.planId,
        toPlanId: newPlan.id,
        action: 'upgraded',
        previousStatus: currentSub.status,
        newStatus: currentSub.status,
        proratedAmount: new Prisma.Decimal(proration.proratedDue),
        reason: `Plan changed to ${newPlan.name} with proration applied`,
        performedById: userId || null,
      },
    });

    await this.entitlementService.syncEntitlementsFromPlan(organisationId, newPlan.id, currentSub.id);

    let prorationInvoice = null;
    if (proration.proratedDue > 0) {
      prorationInvoice = await this.invoiceService.generateInvoice({
        organisationId,
        subscriptionId: currentSub.id,
        lineItems: [
          {
            description: `Plan Upgrade to ${newPlan.name} (Credit for ${proration.daysRemaining} unused days: $${proration.unusedCredit})`,
            quantity: 1,
            unitPrice: proration.proratedDue,
            amount: proration.proratedDue,
            isOverage: false,
          },
        ],
        currency: newPlan.currency,
        billingReason: 'plan_upgrade_proration',
        periodStart: now,
        periodEnd,
      });
    }

    return {
      subscription: updatedSub,
      proration,
      invoice: prorationInvoice,
    };
  }

  async cancelSubscription(organisationId: string, dto: CancelSubscriptionDto, userId?: string) {
    const currentSub = await this.getActiveSubscription(organisationId);
    if (!currentSub) {
      throw new NotFoundException('No active subscription found to cancel');
    }

    const now = new Date();
    const effectiveDate = dto.immediate ? now : currentSub.currentPeriodEnd;
    const newStatus = dto.immediate ? 'cancelled' : currentSub.status;

    const updated = await this.prisma.saasSubscription.update({
      where: { id: currentSub.id },
      data: {
        status: newStatus,
        cancelAtPeriodEnd: !dto.immediate,
        cancelledAt: now,
        cancellationReason: dto.reason || 'User initiated cancellation',
      },
    });

    await this.prisma.saasSubscriptionHistory.create({
      data: {
        subscriptionId: currentSub.id,
        organisationId,
        fromPlanId: currentSub.planId,
        toPlanId: currentSub.planId,
        action: 'cancelled',
        previousStatus: currentSub.status,
        newStatus,
        reason: `Cancelled: ${dto.reason || 'No reason provided'} (Effective: ${effectiveDate.toISOString()})`,
        performedById: userId || null,
      },
    });

    return updated;
  }
}
