# FLOWREACH AI — PHASE 22, STAGE 7
# REPOSITORY DISCOVERY & TAX COMPLIANCE ARCHITECTURE BLUEPRINT

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 22 — Enterprise SaaS Commercialization, Subscription Billing, Enterprise Licensing, Customer Management & Revenue Intelligence Engine  
**Stage:** 7 of 16 — Automated Tax Calculation, Global VAT/GST Compliance & Jurisdiction Management Engine  
**Document Code:** CC-FR-P22-S7-DISCOVERY  
**Classification:** Enterprise Financial Infrastructure  
**Date:** 30 November 2026  
**Auditor:** Principal Enterprise Software Architect & Financial Systems Team  

---

## 1. EXECUTIVE OVERVIEW

In compliance with Section 2 of the Phase 22, Stage 7 Directive, a comprehensive repository inspection and architectural discovery was executed across the FlowReach AI monorepo prior to any implementation activities.

Stage 6 established the Customer Billing Portal and Invoice Generation Engine with 100% test passing rates (103/103 tests) and strict preservation of monetary precision using exact integer minor units (`BigInt`). Stage 6 observed a strict Tax Scope Boundary (zero tax calculated, customer tax IDs preserved in metadata), preparing the exact calculation pathways for Stage 7.

Stage 7 activates the enterprise-grade, multi-tenant **Automated Tax Calculation, Global VAT/GST Compliance and Jurisdiction Management Engine**.

---

## 2. REPOSITORY AUDIT & EXISTING INFRASTRUCTURE FINDINGS

### 2.1 Existing Tax-Related Artifacts & Seeds
1. **`SaasTaxConfiguration` (Model 123 in `apps/api/prisma/schema.prisma` lines 3261–3274):**
   - Contains basic columns: `countryCode`, `stateOrProvince`, `taxName`, `taxRate`, `isInclusive`, `taxRegistrationNumber`, `isActive`.
   - Used in legacy seed `SaasTaxService` (`apps/api/src/modules/billing/services/saas-tax.service.ts`).
   - Finding: It lacks jurisdiction hierarchy, multi-rate tiers, B2B vs B2C rules, reverse-charge flags, compound tax logic, customer exemptions, and calculation audit snapshots.
   - Strategy: Preserve `SaasTaxConfiguration` for backward compatibility while introducing comprehensive Phase 22 Stage 7 models (`TaxJurisdiction`, `TaxRate`, `TaxRule`, `TaxCalculation`, etc.) without collision.

2. **Invoicing Models (`SaasInvoice` Model 117 & `SaasInvoiceItem` Model 118):**
   - `SaasInvoice` already contains `taxAmount Decimal`, `taxMinorUnits BigInt`, `subtotalMinorUnits`, `discountMinorUnits`, `totalMinorUnits`, `amountPaidMinorUnits`, `balanceDueMinorUnits`.
   - `InvoiceService.createInvoice` currently sets `taxMinor = BigInt(0)` with explicit comments documenting the Stage 6 tax boundary.
   - Formula verified: `subtotalMinorUnits - discountMinorUnits + taxMinorUnits = totalMinorUnits`.
   - In Stage 7, `taxMinorUnits` will be dynamically calculated via `TaxCalculationService` before invoice creation or issuance.

3. **Credit Note Infrastructure (`CreditNote` Model 363 & `CreditNoteLineItem` Model 364):**
   - `CreditNote` possesses `subtotalMinorUnits`, `totalMinorUnits`, `totalAmountDecimal`.
   - Additive extension: Add `taxMinorUnits BigInt @default(0)` so that credit note tax reversals are recorded explicitly alongside subtotal reversals.

4. **Billing Profiles & Contacts (`BillingProfile` Model 359 & `BillingContact` Model 360):**
   - `BillingProfile` already stores `taxId`, `taxType`, `country`, `stateOrRegion`, `city`, `postalCode`.
   - Additive extension: Link to new customer tax registrations (`TaxRegistration`) and tax exemptions (`TaxExemption`) with verification evidence.

5. **Monetary Precision & Minor Units Utility (`packages/shared/src/utils/currency.utils.ts`):**
   - Established in Stage 5.1 and used throughout Stage 6.
   - Eliminates floating-point drift across 0-decimal (JPY), 2-decimal (USD, EUR, GBP, NGN), and 3-decimal (KWD, BHD) currencies.
   - Will be leveraged for all tax calculations, inclusive tax extractions, and rounding rules.

