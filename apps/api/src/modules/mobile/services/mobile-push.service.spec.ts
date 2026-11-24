import { Test, TestingModule } from '@nestjs/testing';
import { MobilePushService } from './mobile-push.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('MobilePushService', () => {
  let service: MobilePushService;

  const mockPrisma = {
    mobileDevice: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    mobilePushToken: {
      upsert: jest.fn(),
      updateMany: jest.fn(),
    },
    mobileNotificationPreference: {
      findUnique: jest.fn(),
    },
    mobileNotificationDelivery: {
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobilePushService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MobilePushService>(MobilePushService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerToken', () => {
    it('should upsert push token when device exists', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue({ id: 'dev-1', deviceId: 'hw-1' });
      mockPrisma.mobilePushToken.upsert.mockResolvedValue({ id: 'tok-1', isValid: true });

      const res = await service.registerToken({
        deviceId: 'hw-1',
        token: 'ExponentPushToken[xyz]',
        provider: 'expo',
      });

      expect(res.isValid).toBe(true);
      expect(mockPrisma.mobilePushToken.upsert).toHaveBeenCalled();
    });

    it('should throw error if device not found', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue(null);

      await expect(
        service.registerToken({
          deviceId: 'unknown',
          token: 'token',
          provider: 'expo',
        }),
      ).rejects.toThrow('Device unknown not found');
    });
  });

  describe('canReceivePush', () => {
    it('should return true if no preference record exists (defaults to enabled)', async () => {
      mockPrisma.mobileNotificationPreference.findUnique.mockResolvedValue(null);

      const can = await service.canReceivePush('usr-1', 'leads');
      expect(can).toBe(true);
    });

    it('should return false if pushEnabled is false', async () => {
      mockPrisma.mobileNotificationPreference.findUnique.mockResolvedValue({
        pushEnabled: false,
      });

      const can = await service.canReceivePush('usr-1', 'leads');
      expect(can).toBe(false);
    });
  });

  describe('dispatchPush', () => {
    it('should skip push dispatch if preference disables push', async () => {
      mockPrisma.mobileNotificationPreference.findUnique.mockResolvedValue({
        pushEnabled: false,
      });

      const res = await service.dispatchPush('notif-1', 'usr-1', {
        title: 'Test',
        body: 'Body',
        category: 'leads',
      });

      expect(res.sent).toBe(0);
      expect(res.reason).toBe('suppressed_by_preference');
    });

    it('should dispatch push to all active devices with valid tokens', async () => {
      mockPrisma.mobileNotificationPreference.findUnique.mockResolvedValue(null);
      mockPrisma.mobileDevice.findMany.mockResolvedValue([
        {
          id: 'dev-1',
          pushTokens: [{ id: 'tok-1', token: 'ExponentPushToken[123]', provider: 'expo' }],
        },
      ]);
      mockPrisma.mobileNotificationDelivery.create.mockResolvedValue({ id: 'deliv-1' });
      mockPrisma.mobileNotificationDelivery.update.mockResolvedValue({ id: 'deliv-1', status: 'delivered' });

      const res = await service.dispatchPush('notif-1', 'usr-1', {
        title: 'New Lead Qualified',
        body: 'Apex Logistics score is 88',
        category: 'leads',
      });

      expect(res.sent).toBe(1);
      expect(mockPrisma.mobileNotificationDelivery.create).toHaveBeenCalled();
      expect(mockPrisma.mobileNotificationDelivery.update).toHaveBeenCalled();
    });
  });
});
