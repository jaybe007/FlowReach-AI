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
export class StripeAdapter implements IPaymentGatewayAdapter {
  private readonly logger = new Logger(StripeAdapter.name);
  readonly gatewayName: PaymentGateway = 'stripe';
  private readonly secretKey: string;
  private readonly webhookSecret: string;
  private readonly baseUrl = 'https://api.stripe.com/v1';

  constructor(private readonly configService: ConfigService) {
    this.secretKey = this.configService.get<string>('STRIPE_SECRET_KEY') || 'sk_test_mock_stripe_secret_key';
    this.webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET') || 'whsec_mock_stripe_webhook_secret';
  }

  async initializePayment(params: PaymentInitParams): Promise<PaymentInitResult> {
    const amountInCents = Math.round(params.amount * 100);

    if (this.secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Stripe Mock] Creating checkout session for ref: ${params.reference}, amount: ${params.amount} ${params.currency}`);
      return {
        paymentReference: params.reference,
        authorizationUrl: `https://checkout.stripe.com/mock-stripe-checkout?session_id=cs_test_${params.reference}&amount=${params.amount}`,
        gatewayReference: `cs_test_${params.reference}`,
      };
    }

    try {
      const payload = new URLSearchParams();
      payload.append('payment_method_types[0]', 'card');
      payload.append('mode', 'payment');
      payload.append('customer_email', params.email);
      payload.append('client_reference_id', params.reference);
      payload.append('success_url', params.callbackUrl ? `${params.callbackUrl}?session_id={CHECKOUT_SESSION_ID}&reference=${params.reference}` : 'https://app.flowreach.ai/billing?status=success');
      payload.append('cancel_url', params.callbackUrl ? `${params.callbackUrl}?status=cancelled` : 'https://app.flowreach.ai/billing?status=cancelled');
      payload.append('line_items[0][price_data][currency]', params.currency.toLowerCase());
      payload.append('line_items[0][price_data][unit_amount]', String(amountInCents));
      payload.append('line_items[0][price_data][product_data][name]', params.description || 'FlowReach AI Subscription');
      payload.append('line_items[0][quantity]', '1');

      if (params.metadata) {
        Object.entries(params.metadata).forEach(([k, v]) => {
          payload.append(`metadata[${k}]`, String(v));
        });
      }

      const response = await fetch(`${this.baseUrl}/checkout/sessions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: payload.toString(),
      });

      const session: any = await response.json();
      if (!response.ok) {
        throw new Error(session.error?.message || 'Failed to create Stripe checkout session');
      }

      return {
        paymentReference: params.reference,
        authorizationUrl: session.url,
        gatewayReference: session.id,
      };
    } catch (error: any) {
      this.logger.error(`Stripe checkout creation failed: ${error.message}`);
      throw new Error(`Stripe error: ${error.message}`);
    }
  }

  async verifyPayment(reference: string): Promise<PaymentVerifyResult> {
    if (this.secretKey.startsWith('sk_test_mock')) {
      this.logger.log(`[Stripe Mock] Verifying session or intent for ref: ${reference}`);
      return {
        status: 'succeeded',
        amount: 149.0,
        currency: 'USD',
        reference,
        gatewayReference: `pi_test_${reference}`,
        paidAt: new Date(),
        paymentMethodType: 'card',
        customerEmail: 'customer@flowreach.ai',
        rawResponse: { mock: true, verified: true },
      };
    }

    try {
      const isSession = reference.startsWith('cs_');
      const endpoint = isSession ? `${this.baseUrl}/checkout/sessions/${reference}` : `${this.baseUrl}/payment_intents/${reference}`;

      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      });

      const data: any = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to verify Stripe payment');
      }

      const isPaid = isSession ? data.payment_status === 'paid' : data.status === 'succeeded';
      const status: PaymentStatus = isPaid ? 'succeeded' : data.status === 'canceled' ? 'failed' : 'pending';

      const amountTotal = (isSession ? data.amount_total : data.amount) / 100;

      return {
        status,
        amount: amountTotal,
        currency: (data.currency || 'USD').toUpperCase(),
        reference: data.client_reference_id || data.metadata?.reference || reference,
        gatewayReference: data.id,
        paidAt: isPaid ? new Date() : undefined,
        paymentMethodType: data.payment_method_types?.[0] || 'card',
        customerEmail: data.customer_details?.email || data.receipt_email,
        rawResponse: data,
      };
    } catch (error: any) {
      this.logger.error(`Stripe verification failed: ${error.message}`);
      throw new Error(`Stripe verification error: ${error.message}`);
    }
  }

  verifyWebhookSignature(rawBody: string | Buffer, signatureHeader: string): WebhookVerificationResult {
    const bodyStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');

    if (this.webhookSecret.startsWith('whsec_mock')) {
      try {
        const parsed = JSON.parse(bodyStr);
        return {
          isValid: true,
          eventId: parsed.id,
          eventType: parsed.type,
          reference: parsed.data?.object?.client_reference_id || parsed.data?.object?.metadata?.reference,
          amount: parsed.data?.object?.amount_total ? parsed.data.object.amount_total / 100 : undefined,
          currency: parsed.data?.object?.currency?.toUpperCase(),
          status: parsed.data?.object?.payment_status === 'paid' ? 'succeeded' : 'pending',
          metadata: parsed.data?.object?.metadata,
          rawEvent: parsed,
        };
      } catch {
        return { isValid: false };
      }
    }

    try {
      const items = signatureHeader.split(',');
      const timestamp = items.find((item) => item.startsWith('t='))?.replace('t=', '');
      const signature = items.find((item) => item.startsWith('v1='))?.replace('v1=', '');

      if (!timestamp || !signature) {
        return { isValid: false };
      }

      const signedPayload = `${timestamp}.${bodyStr}`;
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(signedPayload)
        .digest('hex');

      if (expectedSignature !== signature) {
        return { isValid: false };
      }

      const parsed = JSON.parse(bodyStr);
      const obj = parsed.data?.object || {};
      const status: PaymentStatus =
        parsed.type === 'checkout.session.completed' || parsed.type === 'payment_intent.succeeded'
          ? 'succeeded'
          : parsed.type === 'payment_intent.payment_failed'
          ? 'failed'
          : 'pending';

      return {
        isValid: true,
        eventId: parsed.id,
        eventType: parsed.type,
        reference: obj.client_reference_id || obj.metadata?.reference,
        amount: (obj.amount_total || obj.amount) ? (obj.amount_total || obj.amount) / 100 : undefined,
        currency: obj.currency?.toUpperCase(),
        status,
        metadata: obj.metadata,
        rawEvent: parsed,
      };
    } catch {
      return { isValid: false };
    }
  }
}
