// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: STRIPE PAYMENT PROVIDER ADAPTER
// Owner: Cloud Current International Limited
// ==============================================================================

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import {
  PaymentProviderInterface,
  PaymentInitParams,
  PaymentInitResult,
  PaymentVerifyResult,
  ProviderTransactionDetails,
  ProviderListTransactionsParams,
  ProviderTransactionSummary,
  ProviderTransactionListResult,
  ProviderListRefundsParams,
  ProviderRefundSummary,
  ProviderRefundListResult,
  RefundInitParams,
  RefundInitResult,
  WebhookVerificationResult,
  NormalizedWebhookEvent,
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PaymentProviderType,
  PaymentTransactionStatusType,
  toDecimalUnits,
} from '@flowreach/shared';
import { PaymentSecurityService } from '../services/payment-security.service';

@Injectable()
export class StripePaymentProvider implements PaymentProviderInterface {
  readonly providerName: PaymentProviderType = PAYMENT_PROVIDER.STRIPE;
  private readonly logger = new Logger(StripePaymentProvider.name);
  private readonly baseUrl = 'https://api.stripe.com/v1';

  constructor(private readonly securityService: PaymentSecurityService) {}

  private getSecretKey(): string {
    return process.env.STRIPE_SECRET_KEY || 'sk_test_mock_stripe_secret_key_cloud_current';
  }

