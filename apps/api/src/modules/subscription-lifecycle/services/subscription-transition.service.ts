// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION TRANSITION ENGINE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  SUBSCRIPTION_STATUS,
  VALID_SUBSCRIPTION_TRANSITIONS,
  SubscriptionStatusType,
} from '@flowreach/shared';

@Injectable()
export class SubscriptionTransitionService {
  private readonly logger = new Logger(SubscriptionTransitionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Validates if a requested transition is legally allowed by the state machine.
   */
  public validateTransition(fromStatus: string, toStatus: string): boolean {
    const allowed = VALID_SUBSCRIPTION_TRANSITIONS[fromStatus] || [];
    return allowed.includes(toStatus);
  }

  /**
   * Executes a controlled, auditable status transition for a subscription.
   */
  async transitionStatus(
    subscriptionId: string,
    toStatus: SubscriptionStatusType,
    context: {
      reason: string;
      action?: string;
      userId?: string;
      proratedAmount?: number;
      metadata?: Record<string, any>;
    },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
    });

    if (!sub) {
      throw new BadRequestException(`Subscription "${subscriptionId}" not found.`);
    }

    const currentStatus = sub.status.toUpperCase();
    const targetStatus = toStatus.toUpperCase();

    // Validate transition
    if (currentStatus !== targetStatus && !this.validateTransition(currentStatus, targetStatus)) {
      throw new BadRequestException(
        `Illegal subscription status transition: Cannot move from "${currentStatus}" to "${targetStatus}". Allowed: [${(VALID_SUBSCRIPTION_TRANSITIONS[currentStatus] || []).join(', ')}]`,
      );
    }

    const updated = await this.prisma.saasSubscription.update({
      where: { id: subscriptionId },
      data: {
        status: targetStatus,
        updatedAt: new Date(),
      },
    });

    // Record immutable audit in SaasSubscriptionHistory (Model 113)
    await this.prisma.saasSubscriptionHistory.create({
      data: {
        subscriptionId,
        organisationId: sub.organisationId,
        fromPlanId: sub.planId,
        toPlanId: sub.planId,
        action: context.action || 'status_transition',
        previousStatus: currentStatus,
        newStatus: targetStatus,
        proratedAmount: context.proratedAmount ? (context.proratedAmount as any) : null,
        reason: context.reason,
        performedById: context.userId || null,
      },
    });

    await this.auditService.log({
      organisationId: sub.organisationId,
      userId: context.userId,
      action: 'organisation.updated' as any,
      resource: 'SaasSubscription',
      resourceId: subscriptionId,
      details: {
        event: 'SUBSCRIPTION_STATUS_TRANSITIONED',
        fromStatus: currentStatus,
        toStatus: targetStatus,
        reason: context.reason,
      },
    });

    this.logger.log(
      `Subscription ${subscriptionId} transitioned from ${currentStatus} -> ${targetStatus} (${context.reason})`,
    );

    return updated;
  }
}
