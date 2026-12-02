import { ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import { EnterpriseWorkflowCredentialService } from '../../enterprise-workflows/services/enterprise-workflow-credential.service';
import { ConnectorRegistryService } from '../../integrations/services/connector-registry.service';
import { PaymentSecurityService } from '../../payment-engine/services/payment-security.service';
import { TelegramCryptoService } from '../../telegram/services/telegram-crypto.service';
import { ComplianceAuditController } from '../controllers/compliance-audit.controller';
import { FinancialComplianceAuditService } from './financial-compliance-audit.service';

describe('Stage 14: FinancialComplianceAuditService, Fail-Closed Crypto & Controller Security', () => {
  const validHex = crypto.randomBytes(32).toString('hex');
  const validBase64 = crypto.randomBytes(32).toString('base64');

  const envVars = [
    'PAYMENT_ENCRYPTION_KEY',
    'WORKFLOW_CREDENTIAL_KEY',
    'CONNECTOR_ENCRYPTION_KEY',
    'ENCRYPTION_KEY',
    'TELEGRAM_CRYPTO_KEY',
    'TAX_PROVIDER_ENCRYPTION_KEY',
    'LICENCE_SIGNING_MASTER_KEY',
    'JWT_SECRET',
  ];
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of envVars) savedEnv[k] = process.env[k];
  });

  afterEach(() => {
    for (const k of envVars) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  it('enforces fail-closed 32-byte encryption keys across ALL 4 hardened legacy services (zero JWT_SECRET fallback)', () => {
    delete process.env.PAYMENT_ENCRYPTION_KEY;
    delete process.env.WORKFLOW_CREDENTIAL_KEY;
    delete process.env.CONNECTOR_ENCRYPTION_KEY;
    delete process.env.ENCRYPTION_KEY;
    delete process.env.TELEGRAM_CRYPTO_KEY;
    process.env.JWT_SECRET = 'jwt-secret-must-never-be-used';

    const paySec = new PaymentSecurityService();
    const wfCred = new EnterpriseWorkflowCredentialService();
    const stub = { providerKey: 'stub', testConnection: jest.fn(), syncInbound: jest.fn(), syncOutbound: jest.fn() } as any;
    const connReg = new ConnectorRegistryService(stub, stub, stub, stub, stub, stub, stub, stub, stub, stub);
    const tgCrypto = new TelegramCryptoService({
      get: jest.fn((k: string) => (k === 'JWT_SECRET' ? 'jwt-secret-must-never-be-used' : undefined)),
    } as any);

    expect(() => paySec.encryptSecret('sk_live_123')).toThrow(InternalServerErrorException);
    expect(() => wfCred.encryptCredentials({ token: 'abc' })).toThrow(InternalServerErrorException);
    expect(() => connReg.encryptCredentials({ token: 'abc' })).toThrow(InternalServerErrorException);
    expect(() => tgCrypto.encryptToken('123:abc')).toThrow(InternalServerErrorException);

    // Non-32-byte key rejected fail-closed
    process.env.PAYMENT_ENCRYPTION_KEY = 'short-invalid-key';
    expect(() => paySec.encryptSecret('sk_live_123')).toThrow(InternalServerErrorException);

    // Valid 64-hex & 44-base64 keys round-trip cleanly
    process.env.PAYMENT_ENCRYPTION_KEY = validHex;
    const encPay = paySec.encryptSecret('sk_live_test_secret');
    expect(paySec.decryptSecret(encPay.cipherText, encPay.ivHex, encPay.authTagHex)).toBe(
      'sk_live_test_secret',
    );

    process.env.WORKFLOW_CREDENTIAL_KEY = validBase64;
    const encWf = wfCred.encryptCredentials({ apiKey: 'wf-secret' });
    expect(wfCred.decryptCredentials(encWf.encryptedCredentials, encWf.iv)).toEqual({
      apiKey: 'wf-secret',
    });

    process.env.CONNECTOR_ENCRYPTION_KEY = validHex;
    const encConn = connReg.encryptCredentials({ secret: 'conn-secret' });
    expect(connReg.decryptCredentials(encConn)).toEqual({ secret: 'conn-secret' });

    process.env.TELEGRAM_CRYPTO_KEY = validBase64;
    const encTg = tgCrypto.encryptToken('bot123:secret');
    expect(tgCrypto.decryptToken(encTg.encryptedToken, encTg.tokenIv)).toBe('bot123:secret');
  });

  it('detects ledger imbalances, four-eyes violations & missing invoice hashes in audit run while verifying RBAC', async () => {
    for (const k of [
      'TAX_PROVIDER_ENCRYPTION_KEY',
      'LICENCE_SIGNING_MASTER_KEY',
      'PAYMENT_ENCRYPTION_KEY',
      'WORKFLOW_CREDENTIAL_KEY',
      'CONNECTOR_ENCRYPTION_KEY',
      'TELEGRAM_CRYPTO_KEY',
    ]) {
      process.env[k] = validHex;
    }

    const prismaMock: any = {
      financialLedgerEntry: {
        findMany: jest.fn().mockResolvedValue([
          { currency: 'USD', entryType: 'DEBIT', amountMinorUnits: BigInt(10000) },
          { currency: 'USD', entryType: 'CREDIT', amountMinorUnits: BigInt(9500) },
        ]),
      },
      saasInvoice: {
        findMany: jest.fn().mockResolvedValue([{ id: 'inv-1', invoiceNumber: 'INV-001' }]),
      },
      makerCheckerApproval: {
        findMany: jest.fn().mockResolvedValue([
          {
            referenceCode: 'MCA-SELF-1',
            requestedByUserId: 'admin-1',
            reviewedByUserId: 'admin-1',
          },
        ]),
      },
      financialIntegrityCheckRun: {
        create: jest.fn(({ data }) =>
          Promise.resolve({ id: 'run-1', executedAt: new Date(), ...data }),
        ),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      complianceAuditFinding: {
        create: jest.fn(({ data }) => Promise.resolve({ id: `f-${Math.random()}`, ...data })),
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(prismaMock)),
    };

    const service = new FinancialComplianceAuditService(prismaMock);
    const rbac = service.auditRbacLeastPrivilege();
    expect(rbac.isClean).toBe(true);

    const run = await service.executeAuditRun({ scope: 'FULL_COMMERCIAL' }, 'super-1');
    expect(run.status).toBe('FAILED');
    expect(run.findings.map((f: any) => f.findingCode)).toEqual(
      expect.arrayContaining([
        'LEDGER_DOUBLE_ENTRY_IMBALANCE',
        'INVOICE_MISSING_IMMUTABLE_HASH',
        'MAKER_CHECKER_SELF_APPROVAL_VIOLATION',
      ]),
    );
    expect(run.findings.some((f: any) => f.domain === 'CRYPTO')).toBe(false);
  });

  it('blocks non-super-admin callers at ComplianceAuditController boundary', async () => {
    const controller = new ComplianceAuditController({} as any);

    await expect(
      controller.getOverview({ id: 'tenant-owner-1', isSuperAdmin: false }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      controller.executeRun({ id: 'finance-admin-1', isSuperAdmin: false }, { scope: 'LEDGER' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
