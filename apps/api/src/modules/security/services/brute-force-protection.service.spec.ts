import { BruteForceProtectionService } from './brute-force-protection.service';
import { UnauthorizedException } from '@nestjs/common';

describe('BruteForceProtectionService', () => {
  let service: BruteForceProtectionService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      securityEvent: {
        create: jest.fn(),
      },
      securityAlert: {
        create: jest.fn(),
      },
    };
    service = new BruteForceProtectionService(mockPrisma);
  });

  describe('checkLoginAllowed', () => {
    it('should throw UnauthorizedException if account is currently locked', async () => {
      const futureDate = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes in future
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'target@flowreach.ai',
        lockedUntil: futureDate,
        failedLoginAttempts: 5,
      });

      await expect(service.checkLoginAllowed('u-1')).rejects.toThrow(UnauthorizedException);
    });

    it('should permit login attempt if account is not locked or lockout expired', async () => {
      const pastDate = new Date(Date.now() - 1000);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'target@flowreach.ai',
        lockedUntil: pastDate,
        failedLoginAttempts: 2,
      });

      await expect(service.checkLoginAllowed('u-1')).resolves.not.toThrow();
    });
  });

  describe('recordFailedAttempt', () => {
    it('should increment attempt count and not lock before 5 attempts', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'target@flowreach.ai',
        failedLoginAttempts: 2,
        lockedUntil: null,
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.securityEvent.create.mockResolvedValue({});

      const result = await service.recordFailedAttempt('u-1', 'org-1', '127.0.0.1');

      expect(result.isLocked).toBe(false);
      expect(result.attempts).toBe(3);
      expect(result.remainingAttempts).toBe(2);
      expect(mockPrisma.securityAlert.create).not.toHaveBeenCalled();
    });

    it('should trigger 15-minute lockout and high-severity alert on 5th failed attempt', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'target@flowreach.ai',
        failedLoginAttempts: 4,
        lockedUntil: null,
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.securityEvent.create.mockResolvedValue({});
      mockPrisma.securityAlert.create.mockResolvedValue({});

      const result = await service.recordFailedAttempt('u-1', 'org-1', '192.168.1.1');

      expect(result.isLocked).toBe(true);
      expect(result.attempts).toBe(5);
      expect(result.remainingAttempts).toBe(0);
      expect(mockPrisma.securityAlert.create).toHaveBeenCalled();
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'u-1' },
          data: expect.objectContaining({
            failedLoginAttempts: 5,
            lockedUntil: expect.any(Date),
          }),
        }),
      );
    });
  });

  describe('recordSuccessfulLogin', () => {
    it('should reset failed login attempts and clear lockedUntil', async () => {
      mockPrisma.user.update.mockResolvedValue({});

      await service.recordSuccessfulLogin('u-1');

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u-1' },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
    });
  });
});
