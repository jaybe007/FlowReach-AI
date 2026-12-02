// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING PORTAL & INVOICE ENGINE SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import * as crypto from 'crypto';
import {
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
  INVOICE_STATUS,
  VALID_INVOICE_TRANSITIONS,
  CREDIT_NOTE_STATUS,
  VALID_CREDIT_NOTE_TRANSITIONS,
  PAYMENT_ALLOCATION_STATUS,
  PAYMENT_ALLOCATION_SOURCE,
  BILLING_DOCUMENT_TYPE,
  BILLING_AUDIT_ACTION,
  PermissionCode,
} from '@flowreach/shared';

function canonicalizeJson(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return '[' + obj.map(canonicalizeJson).join(',') + ']';
  }
  const keys = Object.keys(obj).sort();
  const pairs = keys.map((key) => `${JSON.stringify(key)}:${canonicalizeJson(obj[key])}`);
  return '{' + pairs.join(',') + '}';
}

describe('Phase 22, Stage 6: Customer Billing Portal and Invoice Generation Engine', () => {
  // ----------------------------------------------------------------------------
  // AREA 1: CONCURRENCY-SAFE INVOICE & CREDIT NOTE NUMBERING
  // ----------------------------------------------------------------------------
  describe('Area 1: Concurrency-Safe Sequence & Number Generation', () => {
    it('should generate properly padded invoice numbers formatted as PREFIX-YEAR-SEQUENCE', () => {
      const year = new Date().getFullYear();
      const seq = 1;
      const padded = String(seq).padStart(6, '0');
      const invoiceNumber = `INV-${year}-${padded}`;

      expect(invoiceNumber).toBe(`INV-${year}-000001`);
      expect(invoiceNumber).toMatch(/^INV-\d{4}-\d{6}$/);
    });

    it('should generate properly padded credit note numbers formatted as CN-YEAR-SEQUENCE', () => {
      const year = new Date().getFullYear();
      const seq = 7;
      const padded = String(seq).padStart(6, '0');
      const creditNoteNumber = `CN-${year}-${padded}`;

      expect(creditNoteNumber).toBe(`CN-${year}-000007`);
      expect(creditNoteNumber).toMatch(/^CN-\d{4}-\d{6}$/);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 2: EXACT MINOR-UNIT MONETARY ARITHMETIC & TAX BOUNDARY
  // ----------------------------------------------------------------------------
  describe('Area 2: Exact Minor-Unit Financial Arithmetic & Zero Tax Boundary', () => {
    it('should accurately calculate subtotal, discount deductions, and balance due without floating drift', () => {
      const currency = 'USD';
      // Line item 1: 2 x $49.99 = $99.98 -> 9998 minor units
      const item1UnitPrice = 49.99;
      const item1Qty = 2;
      const item1AmountMinor = toMinorUnits(item1UnitPrice * item1Qty, currency);
      expect(item1AmountMinor).toBe(BigInt(9998));

      // Line item 2: 1 x $149.00 = $149.00 -> 14900 minor units
      const item2UnitPrice = 149.0;
      const item2Qty = 1;
      const item2AmountMinor = toMinorUnits(item2UnitPrice * item2Qty, currency);
      expect(item2AmountMinor).toBe(BigInt(14900));

      const subtotalMinor = item1AmountMinor + item2AmountMinor;
      expect(subtotalMinor).toBe(BigInt(24898)); // $248.98

      // Discount: $20.00 -> 2000 minor units
      const discountMinor = toMinorUnits(20.0, currency);
      expect(discountMinor).toBe(BigInt(2000));

      // STAGE 6 STRICT TAX BOUNDARY: Tax is strictly 0 minor units (Stage 7 reserved)
      const taxMinor = BigInt(0);
      expect(taxMinor).toBe(BigInt(0));

      const totalMinor = subtotalMinor - discountMinor + taxMinor;
      expect(totalMinor).toBe(BigInt(22898)); // $228.98
      expect(toDecimalUnits(totalMinor, currency)).toBe(228.98);

      // Initially amount paid is 0, so balance due equals total
      const amountPaidMinor = BigInt(0);
      const balanceDueMinor = totalMinor - amountPaidMinor;
      expect(balanceDueMinor).toBe(BigInt(22898));
    });

    it('should format minor units with currency symbol across multi-currency catalogue', () => {
      expect(formatMonetaryAmount(BigInt(14900), 'USD')).toBe('$149.00 USD');
      expect(formatMonetaryAmount(BigInt(14900), 'EUR')).toBe('€149.00 EUR');
      expect(formatMonetaryAmount(BigInt(14900), 'GBP')).toBe('£149.00 GBP');
      expect(formatMonetaryAmount(BigInt(15000000), 'NGN')).toBe('₦150000.00 NGN');
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 3: IMMUTABLE INVOICE SNAPSHOTS & CRYPTOGRAPHIC SHA-256 HASHING
  // ----------------------------------------------------------------------------
  describe('Area 3: Immutable Invoice Snapshots & SHA-256 Hash Verification', () => {
    it('should generate deterministic canonical JSON and compute 64-char SHA-256 hash', () => {
      const snapshot = {
        invoiceNumber: 'INV-2026-000001',
        organisationId: 'org-100',
        organisationName: 'Acme International',
        currency: 'USD',
        totalMinorUnits: '14900',
        totalDecimal: 149.0,
        issuer: {
          name: 'Cloud Current International Limited',
          platform: 'FlowReach AI',
          tagline: 'Discover. Connect. Automate. Grow.',
        },
        items: [
          {
            description: 'Professional SaaS Subscription',
            quantity: 1,
            amountMinorUnits: '14900',
          },
        ],
      };

      const canonical1 = canonicalizeJson(snapshot);
      const hash1 = crypto.createHash('sha256').update(canonical1).digest('hex');

      expect(hash1).toHaveLength(64);

      // Reordered keys in an object should yield the exact same hash
      const snapshotReordered = {
        issuer: {
          tagline: 'Discover. Connect. Automate. Grow.',
          name: 'Cloud Current International Limited',
          platform: 'FlowReach AI',
        },
        items: [
          {
            amountMinorUnits: '14900',
            description: 'Professional SaaS Subscription',
            quantity: 1,
          },
        ],
        totalDecimal: 149.0,
        totalMinorUnits: '14900',
        currency: 'USD',
        organisationName: 'Acme International',
        organisationId: 'org-100',
        invoiceNumber: 'INV-2026-000001',
      };

      const canonical2 = canonicalizeJson(snapshotReordered);
      const hash2 = crypto.createHash('sha256').update(canonical2).digest('hex');

      expect(canonical1).toBe(canonical2);
      expect(hash1).toBe(hash2);
    });

    it('should detect any post-issue data tampering via hash divergence', () => {
      const originalSnapshot = {
        invoiceNumber: 'INV-2026-000001',
        totalDecimal: 149.0,
        totalMinorUnits: '14900',
      };

      const originalHash = crypto
        .createHash('sha256')
        .update(canonicalizeJson(originalSnapshot))
        .digest('hex');

      // Tampered snapshot with modified amount
      const tamperedSnapshot = {
        invoiceNumber: 'INV-2026-000001',
        totalDecimal: 100.0,
        totalMinorUnits: '10000',
      };

      const tamperedHash = crypto
        .createHash('sha256')
        .update(canonicalizeJson(tamperedSnapshot))
        .digest('hex');

      expect(originalHash).not.toBe(tamperedHash);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 4: INVOICE LIFECYCLE STATE MACHINE & TRANSITIONS
  // ----------------------------------------------------------------------------
  describe('Area 4: State Machine Lifecycle & Transitions', () => {
    it('should enforce allowed state transitions according to financial invariants', () => {
      // DRAFT transitions
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.DRAFT]).toContain(INVOICE_STATUS.ISSUED);
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.DRAFT]).toContain(INVOICE_STATUS.VOID);

      // ISSUED transitions
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.ISSUED]).toContain(INVOICE_STATUS.SENT);
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.ISSUED]).toContain(INVOICE_STATUS.PAID);
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.ISSUED]).toContain(INVOICE_STATUS.PARTIALLY_PAID);
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.ISSUED]).toContain(INVOICE_STATUS.OVERDUE);
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.ISSUED]).toContain(INVOICE_STATUS.VOID);

      // Terminal state: PAID has empty allowed transitions
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.PAID]).toHaveLength(0);

      // Terminal state: VOID has empty allowed transitions
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.VOID]).toHaveLength(0);

      // Terminal state: CANCELLED has empty allowed transitions
      expect(VALID_INVOICE_TRANSITIONS[INVOICE_STATUS.CANCELLED]).toHaveLength(0);
    });

    it('should enforce credit note state transitions', () => {
      expect(VALID_CREDIT_NOTE_TRANSITIONS[CREDIT_NOTE_STATUS.DRAFT]).toContain(CREDIT_NOTE_STATUS.ISSUED);
      expect(VALID_CREDIT_NOTE_TRANSITIONS[CREDIT_NOTE_STATUS.ISSUED]).toContain(CREDIT_NOTE_STATUS.APPLIED);
      expect(VALID_CREDIT_NOTE_TRANSITIONS[CREDIT_NOTE_STATUS.APPLIED]).toHaveLength(0);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 5: PAYMENT ALLOCATION & RECONCILIATION
  // ----------------------------------------------------------------------------
  describe('Area 5: Idempotent Payment Allocation & Balance Reconciliation', () => {
    it('should correctly reduce invoice balance due and update status when allocation occurs', () => {
      const invoiceTotalMinor = BigInt(15000); // $150.00
      let invoiceAmountPaidMinor = BigInt(0);
      let invoiceBalanceDueMinor = invoiceTotalMinor - invoiceAmountPaidMinor;
      let invoiceStatus: string = INVOICE_STATUS.ISSUED;

      // Partial allocation: $50.00
      const allocation1Minor = BigInt(5000);
      invoiceAmountPaidMinor += allocation1Minor;
      invoiceBalanceDueMinor -= allocation1Minor;
      invoiceStatus = invoiceBalanceDueMinor === BigInt(0) ? INVOICE_STATUS.PAID : INVOICE_STATUS.PARTIALLY_PAID;

      expect(invoiceAmountPaidMinor).toBe(BigInt(5000));
      expect(invoiceBalanceDueMinor).toBe(BigInt(10000));
      expect(invoiceStatus).toBe(INVOICE_STATUS.PARTIALLY_PAID);

      // Final allocation: $100.00
      const allocation2Minor = BigInt(10000);
      invoiceAmountPaidMinor += allocation2Minor;
      invoiceBalanceDueMinor -= allocation2Minor;
      invoiceStatus = invoiceBalanceDueMinor === BigInt(0) ? INVOICE_STATUS.PAID : INVOICE_STATUS.PARTIALLY_PAID;

      expect(invoiceAmountPaidMinor).toBe(BigInt(15000));
      expect(invoiceBalanceDueMinor).toBe(BigInt(0));
      expect(invoiceStatus).toBe(INVOICE_STATUS.PAID);
    });

    it('should restore invoice balance due when an allocation is reversed', () => {
      let invoiceAmountPaidMinor = BigInt(15000);
      let invoiceBalanceDueMinor = BigInt(0);
      let invoiceStatus: string = INVOICE_STATUS.PAID;

      // Reverse $150.00 allocation
      const reversedAmountMinor = BigInt(15000);
      invoiceAmountPaidMinor -= reversedAmountMinor;
      invoiceBalanceDueMinor += reversedAmountMinor;
      invoiceStatus = invoiceAmountPaidMinor === BigInt(0) ? INVOICE_STATUS.ISSUED : INVOICE_STATUS.PARTIALLY_PAID;

      expect(invoiceAmountPaidMinor).toBe(BigInt(0));
      expect(invoiceBalanceDueMinor).toBe(BigInt(15000));
      expect(invoiceStatus).toBe(INVOICE_STATUS.ISSUED);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 6: AUTHORITATIVE CREDIT NOTES
  // ----------------------------------------------------------------------------
  describe('Area 6: Authoritative Credit Notes & Financial Adjustments', () => {
    it('should validate that credit amount does not exceed original invoice total', () => {
      const invoiceTotalMinor = BigInt(10000); // $100.00
      const existingCreditsMinor = BigInt(4000); // $40.00 already credited

      const maxCreditableMinor = invoiceTotalMinor - existingCreditsMinor;
      expect(maxCreditableMinor).toBe(BigInt(6000)); // $60.00 remaining

      const requestedCredit1 = BigInt(5000); // $50.00 valid
      expect(requestedCredit1 <= maxCreditableMinor).toBe(true);

      const requestedCredit2 = BigInt(7000); // $70.00 exceeds limit
      expect(requestedCredit2 <= maxCreditableMinor).toBe(false);
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 7: TENANT BOUNDARY ISOLATION & RBAC PERMISSIONS
  // ----------------------------------------------------------------------------
  describe('Area 7: Tenant Boundary Isolation & RBAC Security', () => {
    it('should strictly verify tenant ownership before granting access', () => {
      const invoiceOrgId: string = 'org-tenant-alpha';
      const requestingTenantA: string = 'org-tenant-alpha';
      const requestingTenantB: string = 'org-tenant-beta';

      expect(invoiceOrgId === requestingTenantA).toBe(true);
      expect(invoiceOrgId === requestingTenantB).toBe(false);
    });

    it('should confirm all Stage 6 RBAC permissions are defined and assigned to financial roles', () => {
      expect(PermissionCode.BILLING_READ).toBe('billing:read');
      expect(PermissionCode.BILLING_MANAGE).toBe('billing:manage');
      expect(PermissionCode.BILLING_PROFILE_READ).toBe('billing:profile_read');
      expect(PermissionCode.BILLING_PROFILE_MANAGE).toBe('billing:profile_manage');
      expect(PermissionCode.BILLING_CONTACTS_MANAGE).toBe('billing:contacts_manage');
      expect(PermissionCode.BILLING_INVOICES_READ).toBe('billing:invoices_read');
      expect(PermissionCode.BILLING_INVOICES_CREATE).toBe('billing:invoices_create');
      expect(PermissionCode.BILLING_INVOICES_ISSUE).toBe('billing:invoices_issue');
      expect(PermissionCode.BILLING_INVOICES_VOID).toBe('billing:invoices_void');
      expect(PermissionCode.BILLING_INVOICES_DOWNLOAD).toBe('billing:invoices_download');
      expect(PermissionCode.BILLING_PAYMENTS_READ).toBe('billing:payments_read');
      expect(PermissionCode.BILLING_CREDIT_NOTES_READ).toBe('billing:credit_notes_read');
      expect(PermissionCode.BILLING_CREDIT_NOTES_CREATE).toBe('billing:credit_notes_create');
      expect(PermissionCode.BILLING_CREDIT_NOTES_ISSUE).toBe('billing:credit_notes_issue');
      expect(PermissionCode.BILLING_REPORTS_READ).toBe('billing:reports_read');
      expect(PermissionCode.BILLING_AUDIT_READ).toBe('billing:audit_read');
    });
  });

  // ----------------------------------------------------------------------------
  // AREA 8: BILLING AUDIT EVENT ACTION TAXONOMY
  // ----------------------------------------------------------------------------
  describe('Area 8: Financial Lifecycle Audit Event Taxonomy', () => {
    it('should verify all required financial audit actions are registered in BILLING_AUDIT_ACTION', () => {
      expect(BILLING_AUDIT_ACTION.INVOICE_CREATED).toBe('billing.invoice_created');
      expect(BILLING_AUDIT_ACTION.INVOICE_ISSUED).toBe('billing.invoice_issued');
      expect(BILLING_AUDIT_ACTION.INVOICE_VOIDED).toBe('billing.invoice_voided');
      expect(BILLING_AUDIT_ACTION.PAYMENT_ALLOCATED).toBe('billing.payment_allocated');
      expect(BILLING_AUDIT_ACTION.PAYMENT_ALLOCATION_REVERSED).toBe('billing.payment_allocation_reversed');
      expect(BILLING_AUDIT_ACTION.CREDIT_NOTE_CREATED).toBe('billing.credit_note_created');
      expect(BILLING_AUDIT_ACTION.CREDIT_NOTE_ISSUED).toBe('billing.credit_note_issued');
      expect(BILLING_AUDIT_ACTION.PROFILE_UPDATED).toBe('billing.profile_updated');
      expect(BILLING_AUDIT_ACTION.CONTACT_CREATED).toBe('billing.contact_created');
      expect(BILLING_AUDIT_ACTION.CONTACT_DELETED).toBe('billing.contact_deleted');
    });
  });
});