6. **Customer Billing Portal Frontend (`apps/web/src/pages/CustomerBillingPortalPage.tsx`):**
   - Currently includes 7 subsections: Overview, Subscription & Usage, Invoices & Receipts, Payment History, Credit Notes, Billing Contacts, Billing Profile.
   - Currently features a notice: `Tax (VAT 0% - Stage 6 boundary)` and an informational callout for Stage 7.
   - Stage 7 will upgrade the invoices table, detail modal, billing profile, and add an admin tax management dashboard.

---

## 3. STAGE 7 TAX ENGINE ARCHITECTURE

```mermaid
flowchart TD
    subgraph Input ["Transaction & Customer Input"]
        ORG["Seller Legal Entity (Cloud Current)"]
        BUYER["Customer / Buyer Profile\n(Country, State, Business/Individual, Tax ID)"]
        ITEMS["Invoice Line Items\n(Product Tax Category, Qty, Unit Price Minor)"]
        DISC["Discounts & Deductions"]
    end

    subgraph RuleEngine ["Tax Rule Engine (Deterministic)"]
        JUR["TaxJurisdictionService\n(Hierarchical: Country -> State -> Local)"]
        RULES["TaxRuleService\n(Nexus, B2B Reverse-Charge, Digital Services)"]
        EXEMP["TaxExemptionService\n(Verified Certificates & Exemption %)"]
        RATES["TaxRateService\n(Versioned Rates: Standard, Reduced, Zero, Compound)"]
    end

    subgraph CalcEngine ["Tax Calculation Engine (Exact Integer Minor Units)"]
        CALC["TaxCalculationService"]
        BASE["1. Determine Taxable Base (Subtotal - Discount)"]
        EVAL["2. Evaluate Applicable Taxes (Single, Multiple, Compound)"]
        MATH["3. Inclusive/Exclusive Extraction & Rounding"]
        SNAP["4. Generate Canonical Calculation Snapshot & Hash"]
    end

    subgraph Output ["Financial Accounting & Persistence"]
        TC["TaxCalculation (Model 375)\n+ TaxCalculationLine (Model 376)"]
        INV["SaasInvoice (Model 117)\ntaxMinorUnits = calculatedTax"]
        CN["CreditNote (Model 363)\ntaxReversalMinorUnits"]
        TX["TaxTransaction (Model 377)\n(Ledger for Filing & Reconciliation)"]
        AUDIT["TaxAuditEvent (Model 381)\n(Cryptographic Audit Log)"]
    end

    Input --> RuleEngine
    RuleEngine --> CalcEngine
    BASE --> EVAL --> MATH --> SNAP
    CALC --> TC & INV & CN & TX & AUDIT
```

---

## 4. MATHEMATICAL CALCULATION SPECIFICATION

All calculations are executed in exact integer minor units (or deterministic scaled integers), eliminating JavaScript IEEE 754 floating-point drift.

### 4.1 Tax-Exclusive Pricing (e.g. US, Canada, Nigeria, B2B Cross-Border)
$$\text{TaxableBaseMinor} = \max(0, \text{SubtotalMinor} - \text{DiscountMinor})$$
$$\text{TaxMinor} = \text{round}\left( \frac{\text{TaxableBaseMinor} \times \text{TaxRateBasisPoints}}{10,000} \right)$$
$$\text{TotalMinor} = \text{TaxableBaseMinor} + \text{TaxMinor}$$

*Example A (Scenario A):*
- Subtotal: 100,000 minor units ($1,000.00)
- Discount: 0
- Tax Rate: 7.50% (750 basis points)
- $\text{TaxMinor} = \text{round}(100,000 \times 750 / 10,000) = 7,500$ minor units ($75.00)
- $\text{TotalMinor} = 100,000 + 7,500 = 107,500$ minor units ($1,075.00)

### 4.2 Tax-Inclusive Pricing (e.g. EU B2C, UK VAT, Australian GST B2C)
$$\text{GrossAmountMinor} = \text{AmountMinor}$$
$$\text{NetBaseMinor} = \text{round}\left( \frac{\text{GrossAmountMinor} \times 10,000}{10,000 + \text{TaxRateBasisPoints}} \right)$$
$$\text{TaxComponentMinor} = \text{GrossAmountMinor} - \text{NetBaseMinor}$$

