# FLOWREACH AI — PHASE 22, STAGE 6
# REPOSITORY DISCOVERY & BILLING ARCHITECTURE AUDIT REPORT

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 22 — Enterprise SaaS Commercialization, Subscription Billing, Enterprise Licensing, Customer Management & Revenue Intelligence Engine  
**Stage:** 6 of 16 — Customer Billing Portal and Invoice Generation Engine  
**Document Code:** CC-FR-P22-S6-DISCOVERY  
**Classification:** Enterprise Financial Infrastructure  
**Date:** 30 November 2026  
**Auditor:** Principal Enterprise Software Architect & Financial Systems Team  

---

## 1. EXECUTIVE OVERVIEW

In accordance with Section 2 of the Phase 22, Stage 6 Project Directive, a comprehensive architectural and code discovery of the FlowReach AI repository was conducted prior to implementing the Customer Billing Portal and Invoice Generation Engine.

The audit confirmed the presence of foundational multi-tenant, commercial, subscription, and payment gateway models, which will be preserved and extended additively without executing destructive database operations or duplicating subscription/payment pipelines.

---

## 2. REPOSITORY AUDIT & EXISTING INFRASTRUCTURE FINDINGS

### 2.1 Commercial Infrastructure (Phase 22, Stage 3)
The centralized multi-currency commercial product catalogue is located in `apps/api/prisma/schema.prisma` lines 7913–8070:
- **`CommercialProduct` (Model 339):** Definitive platform editions, platform solutions, metadata, and status.
- **`CommercialPrice` (Model 340):** Multi-currency price book supporting 9+ ISO currencies (USD, EUR, GBP, NGN, CAD, AUD, ZAR, GHS, KES) and intervals (monthly, annual, quarterly, one_time).
- **`CommercialAddon` (Model 341):** Commercial add-ons with pricing and quotas.
- **`CommercialPlanAddon` (Model 342):** Compatible plan-addon mappings.
- **`CommercialFeature` (Model 343):** Granular capability catalogue.
- **`CommercialPlanVersion` (Model 344):** Immutable versioning ensuring published commercial contracts remain historically intact.

### 2.2 Subscription Lifecycle Infrastructure (Phase 22, Stage 4)
The subscription provisioning and state machine engine models were inspected:
- **`SaasSubscription` (Model 112):** Authoritative subscription record tied to `Organisation` and `SaasPlan`.
- **`SaasSubscriptionHistory` (Model 113):** State transitions and immutable audit snapshots.
- **`SaasEntitlement` (Model 114):** Feature access tokens and quotas.
- **`SubscriptionChangeRequest` (Model 345):** Prorated upgrades, downgrades, and billing term shifts.
- **`SubscriptionProvisioningRecord` (Model 346):** Idempotent entitlement grants.
- **`SubscriptionAddonAssignment` (Model 347):** Active customer add-ons and seat provisions.
- **`SubscriptionRenewalSchedule` (Model 348):** Automated renewal schedules.
- **`SubscriptionContractSnapshot` (Model 349):** Point-in-time commercial terms.
- **`SubscriptionCancellationRequest` (Model 350):** Controlled offboarding.

### 2.3 Payment Engine Infrastructure (Phase 22, Stages 5, 5.1, 5.1.2)
The hardened payment processing and reconciliation engine includes:
- **`PaymentTransaction` (Model 351):** Unified transaction ledger with exact integer minor units (`amountMinorUnits`), provider references, customer details, and terminal state enforcement.
- **`PaymentGatewayConfiguration` (Model 352):** Credentials, webhooks, and routing rules for Paystack, Flutterwave, Stripe, and Manual payments.
- **`PaymentWebhookEvent` (Model 353):** Cryptographically verified HMAC webhooks with worker lease locks (`status: 'PROCESSING'`).
- **`PaymentRefund` (Model 354):** Partial and full refunds with database-enforced unique idempotency keys (`idempotency_key`) and parameter immutability.
- **`PaymentFulfillment` (Model 355):** Idempotent payment-to-entitlement fulfillment tracker with crash recovery scanner (`recoverUnfulfilledPayments()`).
- **`PaymentReconciliationBatch` (Model 356) & `PaymentReconciliationException` (Model 357):** Bidirectional provider-side discrepancy classification with open exception deduplication.
- **`PaymentProviderAccount` (Model 358):** Regional gateway accounts.

### 2.4 Existing Invoicing Models & Extension Strategy
- **`SaasInvoice` (Model 117):** Located at line 3097 of `schema.prisma`. Currently possesses basic fields (`invoiceNumber`, `organisationId`, `subscriptionId`, `status`, `subtotal`, `totalAmount`, etc.), but lacks exact minor units, immutable snapshot captures, SHA-256 snapshot hashes, source event tracking, voiding timestamps, and relations to payment allocations and credit notes.
- **`SaasInvoiceItem` (Model 118):** Line 3131 of `schema.prisma`. Possesses basic description, quantity, and unitPrice.
- **Extension Strategy:** In accordance with Repository Protection Rules 1, 8, and 9, `SaasInvoice` and `SaasInvoiceItem` will be extended additively with minor-unit financial precision fields, immutable snapshots, and relations to the new Stage 6 models.

