// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYSTACK PAYMENT PROVIDER ADAPTER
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
  ProviderTransactionListResult,
  ProviderTransactionSummary,
  ProviderListRefundsParams,
  ProviderRefundListResult,
  ProviderRefundSummary,
  RefundInitParams,
  RefundInitResult,
  WebhookVerificationResult,
  NormalizedWebhookEvent,
  PAYMENT_PROVIDER,
  PAYMENT_TRANSACTION_STATUS,
  PaymentProviderType,
  PaymentTransactionStatusType,
} from '@flowreach/shared';
import { PaymentSecurityService } from '../services/payment-security.service';

@Injectable()
export class PaystackPaymentProvider implements PaymentProviderInterface {
  readonly providerName: PaymentProviderType = PAYMENT_PROVIDER.PAYSTACK;
  private readonly logger = new Logger(PaystackPaymentProvider.name);
  private readonly baseUrl = 'https://api.paystack.co';

  constructor(private readonly securityService: PaymentSecurityService) {}

  private getSecretKey(): string {
    return process.env.PAYSTACK_SECRET_KEY || 'sk_test_mock_paystack_secret_key_cloud_current';
  }

  /**
   * Initializes a transaction with Paystack.
   */
  async initializePayment(params: PaymentInitParams): Promise<PaymentInitResult> {
    const secretKey = this.getSecretKey();
    const payload = {
      email: params.customerEmail,
      amount: Number(params.amountMinorUnits), // Integer minor units (kobo)
      currency: params.currency,
      reference: params.transactionReference,
      callback_url: params.callbackUrl,
      metadata: {
        ...params.metadata,
        paymentPurpose: params.paymentPurpose,
        customerName: params.customerName,
      },
    };

    // Sandbox / Test mock simulation
    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Sandbox] Initialized transaction ${params.transactionReference}`);
      return {
        paymentReference: params.transactionReference,
        providerReference: `pstk_ref_${Date.now()}`,
        authorizationUrl: `https://checkout.paystack.com/sandbox/${params.transactionReference}`,
        accessCode: `pstk_access_${Math.random().toString(36).substring(2, 9)}`,
        rawResponse: { status: true, message: 'Sandbox initialized', data: { reference: params.transactionReference } },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/initialize`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await response.json();

      if (!response.ok || !data.status) {
        throw new BadRequestException(`Paystack initialization failed: ${data.message || 'Unknown error'}`);
      }

      return {
        paymentReference: params.transactionReference,
        providerReference: data.data?.reference || params.transactionReference,
        authorizationUrl: data.data?.authorization_url,
        accessCode: data.data?.access_code,
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Paystack initializePayment error: ${err.message}`, err.stack);
      throw new BadRequestException(`Failed to initialize Paystack payment: ${err.message}`);
    }
  }

  /**
   * Server-side authoritative verification with Paystack.
   */
  async verifyPayment(reference: string): Promise<PaymentVerifyResult> {
    const secretKey = this.getSecretKey();

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Sandbox] Verified transaction ${reference}`);
      return {
        isSuccessful: true,
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        amountDecimal: 100.0,
        amountMinorUnits: BigInt(10000),
        currency: 'NGN',
        transactionReference: reference,
        providerTransactionId: `pstk_tx_${Date.now()}`,
        providerReference: reference,
        paidAt: new Date(),
        paymentMethodType: 'card',
        paymentChannel: 'paystack_inline',
        rawResponse: { status: true, data: { status: 'success', reference } },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      });

      const data: any = await response.json();

      if (!response.ok || !data.status) {
        return {
          isSuccessful: false,
          status: PAYMENT_TRANSACTION_STATUS.FAILED,
          amountDecimal: 0,
          amountMinorUnits: BigInt(0),
          currency: 'NGN',
          transactionReference: reference,
          failureReason: data.message || 'Verification failed',
          rawResponse: data,
        };
      }

      const tx = data.data;
      const isSuccess = tx.status === 'success';

      return {
        isSuccessful: isSuccess,
        status: isSuccess ? PAYMENT_TRANSACTION_STATUS.SUCCEEDED : PAYMENT_TRANSACTION_STATUS.FAILED,
        amountDecimal: tx.amount ? tx.amount / 100 : 0,
        amountMinorUnits: BigInt(tx.amount || 0),
        currency: tx.currency ? tx.currency.toUpperCase() : 'NGN',
        transactionReference: reference,
        providerTransactionId: String(tx.id),
        providerReference: tx.reference,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
        paymentMethodType: tx.channel || 'card',
        paymentChannel: tx.channel || 'card',
        customerEmail: tx.customer?.email,
        failureReason: isSuccess ? undefined : tx.gateway_response || 'Payment not completed',
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Paystack verifyPayment error: ${err.message}`, err.stack);
      return {
        isSuccessful: false,
        status: PAYMENT_TRANSACTION_STATUS.FAILED,
        amountDecimal: 0,
        amountMinorUnits: BigInt(0),
        currency: 'NGN',
        transactionReference: reference,
        failureReason: err.message,
      };
    }
  }

  /**
   * Retrieves transaction details from Paystack.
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
   * Retrieves paginated list of transactions from Paystack within a date range.
   */
  async listTransactions(params: ProviderListTransactionsParams): Promise<ProviderTransactionListResult> {
    const secretKey = this.getSecretKey();
    const page = params.page || 1;
    const limit = Math.min(params.limit || 50, 100);

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Sandbox] Listing transactions page ${page}`);
      return {
        transactions: [],
        hasMore: false,
        nextPage: undefined,
        totalCount: 0,
      };
    }

    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('perPage', String(limit));
    if (params.startDate) query.set('from', params.startDate.toISOString());
    if (params.endDate) query.set('to', params.endDate.toISOString());
    if (params.status) query.set('status', params.status);

    try {
      const response = await fetch(`${this.baseUrl}/transaction?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || !data.status) {
        throw new BadRequestException(data.message || 'Failed to list Paystack transactions');
      }

      const txs = Array.isArray(data.data) ? data.data : [];
      const total = data.meta?.total || txs.length;
      const pageCount = data.meta?.pageCount || 1;
      const hasMore = page < pageCount;

      const transactions: ProviderTransactionSummary[] = txs.map((tx: any) => ({
        providerTransactionId: String(tx.id),
        providerReference: tx.reference,
        amountDecimal: tx.amount ? tx.amount / 100 : 0,
        amountMinorUnits: BigInt(tx.amount || 0),
        currency: (tx.currency || 'NGN').toUpperCase(),
        status:
          tx.status === 'success'
            ? PAYMENT_TRANSACTION_STATUS.SUCCEEDED
            : tx.status === 'failed'
            ? PAYMENT_TRANSACTION_STATUS.FAILED
            : PAYMENT_TRANSACTION_STATUS.PENDING,
        customerEmail: tx.customer?.email,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : undefined,
        createdAt: tx.created_at ? new Date(tx.created_at) : new Date(),
        rawResponse: tx,
      }));

      return {
        transactions,
        hasMore,
        nextPage: hasMore ? page + 1 : undefined,
        totalCount: total,
      };
    } catch (err: any) {
      this.logger.error(`Paystack listTransactions error: ${err.message}`, err.stack);
      throw new BadRequestException(`Paystack listTransactions failed: ${err.message}`);
    }
  }

  /**
   * Retrieves paginated list of refunds from Paystack within a date range.
   */
  async listRefunds(params: ProviderListRefundsParams): Promise<ProviderRefundListResult> {
    const secretKey = this.getSecretKey();
    const page = params.page || 1;
    const limit = Math.min(params.limit || 50, 100);

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      return { refunds: [], hasMore: false, nextPage: undefined, totalCount: 0 };
    }

    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('perPage', String(limit));
    if (params.startDate) query.set('from', params.startDate.toISOString());
    if (params.endDate) query.set('to', params.endDate.toISOString());

    try {
      const response = await fetch(`${this.baseUrl}/refund?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || !data.status) {
        throw new BadRequestException(data.message || 'Failed to list Paystack refunds');
      }

      const rawRefunds = Array.isArray(data.data) ? data.data : [];
      const total = data.meta?.total || rawRefunds.length;
      const pageCount = data.meta?.pageCount || 1;
      const hasMore = page < pageCount;

      const refunds: ProviderRefundSummary[] = rawRefunds.map((r: any) => ({
        providerRefundId: String(r.id),
        providerTransactionId: String(r.transaction?.id || r.transaction_reference || ''),
        refundReference: r.transaction_reference || `pstk_rfnd_${r.id}`,
        amountDecimal: r.amount ? r.amount / 100 : 0,
        amountMinorUnits: BigInt(r.amount || 0),
        currency: (r.currency || 'NGN').toUpperCase(),
        status: r.status === 'processed' ? 'SUCCEEDED' : r.status === 'failed' ? 'FAILED' : 'PENDING',
        createdAt: r.created_at ? new Date(r.created_at) : new Date(),
        rawResponse: r,
      }));

      return {
        refunds,
        hasMore,
        nextPage: hasMore ? page + 1 : undefined,
        totalCount: total,
      };
    } catch (err: any) {
      this.logger.error(`Paystack listRefunds error: ${err.message}`, err.stack);
      throw new BadRequestException(`Paystack listRefunds failed: ${err.message}`);
    }
  }

  /**
   * Initiates a refund with Paystack.
   */
  async refundPayment(params: RefundInitParams): Promise<RefundInitResult> {
    const secretKey = this.getSecretKey();
    const providerRef = params.providerTransactionId || params.transactionReference;

    if (secretKey.includes('mock') || secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Sandbox] Refund processed for ${providerRef}`);
      return {
        isSuccessful: true,
        status: 'SUCCEEDED',
        refundReference: params.refundReference,
        providerRefundId: `pstk_rfnd_${Date.now()}`,
        rawResponse: { status: true, message: 'Sandbox refund approved' },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/refund`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction: providerRef,
          amount: Number(params.refundAmountMinorUnits),
          merchant_note: params.reason,
        }),
      });

      const data: any = await response.json();

      if (!response.ok || !data.status) {
        return {
          isSuccessful: false,
          status: 'FAILED',
          refundReference: params.refundReference,
          failureReason: data.message || 'Refund failed',
          rawResponse: data,
        };
      }

      return {
        isSuccessful: true,
        status: data.data?.status === 'processed' ? 'SUCCEEDED' : 'PENDING',
        refundReference: params.refundReference,
        providerRefundId: String(data.data?.id || ''),
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Paystack refundPayment error: ${err.message}`, err.stack);
      return {
        isSuccessful: false,
        status: 'FAILED',
        refundReference: params.refundReference,
        failureReason: err.message,
      };
    }
  }

  /**
   * Verifies HMAC SHA-512 signature of Paystack webhooks.
   */
  verifyWebhookSignature(rawBody: string | Buffer, signature: string, secret?: string): WebhookVerificationResult {
    const webhookSecret = secret || this.getSecretKey();
    const isValid = this.securityService.verifyPaystackSignature(rawBody, signature, webhookSecret);
    return {
      isValid,
    };
  }

  /**
   * Normalizes Paystack webhook payload.
   */
  parseWebhook(payload: Record<string, any>): NormalizedWebhookEvent {
    const event = payload.event || '';
    const data = payload.data || {};

    let status: PaymentTransactionStatusType = PAYMENT_TRANSACTION_STATUS.PENDING;
    if (event === 'charge.success') {
      status = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
    } else if (event.startsWith('charge.failed')) {
      status = PAYMENT_TRANSACTION_STATUS.FAILED;
    } else if (event === 'refund.processed') {
      status = PAYMENT_TRANSACTION_STATUS.REFUNDED;
    }

    return {
      provider: this.providerName,
      eventId: data.id ? String(data.id) : (payload.event ? `${payload.event}_${Date.now()}` : `ps_${Date.now()}`),
      eventType: event,
      transactionReference: data.reference,
      amountMinorUnits: data.amount ? BigInt(data.amount) : undefined,
      currency: data.currency ? data.currency.toUpperCase() : undefined,
      customerEmail: data.customer?.email,
      paidAt: data.paid_at ? new Date(data.paid_at) : undefined,
      status,
      rawPayload: payload,
    };
  }

  /**
   * Active latency / health check against Paystack.
   */
  async checkProviderHealth(): Promise<{ isHealthy: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    try {
      const response = await fetch(`${this.baseUrl}/`, {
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
