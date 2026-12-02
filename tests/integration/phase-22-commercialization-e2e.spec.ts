// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 15: END-TO-END COMMERCIAL LIFECYCLE INTEGRATION
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import * as crypto from 'crypto';
import {
  CHART_OF_ACCOUNTS,
  DEFAULT_DUNNING_POLICY,
  MANDATORY_ENCRYPTION_KEY_SPECS,
  PLATFORM_ONLY_PERMISSION_PREFIXES,
  PermissionCode,
  RoleCode,
  SYSTEM_ROLE_DEFINITIONS,
} from '@flowreach/shared';
import {
  inspectKeyConfiguration,
  resolveValidated32ByteKey,
} from '../../apps/api/src/common/crypto/encryption-key.util';
import { CommercialNotificationService } from '../../apps/api/src/modules/collections-dunning/services/commercial-notification.service';
import { DunningEngineService } from '../../apps/api/src/modules/collections-dunning/services/dunning-engine.service';
import { FinancialComplianceAuditService } from '../../apps/api/src/modules/compliance-audit/services/financial-compliance-audit.service';
import { CommercialContractService } from '../../apps/api/src/modules/enterprise-contracts/services/commercial-contract.service';
import { EnterpriseProvisioningService } from '../../apps/api/src/modules/enterprise-contracts/services/enterprise-provisioning.service';
import { FinancialLedgerService } from '../../apps/api/src/modules/revenue-intelligence/services/financial-ledger.service';
import { RevenueIntelligenceService } from '../../apps/api/src/modules/revenue-intelligence/services/revenue-intelligence.service';

