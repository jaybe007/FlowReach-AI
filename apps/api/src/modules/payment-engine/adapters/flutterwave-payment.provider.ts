// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: FLUTTERWAVE PAYMENT PROVIDER ADAPTER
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
  toMinorUnits,
} from '@flowreach/shared';
import { PaymentSecurityService } from '../services/payment-security.service';

@Injectable()
export class FlutterwavePaymentProvider implements PaymentProviderInterface {
  readonly providerName: PaymentProviderType = PAYMENT_PROVIDER.FLUTTERWAVE;
  private readonly logger = new Logger(FlutterwavePaymentProvider.name);
  private readonly baseUrl = 'https://api.flutterwave.com/v3';

  constructor(private readonly securityService: PaymentSecurityService) {}

  private getSecretKey(): string {
    return process.env.FLUTTERWAVE_SECRET_KEY || 'FLWSECK_TEST-mock_flw_secret_key_cloud_current';
  }

  /**
   * Initializes a payment session with Flutterwave Standard.
   */
  async initializePayment(params: PaymentInitParams): Promise<PaymentInitResult> {
    const secretKey = this.getSecretKey();
    const payload = {
      tx_ref: params.transactionReference,
      amount: params.amountDecimal, // Flutterwave expects standard currency decimal unit
      currency: params.currency,
      redirect_url: params.callbackUrl,
      customer: {
        email: params.customerEmail,
        name: params.customerName || 'FlowReach Customer',
        phonenumber: params.customerPhone,
      },
      customizations: {
        title: 'FlowReach AI Platform',
        description: `Payment for ${params.paymentPurpose}`,
      },
      meta: {
        ...params.metadata,
        purpose: params.paymentPurpose,
      },
    };

    // Sandbox mock simulation
    if (secretKey.includes('mock') || secretKey.startsWith('FLWSECK_TEST-mock')) {
      this.logger.log(`[Flutterwave Sandbox] Initialized transaction ${params.transactionReference}`);
      return {
        paymentReference: params.transactionReference,
        providerReference: `flw_ref_${Date.now()}`,
        authorizationUrl: `https://checkout.flutterwave.com/v3/hosted/pay/sandbox_${params.transactionReference}`,
        rawResponse: { status: 'success', message: 'Sandbox initialized', data: { link: `https://checkout.flutterwave.com/sandbox` } },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/payments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await response.json();

      if (!response.ok || data.status !== 'success') {
        throw new BadRequestException(`Flutterwave initialization failed: ${data.message || 'Unknown error'}`);
      }

      return {
        paymentReference: params.transactionReference,
        providerReference: String(data.data?.id || params.transactionReference),
        authorizationUrl: data.data?.link,
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Flutterwave initializePayment error: ${err.message}`, err.stack);
      throw new BadRequestException(`Failed to initialize Flutterwave payment: ${err.message}`);
    }
  }

  /**
   * Authoritative server-side transaction verification with Flutterwave.
   */
  async verifyPayment(reference: string): Promise<PaymentVerifyResult> {
    const secretKey = this.getSecretKey();

    if (secretKey.includes('mock') || secretKey.startsWith('FLWSECK_TEST-mock')) {
      this.logger.log(`[Flutterwave Sandbox] Verified transaction ${reference}`);
      return {
        isSuccessful: true,
        status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
        amountDecimal: 150.0,
        amountMinorUnits: BigInt(15000),
        currency: 'USD',
        transactionReference: reference,
        providerTransactionId: `flw_tx_${Date.now()}`,
        providerReference: reference,
        paidAt: new Date(),
        paymentMethodType: 'card',
        paymentChannel: 'flutterwave_standard',
        rawResponse: { status: 'success', data: { status: 'successful', tx_ref: reference } },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      });

      const data: any = await response.json();

      if (!response.ok || data.status !== 'success') {
        return {
          isSuccessful: false,
          status: PAYMENT_TRANSACTION_STATUS.FAILED,
          amountDecimal: 0,
          amountMinorUnits: BigInt(0),
          currency: 'USD',
          transactionReference: reference,
          failureReason: data.message || 'Verification failed',
          rawResponse: data,
        };
      }

      const tx = data.data;
      const isSuccess = tx.status === 'successful';

      return {
        isSuccessful: isSuccess,
        status: isSuccess ? PAYMENT_TRANSACTION_STATUS.SUCCEEDED : PAYMENT_TRANSACTION_STATUS.FAILED,
        amountDecimal: tx.amount || 0,
        amountMinorUnits: BigInt(Math.round((tx.amount || 0) * 100)),
        currency: tx.currency ? tx.currency.toUpperCase() : 'USD',
        transactionReference: tx.tx_ref || reference,
        providerTransactionId: String(tx.id),
        providerReference: String(tx.flw_ref || tx.id),
        paidAt: tx.created_at ? new Date(tx.created_at) : new Date(),
        paymentMethodType: tx.payment_type || 'card',
        paymentChannel: tx.payment_type || 'card',
        customerEmail: tx.customer?.email,
        failureReason: isSuccess ? undefined : tx.processor_response || 'Payment not successful',
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Flutterwave verifyPayment error: ${err.message}`, err.stack);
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
   * Retrieves transaction details from Flutterwave.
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
   * Retrieves paginated list of transactions from Flutterwave within a date range.
   */
  async listTransactions(params: ProviderListTransactionsParams): Promise<ProviderTransactionListResult> {
    const secretKey = this.getSecretKey();
    const page = params.page || 1;

    if (secretKey.includes('mock') || secretKey.startsWith('FLWSECK_TEST-mock')) {
      this.logger.log(`[Flutterwave Sandbox] Listing transactions page ${page}`);
      return {
        transactions: [],
        hasMore: false,
        nextPage: undefined,
        totalCount: 0,
      };
    }

    const query = new URLSearchParams();
    query.set('page', String(page));
    if (params.startDate) query.set('from', params.startDate.toISOString().split('T')[0]);
    if (params.endDate) query.set('to', params.endDate.toISOString().split('T')[0]);
    if (params.status) query.set('status', params.status);

    try {
      const response = await fetch(`${this.baseUrl}/transactions?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || data.status !== 'success') {
        throw new BadRequestException(data.message || 'Failed to list Flutterwave transactions');
      }

      const txs = Array.isArray(data.data) ? data.data : [];
      const totalPages = data.meta?.page_info?.total_pages || 1;
      const total = data.meta?.page_info?.total || txs.length;
      const hasMore = page < totalPages;

      const transactions: ProviderTransactionSummary[] = txs.map((tx: any) => {
        const curr = (tx.currency || 'USD').toUpperCase();
        const amtDecimal = Number(tx.amount || 0);
        return {
          providerTransactionId: String(tx.id),
          providerReference: tx.tx_ref || String(tx.id),
          amountDecimal: amtDecimal,
          amountMinorUnits: toMinorUnits(amtDecimal, curr),
          currency: curr,
          status:
            tx.status === 'successful'
              ? PAYMENT_TRANSACTION_STATUS.SUCCEEDED
              : tx.status === 'failed'
              ? PAYMENT_TRANSACTION_STATUS.FAILED
              : PAYMENT_TRANSACTION_STATUS.PENDING,
          customerEmail: tx.customer?.email,
          paidAt: tx.created_at ? new Date(tx.created_at) : undefined,
          createdAt: tx.created_at ? new Date(tx.created_at) : new Date(),
          rawResponse: tx,
        };
      });

      return {
        transactions,
        hasMore,
        nextPage: hasMore ? page + 1 : undefined,
        totalCount: total,
      };
    } catch (err: any) {
      this.logger.error(`Flutterwave listTransactions error: ${err.message}`, err.stack);
      throw new BadRequestException(`Flutterwave listTransactions failed: ${err.message}`);
    }
  }

  /**
   * Retrieves paginated list of refunds from Flutterwave within a date range.
   */
  async listRefunds(params: ProviderListRefundsParams): Promise<ProviderRefundListResult> {
    const secretKey = this.getSecretKey();
    const page = params.page || 1;

    if (secretKey.includes('mock') || secretKey.startsWith('FLWSECK_TEST-mock')) {
      return { refunds: [], hasMore: false, nextPage: undefined, totalCount: 0 };
    }

    const query = new URLSearchParams();
    query.set('page', String(page));
    if (params.startDate) query.set('from', params.startDate.toISOString().split('T')[0]);
    if (params.endDate) query.set('to', params.endDate.toISOString().split('T')[0]);

    try {
      const response = await fetch(`${this.baseUrl}/refunds?${query.toString()}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${secretKey}` },
      });

      const data: any = await response.json();
      if (!response.ok || data.status !== 'success') {
        throw new BadRequestException(data.message || 'Failed to list Flutterwave refunds');
      }

      const rawRefunds = Array.isArray(data.data) ? data.data : [];
      const totalPages = data.meta?.page_info?.total_pages || 1;
      const total = data.meta?.page_info?.total || rawRefunds.length;
      const hasMore = page < totalPages;

      const refunds: ProviderRefundSummary[] = rawRefunds.map((r: any) => {
        const curr = (r.currency || 'USD').toUpperCase();
        const amtDecimal = Number(r.amount_refunded || r.amount || 0);
        return {
          providerRefundId: String(r.id),
          providerTransactionId: String(r.transaction_id || ''),
          refundReference: `flw_rfnd_${r.id}`,
          amountDecimal: amtDecimal,
          amountMinorUnits: toMinorUnits(amtDecimal, curr),
          currency: curr,
          status: r.status === 'completed' ? 'SUCCEEDED' : r.status === 'failed' ? 'FAILED' : 'PENDING',
          createdAt: r.created_at ? new Date(r.created_at) : new Date(),
          rawResponse: r,
        };
      });

      return {
        refunds,
        hasMore,
        nextPage: hasMore ? page + 1 : undefined,
        totalCount: total,
      };
    } catch (err: any) {
      this.logger.error(`Flutterwave listRefunds error: ${err.message}`, err.stack);
      throw new BadRequestException(`Flutterwave listRefunds failed: ${err.message}`);
    }
  }

  /**
   * Initiates refund with Flutterwave.
   */
  async refundPayment(params: RefundInitParams): Promise<RefundInitResult> {
    const secretKey = this.getSecretKey();
    const providerRef = params.providerTransactionId || params.transactionReference;

    if (secretKey.includes('mock') || secretKey.startsWith('FLWSECK_TEST-mock')) {
      this.logger.log(`[Flutterwave Sandbox] Refund processed for ${providerRef}`);
      return {
        isSuccessful: true,
        status: 'SUCCEEDED',
        refundReference: params.refundReference,
        providerRefundId: `flw_rfnd_${Date.now()}`,
        rawResponse: { status: 'success', message: 'Sandbox refund approved' },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transactions/${encodeURIComponent(providerRef)}/refund`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: params.refundAmountDecimal,
          comments: params.reason,
        }),
      });

      const data: any = await response.json();

      if (!response.ok || data.status !== 'success') {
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
        status: 'SUCCEEDED',
        refundReference: params.refundReference,
        providerRefundId: String(data.data?.id || ''),
        rawResponse: data,
      };
    } catch (err: any) {
      this.logger.error(`Flutterwave refundPayment error: ${err.message}`, err.stack);
      return {
        isSuccessful: false,
        status: 'FAILED',
        refundReference: params.refundReference,
        failureReason: err.message,
      };
    }
  }

