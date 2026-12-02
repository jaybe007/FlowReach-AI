// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION SUSPENSION & TERMINATION ENGINE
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
import {
  SUBSCRIPTION_STATUS,
} from '@flowreach/shared';
import {
  SuspendSubscriptionRequestDto,
  ReactivateSubscriptionRequestDto,
} from '../dto/subscription-lifecycle.dto';

@Injectable()
export class SubscriptionSuspensionService {
  private readonly logger = new Logger(SubscriptionSuspensionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
  ) {}

  /**
   * Administratively suspends a subscription.
   */
  async suspendSubscription(
    subscriptionId: string,
    dto: SuspendSubscriptionRequestDto,
    context?: { userId?: string },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status === SUBSCRIPTION_STATUS.SUSPENDED) {
      throw new BadRequestException(`Subscription "${subscriptionId}" is already suspended.`);
    }

    if (
      sub.status === SUBSCRIPTION_STATUS.CANCELLED ||
      sub.status === SUBSCRIPTION_STATUS.TERMINATED
    ) {
      throw new BadRequestException(
        `Cannot suspend a subscription that is already in status "${sub.status}".`,
      );
    }

    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      // 1. Update Subscription
      const subUpdated = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: SUBSCRIPTION_STATUS.SUSPENDED,
          suspendedAt: now,
          suspensionReason: dto.reason,
        },
      });

      // 2. Record History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'suspended',
          previousStatus: sub.status,
          newStatus: SUBSCRIPTION_STATUS.SUSPENDED,
          reason: `Suspended by administrator: ${dto.reason}`,
          performedById: context?.userId || null,
        },
      });

      return subUpdated;
    });

    // 4. Audit Log
    await this.auditService.log({
      action: 'subscription.suspended',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        reason: dto.reason,
        restrictions: dto.suspensionRestrictions,
        expectedReviewDate: dto.expectedReviewDate,
      },
    });

    this.logger.log(`Subscription ${sub.id} suspended. Reason: ${dto.reason}`);

    return {
      success: true,
      subscriptionId: sub.id,
      status: SUBSCRIPTION_STATUS.SUSPENDED,
      suspendedAt: now,
      reason: dto.reason,
      message: 'Subscription successfully suspended. Workflow execution quota halted.',
    };
  }

  /**
   * Reactivates a suspended subscription back to ACTIVE.
   */
  async reactivateSubscription(
    subscriptionId: string,
    dto: ReactivateSubscriptionRequestDto,
    context?: { userId?: string },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status !== SUBSCRIPTION_STATUS.SUSPENDED) {
      throw new BadRequestException(
        `Cannot reactivate subscription with status "${sub.status}". Only SUSPENDED subscriptions can be reactivated.`,
      );
    }

    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      // 1. Update Subscription
      const subUpdated = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: SUBSCRIPTION_STATUS.ACTIVE,
          reactivatedAt: now,
          suspensionReason: null,
        },
      });

      // 2. Record History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'reactivated',
          previousStatus: SUBSCRIPTION_STATUS.SUSPENDED,
          newStatus: SUBSCRIPTION_STATUS.ACTIVE,
          reason: `Reactivated by administrator: ${dto.reason}`,
          performedById: context?.userId || null,
        },
      });

      return subUpdated;
    });

    // Reprovision active quotas
    await this.provisioningService.provisionSubscription(sub.id, {
      userId: context?.userId,
      force: true,
    });

    // 4. Audit Log
    await this.auditService.log({
      action: 'subscription.reactivated',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: { reason: dto.reason },
    });

    this.logger.log(`Subscription ${sub.id} reactivated to ACTIVE. Reason: ${dto.reason}`);

    return {
      success: true,
      subscriptionId: sub.id,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reactivatedAt: now,
      message: 'Subscription reactivated to ACTIVE. Workflow execution quota resumed.',
    };
  }

  /**
   * Permanently terminates a subscription for breach or legal non-compliance.
   */
  async terminateSubscription(
    subscriptionId: string,
    reason: string,
    context?: { userId?: string },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status === SUBSCRIPTION_STATUS.TERMINATED) {
      throw new BadRequestException(`Subscription "${subscriptionId}" is already terminated.`);
    }

    const now = new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      const subUpdated = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: SUBSCRIPTION_STATUS.TERMINATED,
          autoRenew: false,
          terminatedAt: now,
          terminationReason: reason,
        },
      });

      // Record History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'terminated',
          previousStatus: sub.status,
          newStatus: SUBSCRIPTION_STATUS.TERMINATED,
          reason: `Contract terminated: ${reason}`,
          performedById: context?.userId || null,
        },
      });

      return subUpdated;
    });

    await this.auditService.log({
      action: 'subscription.terminated',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: { reason },
    });

    this.logger.log(`Subscription ${sub.id} permanently TERMINATED. Reason: ${reason}`);

    return {
      success: true,
      subscriptionId: sub.id,
      status: SUBSCRIPTION_STATUS.TERMINATED,
      terminatedAt: now,
      terminationReason: reason,
    };
  }
}
