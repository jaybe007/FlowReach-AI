import { Test, TestingModule } from '@nestjs/testing';
import { WebhookManagementService } from './webhook-management.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { WebhookEndpointStatus, WebhookDeliveryStatus } from '@flowreach/shared';
import * as ssrfUtil from '../utils/ssrf-protection.util';

describe('WebhookManagementService', () => {
  let service: WebhookManagementService;

  const mockPrisma = {
    integrationWebhookEndpoint: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    integrationWebhookEvent: {
      create: jest.fn(),
    },
    integrationWebhookDelivery: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    integrationEventOutbox: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookManagementService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<WebhookManagementService>(WebhookManagementService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('HMAC Signatures and Encryption', () => {
    it('should generate reproducible HMAC-SHA256 signatures', () => {
      const secret = 'whsec_testsecret123456';
      const timestamp = 1700000000;
      const payload = JSON.stringify({ event: 'lead.created', id: '123' });

      const sig1 = service.generateHmacSignature(payload, secret, timestamp);
      const sig2 = service.generateHmacSignature(payload, secret, timestamp);

      expect(sig1).toBe(sig2);
      expect(sig1).toHaveLength(64);
    });

    it('should correctly encrypt and decrypt webhook signing secrets', () => {
      const originalSecret = 'whsec_supersecretkey987654321';
      // Access private encryptSecret via any cast or test decryptSecret
      const encrypted = (service as any).encryptSecret(originalSecret);
      expect(encrypted).toContain(':');

      const decrypted = service.decryptSecret(encrypted);
      expect(decrypted).toBe(originalSecret);
    });

    it('should return empty string if decryption fails or format is invalid', () => {
      expect(service.decryptSecret('invalid:format')).toBe('');
      expect(service.decryptSecret('not:valid:hex_data_here')).toBe('');
    });
  });

  describe('createEndpoint', () => {
    it('should create endpoint with SSRF check and return raw signing secret once', async () => {
      jest.spyOn(ssrfUtil, 'validateDestinationUrl').mockResolvedValue('https://hooks.slack.com/services/test');

      const mockEndpoint = {
        id: 'ep-1',
        name: 'Slack Hook',
        targetUrl: 'https://hooks.slack.com/services/test',
        secretPrefix: 'whsec_12345678',
        status: WebhookEndpointStatus.ACTIVE,
        subscriptions: [{ eventTopic: 'lead.created' }, { eventTopic: 'deal.won' }],
        createdAt: new Date(),
      };
      mockPrisma.integrationWebhookEndpoint.create.mockResolvedValue(mockEndpoint);

      const res = await service.createEndpoint('org-1', {
        name: 'Slack Hook',
        targetUrl: 'https://hooks.slack.com/services/test',
        eventTopics: ['lead.created', 'deal.won'],
      });

      expect(ssrfUtil.validateDestinationUrl).toHaveBeenCalledWith('https://hooks.slack.com/services/test');
      expect(res.endpoint.id).toBe('ep-1');
      expect(res.signingSecret).toMatch(/^whsec_/);
      expect(res.endpoint.subscriptions).toEqual(['lead.created', 'deal.won']);
    });
  });

  describe('publishEvent', () => {
    it('should persist outbox record and create delivery jobs for matching subscribers', async () => {
      mockPrisma.integrationEventOutbox.create.mockResolvedValue({ id: 'out-1' });
      mockPrisma.integrationWebhookEndpoint.findMany.mockResolvedValue([
        { id: 'ep-1', name: 'Endpoint 1' },
      ]);
      mockPrisma.integrationWebhookEvent.create.mockResolvedValue({ id: 'evt-1' });
      mockPrisma.integrationWebhookDelivery.create.mockResolvedValue({ id: 'del-1' });

      await service.publishEvent('org-1', 'lead.created', { leadId: 'lead-123' }, 'leads');

      expect(mockPrisma.integrationEventOutbox.create).toHaveBeenCalledWith({
        data: {
          organisationId: 'org-1',
          eventTopic: 'lead.created',
          payload: { leadId: 'lead-123' },
          status: 'pending',
        },
      });

      expect(mockPrisma.integrationWebhookEvent.create).toHaveBeenCalled();
      expect(mockPrisma.integrationWebhookDelivery.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          endpointId: 'ep-1',
          eventId: 'evt-1',
          status: WebhookDeliveryStatus.PENDING,
        }),
      });
    });

    it('should safely do nothing if no endpoints are subscribed', async () => {
      mockPrisma.integrationEventOutbox.create.mockResolvedValue({ id: 'out-1' });
      mockPrisma.integrationWebhookEndpoint.findMany.mockResolvedValue([]);

      await service.publishEvent('org-1', 'unsubscribed.topic', { data: 1 }, 'test');

      expect(mockPrisma.integrationWebhookEvent.create).not.toHaveBeenCalled();
      expect(mockPrisma.integrationWebhookDelivery.create).not.toHaveBeenCalled();
    });
  });
});