*Example B (Scenario B):*
- Gross Amount: 107,500 minor units
- Tax Rate: 7.50% (750 basis points)
- $\text{NetBaseMinor} = \text{round}(107,500 \times 10,000 / 10,750) = 100,000$ minor units
- $\text{TaxComponentMinor} = 107,500 - 100,000 = 7,500$ minor units

### 4.3 Tax-Exempt Customer / Zero-Rated Transaction
$$\text{ExemptionPercentage} = 100\%$$
$$\text{TaxMinor} = 0$$
$$\text{TotalMinor} = \text{TaxableBaseMinor}$$

*Example C (Scenario C):*
- Subtotal: 100,000 minor units
- Applicable Exemption: 100%
- Tax: 0 minor units
- Total: 100,000 minor units

### 4.4 Multiple Non-Compound Taxes (e.g. US State + City, Canada GST + PST)
$$\text{Tax}_A = \text{round}\left( \frac{\text{TaxableBaseMinor} \times \text{Rate}_A}{10,000} \right)$$
$$\text{Tax}_B = \text{round}\left( \frac{\text{TaxableBaseMinor} \times \text{Rate}_B}{10,000} \right)$$
$$\text{TotalTaxMinor} = \text{Tax}_A + \text{Tax}_B$$

*Example D (Scenario D):*
- Subtotal: 100,000 minor units
- Tax A: 5.00% (500 basis points) $\rightarrow 5,000$ minor units
- Tax B: 2.00% (200 basis points) $\rightarrow 2,000$ minor units
- Total Tax: 7,000 minor units

---

## 5. PLANNED ADDITIVE PRISMA MODELS (MODELS 367–381)

1. **`TaxJurisdiction` (Model 367):** Nested jurisdiction hierarchy (Country, State/Province, City, Local Authority, ISO Codes).
2. **`TaxCategory` (Model 368):** Product tax categorization (SaaS Subscription, Digital Goods, Consulting, Training, Exempt).
3. **`TaxRate` (Model 369):** Versioned rate records with effective date ranges, inclusive flags, and compound indicators.
4. **`TaxRateVersion` (Model 370):** Historical rate preservation table preventing retroactive recalculation of issued invoices.
5. **`TaxRule` (Model 371):** Rule conditions matching seller, customer type, jurisdiction, digital goods rules, reverse charge.
6. **`TaxRegistration` (Model 372):** Seller and customer multi-jurisdiction tax registration profiles, verification evidence, status.
7. **`TaxExemption` (Model 373):** Customer exemption rules, reason codes, percentage exemptions, and expiry dates.
8. **`TaxExemptionCertificate` (Model 374):** Uploaded certificate document manifests, verification statuses, and validity periods.
9. **`TaxCalculation` (Model 375):** Authoritative calculation master record capturing input parameters, canonical JSON, and SHA-256 hash.
10. **`TaxCalculationLine` (Model 376):** Line-by-line tax breakdown referencing original invoice or credit note line items.
11. **`TaxTransaction` (Model 377):** Financial tax ledger tracking tax liabilities, invoiced vs collected status, and filing period reconciliation.
12. **`TaxFilingPeriod` (Model 378):** Accounting filing cycles (monthly, quarterly, annual) and submission statuses.
13. **`TaxReport` (Model 379):** Aggregated tax liability reporting by jurisdiction, period, category, and currency.
14. **`TaxProviderConfiguration` (Model 380):** Adapter configuration for future external engines (Avalara, TaxJar, Stripe Tax, Vertex).
15. **`TaxAuditEvent` (Model 381):** Granular immutable audit trail for all tax calculations, rate modifications, and rule overrides.

---

## 6. PRE-FLIGHT COMPLIANCE VERIFICATION CHECKLIST
- [x] Zero destructive schema modifications.
- [x] Absolute preservation of Models 1–366 and existing data.
- [x] Exact integer minor units (`BigInt`) arithmetic.
- [x] Reusable across Nigerian VAT, UK VAT, EU VAT, US Sales Tax, Canada GST/HST/PST, Australian GST.
- [x] Tenant isolation strictly maintained via `TenantGuard` and database foreign keys.
- [x] Strict stop condition: No dunning or debt collection in Stage 7 (reserved for Stage 8).
