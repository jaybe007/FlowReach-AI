// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION CREATION ENGINE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SubscriptionProvisioningService } from './subscription-provisioning.service';
import { CommercialPriceBookService } from '../../commercial-catalogue/services/commercial-price-book.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import {
  SUBSCRIPTION_STATUS,
  COMMERCIAL_STATUS,
  COMMERCIAL_BILLING_INTERVAL,
  SUBSCRIPTION_DOMAIN_EVENTS,
  SupportedCurrency,
  CommercialBillingInterval,
} from '@flowreach/shared';
import { CreateSubscriptionRequestDto } from '../dto/subscription-lifecycle.dto';

@Injectable()
export class SubscriptionCreationService {
  private readonly logger = new Logger(SubscriptionCreationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
    private readonly priceBookService: CommercialPriceBookService,
  ) {}

  /**
   * Creates and activates an enterprise SaaS subscription for an organization.
   */
  async createSubscription(
    organisationId: string,
    dto: CreateSubscriptionRequestDto,
    context?: { userId?: string; isAdminOverride?: boolean },
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });
    if (!org) {
      throw new NotFoundException(`Organisation "${organisationId}" not found.`);
    }

    // 1. Prevent duplicate active subscriptions unless admin override
    const existingActiveSub = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: [SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.TRIALING, SUBSCRIPTION_STATUS.CANCEL_PENDING] },
      },
    });

    if (existingActiveSub && !context?.isAdminOverride) {
      throw new ConflictException(
        `Organisation "${organisationId}" already has an active subscription (${existingActiveSub.id}). Use upgrade/downgrade to change plans.`,
      );
    }

    // 2. Resolve Plan
    const plan = await this.prisma.saasPlan.findFirst({
      where: {
        OR: [{ id: dto.planId }, { code: dto.planId.toLowerCase() }],
      },
    });

    if (!plan || (!plan.isActive && !context?.isAdminOverride)) {
      throw new NotFoundException(`Plan "${dto.planId}" not found or is inactive.`);
    }

    if (!plan.isPublic && !context?.isAdminOverride) {
      throw new BadRequestException(`Plan "${plan.name}" is a private enterprise plan requiring administrative contract setup.`);
    }

    const billingCycle = (dto.billingCycle || COMMERCIAL_BILLING_INTERVAL.MONTHLY) as CommercialBillingInterval;
    const currency = (dto.currency || 'USD').toUpperCase() as SupportedCurrency;
    const planVersion = plan.version || 1;

    // 3. Server-Side Price Resolution (never trust frontend prices)
    const activePrice = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: plan.id,
        currency,
        billingInterval: billingCycle,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { version: 'desc' },
    });

    let agreedAmount = 0;
    let agreedMinorUnits = BigInt(0);

    if (activePrice) {
      agreedAmount = Number(activePrice.amountDecimal);
      agreedMinorUnits = activePrice.amountMinorUnits;
    } else {
      // Fallback to legacy SaasPlan pricing if price book entry not configured
      agreedAmount =
        billingCycle === 'annual'
          ? Number(plan.annualPrice)
          : Number(plan.monthlyPrice);
      const computed = this.priceBookService.computePriceFinancials(currency, agreedAmount, billingCycle);
      agreedMinorUnits = computed.amountMinorUnits;
    }

    // 4. Calculate Period Dates
    const now = new Date();
    const isTrial = dto.withTrial && plan.trialDurationDays > 0;
    const trialDays = isTrial ? plan.trialDurationDays : 0;
    const trialEndDate = isTrial ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000) : null;

    const cycleDays = billingCycle === 'annual' ? 365 : billingCycle === 'quarterly' ? 90 : 30;
    const periodEnd = isTrial ? trialEndDate! : new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);
    const initialStatus = isTrial ? SUBSCRIPTION_STATUS.TRIALING : SUBSCRIPTION_STATUS.ACTIVE;

    // 5. Create Subscription in Transaction with Snapshot and Renewal Schedule
    const subscription = await this.prisma.$transaction(async (tx) => {
      const createdSub = await tx.saasSubscription.create({
        data: {
          organisationId,
          planId: plan.id,
          planVersionNumber: planVersion,
          priceId: activePrice?.id || null,
          status: initialStatus,
          billingCycle,
          currentPrice: new Prisma.Decimal(agreedAmount),
          currency,
          startDate: now,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          trialStartDate: isTrial ? now : null,
          trialEndDate,
          autoRenew: true,
          provisioningStatus: 'PENDING',
          paymentProvider: dto.preferredGateway || 'manual',
          metadata: dto.metadata || {},
        },
      });

      // Record Subscription History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: createdSub.id,
          organisationId,
          fromPlanId: null,
          toPlanId: plan.id,
          action: isTrial ? 'trial_started' : 'created',
          previousStatus: 'none',
          newStatus: initialStatus,
          proratedAmount: new Prisma.Decimal(agreedAmount),
          reason: `Initial subscription creation (${plan.name}, ${billingCycle})`,
          performedById: context?.userId || null,
        },
      });

      // 6. Attach Add-ons if selected
      const activeAddonsSnapshot: any[] = [];
      if (dto.selectedAddons && dto.selectedAddons.length > 0) {
        for (const item of dto.selectedAddons) {
          const addon = await tx.commercialAddon.findUnique({ where: { id: item.addonId } });
          if (!addon) continue;

          const assignment = await tx.subscriptionAddonAssignment.create({
            data: {
              subscriptionId: createdSub.id,
              organisationId,
              addonId: addon.id,
              quantity: item.quantity || 1,
              unitPrice: new Prisma.Decimal(0),
              currency,
              billingInterval: billingCycle,
              status: 'ACTIVE',
            },
          });
          activeAddonsSnapshot.push({
            addonId: addon.id,
            code: addon.code,
            name: addon.name,
            quantity: item.quantity,
          });
        }
      }

      // 7. Generate Immutable Contract Snapshot (Model 349)
      const termsPayload = JSON.stringify({
        subId: createdSub.id,
        orgId: organisationId,
        planCode: plan.code,
        version: planVersion,
        currency,
        billingCycle,
        amount: agreedAmount,
        features: plan.features,
        limits: plan.limits,
        addons: activeAddonsSnapshot,
        timestamp: now.toISOString(),
      });
      const contractTermsHash = crypto.createHash('sha256').update(termsPayload).digest('hex');

      await tx.subscriptionContractSnapshot.create({
        data: {
          subscriptionId: createdSub.id,
          organisationId,
          snapshotType: isTrial ? 'TRIAL_CREATION' : 'CREATION',
          planId: plan.id,
          planCode: plan.code,
          planName: plan.name,
          planVersion,
          currency,
          billingInterval: billingCycle,
          agreedAmount: new Prisma.Decimal(agreedAmount),
          agreedAmountMinorUnits: agreedMinorUnits,
          includedFeatures: plan.features as any,
          includedQuotas: plan.limits as any,
          activeAddonsSnapshot: activeAddonsSnapshot as any,
          contractTermsHash,
          effectiveFrom: now,
          effectiveTo: periodEnd,
          signedByUserId: context?.userId || null,
        },
      });

      // 8. Schedule Future Renewal (Model 348)
      await tx.subscriptionRenewalSchedule.create({
        data: {
          subscriptionId: createdSub.id,
          organisationId,
          scheduledRenewalDate: periodEnd,
          billingInterval: billingCycle,
          lockedPriceAmount: new Prisma.Decimal(agreedAmount),
          lockedPriceCurrency: currency,
          lockedPlanVersion: planVersion,
          autoRenew: true,
          status: 'SCHEDULED',
        },
      });

      return createdSub;
    });

    // 9. Provision Entitlements and Workflow Quotas
    await this.provisioningService.provisionSubscription(subscription.id, {
      userId: context?.userId,
    });

    await this.auditService.log({
      organisationId,
      userId: context?.userId,
      action: 'organisation.updated' as any,
      resource: 'SaasSubscription',
      resourceId: subscription.id,
      details: {
        event: isTrial
          ? SUBSCRIPTION_DOMAIN_EVENTS.SUBSCRIPTION_TRIAL_STARTED
          : SUBSCRIPTION_DOMAIN_EVENTS.SUBSCRIPTION_CREATED,
        planCode: plan.code,
        amount: agreedAmount,
        currency,
        billingCycle,
      },
    });

    this.logger.log(`Subscription ${subscription.id} created for org ${organisationId} (${plan.name})`);

    return this.getSubscriptionDetails(subscription.id);
  }

  /**
   * Retrieves full subscription details with plan, add-ons, contract snapshot and status.
   */
  async getSubscriptionDetails(id: string) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id },
      include: {
        plan: true,
        addonAssignments: {
          include: { addon: true },
        },
        contractSnapshots: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        renewalSchedules: {
          orderBy: { scheduledRenewalDate: 'desc' },
          take: 1,
        },
      },
    });

    if (!sub) {
      throw new NotFoundException(`Subscription "${id}" not found.`);
    }

    return {
      id: sub.id,
      organisationId: sub.organisationId,
      planId: sub.planId,
      planCode: sub.plan.code,
      planName: sub.plan.name,
      planVersionNumber: sub.planVersionNumber,
      status: sub.status,
      billingCycle: sub.billingCycle,
      currentPrice: Number(sub.currentPrice),
      currency: sub.currency,
      startDate: sub.startDate,
      currentPeriodStart: sub.currentPeriodStart,
      currentPeriodEnd: sub.currentPeriodEnd,
      trialStartDate: sub.trialStartDate,
      trialEndDate: sub.trialEndDate,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      cancelledAt: sub.cancelledAt,
      cancellationReason: sub.cancellationReason,
      autoRenew: sub.autoRenew,
      renewedAt: sub.renewedAt,
      renewalCount: sub.renewalCount,
      suspensionReason: sub.suspensionReason,
      suspendedAt: sub.suspendedAt,
      isGrandfathered: sub.isGrandfathered,
      provisioningStatus: sub.provisioningStatus,
      provisionedAt: sub.provisionedAt,
      activeAddons: sub.addonAssignments.map((a) => ({
        id: a.id,
        addonId: a.addonId,
        addonCode: a.addon.code,
        addonName: a.addon.name,
        category: a.addon.category,
        quantity: a.quantity,
        unitPrice: Number(a.unitPrice),
        currency: a.currency,
        billingInterval: a.billingInterval,
        status: a.status,
        effectiveFrom: a.effectiveFrom,
      })),
      contractSnapshot: sub.contractSnapshots[0] || null,
      renewalSchedule: sub.renewalSchedules[0] || null,
      metadata: sub.metadata,
      createdAt: sub.createdAt,
      updatedAt: sub.updatedAt,
    };
  }
}
