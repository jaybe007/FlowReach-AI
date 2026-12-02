// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION CANCELLATION ENGINE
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
import {
  SUBSCRIPTION_STATUS,
  CANCELLATION_TYPE,
  CHURN_CATEGORY,
} from '@flowreach/shared';
import { CancelSubscriptionRequestDto } from '../dto/subscription-lifecycle.dto';

@Injectable()
export class SubscriptionCancellationService {
  private readonly logger = new Logger(SubscriptionCancellationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Requests cancellation of a subscription (immediate or end-of-period).
   */
  async cancelSubscription(
    subscriptionId: string,
    dto: CancelSubscriptionRequestDto,
    context?: { userId?: string; isAdminOverride?: boolean },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (
      sub.status === SUBSCRIPTION_STATUS.CANCELLED ||
      sub.status === SUBSCRIPTION_STATUS.TERMINATED
    ) {
      throw new BadRequestException(
        `Subscription is already in status "${sub.status}". Cannot cancel again.`,
      );
    }

    if (sub.status === SUBSCRIPTION_STATUS.CANCEL_PENDING && !dto.immediate) {
      throw new ConflictException(
        `Subscription is already pending cancellation at end of period.`,
      );
    }

    const now = new Date();
    const isImmediate = Boolean(dto.immediate || context?.isAdminOverride);
    const effectiveDate = isImmediate ? now : (sub.currentPeriodEnd || now);
    const targetStatus = isImmediate ? SUBSCRIPTION_STATUS.CANCELLED : SUBSCRIPTION_STATUS.CANCEL_PENDING;
    const cancellationType = isImmediate ? CANCELLATION_TYPE.IMMEDIATE : CANCELLATION_TYPE.END_OF_PERIOD;

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Create Model 350: SubscriptionCancellationRequest
      const cancelRecord = await tx.subscriptionCancellationRequest.create({
        data: {
          organisationId: sub.organisationId,
          subscriptionId: sub.id,
          requestedByUserId: context?.userId || 'system',
          cancellationType,
          effectiveDate,
          reason: dto.reason,
          customerFeedback: dto.customerFeedback,
          churnCategory: dto.churnCategory || CHURN_CATEGORY.OTHER,
          status: isImmediate ? 'EFFECTIVE' : 'PENDING',
        },
      });

      // 2. Update Subscription
      const updatedSub = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: targetStatus,
          autoRenew: false,
          cancelAtPeriodEnd: !isImmediate,
          cancelledAt: isImmediate ? now : null,
          cancellationReason: dto.reason,
        },
      });

      // 3. Subscription History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'cancelled',
          previousStatus: sub.status,
          newStatus: targetStatus,
          reason: `Cancellation requested (${cancellationType}). Effective: ${effectiveDate.toISOString()}. Reason: ${dto.reason}`,
          performedById: context?.userId || null,
        },
      });

      return { cancelRecord, updatedSub };
    });

    // 5. Audit Log
    await this.auditService.log({
      action: 'subscription.cancelled',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        reason: dto.reason,
        churnCategory: dto.churnCategory,
        cancellationType,
        effectiveDate,
        isImmediate,
        requestId: result.cancelRecord.id,
      },
    });

    this.logger.log(
      `Subscription ${sub.id} cancelled (${cancellationType}) for org ${sub.organisationId}. Effective: ${effectiveDate.toISOString()}`,
    );

    return {
      success: true,
      subscriptionId: sub.id,
      status: result.updatedSub.status,
      cancellationType,
      effectiveDate,
      isImmediate,
      cancellationRequestId: result.cancelRecord.id,
      message: isImmediate
        ? 'Subscription cancelled immediately.'
        : `Subscription will remain active until ${effectiveDate.toISOString()} and will not renew.`,
    };
  }

  /**
   * Reverses a pending cancellation request before the end of the billing period.
   */
  async reverseCancellation(subscriptionId: string, context?: { userId?: string }) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException(`Subscription "${subscriptionId}" not found.`);

    if (sub.status !== SUBSCRIPTION_STATUS.CANCEL_PENDING) {
      throw new BadRequestException(
        `Cannot reverse cancellation for subscription in status "${sub.status}". Reversal is only allowed for CANCEL_PENDING subscriptions.`,
      );
    }

    const now = new Date();
    if (sub.currentPeriodEnd && now > sub.currentPeriodEnd) {
      throw new BadRequestException(
        `Cancellation effective date (${sub.currentPeriodEnd.toISOString()}) has already passed.`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Update Subscription back to ACTIVE
      const updatedSub = await tx.saasSubscription.update({
        where: { id: sub.id },
        data: {
          status: SUBSCRIPTION_STATUS.ACTIVE,
          autoRenew: true,
          cancelAtPeriodEnd: false,
          cancellationReason: null,
        },
      });

      // 2. Mark Cancellation Request as reversed
      const latestRequest = await tx.subscriptionCancellationRequest.findFirst({
        where: { subscriptionId: sub.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });

      if (latestRequest) {
        await tx.subscriptionCancellationRequest.update({
          where: { id: latestRequest.id },
          data: {
            status: 'REVERSED',
            reversedAt: now,
            reversedByUserId: context?.userId || null,
          },
        });
      }

      // 3. Record History
      await tx.saasSubscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          fromPlanId: sub.planId,
          toPlanId: sub.planId,
          action: 'reactivated',
          previousStatus: SUBSCRIPTION_STATUS.CANCEL_PENDING,
          newStatus: SUBSCRIPTION_STATUS.ACTIVE,
          reason: 'Cancellation reversed by customer or administrator. Subscription restored to ACTIVE.',
          performedById: context?.userId || null,
        },
      });

      return { updatedSub, reversedRequestId: latestRequest?.id };
    });

    // 4. Audit Log
    await this.auditService.log({
      action: 'subscription.reactivated',
      resource: 'SaasSubscription',
      resourceId: sub.id,
      organisationId: sub.organisationId,
      userId: context?.userId,
      details: {
        reversedRequestId: result.reversedRequestId,
        restoredStatus: SUBSCRIPTION_STATUS.ACTIVE,
      },
    });

    this.logger.log(
      `Cancellation reversed for subscription ${sub.id}. Status restored to ACTIVE.`,
    );

    return {
      success: true,
      subscriptionId: sub.id,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      message: 'Subscription cancellation successfully reversed. Auto-renew re-enabled.',
    };
  }

  /**
   * Retrieves all cancellation requests and feedback history for a subscription.
   */
  async getCancellationHistory(subscriptionId: string) {
    const history = await this.prisma.subscriptionCancellationRequest.findMany({
      where: { subscriptionId },
      orderBy: { createdAt: 'desc' },
    });
    return history;
  }
}