### 2.5 Multi-Tenant & RBAC Infrastructure
- **`Organisation` (Model 1):** Multi-tenant root entity with relations to users, roles, subscriptions, and transactions.
- **Tenant Isolation:** `TenantGuard` and `@CurrentTenant` decorator in `apps/api/src/common/guards/tenant.guard.ts` enforce strict tenant boundary separation across requests.
- **RBAC Constants:** `packages/shared/src/constants/rbac.constants.ts` defines `BILLING_READ` and `BILLING_MANAGE`. Granular Stage 6 permissions (`billing:invoices_read`, `billing:invoices_create`, `billing:invoices_issue`, `billing:invoices_void`, `billing:invoices_download`, `billing:credit_notes_read`, `billing:credit_notes_create`, `billing:credit_notes_issue`, etc.) will be added.

### 2.6 Document & PDF Generation Libraries
- **PDFKit:** Installed `pdfkit` (v0.16.0) and `@types/pdfkit` in `apps/api/package.json` to provide pure JavaScript, high-performance, streaming vector PDF generation without headless browser dependencies.

### 2.7 Email & Notification Infrastructure
- **`EmailService` (`apps/api/src/modules/email/email.service.ts`):** Established Nodemailer integration with development logging and SMTP transport. Supports responsive branded HTML templates (`verify_email`, `password_reset`, `organisation_invitation`). Will be extended with invoice and credit note templates.

### 2.8 Customer Billing Portal Frontend
- **`CustomerBillingPortalPage.tsx` (`apps/web/src/pages/CustomerBillingPortalPage.tsx`):** Located at route `/billing`. Contains initial visual prototype with mock data. Will be upgraded into a full enterprise portal with 7 subsections: Overview, Subscription, Invoices, Payments, Credit Notes, Billing Contacts, and Billing Profile.

---

## 3. STAGE 6 ARCHITECTURAL BLUEPRINT

```mermaid
flowchart TD
    subgraph Client ["Customer Billing Portal (React/Vite)"]
        OVW["Billing Overview"]
        SUB["Subscription & Plan"]
        INV["Invoices & Receipts (PDF Download)"]
        PAY["Payment History"]
        CRN["Credit Notes"]
        CNT["Billing Contacts"]
        PRF["Billing Profile & Tax ID"]
    end

    subgraph API ["FlowReach AI API Engine (NestJS)"]
        BCONTROLLER["Customer Billing Controller\n(@UseGuards(JwtAuthGuard, TenantGuard))"]
        ACONTROLLER["Admin Billing Controller\n(@Permissions(PermissionCode.BILLING_MANAGE))"]
        INVSERVICE["InvoiceService\n(Lifecycle, Numbering, Snapshots)"]
        ALLOCSERVICE["InvoicePaymentAllocationService\n(Idempotent Allocation)"]
        CRNSERVICE["CreditNoteService\n(Financial Corrections)"]
        PDFSERVICE["BillingPdfService\n(Vector PDFKit Engine)"]
        NOTIFSERVICE["BillingNotificationService\n(Deduplicated Email Alerts)"]
    end

    subgraph Storage ["PostgreSQL 16 & Prisma Engine"]
        SINV["SaasInvoice (Model 117)\n+ minor units & snapshots"]
        SITEM["SaasInvoiceItem (Model 118)\n+ item categories"]
        BPROF["BillingProfile (Model 359)"]
        BCON["BillingContact (Model 360)"]
        INSEQ["InvoiceSequence (Model 361)"]
        ALLOC["InvoicePaymentAllocation (Model 362)"]
        CRNOTE["CreditNote (Model 363)"]
        CRLINE["CreditNoteLineItem (Model 364)"]
        BDOC["BillingDocument (Model 365)"]
        BAUD["BillingAuditEvent (Model 366)"]
    end

    Client --> BCONTROLLER
    BCONTROLLER --> INVSERVICE & ALLOCSERVICE & CRNSERVICE & PDFSERVICE
    ACONTROLLER --> INVSERVICE & ALLOCSERVICE & CRNSERVICE & PDFSERVICE
    INVSERVICE --> SINV & SITEM & INSEQ
    ALLOCSERVICE --> ALLOC & SINV
    CRNSERVICE --> CRNOTE & CRLINE & SINV
    PDFSERVICE --> BDOC
    INVSERVICE --> NOTIFSERVICE
```

---

## 4. PRE-FLIGHT COMPLIANCE & SAFETY ASSURANCES
1. **Zero Destructive Operations:** Existing database schemas remain additive.
2. **Precision Consistency:** Reuses Stage 5.1 `currency.utils.ts` integer minor-unit arithmetic.
3. **Strict Tax Boundary:** No tax rates calculated; fields provided for metadata and forward compatibility only (Stage 7 scope reserved).
4. **Tenant Isolation:** Enforced via `TenantGuard` and database-level organisation ID filtering.