describe('Phase 22, Stage 15: Monorepo Commercialization Lifecycle Integration Suite (Stages 8–14)', () => {
  const validHexKey = crypto.randomBytes(32).toString('hex');

  it('1. Enforces strict platform-only RBAC boundaries across all 7 system roles (Stages 1–14)', () => {
    const superAdminPerms = new Set(SYSTEM_ROLE_DEFINITIONS[RoleCode.SUPER_ADMIN].permissions);
    expect(superAdminPerms.has(PermissionCode.SAAS_ADMIN_READ)).toBe(true);
    expect(superAdminPerms.has(PermissionCode.REVENUE_INTEL_LEDGER_POST)).toBe(true);
    expect(superAdminPerms.has(PermissionCode.COLLECTIONS_MANAGE)).toBe(true);
    expect(superAdminPerms.has(PermissionCode.CONTRACTS_ACTIVATE)).toBe(true);
    expect(superAdminPerms.has(PermissionCode.COMPLIANCE_AUDIT_EXECUTE)).toBe(true);

    for (const [role, def] of Object.entries(SYSTEM_ROLE_DEFINITIONS)) {
      if (role === RoleCode.SUPER_ADMIN) continue;
      for (const perm of def.permissions) {
        const leaksPlatformAdmin = PLATFORM_ONLY_PERMISSION_PREFIXES.some((prefix) =>
          String(perm).startsWith(prefix),
        );
        expect(leaksPlatformAdmin).toBe(false);
      }
    }

    // Tenant contract read scoped strictly to executive/finance roles
    expect(SYSTEM_ROLE_DEFINITIONS[RoleCode.ORG_OWNER].permissions).toContain(
      PermissionCode.TENANT_CONTRACTS_READ,
    );
    expect(SYSTEM_ROLE_DEFINITIONS[RoleCode.FINANCE_ADMIN].permissions).toContain(
      PermissionCode.TENANT_CONTRACTS_READ,
    );
    expect(SYSTEM_ROLE_DEFINITIONS[RoleCode.MANAGER].permissions).not.toContain(
      PermissionCode.TENANT_CONTRACTS_READ,
    );
  });

  it('2. Enforces fail-closed 32-byte key validation across all 6 security-sensitive services', () => {
    expect(MANDATORY_ENCRYPTION_KEY_SPECS).toHaveLength(6);
    expect(() => resolveValidated32ByteKey('TEST_KEY', undefined)).toThrow();
    expect(() => resolveValidated32ByteKey('TEST_KEY', 'too-short')).toThrow();

    const buf = resolveValidated32ByteKey('TEST_KEY', validHexKey);
    expect(buf).toHaveLength(32);

    const probe = inspectKeyConfiguration('TEST_KEY', validHexKey);
    expect(probe.isConfigured).toBe(true);
    expect(probe.isValid).toBe(true);
  });

  it('3. Reconciles Commercial Invoice -> Double-Entry Ledger -> Trial Balance -> Compliance Audit cleanly', async () => {
    const postedEntries: any[] = [];
    const mockPrisma: any = {
      saasInvoice: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'inv-e2e-1',
          invoiceNumber: 'INV-2026-8888',
          organisationId: 'org-e2e',
          status: 'PAID',
          currency: 'USD',
          totalMinorUnits: BigInt(107500),
          taxMinorUnits: BigInt(7500),
          issuedAt: new Date('2026-12-01T00:00:00Z'),
          snapshotHash: 'sha256:frozen-invoice-hash',
        }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      financialLedgerEntry: {
        findMany: jest.fn().mockImplementation(async ({ where }) => {
          if (where?.referenceType === 'INVOICE' && postedEntries.length === 0) return [];
          return postedEntries;
        }),
        create: jest.fn().mockImplementation(async ({ data }) => {
          const rec = { id: `gle-${postedEntries.length + 1}`, ...data };
          postedEntries.push(rec);
          return rec;
        }),
      },
      makerCheckerApproval: { findMany: jest.fn().mockResolvedValue([]) },
      financialIntegrityCheckRun: {
        create: jest.fn(async ({ data }) => ({ id: 'run-e2e', executedAt: new Date(), ...data })),
      },
      complianceAuditFinding: {
        create: jest.fn(async ({ data }) => ({ id: 'finding-e2e', ...data })),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(mockPrisma)),
    };

    const ledgerService = new FinancialLedgerService(mockPrisma);
    const posted = await ledgerService.postInvoiceToLedger('inv-e2e-1', 'super-admin-1');
    expect(posted.alreadyPosted).toBe(false);
    expect(posted.entries).toHaveLength(3);
    expect(CHART_OF_ACCOUNTS['1000'].normalBalance).toBe('DEBIT');

    const trialBalance = await ledgerService.getTrialBalance({ currency: 'USD' });
    expect(trialBalance.isBalanced).toBe(true);
    expect(trialBalance.totalDebitsMinorUnits).toBe('107500');
    expect(trialBalance.totalCreditsMinorUnits).toBe('107500');

    const revIntel = new RevenueIntelligenceService(mockPrisma);
    expect(revIntel.normalizeToMonthlyMinorUnits(1200, 'annual')).toBe(BigInt(10000));

    // Audit ledger & RBAC scope cleanliness
    const complianceService = new FinancialComplianceAuditService(mockPrisma);
    const auditRun = await complianceService.executeAuditRun({ scope: 'LEDGER' }, 'super-admin-1');
    expect(auditRun.status).toBe('PASSED');
    expect(auditRun.checksFailed).toBe(0);
  });

  it('4. Drives Dunning Recovery -> Notifications -> Enterprise Contract Countersign & Provisioning E2E', async () => {
    expect(DEFAULT_DUNNING_POLICY.gracePeriodDays).toBe(14);
    const notifs = new Map<string, any>();
    const contracts = new Map<string, any>();

    const mockPrisma: any = {
      commercialNotificationLog: {
        findUnique: jest.fn(async ({ where }) => notifs.get(where.idempotencyKey) || null),
        create: jest.fn(async ({ data }) => {
          const rec = { id: `notif-${notifs.size + 1}`, ...data };
          notifs.set(data.idempotencyKey, rec);
          return rec;
        }),
      },
      billingProfile: { findUnique: jest.fn().mockResolvedValue({ billingEmail: 'cfo@enterprise.test' }) },
      commercialCustomerProfile: { findUnique: jest.fn().mockResolvedValue(null) },
      organisation: { findUnique: jest.fn().mockResolvedValue({ id: 'org-ent', name: 'Enterprise Ltd', slug: 'enterprise' }) },
      saasSubscription: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'sub-ent',
          organisationId: 'org-ent',
          planId: 'plan-biz',
          status: 'active',
          currency: 'USD',
          currentPrice: 299,
          plan: { name: 'Business', code: 'business' },
          organisation: { id: 'org-ent', name: 'Enterprise Ltd' },
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      saasSubscriptionHistory: { create: jest.fn().mockResolvedValue({}) },
      dunningPolicy: { findUnique: jest.fn(), findFirst: jest.fn().mockResolvedValue(null) },
      dunningExecutionRecord: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(async ({ data }) => ({ id: 'dun-e2e', createdAt: new Date(), ...data })),
        update: jest.fn(async ({ data }) => ({
          id: 'dun-e2e',
          dunningCode: 'DUN-E2E',
          amountDueMinorUnits: BigInt(29900),
          createdAt: new Date(),
          ...data,
        })),
      },
      commercialContract: {
        create: jest.fn(async ({ data }) => {
          const rec = { id: 'ctr-e2e', ...data, organisation: { id: 'org-ent', name: 'Enterprise Ltd' } };
          contracts.set(rec.id, rec);
          return rec;
        }),
        findUnique: jest.fn(async ({ where }) => contracts.get(where.id) || null),
        update: jest.fn(async ({ where, data }) => {
          const rec = { ...contracts.get(where.id), ...data };
          contracts.set(where.id, rec);
          return rec;
        }),
      },
      contractMilestoneSchedule: { create: jest.fn(async ({ data }) => ({ id: 'ms-e2e', ...data })) },
      enterpriseWorkflowQuota: { upsert: jest.fn().mockResolvedValue({}) },
      enterpriseProvisioningOrder: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(async ({ data }) => ({ id: 'ord-e2e', ...data })),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(mockPrisma)),
    };

    const notifService = new CommercialNotificationService(mockPrisma);
    const dunningService = new DunningEngineService(mockPrisma, notifService);
    const enrolled = await dunningService.initiateDunning({ subscriptionId: 'sub-ent' }, 'super-1');
    expect(enrolled.record.amountDueMinorUnits).toBe('29900');
    expect(notifs.size).toBe(1);

    const contractService = new CommercialContractService(mockPrisma);
    const draft = await contractService.createContract(
      {
        organisationId: 'org-ent',
        contractType: 'MSA',
        title: 'Enterprise Master Agreement',
        effectiveDate: '2026-12-01',
        terminationDate: '2027-12-01',
        totalContractValueMinorUnits: 5000000,
        deploymentTopology: 'PRIVATE_VPC',
        monthlyExecutionQuota: 2500000,
        seatQuota: 200,
        maxConcurrency: 50,
      },
      'super-1',
    );
    expect(draft.status).toBe('DRAFT');

    const active = await contractService.countersignAndActivate(
      draft.id,
      { signedByCustomerName: 'Enterprise CEO' },
      'super-1',
    );
    expect(active.status).toBe('ACTIVE');

    const provService = new EnterpriseProvisioningService(mockPrisma);
    const order = await provService.provisionContract(draft.id, { targetRegion: 'us-east-1' }, 'super-1');
    expect(order.order.quotaProvisioned).toBe(true);
    expect(order.order.monthlyExecutionQuotaAllocated).toBe('2500000');
  });
});
