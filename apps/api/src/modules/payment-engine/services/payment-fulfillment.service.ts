// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT FULFILLMENT SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SubscriptionProvisioningService } from '../../subscription-lifecycle/services/subscription-provisioning.service';
import { SubscriptionRenewalService } from '../../subscription-lifecycle/services/subscription-renewal.service';
import { SubscriptionPlanChangeService } from '../../subscription-lifecycle/services/subscription-plan-change.service';
import { SubscriptionAddonLifecycleService } from '../../subscription-lifecycle/services/subscription-addon-lifecycle.service';
import {
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_PURPOSE,
  PAYMENT_FULFILLMENT_STATUS,
  PAYMENT_FULFILLMENT_TYPE,
  SUBSCRIPTION_STATUS,
  AuditAction,
} from '@flowreach/shared';

@Injectable()
export class PaymentFulfillmentService {
  private readonly logger = new Logger(PaymentFulfillmentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly provisioningService: SubscriptionProvisioningService,
    private readonly renewalService: SubscriptionRenewalService,
    private readonly planChangeService: SubscriptionPlanChangeService,
    private readonly addonService: SubscriptionAddonLifecycleService,
  ) {}

  /**
   * Authoritatively fulfills a successfully completed payment transaction.
   * Guarantees idempotency: executing multiple times will not re-provision or double-grant entitlements.
   */
  async fulfillPayment(transactionId: string): Promise<any> {
    this.logger.log(`Initiating fulfillment for payment transaction: ${transactionId}`);

    // 1. Retrieve Payment Transaction
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: {
        subscription: true,
        plan: true,
        organisation: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException(`Payment transaction not found: ${transactionId}`);
    }

    // 2. Validate Payment Transaction State
    if (transaction.status !== PAYMENT_TRANSACTION_STATUS.SUCCEEDED) {
      this.logger.warn(`Cannot fulfill transaction ${transaction.transactionReference} in status ${transaction.status}`);
      throw new BadRequestException(
        `Transaction ${transaction.transactionReference} cannot be fulfilled because status is ${transaction.status}`,
      );
    }

    // 3. Check for existing fulfillment record (Idempotency Guard)
    let fulfillment = await this.prisma.paymentFulfillment.findUnique({
      where: { transactionId: transaction.id },
    });

    if (fulfillment && fulfillment.status === PAYMENT_FULFILLMENT_STATUS.COMPLETED) {
      this.logger.log(`Transaction ${transaction.transactionReference} is already fulfilled. Returning existing fulfillment.`);
      return fulfillment;
    }

    if (
      fulfillment &&
      fulfillment.status === PAYMENT_FULFILLMENT_STATUS.IN_PROGRESS &&
      fulfillment.updatedAt &&
      Date.now() - new Date(fulfillment.updatedAt).getTime() < 120000
    ) {
      this.logger.log(
        `Fulfillment for transaction ${transaction.transactionReference} is currently in progress by another worker. Skipping concurrent attempt.`,
      );
      return fulfillment;
    }

    // Determine fulfillment type
    const fulfillmentType = this.resolveFulfillmentType(transaction.paymentPurpose);

    // Create or update fulfillment record to IN_PROGRESS
    if (!fulfillment) {
      fulfillment = await this.prisma.paymentFulfillment.create({
        data: {
          transactionId: transaction.id,
          organisationId: transaction.organisationId,
          subscriptionId: transaction.subscriptionId,
          fulfillmentType,
          status: PAYMENT_FULFILLMENT_STATUS.IN_PROGRESS,
          fulfillmentPayload: {},
        },
      });
    } else {
      fulfillment = await this.prisma.paymentFulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: PAYMENT_FULFILLMENT_STATUS.IN_PROGRESS,
        },
      });
    }

    let provisioningRecordId: string | undefined = undefined;
    const fulfillmentResult: Record<string, any> = {};

    try {
      const metadata = (transaction.metadata as Record<string, any>) || {};

      // 4. Route Fulfillment by Purpose
      switch (transaction.paymentPurpose) {
        case PAYMENT_PURPOSE.INITIAL_SUBSCRIPTION: {
          if (transaction.subscriptionId) {
            // Check if subscription is already ACTIVE
            const currentSub = await this.prisma.saasSubscription.findUnique({
              where: { id: transaction.subscriptionId },
            });

            if (currentSub && currentSub.status === SUBSCRIPTION_STATUS.ACTIVE) {
              this.logger.log(`Subscription ${transaction.subscriptionId} is already ACTIVE. Skipping redundant provisioning.`);
              fulfillmentResult.provisioning = { alreadyActive: true };
            } else {
              // Activate subscription if pending or trialing
              await this.prisma.saasSubscription.update({
                where: { id: transaction.subscriptionId },
                data: {
                  status: SUBSCRIPTION_STATUS.ACTIVE,
                },
              });

              // Trigger Stage 4 Provisioning Service
              const provResult = await this.provisioningService.provisionSubscription(transaction.subscriptionId, {
                userId: transaction.customerId || undefined,
                force: true,
              });

              provisioningRecordId = (provResult as any)?.record?.id || (provResult as any)?.id;
              fulfillmentResult.provisioning = provResult;
              this.logger.log(`Initial subscription ${transaction.subscriptionId} provisioned successfully.`);
            }
          }
          break;
        }

        case PAYMENT_PURPOSE.SUBSCRIPTION_RENEWAL: {
          if (transaction.subscriptionId) {
            const renewResult = await this.renewalService.renewSubscription(transaction.subscriptionId, {
              userId: transaction.customerId || undefined,
              isManual: true,
            });
            fulfillmentResult.renewal = renewResult;
            this.logger.log(`Subscription ${transaction.subscriptionId} renewed successfully via payment.`);
          }
          break;
        }

        case PAYMENT_PURPOSE.SUBSCRIPTION_UPGRADE: {
          if (transaction.subscriptionId && metadata.targetPlanId) {
            const upgradeResult = await this.planChangeService.upgradePlan(
              transaction.subscriptionId,
              {
                targetPlanId: metadata.targetPlanId,
                targetBillingInterval: metadata.billingInterval,
                isImmediate: true,
              },
              { userId: transaction.customerId || undefined },
            );
            fulfillmentResult.upgrade = upgradeResult;
            this.logger.log(`Subscription ${transaction.subscriptionId} upgraded to plan ${metadata.targetPlanId}.`);
          }
          break;
        }

        case PAYMENT_PURPOSE.SUBSCRIPTION_ADDON: {
          if (transaction.subscriptionId && metadata.addonId) {
            const addonResult = await this.addonService.purchaseAddon(
              transaction.subscriptionId,
              {
                addonId: metadata.addonId,
                quantity: metadata.quantity || 1,
              },
            );
            fulfillmentResult.addon = addonResult;
            this.logger.log(`Addon ${metadata.addonId} attached to subscription ${transaction.subscriptionId}.`);
          }
          break;
        }

        case PAYMENT_PURPOSE.ENTERPRISE_CONTRACT:
        case PAYMENT_PURPOSE.MANUAL_PAYMENT:
        default: {
          this.logger.log(`Payment purpose ${transaction.paymentPurpose} fulfilled without custom provisioning.`);
          fulfillmentResult.custom = { fulfilled: true, purpose: transaction.paymentPurpose };
          break;
        }
      }

      // 5. Finalize Fulfillment Record (COMPLETED)
      const updatedFulfillment = await this.prisma.paymentFulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: PAYMENT_FULFILLMENT_STATUS.COMPLETED,
          fulfilledAt: new Date(),
          provisioningRecordId,
          fulfillmentPayload: fulfillmentResult,
          errorMessage: null,
        },
      });

      // 6. Audit Log
      await this.auditService.log({
        action: 'payment.succeeded' as AuditAction,
        resource: 'PaymentFulfillment',
        resourceId: updatedFulfillment.id,
        organisationId: transaction.organisationId,
        userId: transaction.customerId || undefined,
        details: {
          transactionReference: transaction.transactionReference,
          fulfillmentType,
          subscriptionId: transaction.subscriptionId,
        },
      });

      return updatedFulfillment;
    } catch (err: any) {
      this.logger.error(
        `Failed to fulfill payment transaction ${transaction.transactionReference}: ${err.message}`,
        err.stack,
      );

      // Record error on fulfillment without failing payment state
      await this.prisma.paymentFulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: PAYMENT_FULFILLMENT_STATUS.FAILED,
          errorMessage: err.message,
        },
      });

      throw err;
    }
  }

  private resolveFulfillmentType(paymentPurpose: string): string {
    switch (paymentPurpose) {
      case PAYMENT_PURPOSE.INITIAL_SUBSCRIPTION:
        return PAYMENT_FULFILLMENT_TYPE.INITIAL_ACTIVATION;
      case PAYMENT_PURPOSE.SUBSCRIPTION_RENEWAL:
        return PAYMENT_FULFILLMENT_TYPE.TERM_RENEWAL;
      case PAYMENT_PURPOSE.SUBSCRIPTION_UPGRADE:
        return PAYMENT_FULFILLMENT_TYPE.PLAN_UPGRADE;
      case PAYMENT_PURPOSE.SUBSCRIPTION_ADDON:
        return PAYMENT_FULFILLMENT_TYPE.ADDON_PROVISIONING;
      default:
        return PAYMENT_FULFILLMENT_TYPE.MANUAL_GRANT;
    }
  }

  /**
   * Recovers unfulfilled or crashed payment fulfillments.
   * Finds SUCCEEDED transactions with missing or non-completed fulfillments,
   * and idempotently re-executes fulfillment.
   */
  async recoverUnfulfilledPayments(limit = 50): Promise<{
    scanned: number;
    recovered: number;
    failed: number;
    results: any[];
  }> {
    this.logger.log('Executing payment fulfillment crash recovery scanner...');

    const unfulfilledTransactions = await this.prisma.paymentTransaction.findMany({
      where: {
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        OR: [
          { fulfillments: { none: {} } },
          {
            fulfillments: {
              some: {
                status: {
                  in: [
                    PAYMENT_FULFILLMENT_STATUS.PENDING,
                    PAYMENT_FULFILLMENT_STATUS.IN_PROGRESS,
                    PAYMENT_FULFILLMENT_STATUS.FAILED,
                  ],
                },
              },
            },
          },
        ],
      },
      take: limit,
      orderBy: { createdAt: 'asc' },
    });

    let recovered = 0;
    let failed = 0;
    const results: any[] = [];

    for (const tx of unfulfilledTransactions) {
      try {
        const fulResult = await this.fulfillPayment(tx.id);
        recovered++;
        results.push({
          transactionReference: tx.transactionReference,
          status: 'RECOVERED',
          fulfillmentId: fulResult?.id,
        });
      } catch (err: any) {
        failed++;
        results.push({
          transactionReference: tx.transactionReference,
          status: 'FAILED',
          error: err.message,
        });
      }
    }

    this.logger.log(
      `Payment fulfillment recovery completed: scanned ${unfulfilledTransactions.length}, recovered ${recovered}, failed ${failed}`,
    );

    return {
      scanned: unfulfilledTransactions.length,
      recovered,
      failed,
      results,
    };
  }
}
