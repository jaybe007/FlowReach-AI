import { PaymentGateway, PaymentStatus } from '@flowreach/shared';

export interface PaymentInitParams {
  amount: number;
  currency: string;
  email: string;
  reference: string;
  callbackUrl?: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface PaymentInitResult {
  paymentReference: string;
  authorizationUrl: string;
  gatewayReference?: string;
}

export interface PaymentVerifyResult {
  status: PaymentStatus;
  amount: number;
  currency: string;
  reference: string;
  gatewayReference: string;
  paidAt?: Date;
  paymentMethodType?: string;
  customerEmail?: string;
  rawResponse?: Record<string, any>;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  eventId?: string;
  eventType?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  status?: PaymentStatus;
  metadata?: Record<string, any>;
  rawEvent?: Record<string, any>;
}

export interface IPaymentGatewayAdapter {
  readonly gatewayName: PaymentGateway;
  initializePayment(params: PaymentInitParams): Promise<PaymentInitResult>;
  verifyPayment(reference: string): Promise<PaymentVerifyResult>;
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): WebhookVerificationResult;
}
