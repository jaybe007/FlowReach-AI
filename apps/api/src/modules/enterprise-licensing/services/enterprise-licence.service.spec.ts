import { BadRequestException, ForbiddenException, PreconditionFailedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { EnterpriseLicenceService } from './enterprise-licence.service';
import { LicenceCryptoService } from './licence-crypto.service';

describe('EnterpriseLicenceService — Lifecycle, Re-signing & Tenant Isolation', () => {
  const ORIGINAL_ENV = { ...process.env };
  const validHexKey = crypto.randomBytes(32).toString('hex');

  function makeSignedKeyRecord(cryptoService: LicenceCryptoService) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const { encrypted, iv } = cryptoService.encryptPrivateKeyPem(privateKey);
    return {
      id: 'key-rec-1',
      keyId: 'flr-ed25519-primary',
      algorithm: 'ED25519',
      publicKeyPem: publicKey,
      encryptedPrivateKey: encrypted,
      privateKeyIv: iv,
      status: 'ACTIVE',
      isPrimary: true,
    };
  }

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.restoreAllMocks();
  });

  it('issues a cryptographically signed licence with BigInt serialization and Verifies offline', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      organisation: { findUnique: jest.fn().mockResolvedValue({ id: 'org-1', name: 'Acme' }) },
      licenceSigningKey: { findFirst: jest.fn() },
      enterpriseLicence: { create: jest.fn() },
      licenceAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const cryptoService = new LicenceCryptoService(mockPrisma);
    const keyRecord = makeSignedKeyRecord(cryptoService);
    mockPrisma.licenceSigningKey.findFirst.mockResolvedValue(keyRecord);

    mockPrisma.enterpriseLicence.create.mockImplementation(async ({ data }: any) => ({
      id: 'lic-1',
      ...data,
      entitlements: (data.entitlements?.create || []).map((e: any, idx: number) => ({
        id: `ent-${idx}`,
        ...e,
      })),
      deployments: [],
      organisation: { id: 'org-1', name: 'Acme', slug: 'acme' },
      signingKey: { keyId: keyRecord.keyId, algorithm: 'ED25519', status: 'ACTIVE' },
    }));

    const service = new EnterpriseLicenceService(mockPrisma, cryptoService);

    const issued = await service.issueLicence(
      {
        organisationId: 'org-1',
        licenceType: 'ON_PREMISE',
        customerLegalName: 'Acme Enterprise PLC',
        contractReference: 'MSA-2026-99',
        startDate: '2026-12-01T00:00:00.000Z',
        expiryDate: '2027-12-01T00:00:00.000Z',
        maxSeats: 250,
        maxDeployments: 5,
        maxMonthlyExecutions: 2000000,
      },
      'admin-1',
    );

    expect(issued.licenceKey).toMatch(/^FLR-ENT-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(issued.maxMonthlyExecutions).toBe('2000000'); // BigInt safely serialized to string
    expect(() => JSON.stringify(issued)).not.toThrow();

    const check = cryptoService.verifySignatureOffline(
      issued.signedPayloadJson,
      issued.payloadHash,
      issued.digitalSignature,
      keyRecord.publicKeyPem,
    );
    expect(check).toEqual({ payloadHashValid: true, signatureValid: true });
  });

  it('fails closed when no active primary signing key is available', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      organisation: { findUnique: jest.fn().mockResolvedValue({ id: 'org-1' }) },
      licenceSigningKey: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const cryptoService = new LicenceCryptoService(mockPrisma);
    const service = new EnterpriseLicenceService(mockPrisma, cryptoService);

    await expect(
      service.issueLicence({
        organisationId: 'org-1',
        licenceType: 'CLOUD_DEDICATED',
        customerLegalName: 'Acme',
        expiryDate: '2027-12-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(PreconditionFailedException);
  });

  it('blocks renewal and reactivation on permanently REVOKED licences, and enforces tenant isolation on export', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      enterpriseLicence: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      licenceDeployment: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      licenceAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const cryptoService = new LicenceCryptoService(mockPrisma);
    const service = new EnterpriseLicenceService(mockPrisma, cryptoService);

    mockPrisma.enterpriseLicence.findUnique.mockResolvedValue({
      id: 'lic-rev',
      organisationId: 'org-owner',
      status: 'REVOKED',
      entitlements: [],
      signingKey: { keyId: 'k1', status: 'ACTIVE', publicKeyPem: 'PUB' },
      isOfflineVerificationAllowed: true,
    });

    await expect(
      service.renewLicence('lic-rev', { newExpiryDate: '2028-01-01T00:00:00.000Z' }),
    ).rejects.toThrow(BadRequestException);

    await expect(service.reactivateLicence('lic-rev')).rejects.toThrow(BadRequestException);

    // Cross-tenant export blocked
    await expect(service.exportOfflineBundle('lic-rev', 'other-org')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('terminally revokes licence and blocks all active deployments', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      enterpriseLicence: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'lic-active',
          organisationId: 'org-1',
          status: 'ACTIVE',
          maxMonthlyExecutions: BigInt(100000),
        }),
        update: jest.fn().mockResolvedValue({
          id: 'lic-active',
          organisationId: 'org-1',
          status: 'REVOKED',
          maxMonthlyExecutions: BigInt(100000),
        }),
      },
      licenceDeployment: {
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      licenceAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const cryptoService = new LicenceCryptoService(mockPrisma);
    const service = new EnterpriseLicenceService(mockPrisma, cryptoService);

    const res = await service.revokeLicence('lic-active', 'Contract breach', 'admin-1');
    expect(res.status).toBe('REVOKED');
    expect(mockPrisma.licenceDeployment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { licenceId: 'lic-active', status: { in: ['ACTIVE', 'STALE'] } },
        data: expect.objectContaining({ status: 'BLOCKED' }),
      }),
    );
  });
});