  /**
   * Initializes a Stripe PaymentIntent.
   */
  async initializePayment(params: PaymentInitParams): Promise<PaymentInitResult> {
    const secretKey = this.getSecretKey();

    // Sandbox mock simulation
    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Stripe Sandbox] Initialized PaymentIntent for ${params.transactionReference}`);
      return {
        paymentReference: params.transactionReference,
        providerReference: `pi_mock_${Date.now()}`,
        clientSecret: `pi_mock_${Date.now()}_secret_${Math.random().toString(36).substring(2, 9)}`,
        authorizationUrl: `https://checkout.stripe.com/c/pay/cs_test_mock_${params.transactionReference}`,
        rawResponse: { id: `pi_mock_${Date.now()}`, object: 'payment_intent', status: 'requires_payment_method' },
      };
    }

    try {
      const formParams = new URLSearchParams();
      formParams.append('amount', String(params.amountMinorUnits)); // Cents / pence
      formParams.append('currency', params.currency.toLowerCase());
      formParams.append('metadata[transactionReference]', params.transactionReference);
      formParams.append('metadata[paymentPurpose]', params.paymentPurpose);
      if (params.customerEmail) {
        formParams.append('receipt_email', params.customerEmail);
      }

      const response = await fetch(`${this.baseUrl}/payment_intents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formParams.toString(),
      });

      const data: any = await response.json();

      if (!response.ok || data.error) {
        throw new BadRequestException(`Stripe initialization failed: ${data.error?.message || 'Unknown error'}`);
      }

      return {
        paymentReference: params.transactionReference,
        providerReference: data.id,
        clientSecret: data.client_secret,
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Stripe initializePayment error: ${err.message}`, err.stack);
      throw new BadRequestException(`Failed to initialize Stripe payment: ${err.message}`);
    }
  }

  /**
   * Authoritative server-side verification of a Stripe PaymentIntent.
   */
  async verifyPayment(reference: string): Promise<PaymentVerifyResult> {
    const secretKey = this.getSecretKey();

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Stripe Sandbox] Verified PaymentIntent ${reference}`);
      return {
        isSuccessful: true,
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        amountDecimal: 250.0,
        amountMinorUnits: BigInt(25000),
        currency: 'USD',
        transactionReference: reference,
        providerTransactionId: `ch_mock_${Date.now()}`,
        providerReference: reference,
        paidAt: new Date(),
        paymentMethodType: 'card',
        paymentChannel: 'stripe_elements',
        rawResponse: { id: reference, object: 'payment_intent', status: 'succeeded' },
      };
    }

    try {
      let intentId = reference;

      // If reference is internal reference, search by metadata
      if (!reference.startsWith('pi_')) {
        const searchRes = await fetch(`${this.baseUrl}/payment_intents/search?query=metadata['transactionReference']:'${encodeURIComponent(reference)}'`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${secretKey}` },
        });
        const searchData: any = await searchRes.json();
        if (searchData.data && searchData.data.length > 0) {
          intentId = searchData.data[0].id;
        }
      }

      const response = await fetch(`${this.baseUrl}/payment_intents/${encodeURIComponent(intentId)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const intent: any = await response.json();

      if (!response.ok || intent.error) {
        return {
          isSuccessful: false,
          status: PAYMENT_TRANSACTION_STATUS.FAILED,
          amountDecimal: 0,
          amountMinorUnits: BigInt(0),
          currency: 'USD',
          transactionReference: reference,
          failureReason: intent.error?.message || 'Verification failed',
          rawResponse: intent,
        };
      }

      const isSuccess = intent.status === 'succeeded';
      const status = isSuccess
        ? PAYMENT_TRANSACTION_STATUS.SUCCEEDED
        : intent.status === 'canceled'
        ? PAYMENT_TRANSACTION_STATUS.CANCELLED
        : intent.status === 'processing'
        ? PAYMENT_TRANSACTION_STATUS.PROCESSING
        : PAYMENT_TRANSACTION_STATUS.PENDING;

      return {
        isSuccessful: isSuccess,
        status,
        amountDecimal: intent.amount_received ? intent.amount_received / 100 : (intent.amount || 0) / 100,
        amountMinorUnits: BigInt(intent.amount_received || intent.amount || 0),
        currency: intent.currency ? intent.currency.toUpperCase() : 'USD',
        transactionReference: intent.metadata?.transactionReference || reference,
        providerTransactionId: intent.latest_charge ? String(intent.latest_charge) : intent.id,
        providerReference: intent.id,
        paidAt: isSuccess ? new Date() : undefined,
        paymentMethodType: intent.payment_method_types?.[0] || 'card',
        paymentChannel: 'stripe_payment_intent',
        customerEmail: intent.receipt_email,
        failureReason: isSuccess ? undefined : intent.last_payment_error?.message,
        rawResponse: intent,
      };
    } catch (err: any) {
      this.logger.error(`Stripe verifyPayment error: ${err.message}`, err.stack);
      return {
        isSuccessful: false,
        status: PAYMENT_TRANSACTION_STATUS.FAILED,
        amountDecimal: 0,
        amountMinorUnits: BigInt(0),
        currency: 'USD',
        transactionReference: reference,
        failureReason: err.message,
      };
    }
  }

  /**
   * Retrieves full transaction details from Stripe.
   */
  async getTransaction(providerTxIdOrRef: string): Promise<ProviderTransactionDetails> {
    const verification = await this.verifyPayment(providerTxIdOrRef);
    return {
      providerTransactionId: verification.providerTransactionId || providerTxIdOrRef,
      providerReference: verification.providerReference || providerTxIdOrRef,
      status: verification.status,
      amountDecimal: verification.amountDecimal,
      amountMinorUnits: verification.amountMinorUnits,
      currency: verification.currency,
      customerEmail: verification.customerEmail,
      paidAt: verification.paidAt,
      rawResponse: verification.rawResponse,
    };
  }

  /**
   * Retrieves paginated list of PaymentIntents from Stripe within a date range.
   */
  async listTransactions(params: ProviderListTransactionsParams): Promise<ProviderTransactionListResult> {
    const secretKey = this.getSecretKey();
    const limit = Math.min(params.limit || 50, 100);

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      return { transactions: [], hasMore: false, nextCursor: undefined, totalCount: 0 };
    }

    const query = new URLSearchParams();
    query.set('limit', String(limit));
    if (params.cursor) {
      query.set('starting_after', params.cursor);
    }
    if (params.startDate) {
      query.set('created[gte]', String(Math.floor(params.startDate.getTime() / 1000)));
    }
    if (params.endDate) {
      query.set('created[lte]', String(Math.floor(params.endDate.getTime() / 1000)));
    }

    try {
      const response = await fetch(`${this.baseUrl}/payment_intents?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || data.error) {
        throw new BadRequestException(data.error?.message || 'Failed to list Stripe payment intents');
      }

      const rawItems = Array.isArray(data.data) ? data.data : [];
      const hasMore = Boolean(data.has_more);
      const nextCursor = hasMore && rawItems.length > 0 ? rawItems[rawItems.length - 1].id : undefined;

      const transactions: ProviderTransactionSummary[] = rawItems.map((pi: any) => {
        let status: PaymentTransactionStatusType = PAYMENT_TRANSACTION_STATUS.PENDING;
        if (pi.status === 'succeeded') status = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
        else if (pi.status === 'canceled') status = PAYMENT_TRANSACTION_STATUS.CANCELLED;
        else if (pi.status === 'requires_payment_method' && pi.last_payment_error) status = PAYMENT_TRANSACTION_STATUS.FAILED;

        const currency = (pi.currency || 'USD').toUpperCase();
        const amountMinorUnits = BigInt(pi.amount || 0);

        return {
          providerTransactionId: pi.id,
          providerReference: pi.metadata?.transactionReference || pi.id,
          amountDecimal: toDecimalUnits(amountMinorUnits, currency),
          amountMinorUnits,
          currency,
          status,
          customerEmail: pi.receipt_email,
          paidAt: pi.status === 'succeeded' && pi.created ? new Date(pi.created * 1000) : undefined,
          createdAt: pi.created ? new Date(pi.created * 1000) : new Date(),
          rawResponse: pi,
        };
      });

      return {
        transactions,
        hasMore,
        nextCursor,
        totalCount: transactions.length,
      };
    } catch (err: any) {
      this.logger.error(`Stripe listTransactions error: ${err.message}`, err.stack);
      throw new BadRequestException(`Stripe listTransactions failed: ${err.message}`);
    }
  }

  /**
   * Retrieves paginated list of Refunds from Stripe within a date range.
   */
  async listRefunds(params: ProviderListRefundsParams): Promise<ProviderRefundListResult> {
    const secretKey = this.getSecretKey();
    const limit = Math.min(params.limit || 50, 100);

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      return { refunds: [], hasMore: false, nextCursor: undefined, totalCount: 0 };
    }

    const query = new URLSearchParams();
    query.set('limit', String(limit));
    if (params.cursor) {
      query.set('starting_after', params.cursor);
    }
    if (params.startDate) {
      query.set('created[gte]', String(Math.floor(params.startDate.getTime() / 1000)));
    }
    if (params.endDate) {
      query.set('created[lte]', String(Math.floor(params.endDate.getTime() / 1000)));
    }

    try {
      const response = await fetch(`${this.baseUrl}/refunds?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || data.error) {
        throw new BadRequestException(data.error?.message || 'Failed to list Stripe refunds');
      }

      const rawItems = Array.isArray(data.data) ? data.data : [];
      const hasMore = Boolean(data.has_more);
      const nextCursor = hasMore && rawItems.length > 0 ? rawItems[rawItems.length - 1].id : undefined;

      const refunds: ProviderRefundSummary[] = rawItems.map((r: any) => {
        const currency = (r.currency || 'USD').toUpperCase();
        const amountMinorUnits = BigInt(r.amount || 0);

        return {
          providerRefundId: r.id,
          providerTransactionId: r.payment_intent || r.charge || '',
          refundReference: r.id,
          amountDecimal: toDecimalUnits(amountMinorUnits, currency),
          amountMinorUnits,
          currency,
          status: r.status === 'succeeded' ? 'SUCCEEDED' : r.status === 'failed' ? 'FAILED' : 'PENDING',
          createdAt: r.created ? new Date(r.created * 1000) : new Date(),
          rawResponse: r,
        };
      });

      return {
        refunds,
        hasMore,
        nextCursor,
        totalCount: refunds.length,
      };
    } catch (err: any) {
      this.logger.error(`Stripe listRefunds error: ${err.message}`, err.stack);
      throw new BadRequestException(`Stripe listRefunds failed: ${err.message}`);
    }
  }

  /**
   * Initiates a refund for a Stripe PaymentIntent or Charge.
   */
  async refundPayment(params: RefundInitParams): Promise<RefundInitResult> {
    const secretKey = this.getSecretKey();
    const providerRef = params.providerTransactionId || params.transactionReference;

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Stripe Sandbox] Refund processed for ${providerRef}`);
      return {
        isSuccessful: true,
        status: 'SUCCEEDED',
        refundReference: params.refundReference,
        providerRefundId: `re_mock_${Date.now()}`,
        rawResponse: { id: `re_mock_${Date.now()}`, object: 'refund', status: 'succeeded' },
      };
    }

    try {
      const formParams = new URLSearchParams();
      if (providerRef.startsWith('pi_')) {
        formParams.append('payment_intent', providerRef);
      } else {
        formParams.append('charge', providerRef);
      }
      formParams.append('amount', String(params.refundAmountMinorUnits));
      if (params.reason) {
        formParams.append('reason', 'requested_by_customer');
      }

      const response = await fetch(`${this.baseUrl}/refunds`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formParams.toString(),
      });

      const data: any = await response.json();

      if (!response.ok || data.error) {
        return {
          isSuccessful: false,
          status: 'FAILED',
          refundReference: params.refundReference,
          failureReason: data.error?.message || 'Refund failed',
          rawResponse: data,
        };
      }

      return {
        isSuccessful: true,
        status: data.status === 'succeeded' ? 'SUCCEEDED' : 'PENDING',
        refundReference: params.refundReference,
        providerRefundId: data.id,
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Stripe refundPayment error: ${err.message}`, err.stack);
      return {
        isSuccessful: false,
        status: 'FAILED',
        refundReference: params.refundReference,
        failureReason: err.message,
      };
    }
  }

  /**
   * Verifies timestamped HMAC SHA-256 Stripe signature.
   */
  verifyWebhookSignature(rawBody: string | Buffer, signature: string, secret?: string): WebhookVerificationResult {
    const webhookSecret = secret || process.env.STRIPE_WEBHOOK_SECRET || 'whsec_mock_stripe_webhook_secret';
    const isValid = this.securityService.verifyStripeSignature(rawBody, signature, webhookSecret);
    return {
      isValid,
    };
  }

  /**
   * Normalizes Stripe webhook payload.
   */
  parseWebhook(payload: Record<string, any>): NormalizedWebhookEvent {
    const type = payload.type || '';
    const dataObject = payload.data?.object || {};

    let status: PaymentTransactionStatusType = PAYMENT_TRANSACTION_STATUS.PENDING;
    if (type === 'payment_intent.succeeded' || type === 'charge.succeeded') {
      status = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
    } else if (type === 'payment_intent.payment_failed' || type === 'charge.failed') {
      status = PAYMENT_TRANSACTION_STATUS.FAILED;
    } else if (type === 'payment_intent.canceled') {
      status = PAYMENT_TRANSACTION_STATUS.CANCELLED;
    }

    return {
      provider: this.providerName,
      eventId: payload.id || `evt_${Date.now()}`,
      eventType: type,
      transactionReference: dataObject.metadata?.transactionReference,
      amountMinorUnits: dataObject.amount_received ? BigInt(dataObject.amount_received) : (dataObject.amount ? BigInt(dataObject.amount) : undefined),
      currency: dataObject.currency ? dataObject.currency.toUpperCase() : undefined,
      customerEmail: dataObject.receipt_email,
      status,
      rawPayload: payload,
    };
  }

  /**
   * Active latency / health check against Stripe.
   */
  async checkProviderHealth(): Promise<{ isHealthy: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    try {
      const response = await fetch(`${this.baseUrl}/balance`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.getSecretKey()}` },
      });
      const latencyMs = Date.now() - startTime;
      return {
        isHealthy: response.status < 500,
        latencyMs,
      };
    } catch (err: any) {
      return {
        isHealthy: false,
        latencyMs: Date.now() - startTime,
        error: err.message,
      };
    }
  }
}
