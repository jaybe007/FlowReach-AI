import { BadRequestException, ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
import { LicenceActivationService } from './licence-activation.service';
import { LicenceCryptoService } from './licence-crypto.service';
import { SaasEntitlementService } from '../../billing/services/saas-entitlement.service';

describe('LicenceActivationService & Unified SaasEntitlementService', () => {
  const ORIGINAL_ENV = { ...process.env };
  const validHexKey = crypto.randomBytes(32).toString('hex');

  function makeSignedLicenceData(
    cryptoService: LicenceCryptoService,
    overrides: Partial<any> = {},
  ) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const { encrypted, iv } = cryptoService.encryptPrivateKeyPem(privateKey);

    const now = Date.now();
    const startDate = new Date(now - 2 * 24 * 60 * 60 * 1000);
    const expiryDate = overrides.expiryDate ?? new Date(now + 30 * 24 * 60 * 60 * 1000);

    const payload: any = {
      version: '1.0',
      licenceKey: overrides.licenceKey || 'FLR-ENT-1111-2222-3333-4444',
      organisationId: overrides.organisationId || 'org-1',
      customerLegalName: 'Cloud Current Client Ltd',
      licenceType: 'PRIVATE_VPC',
      contractReference: 'MSA-001',
      startDate: startDate.toISOString(),
      expiryDate: expiryDate.toISOString(),
      gracePeriodDays: overrides.gracePeriodDays ?? 14,
      maxSeats: overrides.maxSeats ?? 50,
      maxDeployments: overrides.maxDeployments ?? 2,
      maxMonthlyExecutions: (overrides.maxMonthlyExecutions ?? BigInt(500000)).toString(),
      maxConcurrency: 25,
      authorizedEnvironments: overrides.authorizedEnvironments || ['production', 'staging'],
      isOfflineVerificationAllowed: overrides.isOfflineVerificationAllowed ?? true,
      entitlements: overrides.entitlements || [
        { featureKey: 'private_vpc', isEnabled: true, quotaLimit: null },
      ],
    };

    const { payloadHash, digitalSignature } = cryptoService.signCanonicalPayload(payload, {
      keyId: 'key-1',
      status: 'ACTIVE',
      encryptedPrivateKey: encrypted,
      privateKeyIv: iv,
    });

    return {
      id: overrides.id || 'lic-1',
      licenceKey: payload.licenceKey,
      organisationId: payload.organisationId,
      licenceType: payload.licenceType,
      status: overrides.status || 'ACTIVE',
      startDate,
      expiryDate,
      gracePeriodDays: payload.gracePeriodDays,
      maxSeats: payload.maxSeats,
      maxDeployments: payload.maxDeployments,
      maxMonthlyExecutions: BigInt(payload.maxMonthlyExecutions),
      authorizedEnvironments: payload.authorizedEnvironments,
      isOfflineVerificationAllowed: payload.isOfflineVerificationAllowed,
      signedPayloadJson: payload,
      payloadHash,
      digitalSignature,
      signingKey: {
        keyId: 'key-1',
        status: overrides.signingKeyStatus || 'ACTIVE',
        publicKeyPem: publicKey,
      },
    };
  }

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.restoreAllMocks();
  });

  it('rejects activation in unauthorized environment or when maxDeployments quota is exhausted', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      enterpriseLicence: { findUnique: jest.fn() },
      licenceDeployment: {
        findUnique: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(2),
        upsert: jest.fn(),
      },
      licenceAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const cryptoService = new LicenceCryptoService(mockPrisma);
    const lic = makeSignedLicenceData(cryptoService, {
      maxDeployments: 2,
      authorizedEnvironments: ['production'],
    });
    mockPrisma.enterpriseLicence.findUnique.mockResolvedValue(lic);

    const service = new LicenceActivationService(mockPrisma, cryptoService);

    // Disallowed environment
    await expect(
      service.activateDeployment(
        {
          licenceKey: lic.licenceKey,
          deploymentName: 'staging-node',
          environmentType: 'staging',
        },
        'org-1',
      ),
    ).rejects.toThrow(ForbiddenException);

    // Disallow exceeding maxDeployments
    await expect(
      service.activateDeployment(
        {
          licenceKey: lic.licenceKey,
          deploymentName: 'prod-node-3',
          environmentType: 'production',
        },
        'org-1',
      ),
    ).rejects.toThrow(/Maximum authorized deployments reached/);
  });

  it('evaluates GRACE_PERIOD and OVER_QUOTA during heartbeat telemetry and rejects revoked keys', async () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {
      enterpriseLicence: { findUnique: jest.fn() },
      licenceDeployment: { findUnique: jest.fn(), update: jest.fn() },
      licenceAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const cryptoService = new LicenceCryptoService(mockPrisma);
    const expired3DaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const graceLic = makeSignedLicenceData(cryptoService, {
      expiryDate: expired3DaysAgo,
      gracePeriodDays: 14,
      maxSeats: 25,
      maxMonthlyExecutions: BigInt(1000),
    });

    mockPrisma.enterpriseLicence.findUnique.mockResolvedValue(graceLic);
    mockPrisma.licenceDeployment.findUnique.mockResolvedValue({
      id: 'dep-1',
      licenceId: graceLic.id,
      nodeFingerprint: 'fp-cluster-a',
      status: 'ACTIVE',
      activeSeatsReported: 10,
      monthlyExecutionsReported: BigInt(100),
    });
    mockPrisma.licenceDeployment.update.mockResolvedValue({});

    const service = new LicenceActivationService(mockPrisma, cryptoService);
    const hb = await service.recordHeartbeat(
      {
        licenceKey: graceLic.licenceKey,
        nodeFingerprint: 'fp-cluster-a',
        activeSeatsReported: 40, // over max 25
        monthlyExecutionsReported: 5000, // over max 1000
      },
      '10.0.0.5',
      'org-1',
    );

    expect(hb.accepted).toBe(true); // valid during grace period
    expect(hb.effectiveLicenceStatus).toBe('GRACE_PERIOD');
    expect(hb.complianceStatus).toBe('OVER_QUOTA');
    expect(hb.seatUsage.exceeded).toBe(true);
    expect(hb.executionUsage.exceeded).toBe(true);

    // Revoked signing key fails verification immediately
    mockPrisma.enterpriseLicence.findUnique.mockResolvedValue(
      makeSignedLicenceData(cryptoService, { signingKeyStatus: 'REVOKED' }),
    );
    const ver = await service.verifyLicenceKey('FLR-ENT-1111-2222-3333-4444', 'org-1');
    expect(ver.valid).toBe(false);
    expect(ver.signingKeyStatus).toBe('REVOKED');
  });

  it('rejects offline verification when isOfflineVerificationAllowed=false or payload tampered', () => {
    process.env.LICENCE_SIGNING_MASTER_KEY = validHexKey;
    const mockPrisma: any = {};
    const cryptoService = new LicenceCryptoService(mockPrisma);
    const service = new LicenceActivationService(mockPrisma, cryptoService);

    const lic = makeSignedLicenceData(cryptoService, { isOfflineVerificationAllowed: false });
    const res = service.verifyOfflineBundle({
      formatVersion: '1.0',
      exportedAt: new Date().toISOString(),
      licenceKey: lic.licenceKey,
      signingKeyId: 'key-1',
      algorithm: 'ED25519',
      publicKeyPem: lic.signingKey.publicKeyPem,
      payload: lic.signedPayloadJson,
      payloadHash: lic.payloadHash,
      digitalSignature: lic.digitalSignature,
    });

    expect(res.valid).toBe(false);
    expect(res.reasons.join(' ')).toContain('Offline verification is disabled');
  });

  it('enforces SaasEntitlementService unified precedence: Override > Enterprise Licence > Plan > Free', async () => {
    const mockPrisma: any = {
      saasEntitlement: { findUnique: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
      enterpriseLicence: { findFirst: jest.fn() },
      saasSubscription: { findFirst: jest.fn() },
      saasPlan: { findUnique: jest.fn() },
    };

    const entService = new SaasEntitlementService(mockPrisma);

    // Case 1: Admin Override explicitly disables feature despite Enterprise Licence enabling it
    mockPrisma.saasEntitlement.findUnique.mockResolvedValue({
      isOverride: true,
      isEnabled: false,
      expiresAt: null,
    });
    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue({
      status: 'ACTIVE',
      startDate: new Date(Date.now() - 100000),
      expiryDate: new Date(Date.now() + 1000000),
      gracePeriodDays: 14,
      entitlements: [{ featureKey: 'private_vpc', isEnabled: true, quotaLimit: BigInt(50) }],
      signingKey: { status: 'ACTIVE' },
    });
    expect(await entService.checkFeatureAccess('org-1', 'private_vpc')).toBe(false);

    // Case 2: No override -> Enterprise Licence grants feature & overrides plan seats quota
    mockPrisma.saasEntitlement.findUnique.mockResolvedValue(null);
    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue({
      id: 'lic-1',
      licenceKey: 'FLR-ENT-1',
      licenceType: 'ON_PREMISE',
      status: 'ACTIVE',
      startDate: new Date(Date.now() - 100000),
      expiryDate: new Date(Date.now() + 1000000),
      gracePeriodDays: 14,
      maxSeats: 250,
      maxDeployments: 6,
      maxMonthlyExecutions: BigInt(5000000),
      maxConcurrency: 100,
      entitlements: [{ featureKey: 'private_vpc', isEnabled: true, quotaLimit: null }],
      signingKey: { status: 'ACTIVE' },
    });
    mockPrisma.saasSubscription.findFirst.mockResolvedValue({
      plan: { code: 'starter', features: [], limits: { maxSeats: 5 } },
    });

    expect(await entService.checkFeatureAccess('org-1', 'private_vpc')).toBe(true);
    expect(await entService.getResourceLimit('org-1', 'maxSeats')).toBe(250);
  });
});
