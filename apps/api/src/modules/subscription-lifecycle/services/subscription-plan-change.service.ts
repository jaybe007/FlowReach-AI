// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION PLAN CHANGE ENGINE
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
import { CommercialPriceBookService } from '../../commercial-catalogue/services/commercial-price-book.service';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import {
  SUBSCRIPTION_STATUS,
  COMMERCIAL_STATUS,
  SUBSCRIPTION_CHANGE_TYPE,
  SupportedCurrency,
  CommercialBillingInterval,
} from '@flowreach/shared';
import {
  PlanUpgradeRequestDto,
  PlanDowngradeRequestDto,
} from '../dto/subscription-lifecycle.dto';

export interface PlanChangePreviewResult {
  subscriptionId: string;
  sourcePlan: { id: string; name: string; code: string; currentPrice: number };
  targetPlan: { id: string; name: string; code: string; newPrice: number };
  changeType: 'UPGRADE' | 'DOWNGRADE' | 'LATERAL';
  currency: string;
  daysRemainingInPeriod: number;
  totalDaysInPeriod: number;
  prorationRatio: number;
  unusedCurrentPlanCredit: number;
  targetPlanCostForRemainingPeriod: number;
  netPayableOrCredit: number;
  effectiveDate: Date;
  impactAssessment: {
    canApplyImmediately: boolean;
    hasBlockers: boolean;
    warnings: string[];
    currentUsage: {
      activeWorkflows: number;
      memberSeats: number;
      monthlyExecutions: number;
    };
    targetLimits: {
      maxWorkflows?: number;
      maxSeats?: number;
      monthlyExecutionLimit?: number;
    };
  };
}

@Injectable()
export class SubscriptionPlanChangeService {
  private readonly logger = new Logger(SubscriptionPlanChangeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
    private readonly priceBookService: CommercialPriceBookService,
  ) {}

