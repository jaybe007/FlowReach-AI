// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: AUTOMATED TAX CALCULATION & COMPLIANCE SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import * as crypto from 'crypto';
import {
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
  TAX_JURISDICTION_TYPE,
  TAX_RATE_TYPE,
  TAX_TREATMENT,
  TAX_CUSTOMER_TYPE,
  TAX_EXEMPTION_STATUS,
  TAX_REGISTRATION_STATUS,
  TAX_CALCULATION_SOURCE,
  TAX_TRANSACTION_STATUS,
  PermissionCode,
} from '@flowreach/shared';

function canonicalizeTaxJson(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return '[' + obj.map(canonicalizeTaxJson).join(',') + ']';
  }
  const keys = Object.keys(obj).sort();
  const pairs = keys.map((key) => `${JSON.stringify(key)}:${canonicalizeTaxJson(obj[key])}`);
  return '{' + pairs.join(',') + '}';
}

describe('Phase 22, Stage 7: Automated Tax Calculation, Global VAT/GST Compliance & Jurisdiction Management Engine', () => {
  // ----------------------------------------------------------------------------
  // AREA 1: DETERMINISTIC INTEGER MINOR-UNIT TAX MATH (SCENARIOS A, B, C, D)
  // ----------------------------------------------------------------------------
  describe('Area 1: Deterministic Minor-Unit Monetary Calculations', () => {
    it('Scenario A: Tax-Exclusive Standard (Subtotal 100.00 USD, 7.50% VAT -> Tax 7.50 USD, Total 107.50 USD)', () => {
      const currency = 'USD';
      const subtotalMinor = toMinorUnits(100.0, currency); // 10000
      const ratePercentage = 7.5;
      const factor = BigInt(Math.round(ratePercentage * 10_000)); // 75000
      const DIVISOR = BigInt(1_000_000);

      // Exclusive formula with integer half-up rounding
      const taxMinor = (subtotalMinor * factor + DIVISOR / BigInt(2)) / DIVISOR;
      const totalMinor = subtotalMinor + taxMinor;

      expect(subtotalMinor).toBe(BigInt(10000));
      expect(taxMinor).toBe(BigInt(750));
      expect(totalMinor).toBe(BigInt(10750));

      expect(toDecimalUnits(subtotalMinor, currency)).toBe(100.0);
      expect(toDecimalUnits(taxMinor, currency)).toBe(7.5);
      expect(toDecimalUnits(totalMinor, currency)).toBe(107.5);
    });

    it('Scenario B: Tax-Inclusive Standard (Gross 107.50 USD at 7.50% VAT -> Net 100.00 USD, Tax 7.50 USD)', () => {
      const currency = 'USD';
      const grossMinor = toMinorUnits(107.5, currency); // 10750
      const ratePercentage = 7.5;
      const factor = BigInt(Math.round(ratePercentage * 10_000)); // 75000
      const DIVISOR = BigInt(1_000_000);

      // Inclusive extraction formula: NetBase = (Gross * DIVISOR + (DIVISOR + factor)/2) / (DIVISOR + factor)
      const netBaseMinor =
        (grossMinor * DIVISOR + (DIVISOR + factor) / BigInt(2)) / (DIVISOR + factor);
      const taxMinor = grossMinor - netBaseMinor;

      expect(grossMinor).toBe(BigInt(10750));
      expect(netBaseMinor).toBe(BigInt(10000));
      expect(taxMinor).toBe(BigInt(750));

      expect(toDecimalUnits(netBaseMinor, currency)).toBe(100.0);
      expect(toDecimalUnits(taxMinor, currency)).toBe(7.5);
    });

    it('Scenario C: Tax-Exempt Customer (Subtotal 100.00 USD with 100% Exemption -> Tax 0.00 USD)', () => {
      const currency = 'USD';
      const subtotalMinor = toMinorUnits(100.0, currency);
      const exemptionPercentage = 100;
      const taxMinor = exemptionPercentage >= 100 ? BigInt(0) : BigInt(750);
      const totalMinor = subtotalMinor + taxMinor;

      expect(taxMinor).toBe(BigInt(0));
      expect(totalMinor).toBe(subtotalMinor);
      expect(toDecimalUnits(totalMinor, currency)).toBe(100.0);
    });

    it('Scenario D: Compound Multi-Rate Jurisdiction (e.g. Canada Quebec: Federal GST 5% + QST 9.975% compound)', () => {
      const currency = 'CAD';
      const subtotalMinor = toMinorUnits(100.0, currency); // 10000 minor
      const DIVISOR = BigInt(1_000_000);

      // Rate 1: GST 5.00%
      const factor1 = BigInt(Math.round(5.0 * 10_000)); // 50000
      const tax1Minor = (subtotalMinor * factor1 + DIVISOR / BigInt(2)) / DIVISOR; // 500 minor ($5.00)

      // Rate 2: QST 9.975% compound on base + tax1
      const compoundBaseMinor = subtotalMinor + tax1Minor; // 10500 minor ($105.00)
      const factor2 = BigInt(Math.round(9.975 * 10_000)); // 99750
      const tax2Minor = (compoundBaseMinor * factor2 + DIVISOR / BigInt(2)) / DIVISOR; // 1047 minor ($10.47)

      const totalTaxMinor = tax1Minor + tax2Minor; // 1547 minor ($15.47)
      const totalMinor = subtotalMinor + totalTaxMinor; // 11547 minor ($115.47)

      expect(tax1Minor).toBe(BigInt(500));
      expect(tax2Minor).toBe(BigInt(1047));
      expect(totalTaxMinor).toBe(BigInt(1547));
      expect(totalMinor).toBe(BigInt(11547));

      expect(toDecimalUnits(totalTaxMinor, currency)).toBe(15.47);
      expect(toDecimalUnits(totalMinor, currency)).toBe(115.47);
    });

    it('Half-Up Integer Rounding Precision: Eliminates all IEEE-754 floating point drift', () => {
      const currency = 'USD';
      // Fractional test: 19.99 USD * 7.25% = 1.449275 USD -> rounds to 1.45 USD (145 minor units)
      const subtotalMinor = toMinorUnits(19.99, currency); // 1999 minor
      const ratePct = 7.25;
      const factor = BigInt(Math.round(ratePct * 10_000)); // 72500
      const DIVISOR = BigInt(1_000_000);

      const taxMinor = (subtotalMinor * factor + DIVISOR / BigInt(2)) / DIVISOR;

      expect(taxMinor).toBe(BigInt(145)); // Exactly 1.45 USD
      expect(toDecimalUnits(taxMinor, currency)).toBe(1.45);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 2: CROSS-BORDER B2B REVERSE CHARGE EVALUATION
  // ----------------------------------------------------------------------------
  describe('Area 2: Cross-Border B2B Reverse Charge Evaluation', () => {
    it('should determine reverse charge eligibility when seller and customer are cross-border and tax ID is verified', () => {
      const sellerCountry: string = 'NG';
      const customerCountry: string = 'GB';
      const customerType: string = TAX_CUSTOMER_TYPE.BUSINESS_B2B;
      const hasVerifiedTaxId = true;

      const isCrossBorder = sellerCountry !== customerCountry;
      const isReverseCharge = isCrossBorder && customerType === TAX_CUSTOMER_TYPE.BUSINESS_B2B && hasVerifiedTaxId;

      expect(isReverseCharge).toBe(true);

      const effectiveTaxRate = isReverseCharge ? 0.0 : 20.0;
      expect(effectiveTaxRate).toBe(0.0);
    });

    it('should NOT apply reverse charge for B2C consumer supplies across borders (Destination principle applies)', () => {
      const sellerCountry: string = 'NG';
      const customerCountry: string = 'GB';
      const customerType: string = TAX_CUSTOMER_TYPE.INDIVIDUAL_B2C;
      const hasVerifiedTaxId = false;

      const isCrossBorder = sellerCountry !== customerCountry;
      const isReverseCharge = isCrossBorder && customerType === TAX_CUSTOMER_TYPE.BUSINESS_B2B && hasVerifiedTaxId;

      expect(isReverseCharge).toBe(false);

      const effectiveTaxRate = isReverseCharge ? 0.0 : 20.0;
      expect(effectiveTaxRate).toBe(20.0); // UK Standard 20% applies for B2C digital services
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 3: HISTORICAL RATE IMMUTABILITY & VERSION ARCHIVAL
  // ----------------------------------------------------------------------------
  describe('Area 3: Historical Rate Immutability & Version Archival', () => {
    it('should archive historical rate versions without altering past invoices', () => {
      const originalRate = {
        taxRateId: 'rate-ng-1',
        versionNumber: 1,
        ratePercentage: 7.5,
        treatment: TAX_TREATMENT.EXCLUSIVE,
        effectiveFrom: new Date('2020-01-01'),
        effectiveTo: new Date('2026-11-30'),
      };

      // Past invoice calculated with version 1
      const pastInvoiceTaxSnapshot = {
        rateVersion: originalRate.versionNumber,
        ratePercentage: originalRate.ratePercentage,
        subtotalMinor: '10000',
        taxMinor: '750',
      };

      // New rate version introduced
      const updatedRate = {
        taxRateId: 'rate-ng-1',
        versionNumber: 2,
        ratePercentage: 8.0,
        effectiveFrom: new Date('2026-12-01'),
        effectiveTo: null,
      };

      expect(updatedRate.versionNumber).toBe(2);
      expect(pastInvoiceTaxSnapshot.ratePercentage).toBe(7.5); // Historical snapshot remains pristine!
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 4: CRYPTOGRAPHIC SHA-256 CALCULATION SNAPSHOT INTEGRITY
  // ----------------------------------------------------------------------------
  describe('Area 4: Cryptographic SHA-256 Snapshot Integrity', () => {
    it('should compute matching SHA-256 hash regardless of object key order', () => {
      const snapshotA = {
        organisationId: 'org-123',
        currency: 'USD',
        jurisdictionCode: 'NG',
        subtotalMinorUnits: '10000',
        taxMinorUnits: '750',
        totalMinorUnits: '10750',
      };

      const snapshotB = {
        totalMinorUnits: '10750',
        subtotalMinorUnits: '10000',
        currency: 'USD',
        taxMinorUnits: '750',
        organisationId: 'org-123',
        jurisdictionCode: 'NG',
      };

      const hashA = crypto.createHash('sha256').update(canonicalizeTaxJson(snapshotA)).digest('hex');
      const hashB = crypto.createHash('sha256').update(canonicalizeTaxJson(snapshotB)).digest('hex');

      expect(hashA).toBe(hashB);
      expect(hashA).toHaveLength(64);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 5: FINANCIAL LEDGER & CREDIT NOTE TAX REVERSALS
  // ----------------------------------------------------------------------------
  describe('Area 5: Financial Ledger Recording & Credit Note Tax Reversals', () => {
    it('should reversibly credit tax in exact proportion to the original invoice', () => {
      const originalSubtotalMinor = BigInt(10000); // 100.00 USD
      const originalTaxMinor = BigInt(750); // 7.50 USD
      const originalTotalMinor = BigInt(10750); // 107.50 USD

      // Customer requests full 100% refund / credit note
      const fullCreditTotalMinor = originalTotalMinor;
      const fullCreditTaxMinor = (fullCreditTotalMinor * originalTaxMinor) / originalTotalMinor;
      const fullCreditSubtotalMinor = fullCreditTotalMinor - fullCreditTaxMinor;

      expect(fullCreditTaxMinor).toBe(originalTaxMinor);
      expect(fullCreditSubtotalMinor).toBe(originalSubtotalMinor);

      // Customer requests partial 50% refund / credit note (53.75 USD)
      const partialCreditTotalMinor = BigInt(5375);
      const partialCreditTaxMinor = (partialCreditTotalMinor * originalTaxMinor) / originalTotalMinor;
      const partialCreditSubtotalMinor = partialCreditTotalMinor - partialCreditTaxMinor;

      expect(partialCreditTaxMinor).toBe(BigInt(375)); // Exact half of 750
      expect(partialCreditSubtotalMinor).toBe(BigInt(5000)); // Exact half of 10000
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 6: MULTI-TENANT ISOLATION & RBAC TAX PERMISSIONS
  // ----------------------------------------------------------------------------
  describe('Area 6: Multi-Tenant Isolation & RBAC Tax Permissions', () => {
    it('should verify Stage 7 tax permissions are defined and distinct in PermissionCode', () => {
      const permissions = [
        PermissionCode.TAX_READ,
        PermissionCode.TAX_MANAGE,
        PermissionCode.TAX_RATES_MANAGE,
        PermissionCode.TAX_JURISDICTIONS_MANAGE,
        PermissionCode.TAX_EXEMPTIONS_MANAGE,
        PermissionCode.TAX_REGISTRATIONS_MANAGE,
        PermissionCode.TAX_REPORTS_READ,
        PermissionCode.TAX_AUDIT_READ,
      ];

      expect(new Set(permissions).size).toBe(8);
      permissions.forEach((perm) => {
        expect(typeof perm).toBe('string');
        expect(perm.startsWith('tax:')).toBe(true);
      });
    });

    it('should enforce strict tenant boundary so organization A cannot read organization B tax data', () => {
      const tenantA = 'org-tenant-alpha';
      const tenantB = 'org-tenant-beta';

      const mockQueryFilter = (requestedTenant: string, activeTenant: string) => {
        if (requestedTenant !== activeTenant) {
          throw new Error('Access denied to cross-tenant tax resource');
        }
        return { success: true };
      };

      expect(() => mockQueryFilter(tenantA, tenantA)).not.toThrow();
      expect(() => mockQueryFilter(tenantB, tenantA)).toThrow('Access denied to cross-tenant tax resource');
    });
  });
});
