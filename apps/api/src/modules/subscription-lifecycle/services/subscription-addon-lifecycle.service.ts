// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION ADD-ON LIFECYCLE ENGINE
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
import { Prisma } from '@prisma/client';
import {
  COMMERCIAL_STATUS,
  SUBSCRIPTION_STATUS,
  COMMERCIAL_BILLING_INTERVAL,
  SupportedCurrency,
  CommercialBillingInterval,
} from '@flowreach/shared';
import { AddonPurchaseRequestDto } from '../dto/subscription-lifecycle.dto';

@Injectable()
export class SubscriptionAddonLifecycleService {
  private readonly logger = new Logger(SubscriptionAddonLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Adds or increments a commercial add-on on an active subscription.
   */
  async purchaseAddon(
    subscriptionId: string,
    dto: AddonPurchaseRequestDto,
    context?: { userId?: string },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (
      sub.status !== SUBSCRIPTION_STATUS.ACTIVE &&
      sub.status !== SUBSCRIPTION_STATUS.TRIALING
    ) {
      throw new BadRequestException(
        `Cannot purchase add-ons for subscription in status "${sub.status}". Subscription must be ACTIVE.`,
      );
    }

    const addon = await this.prisma.commercialAddon.findFirst({
      where: {
        OR: [{ id: dto.addonId }, { code: dto.addonId.toLowerCase() }],
        status: COMMERCIAL_STATUS.ACTIVE,
      },
    });

    if (!addon) {
      throw new NotFoundException(`Commercial Add-on "${dto.addonId}" not found or is inactive.`);
    }

    // Validate plan compatibility if plan add-ons are explicitly mapped
    const planAddonRule = await this.prisma.commercialPlanAddon.findFirst({
      where: {
        planId: sub.planId,
        addonId: addon.id,
      },
    });

    const totalPlanAddons = await this.prisma.commercialPlanAddon.count({
      where: { planId: sub.planId },
    });

    if (totalPlanAddons > 0 && !planAddonRule) {
      throw new ConflictException(
        `Add-on "${addon.name}" is not compatible with plan "${sub.plan.name}".`,
      );
    }

    const quantity = Math.max(1, dto.quantity || 1);
    const currency = (sub.currency || 'USD').toUpperCase() as SupportedCurrency;
    const interval = (sub.billingCycle || COMMERCIAL_BILLING_INTERVAL.MONTHLY) as CommercialBillingInterval;

    // Resolve price
    const price = await this.prisma.commercialPrice.findFirst({
      where: {
        addonId: addon.id,
        currency,
        billingInterval: interval,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
      orderBy: { version: 'desc' },
    });

    const unitPriceDecimal = price ? Number(price.amountDecimal) : 0;
    const totalPriceDecimal = unitPriceDecimal * quantity;

    const assignment = await this.prisma.subscriptionAddonAssignment.create({
      data: {
        organisationId: sub.organisationId,
        subscriptionId: sub.id,
        addonId: addon.id,
        quantity,
        unitPrice: new Prisma.Decimal(unitPriceDecimal),
        currency,
        billingInterval: interval,
        status: 'ACTIVE',
      },
    });

    // Augment quota if add-on provides execution limits or tokens
    const addonConfig = (addon.metadata as Record<string, any>) || {};
    const extraMonthlyExecutions = (addonConfig.additionalExecutions || 0) * quantity;
    const extraAiTokens = (addonConfig.additionalAiTokens || 0) * quantity;

    if (extraMonthlyExecutions > 0 || extraAiTokens > 0) {
      await this.prisma.enterpriseWorkflowQuota.updateMany({
        where: { organisationId: sub.organisationId },
        data: {
          monthlyExecutionLimit: { increment: extraMonthlyExecutions },
          aiTokensBudgetMonthly: { increment: extraAiTokens },
        },
      });
    }

    // Audit log
    await this.auditService.log({
      action: 'subscription.addon_purchased',
      resource: 'SubscriptionAddonAssignment',
      resourceId: assignment.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        addonCode: addon.code,
        quantity,
        totalPriceDecimal,
        currency,
        extraMonthlyExecutions,
        extraAiTokens,
      },
    });

    this.logger.log(
      `Purchased add-on "${addon.name}" x${quantity} for subscription ${sub.id} (Org: ${sub.organisationId})`,
    );

    return {
      success: true,
      assignmentId: assignment.id,
      addonId: addon.id,
      addonName: addon.name,
      addonCode: addon.code,
      quantity,
      unitPriceDecimal,
      totalPriceDecimal,
      currency,
      status: 'ACTIVE',
      quotaAugmentation: {
        extraMonthlyExecutions,
        extraAiTokens,
      },
    };
  }

  /**
   * Cancels an active add-on assignment.
   */
  async cancelAddon(assignmentId: string, context?: { userId?: string }) {
    const assignment = await this.prisma.subscriptionAddonAssignment.findUnique({
      where: { id: assignmentId },
      include: { addon: true, subscription: true },
    });
    if (!assignment) throw new NotFoundException(`Add-on assignment "${assignmentId}" not found.`);

    if (assignment.status === 'CANCELLED') {
      throw new BadRequestException('Add-on assignment is already cancelled.');
    }

    const now = new Date();

    const updated = await this.prisma.subscriptionAddonAssignment.update({
      where: { id: assignmentId },
      data: {
        status: 'CANCELLED',
      },
    });

    // Deduct quota if applicable
    const addonConfig = (assignment.addon.metadata as Record<string, any>) || {};
    const extraMonthlyExecutions = (addonConfig.additionalExecutions || 0) * assignment.quantity;
    const extraAiTokens = (addonConfig.additionalAiTokens || 0) * assignment.quantity;

    if (extraMonthlyExecutions > 0 || extraAiTokens > 0) {
      await this.prisma.enterpriseWorkflowQuota.updateMany({
        where: { organisationId: assignment.organisationId },
        data: {
          monthlyExecutionLimit: { decrement: extraMonthlyExecutions },
          aiTokensBudgetMonthly: { decrement: extraAiTokens },
        },
      });
    }

    await this.auditService.log({
      action: 'subscription.addon_cancelled',
      resource: 'SubscriptionAddonAssignment',
      resourceId: assignmentId,
      organisationId: assignment.organisationId,
      userId: context?.userId,
      details: { addonCode: assignment.addon.code },
    });

    return {
      success: true,
      assignmentId,
      status: 'CANCELLED',
      cancelledAt: now,
    };
  }

  /**
   * Lists all add-on assignments for a given subscription.
   */
  async listSubscriptionAddons(subscriptionId: string) {
    const assignments = await this.prisma.subscriptionAddonAssignment.findMany({
      where: { subscriptionId },
      include: { addon: true },
      orderBy: { createdAt: 'desc' },
    });

    return assignments.map((a) => ({
      id: a.id,
      addonId: a.addonId,
      addonName: a.addon.name,
      addonCode: a.addon.code,
      quantity: a.quantity,
      unitPriceDecimal: Number(a.unitPrice),
      totalPriceDecimal: Number(a.unitPrice) * a.quantity,
      currency: a.currency,
      billingInterval: a.billingInterval,
      status: a.status,
      assignedAt: a.createdAt,
    }));
  }
}
