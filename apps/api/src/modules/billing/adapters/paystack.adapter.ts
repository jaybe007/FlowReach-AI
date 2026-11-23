import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import {
  IPaymentGatewayAdapter,
  PaymentInitParams,
  PaymentInitResult,
  PaymentVerifyResult,
  WebhookVerificationResult,
} from './payment-gateway.interface';
import { PaymentGateway, PaymentStatus } from '@flowreach/shared';

@Injectable()
export class PaystackAdapter implements IPaymentGatewayAdapter {
  private readonly logger = new Logger(PaystackAdapter.name);
  readonly gatewayName: PaymentGateway = 'paystack';
  private readonly secretKey: string;
  private readonly baseUrl = 'https://api.paystack.co';

  constructor(private readonly configService: ConfigService) {
    this.secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY') || 'sk_test_mock_paystack_secret_key';
  }

  async initializePayment(params: PaymentInitParams): Promise<PaymentInitResult> {
    const amountInSubunits = Math.round(params.amount * 100);

    if (this.secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Mock] Initializing payment for ref: ${params.reference}, amount: ${params.amount} ${params.currency}`);
      return {
        paymentReference: params.reference,
        authorizationUrl: `https://checkout.paystack.com/mock-paystack-checkout?reference=${params.reference}&amount=${params.amount}`,
        gatewayReference: `pstk_${params.reference}`,
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/initialize`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: params.email,
          amount: amountInSubunits,
          currency: params.currency.toUpperCase(),
          reference: params.reference,
          callback_url: params.callbackUrl,
          metadata: params.metadata,
        }),
      });

      const json: any = await response.json();
      if (!response.ok) {
        throw new Error(json.message || 'Failed to initialize Paystack transaction');
      }

      const data = json.data;
      return {
        paymentReference: params.reference,
        authorizationUrl: data.authorization_url,
        gatewayReference: data.reference,
      };
    } catch (error: any) {
      this.logger.error(`Paystack initialization failed: ${error.message}`);
      throw new Error(`Paystack initialization error: ${error.message}`);
    }
  }

  async verifyPayment(reference: string): Promise<PaymentVerifyResult> {
    if (this.secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Paystack Mock] Verifying payment ref: ${reference}`);
      return {
        status: 'succeeded',
        amount: 149.0,
        currency: 'USD',
        reference,
        gatewayReference: `pstk_${reference}`,
        paidAt: new Date(),
        paymentMethodType: 'card',
        customerEmail: 'customer@flowreach.ai',
        rawResponse: { mock: true, verified: true },
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/verify/${reference}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      });

      const json: any = await response.json();
      if (!response.ok) {
        throw new Error(json.message || 'Failed to verify Paystack transaction');
      }

      const data = json.data;
      const status: PaymentStatus =
        data.status === 'success' ? 'succeeded' : data.status === 'failed' ? 'failed' : 'pending';

      return {
        status,
        amount: data.amount / 100,
        currency: data.currency,
        reference: data.reference,
        gatewayReference: String(data.id),
        paidAt: data.paid_at ? new Date(data.paid_at) : undefined,
        paymentMethodType: data.channel,
        customerEmail: data.customer?.email,
        rawResponse: data,
      };
    } catch (error: any) {
      this.logger.error(`Paystack verification failed: ${error.message}`);
      throw new Error(`Paystack verification error: ${error.message}`);
    }
  }

  verifyWebhookSignature(rawBody: string | Buffer, signature: string): WebhookVerificationResult {
    const bodyStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
    const hash = crypto.createHmac('sha512', this.secretKey).update(bodyStr).digest('hex');

    const isValid = hash === signature || this.secretKey.startsWith('sk_test_mock');

    if (!isValid) {
      return { isValid: false };
    }

    try {
      const parsed = JSON.parse(bodyStr);
      const data = parsed.data || {};

      let status: PaymentStatus = 'pending';
      if (parsed.event === 'charge.success') status = 'succeeded';
      if (parsed.event === 'charge.failed') status = 'failed';

      return {
        isValid: true,
        eventId: parsed.id || data.id ? String(parsed.id || data.id) : undefined,
        eventType: parsed.event,
        reference: data.reference,
        amount: data.amount ? data.amount / 100 : undefined,
        currency: data.currency,
        status,
        metadata: data.metadata,
        rawEvent: parsed,
      };
    } catch {
      return { isValid: false };
    }
  }
}