  /**
   * Verifies verif-hash of incoming Flutterwave webhook notifications.
   */
  verifyWebhookSignature(rawBody: string | Buffer, signature: string, secret?: string): WebhookVerificationResult {
    const webhookSecret = secret || process.env.FLUTTERWAVE_SECRET_HASH || 'FLW_MOCK_SECRET_HASH';
    const isValid = this.securityService.verifyFlutterwaveSignature(signature, webhookSecret);
    return {
      isValid,
    };
  }

  /**
   * Normalizes Flutterwave webhook payload.
   */
  parseWebhook(payload: Record<string, any>): NormalizedWebhookEvent {
    const event = payload.event || payload['event.type'] || '';
    const data = payload.data || {};

    let status: PaymentTransactionStatusType = PAYMENT_TRANSACTION_STATUS.PENDING;
    if (event === 'charge.completed' || data.status === 'successful') {
      status = PAYMENT_TRANSACTION_STATUS.SUCCEEDED;
    } else if (data.status === 'failed') {
      status = PAYMENT_TRANSACTION_STATUS.FAILED;
    }

    return {
      provider: this.providerName,
      eventId: data.id ? String(data.id) : (payload['event.type'] ? `${payload['event.type']}_${Date.now()}` : `flw_${Date.now()}`),
      eventType: event,
      transactionReference: data.tx_ref,
      amountMinorUnits: data.amount ? BigInt(Math.round(data.amount * 100)) : undefined,
      currency: data.currency ? data.currency.toUpperCase() : undefined,
      customerEmail: data.customer?.email,
      paidAt: data.created_at ? new Date(data.created_at) : undefined,
      status,
      rawPayload: payload,
    };
  }

  /**
   * Health and connectivity check against Flutterwave.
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
