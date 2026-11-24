import { Test, TestingModule } from '@nestjs/testing';
import { MobileDeviceService } from './mobile-device.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('MobileDeviceService', () => {
  let service: MobileDeviceService;

  const mockPrisma = {
    mobileDevice: {
      upsert: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    mobileDeviceSession: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    mobilePushToken: {
      upsert: jest.fn(),
      updateMany: jest.fn(),
    },
    mobileDeviceAuditLog: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileDeviceService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MobileDeviceService>(MobileDeviceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerDevice', () => {
    it('should upsert device, create session, and record audit log', async () => {
      const mockDevice = {
        id: 'dev-1',
        userId: 'usr-1',
        organisationId: 'org-1',
        deviceId: 'hardware-uuid-123',
        platform: 'ios',
        isActive: true,
      };

      const mockSession = {
        id: 'sess-1',
        deviceId: 'dev-1',
        userId: 'usr-1',
        expiresAt: new Date(),
      };

      mockPrisma.mobileDevice.upsert.mockResolvedValue(mockDevice);
      mockPrisma.mobileDeviceSession.create.mockResolvedValue(mockSession);
      mockPrisma.mobilePushToken.upsert.mockResolvedValue({ id: 'push-1' });
      mockPrisma.mobileDeviceAuditLog.create.mockResolvedValue({ id: 'audit-1' });

      const result = await service.registerDevice(
        'usr-1',
        'org-1',
        {
          deviceId: 'hardware-uuid-123',
          platform: 'ios',
          model: 'iPhone 15 Pro',
          pushToken: 'ExponentPushToken[abc123xyz]',
        },
        '127.0.0.1',
        'FlowReachMobile/1.14.0',
      );

      expect(result.device.id).toBe('dev-1');
      expect(result.session.id).toBe('sess-1');
      expect(result.session.token).toBeDefined();
      expect(mockPrisma.mobileDevice.upsert).toHaveBeenCalled();
      expect(mockPrisma.mobileDeviceSession.create).toHaveBeenCalled();
      expect(mockPrisma.mobilePushToken.upsert).toHaveBeenCalled();
      expect(mockPrisma.mobileDeviceAuditLog.create).toHaveBeenCalled();
    });
  });

  describe('listUserDevices', () => {
    it('should return list of registered devices for user and org', async () => {
      mockPrisma.mobileDevice.findMany.mockResolvedValue([
        { id: 'dev-1', platform: 'ios', isActive: true },
        { id: 'dev-2', platform: 'android', isActive: false },
      ]);

      const devices = await service.listUserDevices('usr-1', 'org-1');
      expect(devices).toHaveLength(2);
      expect(mockPrisma.mobileDevice.findMany).toHaveBeenCalledWith({
        where: { userId: 'usr-1', organisationId: 'org-1' },
        include: expect.any(Object),
        orderBy: { lastActiveAt: 'desc' },
      });
    });
  });

  describe('revokeDevice', () => {
    it('should throw NotFoundException if device does not exist', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue(null);

      await expect(service.revokeDevice('usr-1', 'dev-nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should revoke sessions, invalidate push tokens, and mark device inactive', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue({
        id: 'dev-1',
        deviceId: 'hw-1',
        model: 'iPhone 15 Pro',
        userId: 'usr-1',
      });
      mockPrisma.mobileDeviceSession.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.mobilePushToken.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.mobileDevice.update.mockResolvedValue({ id: 'dev-1', isActive: false });
      mockPrisma.mobileDeviceAuditLog.create.mockResolvedValue({ id: 'audit-2' });

      const res = await service.revokeDevice('usr-1', 'dev-1');

      expect(res.success).toBe(true);
      expect(mockPrisma.mobileDeviceSession.updateMany).toHaveBeenCalledWith({
        where: { deviceId: 'dev-1', isRevoked: false },
        data: { isRevoked: true },
      });
      expect(mockPrisma.mobileDevice.update).toHaveBeenCalledWith({
        where: { id: 'dev-1' },
        data: { isActive: false },
      });
    });
  });
});
