import { InternalServerErrorException, ConflictException, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import { LicenceCryptoService } from './licence-crypto.service';

describe('LicenceCryptoService — Fail-Closed Security & Ed25519 Signing', () => {
  const ORIGINAL_ENV = { ...process.env };
  const validHexKey = crypto.randomBytes(32).toString('hex');
  const validBase64Key = crypto.randomBytes(32).toString('base64');

  const createMockPrisma = () => ({
    licenceSigningKey: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      create: jest.fn(),
      update: jest.fn(),
    },
    licenceAuditLog: {
      create: jest.fn().mockResolvedValue({}),
    },
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.restoreAllMocks();
  });

  it('rejects missing LICENCE_SIGNING_MASTER_KEY and NEVER falls back to JWT_SECRET', () => {
    delete process.env.LICENCE_SIGNING_MASTER_KEY;
    process.env.JWT_SECRET = 'jwt-signing-secret-must-never-be-used-here';
    const service = new LicenceCryptoService(createMockPrisma() as any);

    expect(() => service.resolveValidatedMasterKey()).toThrow(InternalServerErrorException);
    const status = service.validateMasterKeyConfiguration();
    expect(status.isValid).toBe(false);
    expect(status.reason).toContain('LICENCE_SIGNING_MASTER_KEY');
  });

  it('rejects short/malformed keys (e.g. 16 bytes or invalid base64)', () => {
    const service = new LicenceCryptoService(createMockPrisma() as any);

    process.env.LICENCE_SIGNING_MASTER_KEY = 'deadbeef'.repeat(4); // 16 bytes
    expect(() => service.resolveValidatedMasterKey()).toThrow(/16 bytes/);

    process.env.LICENCE_SIGNING_MASTER_KEY = 'not-valid-key!!!';
    expect(() => service.resolveValidatedMasterKey()).toThrow(InternalServerErrorException);
  });

  it('accepts valid 64-char hex and 44-char canonical base64 32-byte keys', () => {
    const service = new LicenceCryptoService(createMockPrisma() as any);

    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    expect(service.resolveValidatedMasterKey()).toHaveLength(32);

    process.env.LICENCE_SIGNING_MASTER_KEY = validBase64Key;
    expect(service.resolveValidatedMasterKey()).toHaveLength(32);
  });

  it('encrypts/decrypts PKCS#8 private key PEM with AES-256-GCM and rejects ciphertext tampering', () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const service = new LicenceCryptoService(createMockPrisma() as any);
    const { privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const { encrypted, iv } = service.encryptPrivateKeyPem(privateKey);
    expect(encrypted).not.toContain('BEGIN PRIVATE KEY');
    expect(service.decryptPrivateKeyPem(encrypted, iv)).toBe(privateKey);

    const [cipherHex, tagHex] = encrypted.split(':');
    const tampered = `${cipherHex.slice(0, -2)}ff:${tagHex}`;
    expect(() => service.decryptPrivateKeyPem(tampered, iv)).toThrow(InternalServerErrorException);
  });

  it('produces deterministic canonical JSON, signs with Ed25519, and detects any payload tampering', () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const service = new LicenceCryptoService(createMockPrisma() as any);

    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const { encrypted, iv } = service.encryptPrivateKeyPem(privateKey);

    const payload: any = {
      version: '1.0',
      licenceKey: 'FLR-ENT-ABCD-1234-EFGH-5678',
      organisationId: 'org-1',
      customerLegalName: 'Acme Corp Ltd',
      licenceType: 'PRIVATE_VPC',
      contractReference: 'MSA-2026-01',
      startDate: '2026-12-01T00:00:00.000Z',
      expiryDate: '2027-12-01T00:00:00.000Z',
      gracePeriodDays: 14,
      maxSeats: 100,
      maxDeployments: 4,
      maxMonthlyExecutions: '1000000',
      maxConcurrency: 50,
      authorizedEnvironments: ['production', 'staging'],
      isOfflineVerificationAllowed: true,
      entitlements: [{ featureKey: 'tax_engine', isEnabled: true, quotaLimit: null }],
    };

    const signed = service.signCanonicalPayload(payload, {
      keyId: 'flr-ed25519-test',
      status: 'ACTIVE',
      encryptedPrivateKey: encrypted,
      privateKeyIv: iv,
    });

    // Reorder keys differently to test canonical stability
    const reorderedPayload = {
      entitlements: [{ quotaLimit: null, isEnabled: true, featureKey: 'tax_engine' }],
      licenceType: 'PRIVATE_VPC',
      version: '1.0',
      organisationId: 'org-1',
      licenceKey: 'FLR-ENT-ABCD-1234-EFGH-5678',
      customerLegalName: 'Acme Corp Ltd',
      contractReference: 'MSA-2026-01',
      startDate: '2026-12-01T00:00:00.000Z',
      expiryDate: '2027-12-01T00:00:00.000Z',
      gracePeriodDays: 14,
      maxSeats: 100,
      maxDeployments: 4,
      maxMonthlyExecutions: '1000000',
      maxConcurrency: 50,
      authorizedEnvironments: ['production', 'staging'],
      isOfflineVerificationAllowed: true,
    };

    const validVerify = service.verifySignatureOffline(
      reorderedPayload,
      signed.payloadHash,
      signed.digitalSignature,
      publicKey,
    );
    expect(validVerify).toEqual({ payloadHashValid: true, signatureValid: true });

    // Tamper maxSeats -> must fail both hash and signature
    const tamperedPayload = { ...reorderedPayload, maxSeats: 9999 };
    const tamperedVerify = service.verifySignatureOffline(
      tamperedPayload,
      signed.payloadHash,
      signed.digitalSignature,
      publicKey,
    );
    expect(tamperedVerify).toEqual({ payloadHashValid: false, signatureValid: false });
  });

  it('rejects duplicate keyId on generation, strips private key fields in sanitizeKeyRecord, and blocks signing with REVOKED keys', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma = createMockPrisma();
    mockPrisma.licenceSigningKey.findUnique.mockResolvedValueOnce({ id: 'k1', keyId: 'dup-key' });

    const service = new LicenceCryptoService(mockPrisma as any);
    await expect(service.generateSigningKeyPair({ keyId: 'dup-key' })).rejects.toThrow(
      ConflictException,
    );

    const sanitized = service.sanitizeKeyRecord({
      id: 'k1',
      keyId: 'k1-id',
      algorithm: 'ED25519',
      publicKeyPem: 'PUB',
      encryptedPrivateKey: 'SECRET_CIPHER',
      privateKeyIv: 'SECRET_IV',
      status: 'ACTIVE',
      isPrimary: true,
    });
    expect((sanitized as any).encryptedPrivateKey).toBeUndefined();
    expect((sanitized as any).privateKeyIv).toBeUndefined();

    expect(() =>
      service.signCanonicalPayload({} as any, {
        keyId: 'rev-key',
        status: 'REVOKED',
        encryptedPrivateKey: 'a:b',
        privateKeyIv: 'c',
      }),
    ).toThrow(BadRequestException);
  });
});
