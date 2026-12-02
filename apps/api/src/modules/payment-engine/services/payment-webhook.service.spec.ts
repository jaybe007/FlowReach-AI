// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT WEBHOOK SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentWebhookService } from './payment-webhook.service';
import { PaymentSecurityService } from './payment-security.service';
import { PaymentProviderRegistryService } from './payment-provider-registry.service';
import { PaymentVerificationService } from './payment-verification.service';
import { PaymentFulfillmentService } from './payment-fulfillment.service';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { UnauthorizedException } from '@nestjs/common';
import {
  PAYMENT_PROVIDER,
  WEBHOOK_EVENT_STATUS,
  PAYMENT_TRANSACTION_STATUS,
} from '@flowreach/shared';

describe('PaymentWebhookService', () => {
  let service: PaymentWebhookService;
  let prisma: any;
  let securityService: any;
  let providerRegistry: any;
  let verificationService: any;
  let fulfillmentService: any;
  let auditService: any;
  let mockAdapter: any;

  beforeEach(async () => {
    prisma = {
      paymentWebhookEvent: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      paymentTransaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
    };

    securityService = {
      verifyPaystackSignature: jest.fn().mockReturnValue(true),
      verifyFlutterwaveSignature: jest.fn().mockReturnValue(true),
      verifyStripeSignature: jest.fn().mockReturnValue(true),
      redactSensitiveData: jest.fn().mockImplementation((data) => data),
    };

    mockAdapter = {
      parseWebhook: jest.fn(),
    };

    providerRegistry = {
      resolveConfigForProvider: jest.fn().mockResolvedValue({
        isEnabled: true,
        isLiveMode: true,
        webhookSecret: 'whsec_test',
      }),
      getAdapter: jest.fn().mockReturnValue(mockAdapter),
    };

    verificationService = {
      verifyTransaction: jest.fn(),
    };

    fulfillmentService = {
      fulfillPayment: jest.fn(),
    };

    auditService = {
      log: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentWebhookService,
        { provide: PrismaService, useValue: prisma },
        { provide: PaymentSecurityService, useValue: securityService },
        { provide: PaymentProviderRegistryService, useValue: providerRegistry },
        { provide: PaymentVerificationService, useValue: verificationService },
        { provide: PaymentFulfillmentService, useValue: fulfillmentService },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<PaymentWebhookService>(PaymentWebhookService);
  });

  it('should reject webhook when cryptographic signature is invalid', async () => {
    securityService.verifyPaystackSignature.mockReturnValue(false);

    await expect(
      service.handleWebhook(
        PAYMENT_PROVIDER.PAYSTACK,
        { 'x-paystack-signature': 'invalid-sig' },
        JSON.stringify({ event: 'charge.success' }),
        { event: 'charge.success' },
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should return ALREADY_PROCESSED for duplicate webhook event (idempotency guard)', async () => {
    prisma.paymentWebhookEvent.findUnique.mockResolvedValue({
      id: 'wh-123',
      provider: PAYMENT_PROVIDER.PAYSTACK,
      eventId: 'evt_dup_001',
      status: WEBHOOK_EVENT_STATUS.PROCESSED,
    });

    const result = await service.handleWebhook(
      PAYMENT_PROVIDER.PAYSTACK,
      { 'x-paystack-signature': 'valid-sig' },
      JSON.stringify({ event: 'charge.success', data: { id: 'evt_dup_001' } }),
      { event: 'charge.success', data: { id: 'evt_dup_001' } },
    );

    expect(result.received).toBe(true);
    expect(result.status).toBe('ALREADY_PROCESSED');
    expect(verificationService.verifyTransaction).not.toHaveBeenCalled();
  });

  it('should process successful webhook, verify transaction, and trigger fulfillment', async () => {
    prisma.paymentWebhookEvent.findUnique.mockResolvedValue(null);
    prisma.paymentWebhookEvent.create.mockResolvedValue({ id: 'wh-new-01' });
    prisma.paymentWebhookEvent.update.mockResolvedValue({ id: 'wh-new-01' });

    mockAdapter.parseWebhook.mockReturnValue({
      provider: PAYMENT_PROVIDER.STRIPE,
      eventId: 'evt_stripe_999',
      eventType: 'payment_intent.succeeded',
      transactionReference: 'TXN_FR_STRIPE_123',
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      rawPayload: {},
    });

    prisma.paymentTransaction.findUnique.mockResolvedValue({
      id: 'tx-stripe-01',
      transactionReference: 'TXN_FR_STRIPE_123',
      organisationId: 'org-01',
      status: PAYMENT_TRANSACTION_STATUS.INITIALIZED,
    });

    verificationService.verifyTransaction.mockResolvedValue({
      isVerified: true,
      status: PAYMENT_TRANSACTION_STATUS.SUCCEEDED,
      transaction: { id: 'tx-stripe-01' },
    });

    fulfillmentService.fulfillPayment.mockResolvedValue({
      id: 'ful-01',
      status: 'COMPLETED',
    });

    const result = await service.handleWebhook(
      PAYMENT_PROVIDER.STRIPE,
      { 'stripe-signature': 'valid-stripe-sig' },
      JSON.stringify({ id: 'evt_stripe_999', type: 'payment_intent.succeeded' }),
      { id: 'evt_stripe_999', type: 'payment_intent.succeeded' },
    );

    expect(result.received).toBe(true);
    expect(result.status).toBe('PROCESSED');
    expect(verificationService.verifyTransaction).toHaveBeenCalledWith('TXN_FR_STRIPE_123');
    expect(fulfillmentService.fulfillPayment).toHaveBeenCalledWith('tx-stripe-01');
  });
});
