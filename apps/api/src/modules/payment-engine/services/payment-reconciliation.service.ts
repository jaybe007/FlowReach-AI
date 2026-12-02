// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT RECONCILIATION SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { PaymentFulfillmentService } from './payment-fulfillment.service';
import { AuditService } from '../../audit/audit.service';
import {
  RunReconciliationDto,
  ResolveReconciliationExceptionDto,
} from '../dto/payment-engine.dto';
import {
  PAYMENT_PROVIDER,
  PaymentProviderType,
  PAYMENT_TRANSACTION_STATUS,
  RECONCILIATION_EXCEPTION_TYPE,
  RECONCILIATION_SEVERITY,
  RECONCILIATION_RESOLUTION_STATUS,
  AuditAction,
} from '@flowreach/shared';
import * as crypto from 'crypto';

@Injectable()
export class PaymentReconciliationService {
  private readonly logger = new Logger(PaymentReconciliationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: PaymentProviderRegistryService,
    private readonly fulfillmentService: PaymentFulfillmentService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Executes an automated reconciliation batch across internal ledgers, provider responses, and webhook trails.
   */
  async runReconciliation(dto: RunReconciliationDto, executedByUserId?: string) {
    const periodStart = dto.periodStart ? new Date(dto.periodStart) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const periodEnd = dto.periodEnd ? new Date(dto.periodEnd) : new Date();
    const providerFilter = dto.provider || 'ALL';

    const batchEntropy = crypto.randomBytes(4).toString('hex').toUpperCase();
    const batchNumber = `REC_FR_${Date.now()}_${batchEntropy}`;

    this.logger.log(`Starting payment reconciliation batch ${batchNumber} for provider ${providerFilter}`);

    // 1. Create Initial Reconciliation Batch Record (Model 356)
    const batch = await this.prisma.paymentReconciliationBatch.create({
      data: {
        batchNumber,
        provider: providerFilter,
        periodStart,
        periodEnd,
        status: 'PROCESSING',
        executedByUserId,
      },
    });

    try {
      // 2. Fetch Internal Transactions within Date Window
      const txWhere: any = {
        createdAt: {
          gte: periodStart,
          lte: periodEnd,
        },
      };

      if (providerFilter !== 'ALL') {
        txWhere.provider = providerFilter;
      }

      const transactions = await this.prisma.paymentTransaction.findMany({
        where: txWhere,
        include: {
          fulfillments: true,
          refunds: true,
        },
      });

      let totalChecked = 0;
      let totalMatched = 0;
      let totalExceptions = 0;
      let totalAmountProcessedMinor = BigInt(0);
      const exceptionBreakdown: Record<string, number> = {};

      const recordException = async (data: any) => {
        const created = await this.createException(batch.id, data);
        if (created) {
          totalExceptions++;
          exceptionBreakdown[data.exceptionType] = (exceptionBreakdown[data.exceptionType] || 0) + 1;
        }
      };

      // 3. Index internal transactions by providerReference and transactionReference
      const internalByProviderRef = new Map<string, any>();
      const internalByTxRef = new Map<string, any>();
      for (const tx of transactions) {
        if (tx.providerReference) {
          internalByProviderRef.set(tx.providerReference, tx);
        }
        if (tx.transactionReference) {
          internalByTxRef.set(tx.transactionReference, tx);
        }
      }

      // 4. Query Authoritative Provider Populations (Transactions & Refunds)
      const providersToQuery: PaymentProviderType[] =
        providerFilter === 'ALL'
          ? [PAYMENT_PROVIDER.PAYSTACK, PAYMENT_PROVIDER.FLUTTERWAVE, PAYMENT_PROVIDER.STRIPE]
          : [providerFilter as PaymentProviderType];

      const providerSeenTxRefs = new Set<string>();
      const providerSeenProviderIds = new Set<string>();

      for (const prov of providersToQuery) {
        let adapter: any = null;
        try {
          if (typeof this.providerRegistry?.getAdapter === 'function') {
            adapter = this.providerRegistry.getAdapter(prov);
          }
        } catch (e: any) {
          this.logger.debug(`No adapter available for provider ${prov}: ${e.message}`);
          adapter = null;
        }

        if (adapter && typeof adapter.listTransactions === 'function') {
          let pPage = 1;
          let pCursor: string | undefined = undefined;
          let pHasMore = true;
          let pLoops = 0;
          const MAX_LOOPS = 50;

          while (pHasMore && pLoops < MAX_LOOPS) {
            pLoops++;
            try {
              const pResult: any = await adapter.listTransactions({
                startDate: periodStart,
                endDate: periodEnd,
                page: pPage,
                cursor: pCursor,
                limit: 100,
              });

              if (pResult && Array.isArray(pResult.transactions)) {
                for (const pTx of pResult.transactions) {
                  totalChecked++;
                  if (pTx.providerTransactionId) providerSeenProviderIds.add(pTx.providerTransactionId);
                  if (pTx.providerReference) providerSeenTxRefs.add(pTx.providerReference);

                  // Match against internal records
                  let matched = pTx.providerTransactionId ? internalByProviderRef.get(pTx.providerTransactionId) : null;
                  if (!matched && pTx.providerReference) {
                    matched = internalByProviderRef.get(pTx.providerReference) || internalByTxRef.get(pTx.providerReference);
                  }

                  if (!matched) {
                    // Succeeded at provider but missing internally
                    if (pTx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED) {
                      await recordException({
                        provider: prov,
                        providerReference: pTx.providerTransactionId || pTx.providerReference,
                        internalReference: pTx.providerReference || null,
                        exceptionType: RECONCILIATION_EXCEPTION_TYPE.PROVIDER_PAYMENT_MISSING_INTERNALLY,
                        severity: RECONCILIATION_SEVERITY.HIGH,
                        expectedAmountMinorUnits: null,
                        actualAmountMinorUnits: BigInt(pTx.amountMinorUnits || 0),
                        expectedStatus: null,
                        actualStatus: pTx.status,
                        currency: pTx.currency || 'USD',
                        resolutionNotes: `Provider ${prov} reports successful payment (${pTx.providerTransactionId || pTx.providerReference}) not found in internal database records.`,
                      });
                    }
                  } else {
                    // Compare amount
                    if (BigInt(matched.amountMinorUnits) !== BigInt(pTx.amountMinorUnits || 0)) {
                      await recordException({
                        transactionId: matched.id,
                        provider: prov,
                        internalReference: matched.transactionReference,
                        providerReference: pTx.providerTransactionId || matched.providerReference,
                        exceptionType: RECONCILIATION_EXCEPTION_TYPE.AMOUNT_MISMATCH,
                        severity: RECONCILIATION_SEVERITY.HIGH,
                        expectedAmountMinorUnits: BigInt(matched.amountMinorUnits),
                        actualAmountMinorUnits: BigInt(pTx.amountMinorUnits || 0),
                        expectedStatus: matched.status,
                        actualStatus: pTx.status,
                        currency: matched.currency,
                        resolutionNotes: `Amount mismatch: internal has ${matched.amountMinorUnits} vs provider reports ${pTx.amountMinorUnits}`,
                      });
                    }

                    // Compare currency
                    if (matched.currency.toUpperCase() !== (pTx.currency || '').toUpperCase()) {
                      await recordException({
                        transactionId: matched.id,
                        provider: prov,
                        internalReference: matched.transactionReference,
                        providerReference: pTx.providerTransactionId || matched.providerReference,
                        exceptionType: RECONCILIATION_EXCEPTION_TYPE.CURRENCY_MISMATCH,
                        severity: RECONCILIATION_SEVERITY.HIGH,
                        expectedAmountMinorUnits: BigInt(matched.amountMinorUnits),
                        actualAmountMinorUnits: BigInt(pTx.amountMinorUnits || 0),
                        expectedStatus: matched.status,
                        actualStatus: pTx.status,
                        currency: matched.currency,
                        resolutionNotes: `Currency mismatch: internal (${matched.currency}) vs provider (${pTx.currency})`,
                      });
                    }

                    // Compare status
                    if (
                      pTx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED &&
                      matched.status !== PAYMENT_TRANSACTION_STATUS.SUCCEEDED &&
                      matched.status !== PAYMENT_TRANSACTION_STATUS.REFUNDED &&
                      matched.status !== PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED
                    ) {
                      await recordException({
                        transactionId: matched.id,
                        provider: prov,
                        internalReference: matched.transactionReference,
                        providerReference: pTx.providerTransactionId || matched.providerReference,
                        exceptionType: RECONCILIATION_EXCEPTION_TYPE.STATUS_MISMATCH,
                        severity: RECONCILIATION_SEVERITY.CRITICAL,
                        expectedAmountMinorUnits: BigInt(matched.amountMinorUnits),
                        actualAmountMinorUnits: BigInt(pTx.amountMinorUnits || 0),
                        expectedStatus: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
                        actualStatus: matched.status,
                        currency: matched.currency,
                        resolutionNotes: `Provider confirmed transaction succeeded, but internal ledger is in status ${matched.status}.`,
                      });
                    }
                  }
                }

                pHasMore = Boolean(pResult.hasMore);
                pCursor = pResult.nextCursor;
                pPage = pResult.nextPage || (pPage + 1);
              } else {
                pHasMore = false;
              }
            } catch (err: any) {
              this.logger.warn(`Error querying transactions from ${prov}: ${err.message}`);
              pHasMore = false;
            }
          }

          // Fetch provider refunds if supported
          if (typeof adapter.listRefunds === 'function') {
            try {
              const rResult: any = await adapter.listRefunds({
                startDate: periodStart,
                endDate: periodEnd,
                limit: 100,
              });
              if (rResult && Array.isArray(rResult.refunds)) {
                for (const pRf of rResult.refunds) {
                  totalChecked++;
                  const internalRefund = this.prisma.paymentRefund?.findFirst
                    ? await this.prisma.paymentRefund.findFirst({
                        where: {
                          OR: [
                            { providerRefundId: pRf.providerRefundId },
                            { refundReference: pRf.refundReference },
                          ],
                        },
                      })
                    : null;

                  if (!internalRefund) {
                    await recordException({
                      provider: prov,
                      providerReference: pRf.providerRefundId,
                      internalReference: pRf.refundReference || null,
                      exceptionType: RECONCILIATION_EXCEPTION_TYPE.REFUND_MISMATCH,
                      severity: RECONCILIATION_SEVERITY.HIGH,
                      expectedAmountMinorUnits: null,
                      actualAmountMinorUnits: BigInt(pRf.amountMinorUnits || 0),
                      expectedStatus: null,
                      actualStatus: pRf.status,
                      currency: pRf.currency,
                      resolutionNotes: `Provider refund ${pRf.providerRefundId} has no matching internal refund record.`,
                    });
                  }
                }
              }
            } catch (err: any) {
              this.logger.warn(`Error querying refunds from ${prov}: ${err.message}`);
            }
          }
        }
      }

      // 5. Inspect Internal Transactions
      for (const tx of transactions) {
        totalChecked++;
        totalAmountProcessedMinor += BigInt(tx.amountMinorUnits);
        let txHasException = false;

        // Check 1: Succeeded but unfulfilled
        const hasCompletedFulfillment = tx.fulfillments.some((f) => f.status === 'COMPLETED');
        if (tx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED && !hasCompletedFulfillment) {
          await recordException({
            transactionId: tx.id,
            provider: tx.provider,
            internalReference: tx.transactionReference,
            providerReference: tx.providerReference,
            exceptionType: RECONCILIATION_EXCEPTION_TYPE.UNFULFILLED_SUCCESS,
            severity: RECONCILIATION_SEVERITY.HIGH,
            expectedAmountMinorUnits: BigInt(tx.amountMinorUnits),
            actualAmountMinorUnits: BigInt(tx.amountMinorUnits),
            expectedStatus: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
            actualStatus: tx.status,
            currency: tx.currency,
            resolutionNotes: 'Transaction succeeded but fulfillment record is missing or incomplete.',
          });
          txHasException = true;
        }

        // Check 2: Unresolved provider reference (succeeded without provider proof)
        if (tx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED && !tx.providerReference) {
          await recordException({
            transactionId: tx.id,
            provider: tx.provider,
            internalReference: tx.transactionReference,
            providerReference: null,
            exceptionType: RECONCILIATION_EXCEPTION_TYPE.UNRESOLVED_PROVIDER_REFERENCE,
            severity: RECONCILIATION_SEVERITY.HIGH,
            expectedAmountMinorUnits: BigInt(tx.amountMinorUnits),
            actualAmountMinorUnits: BigInt(tx.amountMinorUnits),
            expectedStatus: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
            actualStatus: tx.status,
            currency: tx.currency,
            resolutionNotes: 'Transaction marked SUCCEEDED but lacks an authoritative provider reference.',
          });
          txHasException = true;
        }

        // Check 3: Duplicate provider transaction reference across different transactions
        if (tx.providerReference) {
          const duplicate = this.prisma.paymentTransaction?.findFirst
            ? await this.prisma.paymentTransaction.findFirst({
                where: {
                  providerReference: tx.providerReference,
                  id: { not: tx.id },
                },
              })
            : null;
          if (duplicate) {
            await recordException({
              transactionId: tx.id,
              provider: tx.provider,
              internalReference: tx.transactionReference,
              providerReference: tx.providerReference,
              exceptionType: RECONCILIATION_EXCEPTION_TYPE.DUPLICATE_PROVIDER_TRANSACTION,
              severity: RECONCILIATION_SEVERITY.CRITICAL,
              expectedAmountMinorUnits: BigInt(tx.amountMinorUnits),
              actualAmountMinorUnits: BigInt(duplicate.amountMinorUnits),
              currency: tx.currency,
              resolutionNotes: `Provider reference ${tx.providerReference} is shared with duplicate transaction ${duplicate.transactionReference}`,
            });
            txHasException = true;
          }
        }

        // Check 4: Refund Mismatch (marked REFUNDED but refunds do not equal transaction amount)
        if (tx.status === PAYMENT_TRANSACTION_STATUS.REFUNDED) {
          const succeededRefundsMinor = tx.refunds
            .filter((r) => r.status === 'SUCCEEDED')
            .reduce((sum, r) => sum + BigInt(r.refundAmountMinorUnits), BigInt(0));

          if (succeededRefundsMinor !== BigInt(tx.amountMinorUnits)) {
            await recordException({
              transactionId: tx.id,
              provider: tx.provider,
              internalReference: tx.transactionReference,
              providerReference: tx.providerReference,
              exceptionType: RECONCILIATION_EXCEPTION_TYPE.REFUND_MISMATCH,
              severity: RECONCILIATION_SEVERITY.HIGH,
              expectedAmountMinorUnits: BigInt(tx.amountMinorUnits),
              actualAmountMinorUnits: succeededRefundsMinor,
              expectedStatus: PAYMENT_TRANSACTION_STATUS.REFUNDED,
              actualStatus: tx.status,
              currency: tx.currency,
              resolutionNotes: `Transaction marked REFUNDED but succeeded refunds total ${succeededRefundsMinor} vs expected ${tx.amountMinorUnits}`,
            });
            txHasException = true;
          }
        }

        // Check 5: Internal Payment Missing at Provider
        if (
          (providerSeenTxRefs.size > 0 || providerSeenProviderIds.size > 0) &&
          tx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED &&
          tx.providerReference &&
          !providerSeenProviderIds.has(tx.providerReference) &&
          !providerSeenTxRefs.has(tx.providerReference) &&
          !providerSeenTxRefs.has(tx.transactionReference)
        ) {
          await recordException({
            transactionId: tx.id,
            provider: tx.provider,
            internalReference: tx.transactionReference,
            providerReference: tx.providerReference,
            exceptionType: RECONCILIATION_EXCEPTION_TYPE.INTERNAL_PAYMENT_MISSING_AT_PROVIDER,
            severity: RECONCILIATION_SEVERITY.CRITICAL,
            expectedAmountMinorUnits: BigInt(tx.amountMinorUnits),
            actualAmountMinorUnits: BigInt(0),
            expectedStatus: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
            actualStatus: 'MISSING_AT_PROVIDER',
            currency: tx.currency,
            resolutionNotes: `Internal transaction marked SUCCEEDED with provider reference ${tx.providerReference}, but was not returned in provider transactions.`,
          });
          txHasException = true;
        }

        if (!txHasException) {
          totalMatched++;
        }
      }

      // 6. Inspect Unlinked Webhook Events (Provider payment missing internally)
      const unlinkedWebhooksWhere: any = {
        createdAt: { gte: periodStart, lte: periodEnd },
        transactionReference: null,
      };
      if (providerFilter !== 'ALL') {
        unlinkedWebhooksWhere.provider = providerFilter;
      }

      const unlinkedWebhooks = await this.prisma.paymentWebhookEvent.findMany({
        where: unlinkedWebhooksWhere,
      });

      for (const wh of unlinkedWebhooks) {
        totalChecked++;
        await recordException({
          provider: wh.provider,
          providerReference: wh.eventId,
          exceptionType: RECONCILIATION_EXCEPTION_TYPE.PROVIDER_PAYMENT_MISSING_INTERNALLY,
          severity: RECONCILIATION_SEVERITY.HIGH,
          currency: 'USD',
          resolutionNotes: `Webhook event ${wh.eventId} received from ${wh.provider} cannot be matched to any internal transaction`,
        });
      }

      // 7. Finalize Batch Status
      const finalStatus = totalExceptions > 0 ? 'COMPLETED_WITH_EXCEPTIONS' : 'COMPLETED';

      const updatedBatch = await this.prisma.paymentReconciliationBatch.update({
        where: { id: batch.id },
        data: {
          status: finalStatus,
          totalChecked,
          totalMatched,
          totalExceptions,
          totalAmountProcessedMinorUnits: totalAmountProcessedMinor,
          summary: {
            exceptionBreakdown,
            rateMatched: totalChecked > 0 ? Number(((totalMatched / totalChecked) * 100).toFixed(2)) : 100,
          },
        },
        include: {
          exceptions: true,
        },
      });

      // 6. Audit Log
      await this.auditService.log({
        action: 'payment.reconciliation_completed' as AuditAction,
        resource: 'PaymentReconciliationBatch',
        resourceId: batch.id,
        userId: executedByUserId,
        details: {
          batchNumber,
          totalChecked,
          totalMatched,
          totalExceptions,
          status: finalStatus,
        },
      });

      return {
        ...updatedBatch,
        totalAmountProcessedMinorUnits: updatedBatch.totalAmountProcessedMinorUnits.toString(),
        exceptions: updatedBatch.exceptions.map((ex) => ({
          ...ex,
          expectedAmountMinorUnits: ex.expectedAmountMinorUnits?.toString() || null,
          actualAmountMinorUnits: ex.actualAmountMinorUnits?.toString() || null,
        })),
      };
    } catch (err: any) {
      this.logger.error(`Reconciliation batch ${batchNumber} failed: ${err.message}`, err.stack);
      await this.prisma.paymentReconciliationBatch.update({
        where: { id: batch.id },
        data: {
          status: 'FAILED',
          summary: { error: err.message },
        },
      });
      throw err;
    }
  }

  /**
   * Helper to create an exception record with deduplication of open anomalies.
   */
  private async createException(batchId: string, data: any) {
    if (this.prisma.paymentReconciliationException?.findFirst) {
      const orConditions: any[] = [];
      if (data.providerReference) orConditions.push({ providerReference: data.providerReference });
      if (data.internalReference) orConditions.push({ internalReference: data.internalReference });
      if (data.transactionId) orConditions.push({ transactionId: data.transactionId });

      if (orConditions.length > 0) {
        const existingOpen = await this.prisma.paymentReconciliationException.findFirst({
          where: {
            provider: data.provider,
            exceptionType: data.exceptionType,
            resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.OPEN,
            OR: orConditions,
          },
        });

        if (existingOpen) {
          this.logger.debug(
            `Skipping duplicate open reconciliation exception for ${data.exceptionType} (ref: ${data.providerReference || data.internalReference})`,
          );
          return null;
        }
      }
    }

    return this.prisma.paymentReconciliationException.create({
      data: {
        batchId,
        transactionId: data.transactionId || null,
        provider: data.provider,
        providerReference: data.providerReference || null,
        internalReference: data.internalReference || null,
        exceptionType: data.exceptionType,
        severity: data.severity || RECONCILIATION_SEVERITY.MEDIUM,
        expectedAmountMinorUnits: data.expectedAmountMinorUnits || null,
        actualAmountMinorUnits: data.actualAmountMinorUnits || null,
        expectedStatus: data.expectedStatus || null,
        actualStatus: data.actualStatus || null,
        currency: data.currency || 'USD',
        resolutionStatus: RECONCILIATION_RESOLUTION_STATUS.OPEN,
        resolutionNotes: data.resolutionNotes || null,
      },
    });
  }

  /**
   * Resolve a specific reconciliation exception.
   */
  async resolveException(
    exceptionId: string,
    dto: ResolveReconciliationExceptionDto,
    resolvedByUserId?: string,
  ) {
    const exception = await this.prisma.paymentReconciliationException.findUnique({
      where: { id: exceptionId },
    });

    if (!exception) {
      throw new NotFoundException(`Reconciliation exception not found: ${exceptionId}`);
    }

    let actionTaken = 'NONE';

    // Execute resolution action if requested
    if (dto.resolutionAction === 'FORCE_FULFILL' && exception.transactionId) {
      await this.fulfillmentService.fulfillPayment(exception.transactionId);
      actionTaken = 'FORCE_FULFILLED';
    } else if (dto.resolutionAction === 'SYNC_STATUS' && exception.transactionId && exception.expectedStatus) {
      await this.prisma.paymentTransaction.update({
        where: { id: exception.transactionId },
        data: { status: exception.expectedStatus },
      });
      actionTaken = `STATUS_SYNCED_TO_${exception.expectedStatus}`;
    }

    const updated = await this.prisma.paymentReconciliationException.update({
      where: { id: exceptionId },
      data: {
        resolutionStatus: dto.resolutionStatus,
        resolutionNotes: dto.resolutionNotes,
        resolvedByUserId,
        resolvedAt: new Date(),
      },
    });

    await this.auditService.log({
      action: 'payment.reconciliation_completed' as AuditAction,
      resource: 'PaymentReconciliationException',
      resourceId: exceptionId,
      userId: resolvedByUserId,
      details: {
        exceptionType: exception.exceptionType,
        resolutionStatus: dto.resolutionStatus,
        actionTaken,
      },
    });

    return {
      ...updated,
      expectedAmountMinorUnits: updated.expectedAmountMinorUnits?.toString() || null,
      actualAmountMinorUnits: updated.actualAmountMinorUnits?.toString() || null,
      actionTaken,
    };
  }

  /**
   * List reconciliation batches.
   */
  async listBatches(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [batches, total] = await Promise.all([
      this.prisma.paymentReconciliationBatch.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.paymentReconciliationBatch.count(),
    ]);

    return {
      batches: batches.map((b) => ({
        ...b,
        totalAmountProcessedMinorUnits: b.totalAmountProcessedMinorUnits.toString(),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get batch details including all exceptions.
   */
  async getBatchDetails(batchId: string) {
    const batch = await this.prisma.paymentReconciliationBatch.findUnique({
      where: { id: batchId },
      include: {
        exceptions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!batch) {
      throw new NotFoundException(`Reconciliation batch not found: ${batchId}`);
    }

    return {
      ...batch,
      totalAmountProcessedMinorUnits: batch.totalAmountProcessedMinorUnits.toString(),
      exceptions: batch.exceptions.map((ex) => ({
        ...ex,
        expectedAmountMinorUnits: ex.expectedAmountMinorUnits?.toString() || null,
        actualAmountMinorUnits: ex.actualAmountMinorUnits?.toString() || null,
      })),
    };
  }
}
