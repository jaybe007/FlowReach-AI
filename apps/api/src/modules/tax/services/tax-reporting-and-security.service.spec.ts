// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX REPORTING, VERIFICATION, PROVIDERS & SECURITY SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { ForbiddenException } from '@nestjs/common';
import { TaxVerificationService } from './tax-verification.service';
import { TaxProviderService } from './tax-provider.service';
import { TaxReportingService } from './tax-reporting.service';
import { AdminTaxController } from '../controllers/admin-tax.controller';
import { CustomerTaxController } from '../controllers/customer-tax.controller';

describe('Stage 7 Tax Verification, Providers, Reporting & Security', () => {
  describe('TaxVerificationService (Provider-Independent Adapter Architecture)', () => {
    it('should validate tax ID syntax without fabricating authoritative government registry verification', async () => {
      const svc = new TaxVerificationService();
      const validNg = await svc.verifyTaxId({ countryCode: 'NG', taxIdNumber: '10029384001' });
      expect(validNg.isFormatValid).toBe(true);
      expect(validNg.isAuthoritativelyVerified).toBe(false);
      expect(validNg.recommendedStatus).toBe('PENDING');

      const invalidUs = await svc.verifyTaxId({ countryCode: 'US', taxIdNumber: '123' });
      expect(invalidUs.isFormatValid).toBe(false);
      expect(invalidUs.recommendedStatus).toBe('REJECTED');
    });

    it('should gracefully fall back to syntax validation if an external verification adapter times out or fails', async () => {
      const svc = new TaxVerificationService();
      svc.registerAdapter({
        providerCode: 'FLAKY_EXTERNAL_VIES',
        supportedCountries: ['DE'],
        verify: async () => {
          throw new Error('Upstream VIES SOAP gateway unreachable');
        },
      });

      const res = await svc.verifyTaxId({ countryCode: 'DE', taxIdNumber: 'DE123456789' }, 'FLAKY_EXTERNAL_VIES');
      expect(res.isFormatValid).toBe(true);
      expect(res.isAuthoritativelyVerified).toBe(false);
      expect(res.evidence.fallbackTriggered).toBe(true);
    });
  });

  describe('TaxProviderService (AES-256-GCM Credential Encryption & Fallback Resilience)', () => {
    const prismaMock: any = {
      taxProviderConfiguration: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    it('should encrypt and decrypt external tax provider credentials securely using AES-256-GCM', () => {
      const prevKey = process.env.TAX_PROVIDER_ENCRYPTION_KEY;
      process.env.TAX_PROVIDER_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
      try {
        const svc = new TaxProviderService(prismaMock);
        const creds = { apiKey: 'avatax_secret_key_999', accountId: 'acct_001' };
        const { encrypted, iv } = svc.encryptCredentials(creds);

        expect(encrypted).not.toContain('avatax_secret_key_999');
        expect(encrypted).toContain(':'); // ciphertext:authTag

        const decrypted = svc.decryptCredentials(encrypted, iv);
        expect(decrypted).toEqual(creds);
      } finally {
        if (prevKey === undefined) delete process.env.TAX_PROVIDER_ENCRYPTION_KEY;
        else process.env.TAX_PROVIDER_ENCRYPTION_KEY = prevKey;
      }
    });

    it('should fall back safely to MANUAL_ENGINE ONLY when APPROVED_MANUAL_CONFIGURATION is explicitly approved', async () => {
      const svc = new TaxProviderService(prismaMock);

      const outcome = await svc.executeWithResilience(
        'AVALARA',
        async () => {
          throw new Error('Avalara HTTP 503 Service Unavailable');
        },
        async () => ({ taxMinorUnits: BigInt(750), source: 'MANUAL_ENGINE' }),
        {
          timeoutMs: 200,
          maxRetries: 1,
          fallbackPolicy: 'APPROVED_MANUAL_CONFIGURATION',
          manualFallbackApproved: true,
        },
      );

      expect(outcome.fallbackTriggered).toBe(true);
      expect(outcome.providerUsed).toBe('MANUAL_ENGINE');
      expect(outcome.result?.taxMinorUnits).toBe(BigInt(750));
    });
  });

  describe('TaxReportingService (Accrual vs Cash Separation & CSV Export)', () => {
    it('should separate invoiced, collected, refunded, and outstanding unpaid tax accurately', async () => {
      const prismaMock: any = {
        taxJurisdiction: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'jur-ng',
            code: 'NG',
            name: 'Nigeria (Federal)',
            taxAuthorityName: 'FIRS',
            currency: 'NGN',
          }),
        },
        taxTransaction: {
          findMany: jest.fn().mockResolvedValue([
            // Invoice 1: 7,500 invoiced
            { transactionType: 'INVOICED_TAX', taxableAmountMinor: BigInt(100000), taxAmountMinor: BigInt(7500), currency: 'NGN', jurisdictionCode: 'NG' },
            // Invoice 2: 7,500 invoiced (still unpaid!)
            { transactionType: 'INVOICED_TAX', taxableAmountMinor: BigInt(100000), taxAmountMinor: BigInt(7500), currency: 'NGN', jurisdictionCode: 'NG' },
            // Payment received on Invoice 1: 7,500 collected
            { transactionType: 'PAYMENT_COLLECTED', taxableAmountMinor: BigInt(100000), taxAmountMinor: BigInt(7500), currency: 'NGN', jurisdictionCode: 'NG' },
            // Partial credit note reversal: 1,500 refunded
            { transactionType: 'CREDIT_NOTE_REVERSAL', taxableAmountMinor: BigInt(20000), taxAmountMinor: BigInt(1500), currency: 'NGN', jurisdictionCode: 'NG' },
          ]),
        },
        taxCalculation: {
          findMany: jest.fn().mockResolvedValue([
            { taxMinorUnits: BigInt(7500), taxableBaseMinorUnits: BigInt(100000), isExempt: false, isReverseCharge: false },
            { taxMinorUnits: BigInt(7500), taxableBaseMinorUnits: BigInt(100000), isExempt: false, isReverseCharge: false },
            { taxMinorUnits: BigInt(0), taxableBaseMinorUnits: BigInt(50000), isExempt: true, isReverseCharge: false },
          ]),
        },
        taxReport: {
          create: jest.fn().mockImplementation((args: any) =>
            Promise.resolve({
              id: 'rep-001',
              generatedAt: new Date('2026-11-30T12:00:00Z'),
              ...args.data,
            }),
          ),
          findUnique: jest.fn(),
        },
      };

      const svc = new TaxReportingService(prismaMock);
      const report = await svc.generateTaxReport({
        jurisdictionId: 'jur-ng',
        periodLabel: '2026-M11',
        startDate: new Date('2026-11-01'),
        endDate: new Date('2026-11-30'),
        currency: 'NGN',
      });

      // Invoiced = 15,000; Refunded = 1,500; Net Liability = 13,500; Collected = 7,500; Outstanding = 6,000
      expect(report.taxInvoicedMinorUnits).toBe(BigInt(15000));
      expect(report.taxCollectedMinorUnits).toBe(BigInt(7500));
      expect(report.taxRefundedMinorUnits).toBe(BigInt(1500));
      expect(report.netLiabilityMinorUnits).toBe(BigInt(13500));
      expect(report.taxOutstandingMinorUnits).toBe(BigInt(6000));
      expect(report.totalExemptMinorUnits).toBe(BigInt(50000));

      // Verify CSV export
      prismaMock.taxReport.findUnique.mockResolvedValue({
        ...report,
        jurisdiction: { code: 'NG', name: 'Nigeria (Federal)' },
      });
      const csv = await svc.exportTaxReportCsv('rep-001');
      expect(csv.filename).toBe('flowreach_tax_report_NG_2026-M11.csv');
      expect(csv.content).toContain('ACCRUAL_AND_CASH_SEPARATED');
      expect(csv.content).toContain('Outstanding Unpaid Tax');
    });
  });

  describe('Security: Platform Admin Boundary & Cross-Tenant IDOR Protection', () => {
    it('should block ordinary tenant administrator from modifying global tax rules or rates', async () => {
      const mockSvc: any = { createRate: jest.fn() };
      const controller = new AdminTaxController(
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
        mockSvc,
      );

      // Ordinary tenant admin (not platform super admin or platform finance admin)
      const tenantAdmin = { id: 'tenant-admin-1', isSuperAdmin: false, isPlatformFinanceAdmin: false };
      await expect(
        controller.createRate(tenantAdmin, {
          code: 'ROGUE_RATE',
          name: 'Rogue',
          jurisdictionId: 'jur-ng',
          ratePercentage: 99,
          effectiveFrom: '2026-01-01',
        }),
      ).rejects.toThrow(ForbiddenException);

      // Platform super admin is permitted
      const platformAdmin = { id: 'super-admin-1', isSuperAdmin: true };
      mockSvc.createRate.mockResolvedValue({ id: 'rate-ok' });
      await expect(
        controller.createRate(platformAdmin, {
          code: 'VALID_RATE',
          name: 'Valid',
          jurisdictionId: 'jur-ng',
          ratePercentage: 7.5,
          effectiveFrom: '2026-01-01',
        }),
      ).resolves.toEqual({ id: 'rate-ok' });
    });

    it('should block cross-tenant IDOR access on customer calculation snapshots with ForbiddenException', async () => {
      const mockCalcSvc: any = {
        getCalculationById: jest.fn().mockImplementation(async (_id: string, orgId?: string) => {
          if (orgId && orgId !== 'org-tenant-beta') {
            throw new ForbiddenException('Access denied to cross-tenant tax calculation');
          }
          return { id: 'calc-tenant-b', organisationId: 'org-tenant-beta' };
        }),
      };
      const mockDummy: any = {};
      const controller = new CustomerTaxController(
        mockDummy,
        mockDummy,
        mockCalcSvc,
        mockDummy,
        mockDummy,
        mockDummy,
      );

      await expect(controller.getCalculation('org-tenant-alpha', 'calc-tenant-b')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
