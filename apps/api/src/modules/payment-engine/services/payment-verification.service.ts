// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT VERIFICATION SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaymentTransactionService } from './payment-transaction.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import {
  PAYMENT_TRANSACTION_STATUS,
  PaymentProviderType,
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
} from '@flowreach/shared';

export interface VerificationResult {
  isVerified: boolean;
  status: string;
  transactionReference: string;
  amount: number;
  currency: string;
  paidAt?: Date;
  alreadyProcessed?: boolean;
  failureReason?: string;
  transaction?: any;
}

@Injectable()
export class PaymentVerificationService {
  private readonly logger = new Logger(PaymentVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionService: PaymentTransactionService,
    private readonly providerRegistry: PaymentProviderRegistryService,
  ) {}

  /**
   * Performs an authoritative server-side verification of a payment transaction.
   * Compares provider verification payload against trusted database records.
   */
  async verifyTransaction(
    reference: string,
    context?: { userId?: string; method?: string },
  ): Promise<VerificationResult> {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { transactionReference: reference },
    });
    if (!tx) throw new NotFoundException(`Transaction with reference "${reference}" not found.`);

    // 1. Idempotency Check: If already SUCCEEDED, return without duplicate fulfillment
    if (tx.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED) {
      this.logger.log(`Transaction ${reference} already verified as SUCCEEDED.`);
      return {
        isVerified: true,
        status: tx.status,
        transactionReference: tx.transactionReference,
        amount: Number(tx.amountDecimal),
        currency: tx.currency,
        paidAt: tx.paidAt || undefined,
        alreadyProcessed: true,
        transaction: tx,
      };
    }

    const adapter = this.providerRegistry.getProvider(tx.provider as PaymentProviderType);
    const providerResult = await adapter.verifyPayment(reference);

    const now = new Date();

    // 2. Failure Handling from Provider
    if (!providerResult.isSuccessful) {
      await this.transactionService.transitionStatus(
        tx.id,
        PAYMENT_TRANSACTION_STATUS.FAILED,
        {
          providerTransactionId: providerResult.providerTransactionId,
          verifiedAt: now,
          verificationMethod: context?.method || 'API_SYNC',
          failureReason: providerResult.failureReason || 'Provider reported payment failure',
          gatewayResponse: providerResult.rawResponse,
        },
        context,
      );

      return {
        isVerified: false,
        status: PAYMENT_TRANSACTION_STATUS.FAILED,
        transactionReference: reference,
        amount: Number(tx.amountDecimal),
        currency: tx.currency,
        failureReason: providerResult.failureReason,
      };
    }

    // 3. Financial Integrity Validations (Exact Minor Units & Currency Cross-Checking)
    const expectedMinorUnits =
      tx.amountMinorUnits !== undefined && tx.amountMinorUnits !== null
        ? BigInt(tx.amountMinorUnits)
        : toMinorUnits(tx.amountDecimal, tx.currency);
    const receivedMinorUnits =
      providerResult.amountMinorUnits !== undefined && providerResult.amountMinorUnits !== null
        ? BigInt(providerResult.amountMinorUnits)
        : toMinorUnits(providerResult.amountDecimal, providerResult.currency);

    if (expectedMinorUnits !== receivedMinorUnits) {
      const expectedFormatted = formatMonetaryAmount(expectedMinorUnits, tx.currency);
      const receivedFormatted = formatMonetaryAmount(receivedMinorUnits, providerResult.currency);

      this.logger.error(
        `Financial mismatch on ${reference}: Expected ${expectedFormatted} (${expectedMinorUnits} minor units), received ${receivedFormatted} (${receivedMinorUnits} minor units)`,
      );
      await this.transactionService.transitionStatus(
        tx.id,
        PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW,
        {
          providerTransactionId: providerResult.providerTransactionId,
          verifiedAt: now,
          verificationMethod: context?.method || 'API_SYNC',
          failureReason: `Exact minor unit mismatch: Amount mismatch: expected ${expectedMinorUnits}, received ${receivedMinorUnits}`,
          gatewayResponse: providerResult.rawResponse,
        },
        context,
      );

      return {
        isVerified: false,
        status: PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW,
        transactionReference: reference,
        amount: Number(tx.amountDecimal),
        currency: tx.currency,
        failureReason: `Financial integrity mismatch: expected ${expectedMinorUnits} minor units, received ${receivedMinorUnits}`,
      };
    }

    if (tx.currency.trim().toUpperCase() !== providerResult.currency.trim().toUpperCase()) {
      await this.transactionService.transitionStatus(
        tx.id,
        PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW,
        {
          providerTransactionId: providerResult.providerTransactionId,
          verifiedAt: now,
          verificationMethod: context?.method || 'API_SYNC',
          failureReason: `Currency mismatch: expected ${tx.currency}, received ${providerResult.currency}`,
          gatewayResponse: providerResult.rawResponse,
        },
        context,
      );

      return {
        isVerified: false,
        status: PAYMENT_TRANSACTION_STATUS.REQUIRES_REVIEW,
        transactionReference: reference,
        amount: Number(tx.amountDecimal),
        currency: tx.currency,
        failureReason: 'Currency mismatch detected',
      };
    }

    // 4. Mark SUCCEEDED with complete evidence
    const paidAt = providerResult.paidAt || now;
    const updated = await this.transactionService.transitionStatus(
      tx.id,
      PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      {
        providerTransactionId: providerResult.providerTransactionId,
        paidAt,
        verifiedAt: now,
        verificationMethod: context?.method || 'API_SYNC',
        paymentMethodType: providerResult.paymentMethodType,
        paymentChannel: providerResult.paymentChannel,
        gatewayResponse: providerResult.rawResponse,
      },
      context,
    );

    this.logger.log(`Transaction ${reference} successfully verified and transitioned to SUCCEEDED.`);

    return {
      isVerified: true,
      status: updated.status,
      transactionReference: reference,
      amount: Number(tx.amountDecimal),
      currency: tx.currency,
      paidAt,
      alreadyProcessed: false,
      transaction: updated,
    };
  }
}
