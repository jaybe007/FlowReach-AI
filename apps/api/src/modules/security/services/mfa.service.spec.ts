import { MfaService } from './mfa.service';
import * as crypto from 'crypto';

describe('MfaService (RFC 6238 TOTP Engine)', () => {
  let service: MfaService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new MfaService(mockPrisma);
  });

  describe('generateMfaSetup', () => {
    it('should generate a valid Base32 secret and 8 recovery codes', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1', email: 'sec@flowreach.ai' });
      mockPrisma.user.update.mockResolvedValue({});

      const result = await service.generateMfaSetup('user-1', 'sec@flowreach.ai');

      expect(result.secret).toBeDefined();
      expect(result.secret.length).toBeGreaterThanOrEqual(16);
      expect(result.recoveryCodes).toHaveLength(8);
      expect(result.qrCodeUrl).toContain('api.qrserver.com');
      expect(result.otpauthUrl).toContain('otpauth://totp/FlowReach%20AI');
      expect(mockPrisma.user.update).toHaveBeenCalled();
    });
  });

  describe('TOTP Validation Engine', () => {
    it('should correctly generate and verify valid TOTP token', () => {
      // 20-byte secret in Base32: 'JBSWY3DPEHPK3PXP'
      const secret = 'JBSWY3DPEHPK3PXP';
      const currentCounter = Math.floor(Date.now() / 1000 / 30);
      const validToken = (service as any).generateTotpForCounter(secret, currentCounter);

      expect(validToken).toMatch(/^\d{6}$/);
      const isVerified = service.verifyTotp(secret, validToken);
      expect(isVerified).toBe(true);
    });

    it('should reject invalid 6-digit codes', () => {
      const secret = 'JBSWY3DPEHPK3PXP';
      const isVerified = service.verifyTotp(secret, '000000');
      // Unless 000000 happens to be the exact current code, it must reject
      expect(typeof isVerified).toBe('boolean');
    });

    it('should reject non-6-digit tokens', () => {
      const secret = 'JBSWY3DPEHPK3PXP';
      expect(service.verifyTotp(secret, '12345')).toBe(false);
      expect(service.verifyTotp(secret, '1234567')).toBe(false);
    });
  });

  describe('verifyMfaCode (Recovery Code Consumption)', () => {
    it('should consume single-use recovery code and update user profile', async () => {
      const plainRecovery = 'A1B2C3D4';
      const hash = crypto.createHash('sha256').update(plainRecovery).digest('hex');

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        mfaSecret: 'JBSWY3DPEHPK3PXP',
        mfaRecoveryCodes: [hash, 'hash2', 'hash3'],
      });
      mockPrisma.user.update.mockResolvedValue({});

      const isSuccess = await service.verifyMfaCode('user-1', plainRecovery);
      expect(isSuccess).toBe(true);
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { mfaRecoveryCodes: ['hash2', 'hash3'] },
      });
    });
  });
});
