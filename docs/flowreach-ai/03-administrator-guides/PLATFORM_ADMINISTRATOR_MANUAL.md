# FlowReach AI — Cloud Current Platform Administrator Manual

> **Document Reference:** `FR-DOC-ADM-002` | **Version:** `1.0.0-stage4` | **Status:** `Draft — Stage 4 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Restricted — Cloud Current Internal Operations ONLY (`SUPER_ADMIN` / `isSuperAdmin === true`)  
> **Canonical Source:** `docs/flowreach-ai/03-administrator-guides/PLATFORM_ADMINISTRATOR_MANUAL.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata, Confidentiality & Platform RBAC Boundary](#1-document-metadata-confidentiality--platform-rbac-boundary)
2. [Cloud Current SaaS Administration Console (`/admin/console`)](#2-cloud-current-saas-administration-console-adminconsole)
3. [Maker-Checker Dual Authorisation & Audited Impersonation](#3-maker-checker-dual-authorisation--audited-impersonation)
4. [Commercial Catalogue, Subscriptions & Payment Operations](#4-commercial-catalogue-subscriptions--payment-operations)
5. [Global Tax Governance (`/admin/tax`)](#5-global-tax-governance-admintax)
6. [Enterprise Licensing Governance & Ed25519 Key Rotation (`/admin/licensing`)](#6-enterprise-licensing-governance--ed25519-key-rotation-adminlicensing)
7. [Revenue Intelligence & Double-Entry Financial Ledger (`/admin/revenue-intelligence`)](#7-revenue-intelligence--double-entry-financial-ledger-adminrevenue-intelligence)
8. [Renewals, Collections & Dunning Engine (`/admin/collections`)](#8-renewals-collections--dunning-engine-admincollections)
9. [Enterprise Contracts & Automated Provisioning (`/admin/contracts`)](#9-enterprise-contracts--automated-provisioning-admincontracts)
10. [Security, Financial Integrity & Compliance Audit Console (`/admin/compliance-audit`)](#10-security-financial-integrity--compliance-audit-console-admincompliance-audit)
11. [DevOps Operations (`/operations`) & Global Multi-Tenant Resellers (`/global-admin`)](#11-devops-operations-operations--global-multi-tenant-resellers-global-admin)
12. [Platform Operator Troubleshooting & Engineering Caveats](#12-platform-operator-troubleshooting--engineering-caveats)

---

## 1. Document Metadata, Confidentiality & Platform RBAC Boundary

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-ADM-002` |
| Publication Track | `03-administrator-guides/` (Stage 4 Deliverable 2 of 2) |
| Authorised Operators | Strictly Cloud Current personnel holding `User.isSuperAdmin === true` and `RoleCode.SUPER_ADMIN` (`94 / 94` permissions) |
| Secret Handling Rule | Zero passwords, API keys, JWT secrets, encryption master keys, or live DB URLs appear in this manual. |
| Security Boundary | `PLATFORM_ONLY_PERMISSION_PREFIXES`: `saas_admin:`, `revenue_intel:`, `collections:`, `dunning:`, `contracts:`, `provisioning:`, `compliance_audit:` — verified by `FinancialComplianceAuditService.auditRbacLeastPrivilege()` to ensure zero leakage to tenant roles. |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage4` | 2026-12-04 | Platform Ops & Compliance Audit | Initial Stage 4 Cloud Current Platform Administrator Manual verified against Phase 22 Stage 10–16 services and live local console captures. |

> **Important Architectural Note:** No separate `Platform Administrator` (`PlatformRole`) enum exists in the codebase; all Cloud Current platform administration endpoints enforce `User.isSuperAdmin === true` via `SuperAdminGuard` or `assertSuperAdmin()` alongside `PermissionsGuard`.

---

## 2. Cloud Current SaaS Administration Console (`/admin/console`)

### Procedure 2.1 — Monitor Platform Tenants, Usage & Support SLA Queue
1. **Who Can Perform:** Cloud Current `SUPER_ADMIN` (`isSuperAdmin === true`).
2. **Required Permissions:** `saas_admin:overview:read`, `saas_admin:customers:manage`, `saas_admin:audit:read`.
3. **Prerequisites:** Authenticated `SUPER_ADMIN` session with TOTP MFA enabled.
4. **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **SaaS Admin Console** (`/admin/console`) *(header quick buttons link directly to **Subscriptions**, **Payments**, **Tax Engine**, and **Licensing**)*.
5. **Step-by-Step Instructions:**
   1. On **Executive Overview**, review active tenant count, subscription health, revenue posture, and pending governance items.
   2. Open **Customer 360** to inspect individual tenant commercial profiles, active plans, invoices, and lifecycle history (`GET .../customers/:orgId/360`).
   3. Open **Usage Observability** to monitor tenants approaching quota thresholds (`minUsagePct` filter).
   4. Open **Support SLA Queue** to triage escalated commercial support tickets.
   5. Open **Impersonation & Audit** to inspect immutable `SaasAdminAuditEvent` records.
6. **Expected Result:** Complete cross-tenant operational visibility with every administrative read/write recorded in `SaasAdminAuditEvent`.
7. **Possible Errors (Verified Live in Current Build):**
   - `Cannot GET /api/v1/admin/console/overview` (HTTP `404`) across all 7 console API calls caused by `LIM-API-01` (`SaasAdminConsoleController` declares `@Controller('api/v1/admin/console')` on top of `app.setGlobalPrefix('api/v1')`, mounting routes at `/api/v1/api/v1/admin/console/*`).
8. **Resolution Procedures:** Until Engineering removes the redundant `'api/v1/'` prefix from the 25 affected controllers, operators inspecting live APIs directly can verify mounted endpoints via Swagger (`http://<api-host>/api/docs`).

![FlowReach AI Cloud Current SaaS Admin Console](../08-screenshots-and-media/web-admin-console.png)
*Figure 1 — Authentic live capture of Cloud Current SaaS Administration Console (`/admin/console`) showing header quick links (`Subscriptions`, `Payments`, `Tax Engine`, `Licensing`), the 6 console tabs, and live diagnostic evidence of `LIM-API-01` (`Cannot GET /api/v1/admin/console/overview`).*

---

## 3. Maker-Checker Dual Authorisation & Audited Impersonation

### Procedure 3.1 — Enforce Four-Eyes Maker-Checker Approvals
1. **Who Can Perform:** Two distinct Cloud Current `SUPER_ADMIN` users (Maker + Checker).
2. **Required Permissions:** `saas_admin:approvals:request` (Maker), `saas_admin:approvals:decide` (Checker).
3. **Prerequisites:** At least two active `SUPER_ADMIN` accounts.
4. **Exact Navigation:** `/admin/console` -> **Maker-Checker** tab (`MakerCheckerApprovalService`).
5. **Step-by-Step Instructions:**
   1. **Maker** submits a high-impact commercial request (e.g., manual credit adjustment, suspension override, refund exception, or licence revocation).
   2. Request enters `PENDING` status with a **72-hour expiry window** (`MAKER_CHECKER_DEFAULTS.EXPIRY_HOURS`).
   3. A **different `SUPER_ADMIN` (Checker)** reviews the justification and clicks Approve or Reject.
6. **Expected Result:** Action executes cleanly with dual-actor attribution in `SaasAdminAuditEvent`.
7. **Possible Errors:** `403 Forbidden` if the same user attempts to approve their own request (`existing.requestedByUserId === reviewerUserId` throws `ForbiddenException`).
8. **Resolution Procedures:** Assign a second authorised `SUPER_ADMIN` to review and decide before the 72-hour expiration.

### Procedure 3.2 — Start & Terminate Audited Support Impersonation Sessions
1. **Who Can Perform:** Cloud Current `SUPER_ADMIN`.
2. **Required Permissions:** `saas_admin:impersonation:manage`.
3. **Prerequisites:** Documented customer support ticket or written consent reason.
4. **Exact Navigation:** `/admin/console` -> **Impersonation & Audit** tab (`AdminImpersonationService`).
5. **Step-by-Step Instructions:**
   1. Create an impersonation session specifying target `organisationId`, mode (`READ_ONLY` or `ASSISTED_SUPPORT`), mandatory audit reason, and bounded TTL (**5 to 60 minutes**, default **30 minutes**).
   2. End the session immediately upon completing troubleshooting.
6. **Expected Result:** `AdminImpersonationSession` opens/closes with immutable audit entries.
7. **Possible Errors & Architectural Caveat (`LIM-SEC-03`):** `AdminImpersonationService` records and enforces session bounds in PostgreSQL, **but** `AuthService`/`JwtStrategy` does not yet mint or consume impersonated JWT tokens automatically.
8. **Resolution Procedures:** Use the impersonation ledger strictly as the mandatory pre-access audit trail before using Super Admin cross-tenant read endpoints until JWT impersonation token exchange is wired.

---

## 4. Commercial Catalogue, Subscriptions & Payment Operations

- **Platform Revenue Admin (`/platform-admin`):** Legacy Phase 10 Super Admin view (`SuperAdminGuard`) for inspecting plan catalog, coupons, overrides, and operating margins.
- **Subscription Lifecycle Admin (`/admin/subscriptions` — direct URL, also linked from `/admin/console` header):** Manage plan upgrades, downgrades, cancellations, grace periods, trials, add-ons, and `SubscriptionProvisioningService` entitlement syncs (`subscriptions:admin`).
- **Payment Engine Admin (`/admin/payments` — direct URL, also linked from `/admin/console` header):** Monitor Paystack, Stripe, and Flutterwave gateway health, inspect webhook deliveries, approve/track idempotent refunds (`PaymentRefund`), and resolve reconciliation exceptions (`payments:admin`, `payments:gateways:manage`, `payments:reconciliation:resolve`). *(Note: `PAYPAL` and `ADYEN` are not implemented.)*
- **Known UI Routing Gap (`LIM-WEB-03`):** `CommercialCatalogueAdminPage.tsx` exists in `apps/web/src/pages/` for managing `CommercialProduct` and multi-currency `CommercialPrice` books, but is not yet mapped to a route in `App.tsx` — manage catalogue entries via `/api/v1/admin/commercial-catalogue` API endpoints until routed.

---

## 5. Global Tax Governance (`/admin/tax`)

### Procedure 5.1 — Govern Tax Jurisdictions, Rates, Rules & Filing Reports
1. **Who Can Perform:** Cloud Current `SUPER_ADMIN`.
2. **Required Permissions:** `tax:admin`, `tax:rates:manage`, `tax:reports:manage`.
3. **Prerequisites:** Valid 32-byte `TAX_PROVIDER_ENCRYPTION_KEY` set in runtime environment (fail-closed); verified legal seller tax ID (`SELLER_TAX_REGISTRATION_NUMBER` / `SELLER_TAX_REGISTRATION_TYPE`) reviewed by qualified tax counsel before production invoicing.
4. **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Global Tax Governance** (`/admin/tax`).
5. **Step-by-Step Instructions:**
   1. Inspect the 16 seeded baseline `TaxJurisdiction` records, `TaxCategory` definitions, `TaxRate` schedules, and cross-border B2B reverse-charge `TaxRule` records managed by the deterministic `BigInt` `MANUAL_ENGINE`.
   2. Review customer `TaxRegistration` records and approve/reject `TaxExemption` certificates.
   3. Generate period filing reports (`TaxFilingPeriod` / `TaxReport`) and export CSV audit summaries.
6. **Expected Result:** Deterministic zero-float minor-unit tax calculations with SHA-256 snapshot hashes and complete `TaxAuditEvent` trails.
7. **Possible Errors:**
   - Enabling `STRIPE_TAX`, `AVALARA`, `TAXJAR`, or `VERTEX` in `TaxProviderConfiguration`: **zero external HTTP calculation adapters exist** in `modules/tax/` (only encrypted DB config & fallback resilience wrappers). Similarly, `TaxVerificationService` runs `BUILTIN_SYNTAX_VALIDATOR` only (no live EU VIES/HMRC/FIRS API lookups).
   - `LIM-API-01` double-prefix 404 on `/api/v1/admin/tax/*`.
8. **Resolution Procedures:** Keep `MANUAL_ENGINE` as the active production calculation engine and perform external VAT ID verification manually until external adapters are implemented.

---

## 6. Enterprise Licensing Governance & Ed25519 Key Rotation (`/admin/licensing`)

### Procedure 6.1 — Manage Signing Keys & Issue Enterprise Licences
1. **Who Can Perform:** Cloud Current `SUPER_ADMIN`.
2. **Required Permissions:** `licensing:admin`, `licensing:keys:manage`, `licensing:issue`, `licensing:revoke`.
3. **Prerequisites:** Valid 32-byte `LICENCE_SIGNING_MASTER_KEY` configured in secrets manager (fail-closed AES-256-GCM wrapping Ed25519 PKCS#8 private keys).
4. **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Licensing Governance** (`/admin/licensing`).
5. **Step-by-Step Instructions:**
   1. Generate an initial active Ed25519 signing keypair (`LicenceCryptoService.generateKeyPairSync('ed25519')`) before issuing licences or provisioning enterprise contracts.
   2. Issue online or offline activation bundles specifying tenant `organisationId`, seat limits, feature entitlements, and expiration timestamp.
   3. Rotate signing keys periodically (keeping prior public keys retained for verifying unexpired bundles) and revoke compromised licences immediately via `LicenceAuditLog`.
6. **Expected Result:** Cryptographically signed Ed25519 licences verifiable both online and offline via canonical SHA-256 payload digests.
7. **Possible Errors:** `InternalServerErrorException` if `LICENCE_SIGNING_MASTER_KEY` is missing or not exact 32 bytes; deferred contract licence issuance if no active signing key exists; `LIM-API-01` double-prefix 404 on `/api/v1/admin/licensing/*`.
8. **Resolution Procedures:** Validate key posture via `/admin/compliance-audit`, ensure at least one `ACTIVE` Ed25519 `LicenceSigningKey` exists, and never rotate `LICENCE_SIGNING_MASTER_KEY` without running a controlled decrypt/re-encrypt migration of stored keys.

---

## 7. Revenue Intelligence & Double-Entry Financial Ledger (`/admin/revenue-intelligence`)

- **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Revenue Intelligence** (`/admin/revenue-intelligence`).
- **Required Permissions:** `revenue_intel:overview:read`, `revenue_intel:snapshots:manage`, `revenue_intel:ledger:read`, `revenue_intel:exports:manage`.
- **Capabilities:** Generate daily revenue snapshots (`RevenueDailySnapshot`), inspect cohort retention and revenue recognition schedules, verify `BigInt` double-entry accounting invariants (`sum(debits) === sum(credits)` in `FinancialLedgerService`), and export CSV/JSON trial balance statements (`FinancialReportExport`).

---

## 8. Renewals, Collections & Dunning Engine (`/admin/collections`)

- **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Renewals & Dunning** (`/admin/collections`).
- **Required Permissions:** `collections:overview:read`, `collections:renewals:manage`, `dunning:policies:manage`, `dunning:executions:manage`.
- **Capabilities:** Monitor accounts receivable (AR) aging buckets, configure retry schedules (`DunningPolicy`), trigger dunning executions (`DunningExecutionRecord`), and audit commercial email reminders dispatched via `EmailService` (`CommercialNotificationLog`).
- **Operational Caveat (`LIM-WRK-02`):** Because no background `@Cron` daemon currently runs inside `apps/api` or `apps/worker`, trigger renewal/dunning scans explicitly via scheduled external jobs or operator actions.

---

## 9. Enterprise Contracts & Automated Provisioning (`/admin/contracts`)

- **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Enterprise Contracts** (`/admin/contracts`).
- **Required Permissions:** `contracts:read`, `contracts:manage`, `contracts:countersign`, `provisioning:manage`.
- **Capabilities:** Draft custom multi-year agreements (`CommercialContract`), track `ContractMilestoneSchedule` deliverables, execute Cloud Current countersignature, and trigger `EnterpriseProvisioningService` (`EnterpriseProvisioningOrder`) to provision `EnterpriseWorkflowQuota` and Ed25519 `EnterpriseLicence` records automatically.

---

## 10. Security, Financial Integrity & Compliance Audit Console (`/admin/compliance-audit`)

### Procedure 10.1 — Execute an Automated Platform Integrity Audit Run
1. **Who Can Perform:** Cloud Current `SUPER_ADMIN`.
2. **Required Permissions:** `compliance_audit:read`, `compliance_audit:run`, `compliance_audit:findings:manage`.
3. **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Compliance & Audit** (`/admin/compliance-audit`).
4. **Step-by-Step Instructions:**
   1. Inspect **Crypto Posture** to verify all `6 / 6` mandatory fail-closed 32-byte encryption keys (`TAX_PROVIDER_ENCRYPTION_KEY`, `LICENCE_SIGNING_MASTER_KEY`, `PAYMENT_ENCRYPTION_KEY`, `WORKFLOW_CREDENTIAL_KEY`, `CONNECTOR_ENCRYPTION_KEY`, `TELEGRAM_CRYPTO_KEY`) report `valid: true`.
   2. Trigger a new `FinancialIntegrityCheckRun` to automatically audit:
      - **RBAC Least-Privilege:** Confirms zero non-`SUPER_ADMIN` system roles hold any `PLATFORM_ONLY_PERMISSION_PREFIXES`.
      - **Cryptographic Key Posture:** Confirms `6/6` fail-closed keys.
      - **Maker-Checker Integrity:** Confirms zero self-approved `MakerCheckerApproval` records exist.
      - **Ledger Balance:** Confirms double-entry `FinancialLedgerEntry` totals balance cleanly.
   3. Triage and update remediation status on any generated `ComplianceAuditFinding`.
5. **Expected Result:** Timestamped audit run with pass/fail findings stored in PostgreSQL.
6. **Possible Errors:** `WebhookManagementService` still uses a legacy fallback string if `ENCRYPTION_KEY` is unset (`LIM-SEC-04`); `LIM-API-01` double-prefix 404 on `/api/v1/admin/compliance-audit/*`.
7. **Resolution Procedures:** Always set a strong 32-byte `ENCRYPTION_KEY` in addition to the 6 mandatory keys, and track `LIM-API-01` normalisation with Engineering.

---

## 11. DevOps Operations (`/operations`) & Global Multi-Tenant Resellers (`/global-admin`)

- **DevOps & Operations (`/operations`):** Displays seeded deployment environments (`Production`, `Staging`, `Development`), release logs, alert rules, incident records, and backup baselines (`OperationsModule`). *(Note: Infrastructure resource utilization and backup records seed baseline records on startup; hook live AWS/VPS telemetry before relying on them for production SRE paging.)*
- **Global SaaS & Reseller Administration (`/global-admin` — direct URL, omitted from Sidebar):** Manage conglomerate hierarchies (`EnterpriseGroup`), white-label tenant accounts, custom domain verification tokens, and multi-tier reseller commissions (`Bronze`, `Silver`, `Gold`, `Platinum`) with refund clawback tracking (`GlobalSaasModule`).

---

## 12. Platform Operator Troubleshooting & Engineering Caveats

| Platform Issue | Impact | Immediate Operator Action / Engineering Reference |
| :--- | :--- | :--- |
| **`LIM-API-01` Double `/api/v1/api/v1/` Prefix (25 Controllers)** | Phase 22 admin UI pages (`/admin/console`, `/admin/tax`, `/admin/licensing`, `/admin/revenue-intelligence`, `/admin/collections`, `/admin/contracts`, `/admin/compliance-audit`) receive HTTP 404 on `/api/v1/admin/...` calls. | Confirm mounted endpoints in Swagger (`/api/docs`); schedule Engineering prefix cleanup (resolving `BillingController` vs `CustomerBillingController` `/billing/invoices` overlap cleanly). |
| **`LIM-INF-02` AWS Terraform Gaps** | `modules/ecs/main.tf` omits container env/secrets; `cd-{staging,production}.yml` cannot reach private RDS from GitHub runners; HTTP-only ALB omits `/api/*`. | Use Single-VPS Kit (`infrastructure/vps/`) for immediate single-node pilots, or complete ECS secrets + VPC migration runner wiring before AWS rollout. |
| **Startup `AuditService` Non-Fatal Log Noise** | First-boot commercial seeding logs non-fatal `Failed to record audit log` Prisma FK errors without failing startup. | Safe to ignore during local/pilot boots; track for cleanup in Engineering backlog. |
| **Zero Active BullMQ Workers / Crons (`LIM-WRK-01`/`02`)** | `apps/worker` compiles cleanly but does not consume Redis queues automatically. | Do not assume background dunning, scheduled reports, or workflow crons run unattended until `@Processor` and `@Cron` bindings are wired. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
