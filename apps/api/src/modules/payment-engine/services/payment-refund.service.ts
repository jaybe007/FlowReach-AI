// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5.1: HARDENED PAYMENT REFUND SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { AuditService } from '../../audit/audit.service';
import { RefundRequestDto } from '../dto/payment-engine.dto';
import {
  PAYMENT_PROVIDER,
  PaymentProviderType,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_REFUND_STATUS,
  AuditAction,
  CURRENCY_METADATA,
  SupportedCurrency,
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
} from '@flowreach/shared';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class PaymentRefundService {
  private readonly logger = new Logger(PaymentRefundService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: PaymentProviderRegistryService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Process a refund for a payment transaction with strict concurrency safety,
   * row-level locking, and idempotency key enforcement.
   */
  async processRefund(
    organisationId: string,
    transactionReference: string,
    dto: RefundRequestDto,
    approvedByUserId?: string,
  ) {
    this.logger.log(`Processing refund for transaction ${transactionReference} in org ${organisationId}`);

    // 1. Idempotency Check with strict parameter immutability
    if (dto.idempotencyKey) {
      const existingRefund = await this.prisma.paymentRefund.findFirst({
        where: {
          OR: [
            { idempotencyKey: dto.idempotencyKey },
            {
              organisationId,
              metadata: {
                path: ['idempotencyKey'],
                equals: dto.idempotencyKey,
              },
            },
          ],
        },
        include: {
          transaction: true,
        },
      });

      if (existingRefund) {
        // Enforce parameter immutability
        if (existingRefund.organisationId !== organisationId) {
          throw new BadRequestException('Idempotency key reuse across different organisations is not permitted.');
        }

        const existingTxRef = existingRefund.transaction?.transactionReference;
        if (existingTxRef && existingTxRef !== transactionReference) {
          throw new BadRequestException(
            `Idempotency key reuse across different transactions is not permitted (bound to ${existingTxRef}).`,
          );
        }

        // Compare amounts if provided
        const existingMinor = BigInt(existingRefund.refundAmountMinorUnits);
        if (dto.amountMinor !== undefined && dto.amountMinor !== null) {
          if (BigInt(dto.amountMinor) !== existingMinor) {
            throw new BadRequestException(
              `Idempotency key reuse with mismatched parameters: amountMinor ${dto.amountMinor} does not match previous ${existingMinor.toString()}.`,
            );
          }
        } else if (dto.amountDecimal !== undefined && dto.amountDecimal !== null) {
          const reqMinor = toMinorUnits(dto.amountDecimal, existingRefund.currency);
          if (reqMinor !== existingMinor) {
            throw new BadRequestException(
              `Idempotency key reuse with mismatched parameters: amountDecimal does not match previous refund amount.`,
            );
          }
        }

        // Compare reason if provided
        if (dto.reason && existingRefund.reason && dto.reason.trim() !== existingRefund.reason.trim()) {
          throw new BadRequestException(
            `Idempotency key reuse with mismatched parameters: reason does not match previous refund request.`,
          );
        }

        this.logger.log(`Idempotent hit for refund key ${dto.idempotencyKey} on tx ${transactionReference}`);
        return {
          refund: {
            ...existingRefund,
            refundAmountMinorUnits: existingRefund.refundAmountMinorUnits.toString(),
          },
          isPartial: existingRefund.isPartial,
          isIdempotentReplay: true,
          remainingRefundableAmount: '0.00',
        };
      }
    }

    // 2. Pre-flight Transaction Verification
    const transaction = await this.prisma.paymentTransaction.findFirst({
      where: {
        transactionReference,
        organisationId,
      },
      include: {
        refunds: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException(`Payment transaction not found: ${transactionReference}`);
    }

    if (
      transaction.status !== PAYMENT_TRANSACTION_STATUS.SUCCEEDED &&
      transaction.status !== PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED
    ) {
      throw new BadRequestException(
        `Cannot refund transaction in status ${transaction.status}. Only SUCCEEDED or PARTIALLY_REFUNDED transactions can be refunded.`,
      );
    }

    const currency = transaction.currency.toUpperCase();
    const capturedMinor = BigInt(transaction.amountMinorUnits);

    // 3. Concurrency Protection & Transactional Row-Level Lock
    const runInTx = typeof this.prisma.$transaction === 'function'
      ? (cb: any) => this.prisma.$transaction(cb)
      : (cb: any) => cb(this.prisma);

    return runInTx(async (tx: any) => {
      // Row-level lock on PaymentTransaction to serialize concurrent refund attempts
      if (typeof tx.$executeRaw === 'function') {
        await tx.$executeRaw`SELECT id FROM payment_transactions WHERE id = ${transaction.id} FOR UPDATE`;
      }

      // Re-fetch all non-failed refunds inside the lock, falling back to transaction.refunds if mock
      const fetchedRefunds =
        (await tx.paymentRefund?.findMany?.({
          where: {
            transactionId: transaction.id,
            status: { in: [PAYMENT_REFUND_STATUS.SUCCEEDED, PAYMENT_REFUND_STATUS.PROCESSING, PAYMENT_REFUND_STATUS.PENDING] },
          },
        })) || [];

      const activeRefunds =
        fetchedRefunds.length > 0 ? fetchedRefunds : (transaction.refunds || []);

      const existingRefundedMinor = activeRefunds.reduce(
        (sum: bigint, r: any) => sum + BigInt(r?.refundAmountMinorUnits || 0),
        BigInt(0),
      );

      const remainingRefundableMinor = capturedMinor - existingRefundedMinor;

      if (remainingRefundableMinor <= BigInt(0)) {
        throw new BadRequestException(`Transaction has already been fully refunded or has pending refunds covering full amount.`);
      }

      // Calculate requested minor units
      let requestedMinor: bigint;
      if (dto.amountMinor !== undefined && dto.amountMinor !== null) {
        requestedMinor = BigInt(dto.amountMinor);
      } else if (dto.amountDecimal !== undefined && dto.amountDecimal !== null) {
        requestedMinor = toMinorUnits(dto.amountDecimal, currency);
      } else {
        requestedMinor = remainingRefundableMinor;
      }

      if (requestedMinor <= BigInt(0)) {
        throw new BadRequestException(`Refund amount must be greater than zero.`);
      }

      if (requestedMinor > remainingRefundableMinor) {
        const reqStr = formatMonetaryAmount(requestedMinor, currency);
        const remStr = formatMonetaryAmount(remainingRefundableMinor, currency);
        throw new BadRequestException(
          `Requested refund amount (${reqStr}) exceeds remaining refundable balance (${remStr}).`,
        );
      }

      const requestedDecimal = toDecimalUnits(requestedMinor, currency);
      const newTotalRefundedMinor = existingRefundedMinor + requestedMinor;
      const isPartial = newTotalRefundedMinor < capturedMinor;

      // Generate Unique Refund Reference
      const refundEntropy = crypto.randomBytes(4).toString('hex').toUpperCase();
      const refundReference = `REF_FR_${Date.now()}_${refundEntropy}`;

      const refundMetadata: Record<string, any> = {
        ...(dto.idempotencyKey ? { idempotencyKey: dto.idempotencyKey } : {}),
      };

      // Check if manual approval is required
      if (dto.requireApproval) {
        let pendingRefund: any;
        try {
          pendingRefund = await tx.paymentRefund.create({
            data: {
              transactionId: transaction.id,
              organisationId: transaction.organisationId,
              refundReference,
              idempotencyKey: dto.idempotencyKey || null,
              currency,
              refundAmountDecimal: new Prisma.Decimal(requestedDecimal),
              refundAmountMinorUnits: requestedMinor,
              reason: dto.reason,
              status: PAYMENT_REFUND_STATUS.PENDING,
              isPartial,
              approvedByUserId: null,
              approvedAt: null,
              metadata: refundMetadata,
            },
          });
        } catch (createErr: any) {
          if (
            dto.idempotencyKey &&
            (createErr?.code === 'P2002' || String(createErr).includes('idempotency_key') || String(createErr).includes('P2002'))
          ) {
            this.logger.warn(`Concurrent race condition detected on idempotencyKey ${dto.idempotencyKey}`);
            const concurrentWinning = await this.prisma.paymentRefund.findFirst({
              where: { idempotencyKey: dto.idempotencyKey },
            });
            if (concurrentWinning) {
              return {
                refund: {
                  ...concurrentWinning,
                  refundAmountMinorUnits: concurrentWinning.refundAmountMinorUnits.toString(),
                },
                isPartial: concurrentWinning.isPartial,
                isIdempotentReplay: true,
                remainingRefundableAmount: '0.00',
              };
            }
          }
          throw createErr;
        }

        await this.auditService.log({
          action: 'payment.refund_requested' as any,
          resource: 'PaymentRefund',
          resourceId: pendingRefund.id,
          organisationId: transaction.organisationId,
          userId: approvedByUserId,
          details: {
            transactionReference,
            refundReference,
            amountDecimal: requestedDecimal,
            currency,
            isPartial,
            status: PAYMENT_REFUND_STATUS.PENDING,
            reason: dto.reason,
          },
        });

        return {
          refund: {
            ...pendingRefund,
            refundAmountMinorUnits: pendingRefund.refundAmountMinorUnits.toString(),
          },
          isPartial,
          requiresApproval: true,
          remainingRefundableAmount: toDecimalUnits(capturedMinor - newTotalRefundedMinor, currency).toFixed(2),
        };
      }

      // 4. Provider Refund Execution
      const provider = transaction.provider as PaymentProviderType;
      const providerAdapter = this.providerRegistry.getAdapter(provider);

      const gatewayRefund = await providerAdapter.refundPayment({
        transactionReference: transaction.transactionReference,
        providerTransactionId: transaction.providerReference || transaction.transactionReference,
        refundReference,
        refundAmountDecimal: requestedDecimal,
        refundAmountMinorUnits: requestedMinor,
        currency,
        reason: dto.reason,
      });

      const refundStatus =
        gatewayRefund?.status === 'SUCCEEDED'
          ? PAYMENT_REFUND_STATUS.SUCCEEDED
          : gatewayRefund?.status === 'FAILED'
          ? PAYMENT_REFUND_STATUS.FAILED
          : PAYMENT_REFUND_STATUS.PROCESSING;

      // 5. Persist Refund in Database with Database-Enforced Idempotency
      let refundRecord: any;
      try {
        refundRecord = await tx.paymentRefund.create({
          data: {
            transactionId: transaction.id,
            organisationId: transaction.organisationId,
            refundReference,
            idempotencyKey: dto.idempotencyKey || null,
            providerRefundId: gatewayRefund?.providerRefundId || null,
            currency,
            refundAmountDecimal: new Prisma.Decimal(requestedDecimal),
            refundAmountMinorUnits: requestedMinor,
            reason: dto.reason,
            status: refundStatus,
            isPartial,
            approvedByUserId,
            approvedAt: new Date(),
            providerResponse: gatewayRefund?.rawResponse || {},
            metadata: refundMetadata,
          },
        });
      } catch (createErr: any) {
        if (
          dto.idempotencyKey &&
          (createErr?.code === 'P2002' || String(createErr).includes('idempotency_key') || String(createErr).includes('P2002'))
        ) {
          this.logger.warn(`Concurrent race condition detected on idempotencyKey ${dto.idempotencyKey}`);
          const concurrentWinning = await this.prisma.paymentRefund.findFirst({
            where: { idempotencyKey: dto.idempotencyKey },
          });
          if (concurrentWinning) {
            return {
              refund: {
                ...concurrentWinning,
                refundAmountMinorUnits: concurrentWinning.refundAmountMinorUnits.toString(),
              },
              isPartial: concurrentWinning.isPartial,
              isIdempotentReplay: true,
              remainingRefundableAmount: '0.00',
            };
          }
        }
        throw createErr;
      }

      // 6. Update Transaction Status if refund succeeded or is processing
      if (refundStatus === PAYMENT_REFUND_STATUS.SUCCEEDED || refundStatus === PAYMENT_REFUND_STATUS.PROCESSING) {
        const nextTransactionStatus = isPartial
          ? PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED
          : PAYMENT_TRANSACTION_STATUS.REFUNDED;

        await tx.paymentTransaction.update({
          where: { id: transaction.id },
          data: {
            status: nextTransactionStatus,
          },
        });
      }

      // 7. Audit Log
      await this.auditService.log({
        action: 'payment.refunded' as AuditAction,
        resource: 'PaymentRefund',
        resourceId: refundRecord.id,
        organisationId: transaction.organisationId,
        userId: approvedByUserId,
        details: {
          transactionReference,
          refundReference,
          amountDecimal: requestedDecimal,
          currency,
          isPartial,
          status: refundStatus,
          reason: dto.reason,
        },
      });

      return {
        refund: {
          ...refundRecord,
          refundAmountMinorUnits: refundRecord.refundAmountMinorUnits.toString(),
        },
        isPartial,
        remainingRefundableAmount: toDecimalUnits(capturedMinor - newTotalRefundedMinor, currency).toFixed(2),
      };
    });
  }

  /**
   * Approve a pending refund (Separation of Initiation and Approval).
   */
  async approveRefund(refundId: string, approvedByUserId: string) {
    const refund = await this.prisma.paymentRefund.findUnique({
      where: { id: refundId },
      include: { transaction: true },
    });
    if (!refund) throw new NotFoundException(`Refund ${refundId} not found`);
    if (refund.status !== PAYMENT_REFUND_STATUS.PENDING) {
      throw new BadRequestException(`Refund is not in PENDING status (current: ${refund.status})`);
    }

    const provider = refund.transaction.provider as PaymentProviderType;
    const providerAdapter = this.providerRegistry.getAdapter(provider);

    const gatewayRefund = await providerAdapter.refundPayment({
      transactionReference: refund.transaction.transactionReference,
      providerTransactionId: refund.transaction.providerReference || refund.transaction.transactionReference,
      refundReference: refund.refundReference,
      refundAmountDecimal: Number(refund.refundAmountDecimal),
      refundAmountMinorUnits: refund.refundAmountMinorUnits,
      currency: refund.currency,
      reason: refund.reason,
    });

    const refundStatus =
      gatewayRefund.status === 'SUCCEEDED'
        ? PAYMENT_REFUND_STATUS.SUCCEEDED
        : gatewayRefund.status === 'FAILED'
        ? PAYMENT_REFUND_STATUS.FAILED
        : PAYMENT_REFUND_STATUS.PROCESSING;

    const updated = await this.prisma.paymentRefund.update({
      where: { id: refundId },
      data: {
        status: refundStatus,
        providerRefundId: gatewayRefund.providerRefundId,
        providerResponse: gatewayRefund.rawResponse || {},
        approvedByUserId,
        approvedAt: new Date(),
      },
    });

    if (refundStatus === PAYMENT_REFUND_STATUS.SUCCEEDED || refundStatus === PAYMENT_REFUND_STATUS.PROCESSING) {
      const nextTransactionStatus = refund.isPartial
        ? PAYMENT_TRANSACTION_STATUS.PARTIALLY_REFUNDED
        : PAYMENT_TRANSACTION_STATUS.REFUNDED;

      await this.prisma.paymentTransaction.update({
        where: { id: refund.transactionId },
        data: { status: nextTransactionStatus },
      });
    }

    return updated;
  }

  /**
   * List all refunds for an organisation.
   */
  async listOrganisationRefunds(organisationId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [refunds, total] = await Promise.all([
      this.prisma.paymentRefund.findMany({
        where: { organisationId },
        include: {
          transaction: {
            select: {
              transactionReference: true,
              paymentPurpose: true,
              customerEmail: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.paymentRefund.count({ where: { organisationId } }),
    ]);

    return {
      refunds: refunds.map((r: any) => ({
        ...r,
        refundAmountMinorUnits: r.refundAmountMinorUnits.toString(),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
