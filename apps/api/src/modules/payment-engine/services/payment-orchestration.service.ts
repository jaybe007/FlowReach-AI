// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT ORCHESTRATION SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { PaymentTransactionService } from './payment-transaction.service';
import { PaymentVerificationService } from './payment-verification.service';
import { PaymentFulfillmentService } from './payment-fulfillment.service';
import { PaymentRefundService } from './payment-refund.service';
import { InitializePaymentDto, CancelPaymentDto, RefundRequestDto } from '../dto/payment-engine.dto';
import {
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_PROVIDER,
  PaymentProviderType,
  PaymentPurposeType,
  SupportedCurrency,
} from '@flowreach/shared';

@Injectable()
export class PaymentOrchestrationService {
  private readonly logger = new Logger(PaymentOrchestrationService.name);

  constructor(
    private readonly providerRegistry: PaymentProviderRegistryService,
    private readonly transactionService: PaymentTransactionService,
    private readonly verificationService: PaymentVerificationService,
    private readonly fulfillmentService: PaymentFulfillmentService,
    private readonly refundService: PaymentRefundService,
  ) {}

  /**
   * High-level entry point to initialize a customer payment checkout flow.
   */
  async initializePayment(organisationId: string, userId: string, dto: InitializePaymentDto) {
    this.logger.log(`Orchestrating payment initialization for org ${organisationId}, purpose ${dto.paymentPurpose}`);

    // 1. Resolve Provider
    let chosenProvider: PaymentProviderType;
    if (dto.preferredProvider) {
      chosenProvider = dto.preferredProvider;
    } else {
      const adapter = await this.providerRegistry.resolveOptimalProvider({
        currency: dto.currency,
        countryCode: dto.customerCountry,
      });
      chosenProvider = adapter.providerName;
    }

    // 2. Create Internal Transaction Record (Model 351)
    const transaction = await this.transactionService.createTransaction(
      organisationId,
      userId,
      chosenProvider,
      dto,
    );

    // 3. Obtain Provider Adapter and Initiate Gateway Session
    const adapter = this.providerRegistry.getAdapter(chosenProvider);
    const initResult = await adapter.initializePayment({
      transactionReference: transaction.transactionReference,
      amountDecimal: Number(transaction.amountDecimal),
      amountMinorUnits: BigInt(transaction.amountMinorUnits),
      currency: transaction.currency as SupportedCurrency,
      customerEmail: transaction.customerEmail,
      customerName: transaction.customerName || undefined,
      customerPhone: transaction.customerPhone || undefined,
      paymentPurpose: transaction.paymentPurpose as PaymentPurposeType,
      callbackUrl: dto.callbackUrl,
      metadata: {
        organisationId,
        userId,
        purpose: dto.paymentPurpose,
        subscriptionId: dto.subscriptionId,
        planId: dto.planId,
      },
    });

    // 4. Update Transaction with Gateway Reference and Checkout Link
    const updatedTx = await this.transactionService.updateTransactionStatus(
      transaction.id,
      PAYMENT_TRANSACTION_STATUS.INITIALIZED,
      {
        providerReference: initResult.providerReference,
        checkoutUrl: initResult.authorizationUrl,
        gatewayResponse: initResult.rawResponse,
      },
    );

    return {
      transaction: updatedTx,
      provider: chosenProvider,
      transactionReference: transaction.transactionReference,
      providerReference: initResult.providerReference,
      checkoutUrl: initResult.authorizationUrl,
      accessCode: initResult.accessCode,
    };
  }

  /**
   * Verify and fulfill transaction in a single coordinated pipeline.
   */
  async verifyAndFulfill(transactionReference: string) {
    this.logger.log(`Orchestrating verification and fulfillment for ${transactionReference}`);

    // 1. Authoritative Gateway Verification
    const verification = await this.verificationService.verifyTransaction(transactionReference);

    // 2. Fulfill if Payment Succeeded
    let fulfillment = null;
    const txId = verification.transaction?.id;
    if (verification.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED && txId) {
      fulfillment = await this.fulfillmentService.fulfillPayment(txId);
    }

    return {
      verification,
      fulfillment,
      isSuccess: verification.status === PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      isFulfilled: fulfillment?.status === 'COMPLETED',
    };
  }

  /**
   * Cancel an initialized or pending transaction.
   */
  async cancelPayment(organisationId: string, reference: string, dto: CancelPaymentDto, userId?: string) {
    const tx = await this.transactionService.findTransactionByReference(reference, organisationId);
    return this.transactionService.cancelTransaction(tx.id, dto.reason || 'Customer cancelled transaction', userId);
  }

  /**
   * Process refund through refund service.
   */
  async processRefund(organisationId: string, reference: string, dto: RefundRequestDto, userId?: string) {
    return this.refundService.processRefund(organisationId, reference, dto, userId);
  }
}
