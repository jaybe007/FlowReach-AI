// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT ENGINE TYPE DEFINITIONS
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  PaymentProviderType,
  PaymentTransactionStatusType,
  PaymentPurposeType,
  PaymentFulfillmentType,
  PaymentFulfillmentStatusType,
  PaymentRefundStatusType,
  WebhookEventStatusType,
  ReconciliationExceptionType,
  ReconciliationSeverityType,
  ReconciliationResolutionStatusType,
  GatewayHealthStatusType,
} from '../constants/payment-engine.constants';
import { SupportedCurrency } from '../constants/commercial-catalogue.constants';

export interface PaymentInitParams {
  transactionReference: string;
  amountDecimal: number;
  amountMinorUnits: bigint;
  currency: SupportedCurrency;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  paymentPurpose: PaymentPurposeType;
  callbackUrl?: string;
  metadata?: Record<string, any>;
}

export interface PaymentInitResult {
  paymentReference: string;
  providerReference?: string;
  authorizationUrl?: string;
  accessCode?: string;
  clientSecret?: string; // Stripe PaymentIntent
  rawResponse?: Record<string, any>;
}

export interface PaymentVerifyResult {
  isSuccessful: boolean;
  status: PaymentTransactionStatusType;
  amountDecimal: number;
  amountMinorUnits: bigint;
  currency: string;
  transactionReference: string;
  providerTransactionId?: string;
  providerReference?: string;
  paidAt?: Date;
  paymentMethodType?: string;
  paymentChannel?: string;
  customerEmail?: string;
  failureReason?: string;
  rawResponse?: Record<string, any>;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  eventId?: string;
  eventType?: string;
  transactionReference?: string;
  amountDecimal?: number;
  amountMinorUnits?: bigint;
  currency?: string;
  status?: PaymentTransactionStatusType;
  metadata?: Record<string, any>;
  rawEvent?: Record<string, any>;
}

export interface NormalizedWebhookEvent {
  provider: PaymentProviderType;
  eventId: string;
  eventType: string;
  transactionReference?: string;
  status: PaymentTransactionStatusType;
  amountMinorUnits?: bigint;
  currency?: string;
  customerEmail?: string;
  paidAt?: Date;
  metadata?: Record<string, any>;
  rawPayload: Record<string, any>;
}

export interface RefundInitParams {
  transactionReference: string;
  providerTransactionId?: string;
  refundReference: string;
  refundAmountDecimal: number;
  refundAmountMinorUnits: bigint;
  currency: string;
  reason: string;
  metadata?: Record<string, any>;
}

export interface RefundInitResult {
  isSuccessful: boolean;
  refundReference: string;
  providerRefundId?: string;
  status: PaymentRefundStatusType;
  rawResponse?: Record<string, any>;
  failureReason?: string;
}

export interface ProviderTransactionDetails {
  providerTransactionId: string;
  providerReference: string;
  status: PaymentTransactionStatusType;
  amountDecimal: number;
  amountMinorUnits: bigint;
  currency: string;
  customerEmail?: string;
  paidAt?: Date;
  rawResponse?: Record<string, any>;
}

export interface ProviderListTransactionsParams {
  startDate?: Date;
  endDate?: Date;
  status?: string;
  limit?: number;
  cursor?: string;
  page?: number;
}

export interface ProviderTransactionSummary {
  providerTransactionId: string;
  providerReference: string;
  amountDecimal: number;
  amountMinorUnits: bigint;
  currency: string;
  status: PaymentTransactionStatusType;
  customerEmail?: string;
  paidAt?: Date;
  createdAt: Date;
  rawResponse?: Record<string, any>;
}

export interface ProviderTransactionListResult {
  transactions: ProviderTransactionSummary[];
  hasMore: boolean;
  nextCursor?: string;
  nextPage?: number;
  totalCount?: number;
}

export interface ProviderListRefundsParams {
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  cursor?: string;
  page?: number;
}

export interface ProviderRefundSummary {
  providerRefundId: string;
  providerTransactionId?: string;
  refundReference: string;
  amountDecimal: number;
  amountMinorUnits: bigint;
  currency: string;
  status: PaymentRefundStatusType;
  createdAt: Date;
  rawResponse?: Record<string, any>;
}

export interface ProviderRefundListResult {
  refunds: ProviderRefundSummary[];
  hasMore: boolean;
  nextCursor?: string;
  nextPage?: number;
  totalCount?: number;
}

/**
 * Standardized Provider-Independent Payment Provider Interface
 */
export interface PaymentProviderInterface {
  readonly providerName: PaymentProviderType;

  /**
   * Initializes a payment session or intent with the provider.
   */
  initializePayment(params: PaymentInitParams): Promise<PaymentInitResult>;

  /**
   * Verifies payment authenticity, amount, currency, and status server-side.
   */
  verifyPayment(reference: string): Promise<PaymentVerifyResult>;

  /**
   * Retrieves full transaction record directly from the provider.
   */
  getTransaction(providerTxIdOrRef: string): Promise<ProviderTransactionDetails>;

  /**
   * Retrieves paginated list of transactions from provider within a date range.
   */
  listTransactions(params: ProviderListTransactionsParams): Promise<ProviderTransactionListResult>;

  /**
   * Retrieves paginated list of refunds from provider within a date range.
   */
  listRefunds(params: ProviderListRefundsParams): Promise<ProviderRefundListResult>;

  /**
   * Initiates a full or partial refund with the provider.
   */
  refundPayment(params: RefundInitParams): Promise<RefundInitResult>;

  /**
   * Verifies cryptographic HMAC/webhook signature from the provider.
   */
  verifyWebhookSignature(rawBody: string | Buffer, signature: string, secret?: string): WebhookVerificationResult;

  /**
   * Normalizes raw webhook payload into standardized domain event structure.
   */
  parseWebhook(payload: Record<string, any>): NormalizedWebhookEvent;

  /**
   * Performs an active health and latency check against provider API.
   */
  checkProviderHealth(): Promise<{ isHealthy: boolean; latencyMs: number; error?: string }>;
}

export interface IPaymentTransaction {
  id: string;
  transactionReference: string;
  organisationId: string;
  customerId?: string | null;
  subscriptionId?: string | null;
  planId?: string | null;
  productCode?: string | null;
  provider: PaymentProviderType;
  providerTransactionId?: string | null;
  providerReference?: string | null;
  idempotencyKey: string;
  currency: string;
  amountDecimal: number;
  amountMinorUnits: string; // BigInt serialized
  paymentPurpose: PaymentPurposeType;
  status: PaymentTransactionStatusType;
  customerEmail: string;
  customerPhone?: string | null;
  customerName?: string | null;
  paymentMethodType?: string | null;
  paymentChannel?: string | null;
  authorizationUrl?: string | null;
  accessCode?: string | null;
  clientSecret?: string | null;
  paidAt?: Date | null;
  verifiedAt?: Date | null;
  verificationMethod?: string | null;
  failureReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
