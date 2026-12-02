// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX CALCULATION SERVICE SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { TaxCalculationService } from './tax-calculation.service';
import { TaxJurisdictionService } from './tax-jurisdiction.service';
import { TaxRateService } from './tax-rate.service';
import { TaxRuleService } from './tax-rule.service';
import { TaxExemptionService } from './tax-exemption.service';
import { TaxRegistrationService } from './tax-registration.service';
import { TaxAuditService } from './tax-audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  TAX_CUSTOMER_TYPE,
  TAX_CALCULATION_SOURCE,
  TAX_TREATMENT,
} from '@flowreach/shared';

describe('TaxCalculationService', () => {
  let service: TaxCalculationService;
  let prisma: any;
  let jurisdictionService: any;
  let rateService: any;
  let ruleService: any;
  let exemptionService: any;
  let registrationService: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      taxCalculation: {
        create: jest.fn().mockImplementation((args: any) => Promise.resolve({ id: 'calc-001', ...args.data })),
        findUnique: jest.fn(),
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      taxCalculationLine: {
        createMany: jest.fn(),
      },
      saasInvoice: {
        findUnique: jest.fn(),
      },
    };

    jurisdictionService = {
      findApplicableJurisdiction: jest.fn(),
    };

    rateService = {
      getRateById: jest.fn(),
      getEffectiveRates: jest.fn(),
    };

    ruleService = {
      evaluateTaxRule: jest.fn().mockResolvedValue(null),
    };

    exemptionService = {
      getActiveExemption: jest.fn().mockResolvedValue(null),
    };

    registrationService = {
      getVerifiedRegistration: jest.fn().mockResolvedValue(null),
      validateTaxIdFormat: jest.fn().mockReturnValue({ isValid: true }),
    };

    auditService = {
      recordEvent: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaxCalculationService,
        { provide: PrismaService, useValue: prisma },
        { provide: TaxJurisdictionService, useValue: jurisdictionService },
        { provide: TaxRateService, useValue: rateService },
        { provide: TaxRuleService, useValue: ruleService },
        { provide: TaxExemptionService, useValue: exemptionService },
        { provide: TaxRegistrationService, useValue: registrationService },
        { provide: TaxAuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<TaxCalculationService>(TaxCalculationService);
  });

  describe('Scenario A: Tax-Exclusive Standard Calculation', () => {
    it('should compute exact tax in minor units (Subtotal 100,000 minor @ 7.50% -> Tax 7,500 minor, Total 107,500 minor)', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-ng',
        code: 'NG',
        name: 'Nigeria (Federal)',
        countryCode: 'NG',
        currency: 'NGN',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        {
          id: 'rate-ng-vat',
          code: 'NG_VAT_7_5',
          name: 'Nigeria VAT (7.50%)',
          ratePercentage: 7.5,
          treatment: TAX_TREATMENT.EXCLUSIVE,
          isCompound: false,
        },
      ]);

      const result = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'NGN',
          customerCountryCode: 'NG',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [
            {
              description: 'FlowReach AI SaaS Pro Subscription',
              quantity: 1,
              unitPriceDecimal: 1000.0, // 100,000 kobo
            },
          ],
        },
        { persist: true },
      );

      expect(result.subtotalMinorUnits).toBe(BigInt(100000));
      expect(result.taxMinorUnits).toBe(BigInt(7500));
      expect(result.totalMinorUnits).toBe(BigInt(107500));
      expect(result.taxDecimal).toBe(75.0);
      expect(result.totalDecimal).toBe(1075.0);
      expect(result.isTaxInclusive).toBe(false);
      expect(result.snapshotHash).toBeDefined();
    });
  });

  describe('Scenario B: Tax-Inclusive Standard Calculation', () => {
    it('should extract net base and tax from inclusive gross (Gross 107,500 minor @ 7.50% -> Net 100,000, Tax 7,500)', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-ng',
        code: 'NG',
        name: 'Nigeria (Federal)',
        countryCode: 'NG',
        currency: 'NGN',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        {
          id: 'rate-ng-vat',
          code: 'NG_VAT_7_5',
          name: 'Nigeria VAT (7.50%)',
          ratePercentage: 7.5,
          treatment: TAX_TREATMENT.INCLUSIVE,
          isCompound: false,
        },
      ]);

      const result = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'NGN',
          customerCountryCode: 'NG',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: true,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [
            {
              description: 'FlowReach AI SaaS Pro Subscription (Tax Inclusive)',
              quantity: 1,
              unitPriceDecimal: 1075.0, // 107,500 kobo
            },
          ],
        },
        { persist: false },
      );

      expect(result.subtotalMinorUnits).toBe(BigInt(107500));
      expect(result.taxableBaseMinorUnits).toBe(BigInt(100000));
      expect(result.taxMinorUnits).toBe(BigInt(7500));
      expect(result.totalMinorUnits).toBe(BigInt(107500));
      expect(result.isTaxInclusive).toBe(true);
    });
  });

  describe('Scenario C: Tax-Exempt Customer Calculation', () => {
    it('should zero out tax when customer has an approved 100% tax exemption (100,000 minor -> 0 tax)', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-us-ca',
        code: 'US-CA',
        name: 'California (State)',
        countryCode: 'US',
        currency: 'USD',
      });

      exemptionService.getActiveExemption.mockResolvedValue({
        id: 'ex-99',
        organisationId: 'org-123',
        jurisdictionId: 'jur-us-ca',
        exemptionPercentage: 100.0,
        reason: '501(c)(3) Educational Institution Exemption Certificate',
        status: 'APPROVED',
      });

      const result = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'US',
          customerStateOrProvince: 'CA',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [
            {
              description: 'Enterprise AI Agent Execution Plan',
              quantity: 1,
              unitPriceDecimal: 1000.0, // 100,000 cents
            },
          ],
        },
        { persist: false },
      );

      expect(result.subtotalMinorUnits).toBe(BigInt(100000));
      expect(result.taxMinorUnits).toBe(BigInt(0));
      expect(result.totalMinorUnits).toBe(BigInt(100000));
      expect(result.lines[0].isExempt).toBe(true);
    });
  });

  describe('Scenario D: Multiple Independent Non-Compound & Compound Tax Calculations', () => {
    it('should compute independent non-compound multiple taxes (Subtotal 100,000 + Tax A 5% + Tax B 2% -> Tax 7,000)', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-multi',
        code: 'US-MULTI',
        name: 'Multi-Tax Jurisdiction',
        countryCode: 'US',
        currency: 'USD',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        {
          id: 'rate-a',
          code: 'TAX_A_5',
          ratePercentage: 5.0,
          isCompound: false,
          compoundPriority: 1,
        },
        {
          id: 'rate-b',
          code: 'TAX_B_2',
          ratePercentage: 2.0,
          isCompound: false,
          compoundPriority: 2,
        },
      ]);

      const result = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'US',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [
            {
              description: 'Multi-Tax Independent Jurisdiction Supply',
              quantity: 1,
              unitPriceDecimal: 1000.0, // 100,000 cents
            },
          ],
        },
        { persist: false },
      );

      expect(result.subtotalMinorUnits).toBe(BigInt(100000));
      expect(result.taxMinorUnits).toBe(BigInt(7000));
      expect(result.totalMinorUnits).toBe(BigInt(107000));
    });

    it('should evaluate compound tax sequentially (Canada Quebec: Federal GST 5% + QST 9.975% compound)', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-ca-qc',
        code: 'CA-QC',
        name: 'Quebec (Province)',
        countryCode: 'CA',
        currency: 'CAD',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        {
          id: 'rate-gst-5',
          code: 'CA_GST_5',
          ratePercentage: 5.0,
          isCompound: false,
          compoundPriority: 1,
        },
        {
          id: 'rate-qst-9-975',
          code: 'CA_QC_QST_9_975',
          ratePercentage: 9.975,
          isCompound: true,
          compoundPriority: 2,
        },
      ]);

      const result = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'CAD',
          customerCountryCode: 'CA',
          customerStateOrProvince: 'QC',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [
            {
              description: 'FlowReach AI Canadian Enterprise Subscription',
              quantity: 1,
              unitPriceDecimal: 100.0,
            },
          ],
        },
        { persist: false },
      );

      // Base = 10,000; GST 5% = 500; Compound Base = 10,500; QST 9.975% = 1,047 -> Total Tax = 1,547
      expect(result.subtotalMinorUnits).toBe(BigInt(10000));
      expect(result.taxMinorUnits).toBe(BigInt(1547));
      expect(result.totalMinorUnits).toBe(BigInt(11547));
    });
  });

  describe('Discounts Before Tax vs Discounts After Tax', () => {
    it('should apply discount before tax by default and support discountAfterTax when configured', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-ng',
        code: 'NG',
        name: 'Nigeria',
        countryCode: 'NG',
        currency: 'USD',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        { id: 'r-10', code: 'TAX_10', ratePercentage: 10.0, isCompound: false },
      ]);

      // Subtotal 100.00 (10,000), Discount 20.00 (2,000)
      // Before tax: Taxable base = 8,000 -> Tax = 800 -> Total = 8,800
      const beforeTax = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'NG',
          discountAfterTax: false,
          sourceType: TAX_CALCULATION_SOURCE.API_SIMULATION,
          lines: [{ description: 'Item', quantity: 1, unitPriceDecimal: 100, discountMinorUnits: BigInt(2000) }],
        },
        { persist: false },
      );
      expect(beforeTax.taxableBaseMinorUnits).toBe(BigInt(8000));
      expect(beforeTax.taxMinorUnits).toBe(BigInt(800));
      expect(beforeTax.totalMinorUnits).toBe(BigInt(8800));

      // After tax: Taxable base = 10,000 -> Tax = 1,000 -> Total = (10,000 - 2,000) + 1,000 = 9,000
      const afterTax = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'NG',
          discountAfterTax: true,
          sourceType: TAX_CALCULATION_SOURCE.API_SIMULATION,
          lines: [{ description: 'Item', quantity: 1, unitPriceDecimal: 100, discountMinorUnits: BigInt(2000) }],
        },
        { persist: false },
      );
      expect(afterTax.taxableBaseMinorUnits).toBe(BigInt(10000));
      expect(afterTax.taxMinorUnits).toBe(BigInt(1000));
      expect(afterTax.totalMinorUnits).toBe(BigInt(9000));
    });
  });

  describe('Verification Integrity & Idempotency Protection', () => {
    it('should NOT treat an unverified customer-supplied tax ID as verified for reverse charge', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-gb',
        code: 'GB',
        name: 'United Kingdom',
        countryCode: 'GB',
        currency: 'GBP',
      });
      registrationService.getVerifiedRegistration.mockResolvedValue(null);
      rateService.getEffectiveRates.mockResolvedValue([
        { id: 'r-uk-20', code: 'UK_VAT_20', ratePercentage: 20.0, isCompound: false },
      ]);

      await service.calculateTax(
        {
          organisationId: 'org-unverified',
          currency: 'GBP',
          customerCountryCode: 'GB',
          customerTaxId: 'GB123456789', // Unverified raw string
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
          lines: [{ description: 'SaaS', quantity: 1, unitPriceDecimal: 100 }],
        },
        { persist: false },
      );

      expect(ruleService.evaluateTaxRule).toHaveBeenCalledWith(
        expect.objectContaining({
          hasVerifiedTaxId: false,
        }),
      );
    });

    it('should return existing persisted TaxCalculation on duplicate idempotencyKey without creating a second row', async () => {
      prisma.taxCalculation.findFirst.mockResolvedValue({
        id: 'calc-idempotent-1',
        currency: 'USD',
        subtotalMinorUnits: BigInt(10000),
        discountMinorUnits: BigInt(0),
        taxableBaseMinorUnits: BigInt(10000),
        taxMinorUnits: BigInt(750),
        totalMinorUnits: BigInt(10750),
        subtotalDecimal: 100,
        taxDecimal: 7.5,
        totalDecimal: 107.5,
        isTaxInclusive: false,
        jurisdiction: { code: 'NG' },
        calculationSnapshot: { applicableRuleName: 'Nigeria Domestic SaaS VAT Rule' },
        lines: [],
        snapshotHash: 'abc123',
      });

      const res = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'NG',
          idempotencyKey: 'idem-key-999',
          sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
          lines: [{ description: 'SaaS', quantity: 1, unitPriceDecimal: 100 }],
        },
        { persist: true },
      );

      expect(res.calculationId).toBe('calc-idempotent-1');
      expect(prisma.taxCalculation.create).not.toHaveBeenCalled();
    });

    it('should verify SHA-256 cryptographic signature against stored calculation snapshot', async () => {
      jurisdictionService.findApplicableJurisdiction.mockResolvedValue({
        id: 'jur-ng',
        code: 'NG',
        name: 'Nigeria',
        countryCode: 'NG',
        currency: 'NGN',
      });

      rateService.getEffectiveRates.mockResolvedValue([
        {
          id: 'rate-ng-vat',
          code: 'NG_VAT_7_5',
          ratePercentage: 7.5,
          treatment: TAX_TREATMENT.EXCLUSIVE,
        },
      ]);

      let capturedData: any = null;
      prisma.taxCalculation.create.mockImplementation((args: any) => {
        capturedData = { id: 'calc-verify-01', ...args.data };
        return Promise.resolve(capturedData);
      });

      const calcResult = await service.calculateTax(
        {
          organisationId: 'org-123',
          currency: 'USD',
          customerCountryCode: 'NG',
          customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.MANUAL_INVOICE,
          lines: [{ description: 'AI Workflow Engine Seat License', quantity: 1, unitPriceDecimal: 100.0 }],
        },
        { persist: true },
      );

      prisma.taxCalculation.findUnique.mockResolvedValue(capturedData);

      const integrity = await service.verifyCalculationIntegrity(calcResult.calculationId!);
      expect(integrity.isValid).toBe(true);
      expect(integrity.expectedHash).toBe(integrity.actualHash);
      expect(integrity.actualHash).toBe(calcResult.snapshotHash);
    });
  });
});
