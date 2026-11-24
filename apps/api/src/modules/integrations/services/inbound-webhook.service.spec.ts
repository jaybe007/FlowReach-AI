import { Test, TestingModule } from '@nestjs/testing';
import * as crypto from 'crypto';
import { InboundWebhookService } from './inbound-webhook.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('InboundWebhookService', () => {
  let service: InboundWebhookService;

  const mockPrisma = {
    inboundWebhookReceipt: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InboundWebhookService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<InboundWebhookService>(InboundWebhookService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('processInboundWebhook', () => {
    it('should verify signature and process incoming webhook payload', async () => {
      const secret = 'test-secret-key';
      const rawPayload = JSON.stringify({ event: 'order.created', orderId: 'ord-101' });
      const signature = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');

      mockPrisma.inboundWebhookReceipt.findFirst.mockResolvedValue(null);
      mockPrisma.inboundWebhookReceipt.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'receipt-1',
          ...data,
          receivedAt: new Date(),
          processedAt: new Date(),
        }),
      );

      const receipt = await service.processInboundWebhook({
        organisationId: 'org-1',
        providerKey: 'custom',
        eventIdentifier: 'evt-101',
        eventType: 'order.created',
        signatureHeader: signature,
        rawPayload,
        webhookSecret: secret,
      });

      expect(receipt).toBeDefined();
      expect(receipt.isSignatureVerified).toBe(true);
      expect(receipt.processingStatus).toBe('processed');
      expect(mockPrisma.inboundWebhookReceipt.create).toHaveBeenCalled();
    });

    it('should reject replay attacks by detecting duplicate payload hashes', async () => {
      const rawPayload = JSON.stringify({ event: 'lead.created', leadId: 'lead-99' });

      mockPrisma.inboundWebhookReceipt.findFirst.mockResolvedValue({
        id: 'receipt-existing',
        organisationId: 'org-1',
        providerKey: 'shopify',
        eventIdentifier: 'evt-dup',
        eventType: 'lead.created',
        isSignatureVerified: true,
        payloadHash: 'existing_hash',
        payload: { event: 'lead.created' },
        processingStatus: 'processed',
        receivedAt: new Date(),
      });

      const receipt = await service.processInboundWebhook({
        organisationId: 'org-1',
        providerKey: 'shopify',
        eventIdentifier: 'evt-dup',
        eventType: 'lead.created',
        rawPayload,
      });

      expect(receipt.id).toBe('receipt-existing');
      expect(mockPrisma.inboundWebhookReceipt.create).not.toHaveBeenCalled();
    });
  });

  describe('verifySignature', () => {
    it('should verify Shopify HMAC base64 signatures accurately', () => {
      const secret = 'shopify_shared_secret';
      const payload = '{"shop":"test.myshopify.com"}';
      const signature = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('base64');

      const isValid = service.verifySignature({
        providerKey: 'shopify',
        rawPayload: payload,
        signatureHeader: signature,
        secret,
      });

      expect(isValid).toBe(true);
    });

    it('should verify Slack v0 timestamp signatures accurately', () => {
      const secret = 'slack_signing_secret';
      const payload = '{"type":"url_verification"}';
      const signature = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${payload}`, 'utf8').digest('hex');

      const isValid = service.verifySignature({
        providerKey: 'slack',
        rawPayload: payload,
        signatureHeader: signature,
        secret,
      });

      expect(isValid).toBe(true);
    });
  });
});