  /**
   * Generates a proration and impact assessment preview for changing plans.
   */
  async previewPlanChange(
    subscriptionId: string,
    targetPlanId: string,
    targetBillingInterval?: CommercialBillingInterval,
  ): Promise<PlanChangePreviewResult> {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true, organisation: true },
    });

    if (!sub) {
      throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);
    }

    const targetPlan = await this.prisma.saasPlan.findFirst({
      where: { OR: [{ id: targetPlanId }, { code: targetPlanId.toLowerCase() }] },
    });

    if (!targetPlan || !targetPlan.isActive) {
      throw new NotFoundException(`Target plan "${targetPlanId}" not found or inactive.`);
    }

    const currency = (sub.currency || 'USD').toUpperCase() as SupportedCurrency;
    const interval = (targetBillingInterval || sub.billingCycle || 'monthly') as CommercialBillingInterval;

    // Resolve target price
    const targetPrice = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: targetPlan.id,
        currency,
        billingInterval: interval,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { version: 'desc' },
    });

    const newPriceDecimal = targetPrice
      ? Number(targetPrice.amountDecimal)
      : interval === 'annual'
      ? Number(targetPlan.annualPrice)
      : Number(targetPlan.monthlyPrice);

    const currentPriceDecimal = Number(sub.currentPrice ?? sub.plan.monthlyPrice);

    // Proration calculation
    const now = new Date();
    const periodStart = sub.currentPeriodStart || now;
    const periodEnd = sub.currentPeriodEnd || new Date(now.getTime() + 30 * 86400000);

    const totalDurationMs = Math.max(1, periodEnd.getTime() - periodStart.getTime());
    const remainingDurationMs = Math.max(0, periodEnd.getTime() - now.getTime());
    const totalDaysInPeriod = Math.max(1, Math.round(totalDurationMs / 86400000));
    const daysRemainingInPeriod = Math.max(0, Math.round(remainingDurationMs / 86400000));

    const prorationRatio = Math.min(1, Math.max(0, remainingDurationMs / totalDurationMs));
    const unusedCurrentPlanCredit = Number((currentPriceDecimal * prorationRatio).toFixed(2));
    const targetPlanCostForRemainingPeriod = Number((newPriceDecimal * prorationRatio).toFixed(2));
    const netPayableOrCredit = Number((targetPlanCostForRemainingPeriod - unusedCurrentPlanCredit).toFixed(2));

    let changeType: 'UPGRADE' | 'DOWNGRADE' | 'LATERAL' = 'LATERAL';
    if (newPriceDecimal > currentPriceDecimal) {
      changeType = 'UPGRADE';
    } else if (newPriceDecimal < currentPriceDecimal) {
      changeType = 'DOWNGRADE';
    }

    // Impact assessment (usage vs target plan limits)
    const activeWorkflows = await this.prisma.enterpriseWorkflow.count({
      where: { organisationId: sub.organisationId, status: 'ACTIVE' },
    });
    const memberSeats = await this.prisma.organisationMember.count({
      where: { organisationId: sub.organisationId },
    });

    const quotaRecord = await this.prisma.enterpriseWorkflowQuota.findUnique({
      where: { organisationId: sub.organisationId },
    });
    const monthlyExecutions = quotaRecord ? quotaRecord.executionsThisMonth : 0;

    const targetLimitsRaw = (targetPlan.limits as Record<string, any>) || {};
    const targetMaxWorkflows = targetLimitsRaw.maxWorkflows ?? targetLimitsRaw.workflows ?? 999999;
    const targetMaxSeats = targetLimitsRaw.maxSeats ?? targetLimitsRaw.seats ?? targetLimitsRaw.users ?? 999999;
    const targetExecutionLimit = targetLimitsRaw.monthlyExecutionLimit ?? targetLimitsRaw.executions ?? 999999;

    const warnings: string[] = [];
    let hasBlockers = false;

    if (activeWorkflows > targetMaxWorkflows) {
      warnings.push(`Organisation has ${activeWorkflows} active workflows, but target plan allows only ${targetMaxWorkflows}.`);
      if (changeType === 'DOWNGRADE') hasBlockers = true;
    }

    if (memberSeats > targetMaxSeats) {
      warnings.push(`Organisation has ${memberSeats} team members, but target plan allows only ${targetMaxSeats}.`);
      if (changeType === 'DOWNGRADE') hasBlockers = true;
    }

    if (monthlyExecutions > targetExecutionLimit) {
      warnings.push(`Monthly execution usage (${monthlyExecutions}) exceeds target plan limit of ${targetExecutionLimit}.`);
    }

    const effectiveDate = changeType === 'UPGRADE' ? now : periodEnd;

    return {
      subscriptionId: sub.id,
      sourcePlan: {
        id: sub.plan.id,
        name: sub.plan.name,
        code: sub.plan.code,
        currentPrice: currentPriceDecimal,
      },
      targetPlan: {
        id: targetPlan.id,
        name: targetPlan.name,
        code: targetPlan.code,
        newPrice: newPriceDecimal,
      },
      changeType,
      currency,
      daysRemainingInPeriod,
      totalDaysInPeriod,
      prorationRatio: Number(prorationRatio.toFixed(4)),
      unusedCurrentPlanCredit,
      targetPlanCostForRemainingPeriod,
      netPayableOrCredit,
      effectiveDate,
      impactAssessment: {
        canApplyImmediately: !hasBlockers || changeType === 'UPGRADE',
        hasBlockers,
        warnings,
        currentUsage: {
          activeWorkflows,
          memberSeats,
          monthlyExecutions,
        },
        targetLimits: {
          maxWorkflows: targetMaxWorkflows === 999999 ? undefined : targetMaxWorkflows,
          maxSeats: targetMaxSeats === 999999 ? undefined : targetMaxSeats,
          monthlyExecutionLimit: targetExecutionLimit === 999999 ? undefined : targetExecutionLimit,
        },
      },
    };
  }

  /**
   * Executes an immediate plan upgrade.
   */
  async upgradePlan(
    subscriptionId: string,
    dto: PlanUpgradeRequestDto,
    context?: { userId?: string; isAdminOverride?: boolean },
  ) {
    const preview = await this.previewPlanChange(
      subscriptionId,
      dto.targetPlanId,
      dto.targetBillingInterval,
    );

    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (
      sub.status !== SUBSCRIPTION_STATUS.ACTIVE &&
      sub.status !== SUBSCRIPTION_STATUS.TRIALING &&
      !context?.isAdminOverride
    ) {
      throw new BadRequestException(
        `Cannot upgrade subscription in status "${sub.status}". Subscription must be ACTIVE or TRIALING.`,
      );
    }

    const targetPlan = await this.prisma.saasPlan.findFirst({
      where: { OR: [{ id: dto.targetPlanId }, { code: dto.targetPlanId.toLowerCase() }] },
    });
    if (!targetPlan) throw new NotFoundException(`Target plan not found.`);

    const currency = (sub.currency || 'USD').toUpperCase() as SupportedCurrency;
    const interval = (dto.targetBillingInterval || sub.billingCycle || 'monthly') as CommercialBillingInterval;

    const targetPrice = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: targetPlan.id,
        currency,
        billingInterval: interval,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { version: 'desc' },
    });

    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Record SubscriptionChangeRequest (Model 345)
      const changeRequest = await tx.subscriptionChangeRequest.create({
        data: {
          organisationId: sub.organisationId,
          subscriptionId: sub.id,
          requestType: SUBSCRIPTION_CHANGE_TYPE.UPGRADE,
          currentPlanId: sub.planId,
          targetPlanId: targetPlan.id,
          targetPlanVersion: targetPlan.version || 1,
          currentPriceId: sub.priceId,
          targetPriceId: targetPrice?.id,
          targetBillingInterval: interval,
          status: 'APPLIED',
          effectiveDate: now,
          isImmediate: true,
          proratedAmount: new Prisma.Decimal(preview.netPayableOrCredit),
          unusedCredit: new Prisma.Decimal(preview.unusedCurrentPlanCredit),
          impactAssessment: preview.impactAssessment as any,
          requestedByUserId: context?.userId,
          appliedAt: now,
          metadata: { reason: 'Customer initiated upgrade' },
        },
      });

      // 2. Update Subscription
      const updatedSub = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          planId: targetPlan.id,
          planVersionNumber: targetPlan.version || 1,
          priceId: targetPrice?.id,
          currentPrice: new Prisma.Decimal(preview.targetPlan.newPrice),
          billingCycle: interval,
          status: SUBSCRIPTION_STATUS.ACTIVE,
          provisioningStatus: 'PROVISIONED',
          provisionedAt: now,
        },
      });

      // 3. Log History in SaasSubscriptionHistory (Model 113)
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: targetPlan.id,
          action: 'upgraded',
          previousStatus: sub.status,
          newStatus: updatedSub.status,
          proratedAmount: new Prisma.Decimal(preview.netPayableOrCredit),
          reason: `Upgraded from plan ${sub.plan.name} (${sub.plan.code}) to ${targetPlan.name} (${targetPlan.code}). Net proration: ${preview.netPayableOrCredit} ${currency}`,
          performedById: context?.userId || null,
        },
      });

      // 4. Create Contract Snapshot (Model 349)
      const termsPayload = JSON.stringify({
        subscriptionId: sub.id,
        organisationId: sub.organisationId,
        changeRequestId: changeRequest.id,
        planCode: targetPlan.code,
        version: targetPlan.version,
        amount: preview.targetPlan.newPrice,
        currency,
        billingInterval: interval,
        timestamp: now.toISOString(),
      });
      const contractTermsHash = crypto.createHash('sha256').update(termsPayload).digest('hex');

      await tx.subscriptionContractSnapshot.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          snapshotType: 'UPGRADE',
          planId: targetPlan.id,
          planCode: targetPlan.code,
          planName: targetPlan.name,
          planVersion: targetPlan.version || 1,
          currency,
          billingInterval: interval,
          agreedAmount: new Prisma.Decimal(preview.targetPlan.newPrice),
          agreedAmountMinorUnits: targetPrice?.amountMinorUnits || BigInt(Math.round(preview.targetPlan.newPrice * 100)),
          includedFeatures: targetPlan.features as any,
          includedQuotas: targetPlan.limits as any,
          activeAddonsSnapshot: [],
          contractTermsHash,
          effectiveFrom: now,
          effectiveTo: sub.currentPeriodEnd,
          signedByUserId: context?.userId || null,
        },
      });

      return { updatedSub, changeRequest };
    });

    // 5. Trigger Entitlement & Workflow Quota Re-provisioning
    await this.provisioningService.provisionSubscription(sub.id, {
      userId: context?.userId,
      force: true,
    });

    // 6. Audit Log
    await this.auditService.log({
      action: 'subscription.upgraded',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        fromPlan: sub.plan.code,
        toPlan: targetPlan.code,
        changeRequestId: result.changeRequest.id,
        netProration: preview.netPayableOrCredit,
        currency,
      },
    });

    this.logger.log(
      `Subscription ${sub.id} successfully upgraded to plan ${targetPlan.code} (Org: ${sub.organisationId})`,
    );

    return {
      success: true,
      subscriptionId: sub.id,
      changeRequestId: result.changeRequest.id,
      previousPlan: sub.plan.name,
      newPlan: targetPlan.name,
      netProration: preview.netPayableOrCredit,
      currency,
      effectiveDate: now,
    };
  }

  /**
   * Schedules or applies a plan downgrade.
   */
  async downgradePlan(
    subscriptionId: string,
    dto: PlanDowngradeRequestDto,
    context?: { userId?: string; isAdminOverride?: boolean },
  ) {
    const preview = await this.previewPlanChange(
      subscriptionId,
      dto.targetPlanId,
      dto.targetBillingInterval,
    );

    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (preview.impactAssessment.hasBlockers && !dto.confirmUsageLossAcknowledgement && !context?.isAdminOverride) {
      throw new ConflictException({
        message: 'Plan downgrade blocked due to active usage exceeding target plan quotas.',
        blockers: preview.impactAssessment.warnings,
        acknowledgementRequired: true,
      });
    }

    const targetPlan = await this.prisma.saasPlan.findFirst({
      where: { OR: [{ id: dto.targetPlanId }, { code: dto.targetPlanId.toLowerCase() }] },
    });
    if (!targetPlan) throw new NotFoundException(`Target plan not found.`);

    const currency = (sub.currency || 'USD').toUpperCase() as SupportedCurrency;
    const interval = (dto.targetBillingInterval || sub.billingCycle || 'monthly') as CommercialBillingInterval;

    const targetPrice = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: targetPlan.id,
        currency,
        billingInterval: interval,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { version: 'desc' },
    });

    const now = new Date();
    const effectiveDate = context?.isAdminOverride ? now : (sub.currentPeriodEnd || now);

    const changeRequest = await this.prisma.subscriptionChangeRequest.create({
      data: {
        organisationId: sub.organisationId,
        subscriptionId: sub.id,
        requestType: SUBSCRIPTION_CHANGE_TYPE.DOWNGRADE,
        currentPlanId: sub.planId,
        targetPlanId: targetPlan.id,
        targetPlanVersion: targetPlan.version || 1,
        currentPriceId: sub.priceId,
        targetPriceId: targetPrice?.id,
        targetBillingInterval: interval,
        status: context?.isAdminOverride ? 'APPLIED' : 'SCHEDULED',
        effectiveDate,
        isImmediate: Boolean(context?.isAdminOverride),
        proratedAmount: new Prisma.Decimal(0),
        unusedCredit: new Prisma.Decimal(0),
        impactAssessment: preview.impactAssessment as any,
        requestedByUserId: context?.userId,
        appliedAt: context?.isAdminOverride ? now : null,
        metadata: {
          reason: 'Customer requested downgrade',
          warningsAcknowledged: Boolean(dto.confirmUsageLossAcknowledgement),
        },
      },
    });

    if (context?.isAdminOverride) {
      await this.prisma.saasSubscription.update({
        where: { id: sub.id },
        data: {
          planId: targetPlan.id,
          planVersionNumber: targetPlan.version || 1,
          priceId: targetPrice?.id,
          currentPrice: new Prisma.Decimal(preview.targetPlan.newPrice),
          billingCycle: interval,
        },
      });

      await this.provisioningService.provisionSubscription(sub.id, {
        userId: context?.userId,
        force: true,
      });
    }

    await this.auditService.log({
      action: 'subscription.downgraded',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        fromPlan: sub.plan.code,
        toPlan: targetPlan.code,
        effectiveDate,
        isImmediate: Boolean(context?.isAdminOverride),
        changeRequestId: changeRequest.id,
      },
    });

    return {
      success: true,
      subscriptionId: sub.id,
      changeRequestId: changeRequest.id,
      scheduledEffectiveDate: effectiveDate,
      isImmediate: Boolean(context?.isAdminOverride),
      targetPlan: targetPlan.name,
      message: context?.isAdminOverride
        ? 'Plan downgrade applied immediately by administrator.'
        : `Plan downgrade scheduled to take effect at end of current period (${effectiveDate.toISOString()}).`,
    };
  }
}
