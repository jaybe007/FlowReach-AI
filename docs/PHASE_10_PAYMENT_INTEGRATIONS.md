# PHASE 10: PAYMENT GATEWAY INTEGRATIONS (STRIPE & PAYSTACK)

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  

---

## 1. Modular Payment Gateway Abstraction

The billing module communicates through the unified `IPaymentGatewayAdapter` contract:

```typescript
export interface IPaymentGatewayAdapter {
  readonly gatewayName: PaymentGateway;
  initializePayment(params: PaymentInitParams): Promise<PaymentInitResult>;
  verifyPayment(reference: string): Promise<PaymentVerifyResult>;
  verifyWebhookSignature(rawBody: string | Buffer, signature: string): WebhookVerificationResult;
}
```

The `PaymentGatewayFactory` automatically selects the optimal adapter based on currency or explicit tenant preference:
- **Paystack:** Used for Nigerian Naira (NGN), Ghanaian Cedi (GHS), Kenyan Shilling (KES), South African Rand (ZAR), direct bank transfer checkout, and mobile USSD.
- **Stripe:** Used for USD, EUR, GBP, CAD, and global credit/debit cards with 3D-Secure authentication.

---

## 2. Cryptographic Webhook Security & Idempotency

### 2.1 Paystack Webhook Verification
- Header: `x-paystack-signature`
- Algorithm: HMAC-SHA512
- Secret: `PAYSTACK_SECRET_KEY`
- Hash Verification:
  $$\text{HMAC-SHA512}(\text{rawBody}, \text{secretKey}) \equiv \text{signature}$$

### 2.2 Stripe Webhook Verification
- Header: `stripe-signature` (extracts timestamp `t` and signature `v1`)
- Algorithm: HMAC-SHA256
- Secret: `STRIPE_WEBHOOK_SECRET`
- Hash Verification:
  $$\text{HMAC-SHA256}(t + "." + \text{rawBody}, \text{webhookSecret}) \equiv v1$$

### 2.3 Strict Webhook Idempotency Table (`saas_payment_webhook_events`)
Duplicate deliveries are automatically deduplicated via unique constraint `[provider, eventId]`. Once processed, replayed events return immediate HTTP 200 without duplicate state modification.
