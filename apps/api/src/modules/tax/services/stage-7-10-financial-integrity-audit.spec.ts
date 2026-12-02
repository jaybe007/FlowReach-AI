// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7.10: FINAL FINANCIAL INTEGRITY AUDIT SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  parseTaxRatePercentageToScaled,
  calculateExclusiveTaxMinorUnits,
  extractInclusiveNetAndTaxMinorUnits,
  multiplyMinorUnitsByQuantity,
  computeCumulativeProportionalMinorUnits,
  TAX_CUSTOMER_TYPE,
  TAX_CALCULATION_SOURCE,
  TAX_TREATMENT,
  INVOICE_STATUS,
  CREDIT_NOTE_STATUS,
  PAYMENT_ALLOCATION_STATUS,
} from '@flowreach/shared';
import { TaxCalculationService } from './tax-calculation.service';
import { TaxRateService } from './tax-rate.service';
import { TaxReportingService } from './tax-reporting.service';
import { TaxProviderService } from './tax-provider.service';
import { InvoiceService } from '../../customer-billing/services/invoice.service';
import { InvoicePaymentAllocationService } from '../../customer-billing/services/invoice-payment-allocation.service';
import { CreditNoteService } from '../../customer-billing/services/credit-note.service';

describe('Phase 22, Stage 7.10: Final Financial Integrity & Production Readiness Audit', () => {
  // ----------------------------------------------------------------------------
  // SECTION 5: ZERO-FLOAT PRECISION AUDIT
  // ----------------------------------------------------------------------------
  describe('Section 5: Zero-Float Deterministic BigInt Precision Audit', () => {
    it('should parse high-precision tax rates purely via string-BigInt without float drift', () => {
      expect(parseTaxRatePercentageToScaled('7.5')).toBe(BigInt(7_500_000));
      expect(parseTaxRatePercentageToScaled('9.975')).toBe(BigInt(9_975_000));
      expect(parseTaxRatePercentageToScaled('13')).toBe(BigInt(13_000_000));
      expect(parseTaxRatePercentageToScaled('19')).toBe(BigInt(19_000_000));
      expect(parseTaxRatePercentageToScaled('20')).toBe(BigInt(20_000_000));
      expect(parseTaxRatePercentageToScaled('0.125')).toBe(BigInt(125_000));
      expect(parseTaxRatePercentageToScaled('8.8755')).toBe(BigInt(8_875_500));
      expect(parseTaxRatePercentageToScaled('0.000125')).toBe(BigInt(125));
    });

    it('should compute accurate tax on extremely large and tiny monetary amounts without overflow', () => {
      // Huge amount: 999,999,999,999,999 minor units @ 7.5% = 74,999,999,999,999.925 -> rounds half-up to 75,000,000,000,000
      const hugeBase = BigInt('999999999999999');
      const hugeTax = calculateExclusiveTaxMinorUnits(hugeBase, '7.5');
      expect(hugeTax).toBe(BigInt('75000000000000'));

      // Tiny amount: 1 minor unit @ 7.5% -> 0.075 -> rounds half-up to 0
      expect(calculateExclusiveTaxMinorUnits(BigInt(1), '7.5')).toBe(BigInt(0));
      // 7 minor units @ 7.5% -> 0.525 -> rounds half-up to 1
      expect(calculateExclusiveTaxMinorUnits(BigInt(7), '7.5')).toBe(BigInt(1));

      // Fractional quantity multiplication without float drift: 1999 * 3 = 5997; 333 * 1.5 = 500 (499.5 half-up)
      expect(multiplyMinorUnitsByQuantity(BigInt(1999), 3)).toBe(BigInt(5997));
      expect(multiplyMinorUnitsByQuantity(BigInt(333), '1.5')).toBe(BigInt(500));
    });

    it('should extract inclusive net and tax with exact identity (net + tax === gross)', () => {
      const scaled75 = parseTaxRatePercentageToScaled('7.5');
      const { netBaseMinorUnits, taxMinorUnits } = extractInclusiveNetAndTaxMinorUnits(
        BigInt(107500),
        scaled75,
      );
      expect(netBaseMinorUnits).toBe(BigInt(100000));
      expect(taxMinorUnits).toBe(BigInt(7500));
      expect(netBaseMinorUnits + taxMinorUnits).toBe(BigInt(107500));
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 2: TAX-INCLUSIVE, TAX-EXCLUSIVE, MIXED ITEMS & INVOICE RECONCILIATION
  // ----------------------------------------------------------------------------
  describe('Section 2: Tax-Inclusive, Tax-Exclusive & Mixed Per-Item Reconciliation', () => {
    const createCalcService = () => {
      const prisma: any = {
        taxCalculation: {
          create: jest.fn().mockImplementation((args: any) => Promise.resolve({ id: 'calc-710', ...args.data })),
          findFirst: jest.fn().mockResolvedValue(null),
          findUnique: jest.fn(),
        },
      };
      const jurSvc: any = {
        findApplicableJurisdiction: jest.fn().mockResolvedValue({
          id: 'jur-ng',
          code: 'NG',
          name: 'Nigeria',
          countryCode: 'NG',
          currency: 'NGN',
        }),
      };
      const rateSvc: any = {
        getRateById: jest.fn(),
        getEffectiveRates: jest.fn().mockImplementation((_jurId: string, _date: Date, catId?: string) => {
          if (catId === 'ZERO_RATED') {
            return Promise.resolve([{ id: 'r-0', code: 'VAT_0', ratePercentage: '0', isCompound: false }]);
          }
          if (catId === 'REDUCED_5') {
            return Promise.resolve([{ id: 'r-5', code: 'VAT_5', ratePercentage: '5', isCompound: false }]);
          }
          return Promise.resolve([{ id: 'r-75', code: 'NG_VAT_7_5', ratePercentage: '7.5', isCompound: false }]);
        }),
      };
      const ruleSvc: any = { evaluateTaxRule: jest.fn().mockResolvedValue(null) };
      const exemptSvc: any = { getActiveExemption: jest.fn().mockResolvedValue(null) };
      const regSvc: any = { getVerifiedRegistration: jest.fn().mockResolvedValue(null) };
      const auditSvc: any = { recordEvent: jest.fn().mockResolvedValue({ id: 'aud-1' }) };

      return new TaxCalculationService(prisma, jurSvc, rateSvc, ruleSvc, exemptSvc, regSvc, auditSvc);
    };

    it('should reconcile tax-exclusive, tax-inclusive (never double-taxed), mixed items, zero-rated & exempt items', async () => {
      const calcService = createCalcService();

      // 1. Pure Tax-Exclusive: Net 100,000 + VAT 7,500 = Total 107,500
      const excl = await calcService.calculateTax(
        {
          organisationId: 'org-1',
          currency: 'NGN',
          customerCountryCode: 'NG',
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
          lines: [{ description: 'SaaS Plan', quantity: 1, unitPriceDecimal: 1000 }],
        },
        { persist: false },
      );
      expect(excl.taxableBaseMinorUnits).toBe(BigInt(100000));
      expect(excl.taxMinorUnits).toBe(BigInt(7500));
      expect(excl.totalMinorUnits).toBe(BigInt(107500));

      // 2. Pure Tax-Inclusive: Gross 107,500 -> Net 100,000, VAT 7,500, Total 107,500 (NEVER 115,000!)
      const incl = await calcService.calculateTax(
        {
          organisationId: 'org-1',
          currency: 'NGN',
          customerCountryCode: 'NG',
          isTaxInclusive: true,
          sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
          lines: [{ description: 'SaaS Plan Inclusive', quantity: 1, unitPriceDecimal: 1075 }],
        },
        { persist: false },
      );
      expect(incl.taxableBaseMinorUnits).toBe(BigInt(100000));
      expect(incl.taxMinorUnits).toBe(BigInt(7500));
      expect(incl.totalMinorUnits).toBe(BigInt(107500));

      // 3. Mixed Invoice:
      //    Item 1: Exclusive 100,000 @ 7.5% -> tax 7,500, line total 107,500
      //    Item 2: Inclusive 107,500 @ 7.5% -> net 100,000, tax 7,500, line total 107,500
      //    Item 3: Reduced category 50,000 @ 5% excl -> tax 2,500, line total 52,500
      //    Item 4: Zero-rated 20,000 @ 0% -> tax 0, line total 20,000
      //    Item 5: Exempt category 30,000 -> tax 0, line total 30,000
      const mixed = await calcService.calculateTax(
        {
          organisationId: 'org-1',
          currency: 'NGN',
          customerCountryCode: 'NG',
          isTaxInclusive: false,
          sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
          lines: [
            { description: 'Exclusive Standard', quantity: 1, unitPriceDecimal: 1000, isTaxInclusive: false },
            { description: 'Inclusive Standard', quantity: 1, unitPriceDecimal: 1075, isTaxInclusive: true },
            { description: 'Reduced Rate Item', quantity: 1, unitPriceDecimal: 500, taxCategoryId: 'REDUCED_5', isTaxInclusive: false },
            { description: 'Zero Rated Item', quantity: 1, unitPriceDecimal: 200, taxCategoryId: 'ZERO_RATED' },
            { description: 'Exempt Supply', quantity: 1, unitPriceDecimal: 300, taxCategoryId: 'EXEMPT_SUPPLIES' },
          ],
        },
        { persist: false },
      );

      expect(mixed.taxMinorUnits).toBe(BigInt(17500)); // 7500 + 7500 + 2500 + 0 + 0
      expect(mixed.totalMinorUnits).toBe(BigInt(317500)); // 107500 + 107500 + 52500 + 20000 + 30000
      expect(mixed.lines[3].taxRatePercentage).toBe(0);
      expect(mixed.lines[4].isExempt).toBe(true);
    });

    it('should reconcile InvoiceService.createInvoice inclusive totals without adding tax twice and without placeholder TIN', async () => {
      const calcService = createCalcService();
      let createdInvoicePayload: any = null;
      const prisma: any = {
        organisation: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'org-1',
            name: 'Test Org',
            billingProfile: { country: 'NG', currency: 'NGN', legalName: 'Test Org Ltd' },
          }),
        },
        invoiceSequence: {
          upsert: jest.fn().mockResolvedValue({ currentNumber: 1, padding: 6 }),
        },
        saasInvoice: {
          create: jest.fn().mockImplementation((args: any) => {
            createdInvoicePayload = args.data;
            return Promise.resolve({ id: 'inv-1', ...args.data, items: args.data.items.create });
          }),
        },
        billingAuditEvent: {
          create: jest.fn().mockResolvedValue({ id: 'aud-1' }),
        },
      };

      const invoiceSvc = new InvoiceService(prisma, calcService);
      await invoiceSvc.createInvoice(
        {
          currency: 'NGN' as any,
          isTaxInclusive: true,
          items: [{ description: 'Pro Plan Inclusive', quantity: 1, unitPriceDecimal: 1075 }],
        },
        'org-1',
      );

      expect(createdInvoicePayload.isTaxInclusive).toBe(true);
      expect(createdInvoicePayload.taxMinorUnits).toBe(BigInt(7500));
      expect(createdInvoicePayload.totalMinorUnits).toBe(BigInt(107500)); // NEVER 115,000!
      expect(createdInvoicePayload.items.create[0].taxMinorUnits).toBe(BigInt(7500));
      expect(createdInvoicePayload.billingAddress.sellerTaxId).toBeUndefined(); // No fabricated NG-TIN-10029384-001!
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 3: PAYMENT SETTLEMENT, CUMULATIVE ROUNDING & REVERSAL RECONCILIATION
  // ----------------------------------------------------------------------------
  describe('Section 3: Payment Settlement & Cash-Basis Tax Reconciliation', () => {
    it('should distinguish settled vs unsettled receipts (pending/initiated/authorized/failed never recognized as collected)', () => {
      const allocSvc = new InvoicePaymentAllocationService({} as any);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'INITIATED' })).toBe(false);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'PENDING' })).toBe(false);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'AUTHORIZED' })).toBe(false);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'FAILED' })).toBe(false);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'REVERSED' })).toBe(false);
      expect(allocSvc.isConfirmedSettledReceipt({ status: 'REFUNDED' })).toBe(false);
      // Even if status is SUCCESSFUL, explicit settlementStatus: 'PENDING' is NOT settled!
      expect(
        allocSvc.isConfirmedSettledReceipt({ status: 'SUCCESSFUL', metadata: { settlementStatus: 'PENDING' } }),
      ).toBe(false);
      expect(
        allocSvc.isConfirmedSettledReceipt({ status: 'SUCCESSFUL', metadata: { settlementStatus: 'SETTLED' } }),
      ).toBe(true);
    });

    it('should reconcile 3 partial payments to exact invoice tax with ZERO cumulative rounding residual', () => {
      // Invoice total = 10,750, tax = 750; paid in 3 installments: 3,583 + 3,583 + 3,584 = 10,750
      const p1 = computeCumulativeProportionalMinorUnits({
        newCumulativeAppliedMinor: BigInt(3583),
        totalInvoiceMinor: BigInt(10750),
        totalInvoiceTaxMinor: BigInt(750),
        previouslyRecognizedTaxMinor: BigInt(0),
      });
      const p2 = computeCumulativeProportionalMinorUnits({
        newCumulativeAppliedMinor: BigInt(7166),
        totalInvoiceMinor: BigInt(10750),
        totalInvoiceTaxMinor: BigInt(750),
        previouslyRecognizedTaxMinor: p1,
      });
      const p3 = computeCumulativeProportionalMinorUnits({
        newCumulativeAppliedMinor: BigInt(10750),
        totalInvoiceMinor: BigInt(10750),
        totalInvoiceTaxMinor: BigInt(750),
        previouslyRecognizedTaxMinor: p1 + p2,
      });

      expect(p1).toBe(BigInt(250));
      expect(p2).toBe(BigInt(250));
      expect(p3).toBe(BigInt(250));
      expect(p1 + p2 + p3).toBe(BigInt(750)); // EXACT — zero rounding leak!
    });

    it('should record PAYMENT_REVERSED when an allocation is reversed and deduplicate PAYMENT_COLLECTED on retries', async () => {
      const ledgerRows: any[] = [];
      const reportingPrisma: any = {
        taxFilingPeriod: { findFirst: jest.fn().mockResolvedValue(null) },
        taxTransaction: {
          findFirst: jest.fn().mockImplementation((args: any) => {
            const ref = args.where?.notes?.contains;
            return Promise.resolve(
              ledgerRows.find((r) => r.transactionType === args.where.transactionType && r.notes?.includes(ref)) ||
                null,
            );
          }),
          findMany: jest.fn().mockImplementation(() => Promise.resolve([...ledgerRows])),
          create: jest.fn().mockImplementation((args: any) => {
            const row = { id: `tx-${ledgerRows.length + 1}`, ...args.data };
            ledgerRows.push(row);
            return Promise.resolve(row);
          }),
        },
      };
      const reportingSvc = new TaxReportingService(reportingPrisma);

      // Duplicate webhook / retry with same idempotencyRef must NOT create duplicate PAYMENT_COLLECTED
      await reportingSvc.recordTaxTransaction({
        organisationId: 'org-1',
        taxCalculationId: 'calc-1',
        invoiceId: 'inv-1',
        transactionType: 'PAYMENT_COLLECTED',
        currency: 'NGN',
        taxableAmountMinor: BigInt(10000),
        taxAmountMinor: BigInt(750),
        jurisdictionCode: 'NG',
        idempotencyRef: 'alloc-collect:alloc-99',
        notes: 'Settled payment',
      });
      await reportingSvc.recordTaxTransaction({
        organisationId: 'org-1',
        taxCalculationId: 'calc-1',
        invoiceId: 'inv-1',
        transactionType: 'PAYMENT_COLLECTED',
        currency: 'NGN',
        taxableAmountMinor: BigInt(10000),
        taxAmountMinor: BigInt(750),
        jurisdictionCode: 'NG',
        idempotencyRef: 'alloc-collect:alloc-99',
        notes: 'Duplicate webhook retry',
      });

      expect(ledgerRows.filter((r) => r.transactionType === 'PAYMENT_COLLECTED')).toHaveLength(1);
      expect(await reportingSvc.getNetCollectedTaxForInvoice('inv-1')).toBe(BigInt(750));

      // Now reverse allocation via InvoicePaymentAllocationService
      const allocPrisma: any = {
        invoicePaymentAllocation: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'alloc-99',
            organisationId: 'org-1',
            status: PAYMENT_ALLOCATION_STATUS.ALLOCATED,
            allocatedAmountMinorUnits: BigInt(10750),
            invoice: {
              id: 'inv-1',
              invoiceNumber: 'INV-2026-000001',
              organisationId: 'org-1',
              currency: 'NGN',
              status: INVOICE_STATUS.PAID,
              dueDate: new Date(Date.now() + 86400000),
              amountPaidMinorUnits: BigInt(10750),
              balanceDueMinorUnits: BigInt(0),
              totalMinorUnits: BigInt(10750),
              taxMinorUnits: BigInt(750),
              taxCalculationId: 'calc-1',
              billingAddress: { country: 'NG' },
            },
            transaction: { id: 'ptx-1', status: 'SUCCESSFUL' },
          }),
        },
        $transaction: jest.fn().mockImplementation(async (cb: any) =>
          cb({
            invoicePaymentAllocation: { update: jest.fn().mockResolvedValue({ id: 'alloc-99', status: 'REVERSED' }) },
            saasInvoice: { update: jest.fn().mockResolvedValue({ id: 'inv-1', status: 'ISSUED' }) },
            billingAuditEvent: { create: jest.fn().mockResolvedValue({ id: 'aud-rev' }) },
          }),
        ),
      };

      const allocSvc = new InvoicePaymentAllocationService(allocPrisma, reportingSvc);
      await allocSvc.reverseAllocation('alloc-99', 'org-1', 'admin-1', 'Chargeback reversal');

      expect(ledgerRows.filter((r) => r.transactionType === 'PAYMENT_REVERSED')).toHaveLength(1);
      expect(await reportingSvc.getNetCollectedTaxForInvoice('inv-1')).toBe(BigInt(0));
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 4: CREDIT-NOTE MULTIPLE PARTIAL REVERSALS & ZERO RESIDUAL
  // ----------------------------------------------------------------------------
  describe('Section 4: Credit-Note Cumulative Tax Reconciliation & Over-Credit Prevention', () => {
    it('should reconcile 3 partial credit notes to exact invoice tax with ZERO rounding residual and block over-credit', async () => {
      const issuedCreditNotes: any[] = [];
      const prisma: any = {
        invoiceSequence: {
          upsert: jest.fn().mockImplementation(() =>
            Promise.resolve({ currentNumber: issuedCreditNotes.length + 1, padding: 6 }),
          ),
        },
        saasInvoice: {
          findUnique: jest.fn().mockImplementation(() =>
            Promise.resolve({
              id: 'inv-cn-1',
              invoiceNumber: 'INV-2026-000010',
              organisationId: 'org-1',
              status: INVOICE_STATUS.ISSUED,
              currency: 'NGN',
              totalMinorUnits: BigInt(10750),
              taxMinorUnits: BigInt(750),
              taxCalculationId: 'calc-10',
              isTaxInclusive: false,
              billingAddress: { country: 'NG' },
              items: [],
              creditNotes: [...issuedCreditNotes],
              organisation: { billingProfile: { country: 'NG' } },
            }),
          ),
        },
        creditNote: {
          create: jest.fn().mockImplementation((args: any) => {
            const cn = { id: `cn-${issuedCreditNotes.length + 1}`, ...args.data };
            issuedCreditNotes.push(cn);
            return Promise.resolve(cn);
          }),
        },
        billingAuditEvent: {
          create: jest.fn().mockResolvedValue({ id: 'aud-cn' }),
        },
      };

      const cnSvc = new CreditNoteService(prisma);

      const cn1 = await cnSvc.createCreditNote(
        { invoiceId: 'inv-cn-1', reason: 'Partial 1', amountDecimal: 35.83 },
        'org-1',
      );
      const cn2 = await cnSvc.createCreditNote(
        { invoiceId: 'inv-cn-1', reason: 'Partial 2', amountDecimal: 35.83 },
        'org-1',
      );
      const cn3 = await cnSvc.createCreditNote(
        { invoiceId: 'inv-cn-1', reason: 'Final Partial 3', amountDecimal: 35.84 },
        'org-1',
      );

      expect(cn1.taxMinorUnits + cn2.taxMinorUnits + cn3.taxMinorUnits).toBe(BigInt(750)); // ZERO residual!
      expect(cn1.totalMinorUnits + cn2.totalMinorUnits + cn3.totalMinorUnits).toBe(BigInt(10750));
      expect((cn1.metadata as any).sellerTaxId).toBeUndefined(); // No fabricated placeholder!

      // Any further credit must be rejected
      await expect(
        cnSvc.createCreditNote({ invoiceId: 'inv-cn-1', reason: 'Over-credit', amountDecimal: 0.01 }, 'org-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 6: RATE VERSIONING, EXPIRED RATE PROTECTION & OVERLAP REJECTION
  // ----------------------------------------------------------------------------
  describe('Section 6: Tax Rate Effective Dates & Overlap Conflict Protection', () => {
    it('should never reactivate an expired rate when categoryId filter is supplied and should reject overlapping rates', async () => {
      const expiredRate = {
        id: 'r-expired',
        code: 'OLD_RATE',
        jurisdictionId: 'jur-ng',
        categoryId: 'cat-saas',
        ratePercentage: 5.0,
        isActive: true,
        effectiveFrom: new Date('2019-01-01'),
        effectiveTo: new Date('2020-01-01'),
      };
      const activeRate = {
        id: 'r-active',
        code: 'CURRENT_RATE',
        jurisdictionId: 'jur-ng',
        categoryId: 'cat-saas',
        ratePercentage: 7.5,
        isActive: true,
        effectiveFrom: new Date('2020-01-02'),
        effectiveTo: null,
      };
      const futureRate = {
        id: 'r-future',
        code: 'FUTURE_RATE',
        jurisdictionId: 'jur-ng',
        categoryId: 'cat-saas',
        ratePercentage: 10.0,
        isActive: true,
        effectiveFrom: new Date('2030-01-01'),
        effectiveTo: null,
      };

      const prisma: any = {
        taxRate: {
          findUnique: jest.fn().mockResolvedValue(null),
          findMany: jest.fn().mockResolvedValue([expiredRate, activeRate, futureRate]),
          create: jest.fn(),
        },
        taxJurisdiction: {
          findUnique: jest.fn().mockResolvedValue({ id: 'jur-ng', code: 'NG' }),
        },
      };
      const auditSvc: any = { recordEvent: jest.fn() };
      const rateSvc = new TaxRateService(prisma, auditSvc);

      const effectiveNow = await rateSvc.getEffectiveRates('jur-ng', new Date('2026-12-01'), 'cat-saas');
      expect(effectiveNow).toHaveLength(1);
      expect(effectiveNow[0].code).toBe('CURRENT_RATE');

      // Overlapping new active rate must be rejected with ConflictException
      await expect(
        rateSvc.createRate({
          code: 'CONFLICTING_RATE',
          name: 'Conflicting',
          jurisdictionId: 'jur-ng',
          categoryId: 'cat-saas',
          ratePercentage: 8.0,
          effectiveFrom: '2026-01-01',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 10: EXPLICIT EXTERNAL PROVIDER FALLBACK GOVERNANCE
  // ----------------------------------------------------------------------------
  describe('Section 10: External Tax Provider Fallback Governance & Audit Logging', () => {
    const prismaMock: any = { taxProviderConfiguration: {} };

    it('should block unapproved manual fallback under PROVIDER_REQUIRED and APPROVED_MANUAL_CONFIGURATION without approval', async () => {
      const auditSvc: any = { recordEvent: jest.fn().mockResolvedValue({ id: 'aud-p1' }) };
      const providerSvc = new TaxProviderService(prismaMock, auditSvc);

      // 1. Default PROVIDER_REQUIRED fails closed
      await expect(
        providerSvc.executeWithResilience(
          'AVALARA',
          async () => {
            throw new Error('Timeout');
          },
          async () => ({ tax: 750 }),
          { timeoutMs: 50, maxRetries: 0, fallbackPolicy: 'PROVIDER_REQUIRED', jurisdictionCode: 'US-CA' },
        ),
      ).rejects.toThrow(ServiceUnavailableException);
      expect(auditSvc.recordEvent).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'tax.provider_required_failure' }),
      );

      // 2. APPROVED_MANUAL_CONFIGURATION without manualFallbackApproved=true MUST block
      await expect(
        providerSvc.executeWithResilience(
          'AVALARA',
          async () => {
            throw new Error('HTTP 500');
          },
          async () => ({ tax: 750 }),
          {
            timeoutMs: 50,
            maxRetries: 0,
            fallbackPolicy: 'APPROVED_MANUAL_CONFIGURATION',
            manualFallbackApproved: false,
            jurisdictionCode: 'US-CA',
          },
        ),
      ).rejects.toThrow(ServiceUnavailableException);

      // 3. CALCULATION_UNAVAILABLE returns explicit unavailable status without silent fallback
      const unavail = await providerSvc.executeWithResilience(
        'TAXJAR',
        async () => {
          throw new Error('Service down');
        },
        async () => ({ tax: 750 }),
        { timeoutMs: 50, maxRetries: 0, fallbackPolicy: 'CALCULATION_UNAVAILABLE', jurisdictionCode: 'US-NY' },
      );
      expect(unavail.calculationUnavailable).toBe(true);
      expect(unavail.result).toBeNull();
      expect(unavail.fallbackTriggered).toBe(false);
    });
  });

  // ----------------------------------------------------------------------------
  // SECTION 11: MULTI-CURRENCY ISOLATION & FILING-PERIOD LOCKING
  // ----------------------------------------------------------------------------
  describe('Section 11: Multi-Currency Reporting Isolation & Filing-Period Locking', () => {
    it('should NEVER combine USD and NGN tax totals in the same jurisdiction summary', async () => {
      const prisma: any = {
        taxTransaction: {
          findMany: jest.fn().mockResolvedValue([
            { jurisdictionCode: 'NG', currency: 'NGN', transactionType: 'INVOICED_TAX', taxAmountMinor: BigInt(7500) },
            { jurisdictionCode: 'NG', currency: 'USD', transactionType: 'INVOICED_TAX', taxAmountMinor: BigInt(1000) },
            { jurisdictionCode: 'NG', currency: 'NGN', transactionType: 'PAYMENT_COLLECTED', taxAmountMinor: BigInt(7500) },
          ]),
        },
      };
      const reportingSvc = new TaxReportingService(prisma);
      const summary = await reportingSvc.getGlobalTaxSummary();

      expect(summary.currencyIsolationEnforced).toBe(true);
      expect(summary.jurisdictions).toHaveLength(2);
      const ngn = summary.jurisdictions.find((j) => j.currency === 'NGN');
      const usd = summary.jurisdictions.find((j) => j.currency === 'USD');
      expect(ngn?.invoicedMinorUnits).toBe('7500');
      expect(ngn?.collectedMinorUnits).toBe('7500');
      expect(usd?.invoicedMinorUnits).toBe('1000');
      expect(usd?.collectedMinorUnits).toBe('0');
      expect(usd?.outstandingMinorUnits).toBe('1000');
    });

    it('should reject writes into a LOCKED or FILED tax filing period with ForbiddenException', async () => {
      const prisma: any = {
        taxFilingPeriod: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'fp-1',
            countryCode: 'NG',
            periodKey: '2026-M11',
            status: 'LOCKED',
          }),
        },
        taxTransaction: { create: jest.fn() },
      };
      const reportingSvc = new TaxReportingService(prisma);

      await expect(
        reportingSvc.recordTaxTransaction({
          organisationId: 'org-1',
          taxCalculationId: 'calc-1',
          transactionType: 'INVOICED_TAX',
          currency: 'NGN',
          taxableAmountMinor: BigInt(10000),
          taxAmountMinor: BigInt(750),
          jurisdictionCode: 'NG',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.taxTransaction.create).not.toHaveBeenCalled();
    });
  });
});
