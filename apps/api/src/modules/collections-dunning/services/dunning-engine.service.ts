// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: AUTOMATED DUNNING ENGINE SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { DEFAULT_DUNNING_POLICY } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ExecuteDunningRetryDto,
  InitiateDunningDto,
  PauseDunningDto,
  UpsertDunningPolicyDto,
} from '../dto/collections-dunning.dto';
import { CommercialNotificationService } from './commercial-notification.service';

const DAY_MS = 24 * 60 * 60 * 1000;

function serializeDunning(record: any) {
  if (!record) return record;
  return {
    ...record,
    amountDueMinorUnits:
      record.amountDueMinorUnits?.toString?.() ?? String(record.amountDueMinorUnits || '0'),
  };
}

@Injectable()
export class DunningEngineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: CommercialNotificationService,
  ) {}

  async listPolicies() {
    return this.prisma.dunningPolicy.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async upsertPolicy(dto: UpsertDunningPolicyDto) {
    if (dto.retryScheduleDays.length !== dto.maxRetryAttempts) {
      throw new BadRequestException(
        `retryScheduleDays length (${dto.retryScheduleDays.length}) must match maxRetryAttempts (${dto.maxRetryAttempts}).`,
      );
    }

    for (let i = 0; i < dto.retryScheduleDays.length; i++) {
      const day = dto.retryScheduleDays[i];
      if (!Number.isSafeInteger(day) || day < 1) {
        throw new BadRequestException('Every retryScheduleDays entry must be a positive integer >= 1.');
      }
      if (i > 0 && day <= dto.retryScheduleDays[i - 1]) {
        throw new BadRequestException('retryScheduleDays must be strictly ascending (e.g. [1, 3, 7, 14]).');
      }
    }

    const code = dto.code.trim().toUpperCase();
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.dunningPolicy.updateMany({
          where: { isDefault: true, code: { not: code } },
          data: { isDefault: false },
        });
      }

      return tx.dunningPolicy.upsert({
        where: { code },
        create: {
          code,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          isDefault: Boolean(dto.isDefault),
          isActive: dto.isActive ?? true,
          gracePeriodDays: dto.gracePeriodDays,
          maxRetryAttempts: dto.maxRetryAttempts,
          retryScheduleDays: dto.retryScheduleDays,
          autoSuspendOnExhaustion: dto.autoSuspendOnExhaustion ?? true,
          autoCancelAfterSuspendDays: dto.autoCancelAfterSuspendDays ?? null,
          notifyChannels: dto.notifyChannels?.length
            ? dto.notifyChannels
            : [...DEFAULT_DUNNING_POLICY.notifyChannels],
        },
        update: {
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          isDefault: Boolean(dto.isDefault),
          isActive: dto.isActive ?? true,
          gracePeriodDays: dto.gracePeriodDays,
          maxRetryAttempts: dto.maxRetryAttempts,
          retryScheduleDays: dto.retryScheduleDays,
          autoSuspendOnExhaustion: dto.autoSuspendOnExhaustion ?? true,
          autoCancelAfterSuspendDays: dto.autoCancelAfterSuspendDays ?? null,
          notifyChannels: dto.notifyChannels?.length
            ? dto.notifyChannels
            : [...DEFAULT_DUNNING_POLICY.notifyChannels],
        },
      });
    });
  }

  private async resolvePolicy(policyId?: string) {
    if (policyId) {
      const explicit = await this.prisma.dunningPolicy.findUnique({ where: { id: policyId } });
      if (!explicit) throw new NotFoundException(`Dunning policy '${policyId}' not found.`);
      return explicit;
    }

    const defaultPolicy = await this.prisma.dunningPolicy.findFirst({
      where: { isActive: true, isDefault: true },
      orderBy: { createdAt: 'desc' },
    });
    if (defaultPolicy) return defaultPolicy;

    const anyActive = await this.prisma.dunningPolicy.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    if (anyActive) return anyActive;

    return {
      id: null,
      ...DEFAULT_DUNNING_POLICY,
    };
  }

  async initiateDunning(dto: InitiateDunningDto, actorUserId?: string) {
    const subscription = await this.prisma.saasSubscription.findUnique({
      where: { id: dto.subscriptionId },
      include: {
        plan: { select: { name: true, code: true } },
        organisation: { select: { id: true, name: true } },
      },
    });
    if (!subscription) {
      throw new NotFoundException(`Subscription '${dto.subscriptionId}' not found.`);
    }

    const statusLower = String(subscription.status || '').toLowerCase();
    if (statusLower === 'cancelled' || statusLower === 'terminated') {
      throw new BadRequestException(
        `Cannot initiate dunning on subscription in terminal status '${subscription.status}'.`,
      );
    }

    const existing = await this.prisma.dunningExecutionRecord.findFirst({
      where: {
        subscriptionId: subscription.id,
        status: { in: ['ACTIVE', 'PAUSED'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) {
      return {
        alreadyActive: true,
        record: serializeDunning(existing),
      };
    }

    const policy = await this.resolvePolicy(dto.policyId);
    const scheduleDays =
      policy.retryScheduleDays?.length > 0
        ? policy.retryScheduleDays
        : [...DEFAULT_DUNNING_POLICY.retryScheduleDays];
    const maxSteps = Math.max(policy.maxRetryAttempts || scheduleDays.length, 1);

    let amountDueMinor = BigInt(0);
    if (dto.amountDueMinorUnits !== undefined && dto.amountDueMinorUnits > 0) {
      amountDueMinor = BigInt(dto.amountDueMinorUnits);
    } else if (dto.invoiceId) {
      const inv = await this.prisma.saasInvoice.findUnique({
        where: { id: dto.invoiceId },
        select: { balanceDueMinorUnits: true, totalMinorUnits: true },
      });
      if (inv) {
        amountDueMinor = BigInt(inv.balanceDueMinorUnits || inv.totalMinorUnits || 0);
      }
    }
    if (amountDueMinor <= BigInt(0)) {
      amountDueMinor = BigInt(Math.round(Number(subscription.currentPrice || 0) * 100));
    }

    const now = new Date();
    const graceEndsAt = new Date(now.getTime() + (policy.gracePeriodDays || 14) * DAY_MS);
    const scheduledRetryAt = new Date(now.getTime() + (scheduleDays[0] || 1) * DAY_MS);
    const currency = (dto.currency || subscription.currency || 'USD').toUpperCase();
    const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const dunningCode = `DUN-${ym}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const created = await this.prisma.$transaction(async (tx) => {
      if (statusLower !== 'past_due') {
        await tx.saasSubscription.update({
          where: { id: subscription.id },
          data: {
            status: 'past_due',
            lastPaymentStatus: 'FAILED',
          },
        });

        await tx.saasSubscriptionHistory.create({
          data: {
            subscriptionId: subscription.id,
            organisationId: subscription.organisationId,
            fromPlanId: subscription.planId,
            toPlanId: subscription.planId,
            action: 'dunning_initiated',
            previousStatus: subscription.status,
            newStatus: 'past_due',
            reason:
              dto.failureMessage?.trim() ||
              `Dunning ${dunningCode} started after renewal/payment failure.`,
            performedById: actorUserId || null,
          },
        });
      }

      return tx.dunningExecutionRecord.create({
        data: {
          dunningCode,
          organisationId: subscription.organisationId,
          subscriptionId: subscription.id,
          invoiceId: dto.invoiceId || null,
          policyId: policy.id || null,
          dunningStep: 1,
          maxSteps,
          status: 'ACTIVE',
          amountDueMinorUnits: amountDueMinor,
          currency,
          graceEndsAt,
          scheduledRetryAt,
          lastAttemptedAt: now,
          lastFailureCode: dto.failureCode?.trim() || 'PAYMENT_FAILED',
          lastFailureMessage:
            dto.failureMessage?.trim() || 'Automated collection retry initiated.',
        },
      });
    });

    const notifResult = await this.notificationService.dispatch({
      organisationId: subscription.organisationId,
      subscriptionId: subscription.id,
      invoiceId: dto.invoiceId,
      dunningRecordId: created.id,
      eventType: 'PAYMENT_FAILED_RETRY',
      channel: 'EMAIL',
      idempotencyKey: `dunning:${created.id}:step:1`,
      subject: `Action Required: Payment retry scheduled for ${subscription.organisation?.name || 'your FlowReach AI workspace'}`,
      bodyPreview: `Your ${subscription.plan?.name || 'FlowReach AI'} subscription renewal payment could not be processed. We will automatically retry on ${scheduledRetryAt.toISOString().slice(0, 10)}. Please update your payment method in the Self-Service Portal.`,
    });

    const finalRecord =
      notifResult.notification?.status === 'SENT'
        ? await this.prisma.dunningExecutionRecord.update({
            where: { id: created.id },
            data: { emailSentAt: new Date() },
          })
        : created;

    return {
      alreadyActive: false,
      record: serializeDunning(finalRecord),
    };
  }

  async executeRetryStep(
    dunningRecordId: string,
    dto: ExecuteDunningRetryDto,
    actorUserId?: string,
  ) {
    const existing = await this.prisma.dunningExecutionRecord.findUnique({
      where: { id: dunningRecordId },
      include: {
        policy: true,
        subscription: true,
        organisation: { select: { id: true, name: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException(`Dunning record '${dunningRecordId}' not found.`);
    }

    if (existing.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Cannot execute retry step for dunning '${existing.dunningCode}' in status '${existing.status}'. Only ACTIVE records can advance.`,
      );
    }

    const now = new Date();

    if (dto.paymentSucceeded) {
      const recovered = await this.prisma.$transaction(async (tx) => {
        const updatedRecord = await tx.dunningExecutionRecord.update({
          where: { id: existing.id },
          data: {
            status: 'RECOVERED',
            lastAttemptedAt: now,
            recoveredAt: now,
            metadata: {
              ...(typeof existing.metadata === 'object' && existing.metadata ? existing.metadata : {}),
              recoveryReference: dto.paymentReference || null,
            },
          },
        });

        await tx.saasSubscription.update({
          where: { id: existing.subscriptionId },
          data: {
            status: 'active',
            lastPaymentStatus: 'SUCCEEDED',
            lastPaymentDate: now,
            suspensionReason: null,
          },
        });

        await tx.saasSubscriptionHistory.create({
          data: {
            subscriptionId: existing.subscriptionId,
            organisationId: existing.organisationId,
            fromPlanId: existing.subscription.planId,
            toPlanId: existing.subscription.planId,
            action: 'dunning_recovered',
            previousStatus: existing.subscription.status,
            newStatus: 'active',
            reason: `Payment recovered on dunning step ${existing.dunningStep} (${existing.dunningCode}).`,
            performedById: actorUserId || null,
          },
        });

        return updatedRecord;
      });

      await this.notificationService.dispatch({
        organisationId: existing.organisationId,
        subscriptionId: existing.subscriptionId,
        invoiceId: existing.invoiceId || undefined,
        dunningRecordId: existing.id,
        eventType: 'DUNNING_RECOVERED',
        channel: 'EMAIL',
        idempotencyKey: `dunning:${existing.id}:recovered`,
        subject: 'Payment Received: Your FlowReach AI subscription is active',
        bodyPreview: `Thank you. Your overdue balance has been settled and subscription '${existing.dunningCode}' is fully active.`,
      });

      return serializeDunning(recovered);
    }

    // Payment retry failed
    const scheduleDays =
      existing.policy?.retryScheduleDays?.length
        ? existing.policy.retryScheduleDays
        : [...DEFAULT_DUNNING_POLICY.retryScheduleDays];

    if (existing.dunningStep < existing.maxSteps) {
      const nextStep = existing.dunningStep + 1;
      const offsetDays = scheduleDays[Math.min(nextStep - 1, scheduleDays.length - 1)] || nextStep * 3;
      const nextRetryAt = new Date(existing.createdAt.getTime() + offsetDays * DAY_MS);
      const isFinalWarning = nextStep === existing.maxSteps;

      const updated = await this.prisma.dunningExecutionRecord.update({
        where: { id: existing.id },
        data: {
          dunningStep: nextStep,
          scheduledRetryAt: nextRetryAt,
          lastAttemptedAt: now,
          lastFailureCode: dto.failureCode?.trim() || 'PAYMENT_RETRY_FAILED',
          lastFailureMessage: dto.failureMessage?.trim() || 'Automated payment retry declined.',
        },
      });

      await this.notificationService.dispatch({
        organisationId: existing.organisationId,
        subscriptionId: existing.subscriptionId,
        invoiceId: existing.invoiceId || undefined,
        dunningRecordId: existing.id,
        eventType: isFinalWarning ? 'PAYMENT_FAILED_FINAL_WARNING' : 'PAYMENT_FAILED_RETRY',
        channel: 'EMAIL',
        idempotencyKey: `dunning:${existing.id}:step:${nextStep}`,
        subject: isFinalWarning
          ? 'Final Warning: Subscription suspension imminent if payment fails'
          : `Payment Retry #${nextStep} Scheduled — FlowReach AI`,
        bodyPreview: isFinalWarning
          ? `Retry attempt #${nextStep} is your final collection notice before automated service suspension after grace period end (${existing.graceEndsAt.toISOString().slice(0, 10)}).`
          : `Retry attempt failed (${dto.failureMessage || 'declined'}). Next retry is scheduled for ${nextRetryAt.toISOString().slice(0, 10)}.`,
      });

      return serializeDunning(updated);
    }

    // Retries exhausted -> mark EXHAUSTED and auto-suspend if policy enabled
    const autoSuspend = existing.policy?.autoSuspendOnExhaustion ?? true;

    const exhausted = await this.prisma.$transaction(async (tx) => {
      const rec = await tx.dunningExecutionRecord.update({
        where: { id: existing.id },
        data: {
          status: 'EXHAUSTED',
          lastAttemptedAt: now,
          exhaustedAt: now,
          lastFailureCode: dto.failureCode?.trim() || 'DUNNING_EXHAUSTED',
          lastFailureMessage:
            dto.failureMessage?.trim() || 'All scheduled collection retries exhausted.',
        },
      });

      if (autoSuspend) {
        await tx.saasSubscription.update({
          where: { id: existing.subscriptionId },
          data: {
            status: 'suspended',
            suspendedAt: now,
            suspensionReason: `Automated suspension after dunning exhaustion (${existing.dunningCode}).`,
          },
        });

        await tx.saasSubscriptionHistory.create({
          data: {
            subscriptionId: existing.subscriptionId,
            organisationId: existing.organisationId,
            fromPlanId: existing.subscription.planId,
            toPlanId: existing.subscription.planId,
            action: 'suspended',
            previousStatus: existing.subscription.status,
            newStatus: 'suspended',
            reason: `Auto-suspended by DunningEngine (${existing.dunningCode}) after ${existing.maxSteps} failed attempts.`,
            performedById: actorUserId || null,
          },
        });
      }

      return rec;
    });

    await this.notificationService.dispatch({
      organisationId: existing.organisationId,
      subscriptionId: existing.subscriptionId,
      invoiceId: existing.invoiceId || undefined,
      dunningRecordId: existing.id,
      eventType: 'SUBSCRIPTION_SUSPENDED_NONPAYMENT',
      channel: 'EMAIL',
      idempotencyKey: `dunning:${existing.id}:exhausted`,
      subject: 'Subscription Suspended Due to Unpaid Renewal Balance',
      bodyPreview: `All ${existing.maxSteps} collection attempts for ${existing.organisation?.name || 'your account'} failed. Please settle open invoices in the Self-Service Portal to restore access.`,
    });

    return serializeDunning(exhausted);
  }

  async pauseDunning(dunningRecordId: string, dto: PauseDunningDto) {
    const existing = await this.prisma.dunningExecutionRecord.findUnique({
      where: { id: dunningRecordId },
    });
    if (!existing) {
      throw new NotFoundException(`Dunning record '${dunningRecordId}' not found.`);
    }
    if (existing.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Only ACTIVE dunning records can be paused (current status: '${existing.status}').`,
      );
    }

    const updated = await this.prisma.dunningExecutionRecord.update({
      where: { id: dunningRecordId },
      data: {
        status: 'PAUSED',
        pauseReason: dto.pauseReason.trim(),
        pausedUntil: dto.pausedUntil ? new Date(dto.pausedUntil) : null,
      },
    });
    return serializeDunning(updated);
  }

  async resumeDunning(dunningRecordId: string) {
    const existing = await this.prisma.dunningExecutionRecord.findUnique({
      where: { id: dunningRecordId },
    });
    if (!existing) {
      throw new NotFoundException(`Dunning record '${dunningRecordId}' not found.`);
    }
    if (existing.status !== 'PAUSED') {
      throw new BadRequestException(
        `Only PAUSED dunning records can be resumed (current status: '${existing.status}').`,
      );
    }

    const updated = await this.prisma.dunningExecutionRecord.update({
      where: { id: dunningRecordId },
      data: {
        status: 'ACTIVE',
        pauseReason: null,
        pausedUntil: null,
        scheduledRetryAt: new Date(Date.now() + DAY_MS),
      },
    });
    return serializeDunning(updated);
  }

  async listRecords(filters?: { status?: string; organisationId?: string; limit?: number }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.organisationId) where.organisationId = filters.organisationId;

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    const rows = await this.prisma.dunningExecutionRecord.findMany({
      where,
      orderBy: [{ scheduledRetryAt: 'asc' }, { createdAt: 'desc' }],
      take,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        policy: { select: { id: true, code: true, name: true } },
      },
    });
    return rows.map(serializeDunning);
  }
}
