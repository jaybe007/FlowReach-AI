# FlowReach AI — Technical Architecture Documentation

> **Document Reference:** `FR-DOC-TEC-002` | **Version:** `1.0.0-stage6` | **Status:** `Draft — Stage 6 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Restricted — Engineering, Architecture & Security Teams  
> **Canonical Source:** `docs/flowreach-ai/05-technical-documentation/TECHNICAL_ARCHITECTURE_DOCUMENTATION.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Monorepo Workspace & Build Architecture](#2-monorepo-workspace--build-architecture)
3. [NestJS Modular Monolith & Request Lifecycle](#3-nestjs-modular-monolith--request-lifecycle)
4. [PostgreSQL 16 Data Architecture (`402` Models & Multi-Tenancy)](#4-postgresql-16-data-architecture-402-models--multi-tenancy)
5. [Security, Cryptographic & Privacy Architecture](#5-security-cryptographic--privacy-architecture)
6. [Financial Precision, Tax Math & Double-Entry Ledger Architecture](#6-financial-precision-tax-math--double-entry-ledger-architecture)
7. [Frontend SPA, PWA & Mobile Companion Architecture](#7-frontend-spa-pwa--mobile-companion-architecture)
8. [Asynchronous Processing, Redis/BullMQ & Worker Architecture](#8-asynchronous-processing-redisbullmq--worker-architecture)
9. [Automated Quality Assurance & CI/CD Architecture](#9-automated-quality-assurance--cicd-architecture)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-TEC-002` |
| Publication Track | `05-technical-documentation/` (Stage 6 Deliverable 2 of 3) |
| Stage 1 Foundation | [`ARCHITECTURE_OVERVIEW.md`](../ARCHITECTURE_OVERVIEW.md), [`MODULE_INVENTORY.md`](../MODULE_INVENTORY.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage6` | 2026-12-04 | Principal Software Architect | Comprehensive Stage 6 reference architecture reflecting verified monorepo code, 402 Prisma models, and live PostgreSQL 16 test evidence. |

---

## 2. Monorepo Workspace & Build Architecture

FlowReach AI uses npm workspaces (`package.json`) with TypeScript `5.4.5`:

| Workspace | Package | Entry / Output | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| `packages/shared` | `@flowreach/shared` | `src/index.ts` -> `dist/` (`80` `.ts` files) | Domain DTO types, RBAC enums (`7` roles, `94` perms), queue constants, DAG validator, `BigInt` tax math, minor-unit currency utilities |
| `apps/api` | `@flowreach/api` | `src/main.ts` -> `dist/main.js` (`incremental: false`) | NestJS modular monolith (`49` modules, `88` controllers, `8` guards, Prisma client, Swagger `/api/docs`) |
| `apps/web` | `@flowreach/web` | `src/main.tsx` -> `dist/` (`vite build`) | React 18 SPA (`92` pages, `15` API clients, Rollup chunks `vendor-react` & `vendor-icons`, PWA `sw.js`) |
| `apps/worker` | `@flowreach/worker` | `src/main.ts` -> `dist/main.js` (`incremental: false`) | Standalone NestJS ApplicationContext housing `17` injectable processor scaffolds |
| `apps/mobile` | `@flowreach/mobile` | `App.tsx` (Expo `~51.0.0`, RN `0.74.5`) | Mobile prototype shell (`37` screens, custom state navigator, ambient `react-native.d.ts` stubs) |
| `tests` | `@flowreach/tests` | `integration/*.spec.ts`, `e2e/*.spec.ts` | `42` integration & E2E Jest suites (`450` tests) |

*(Build Note: `"incremental": false` is intentionally enforced in `apps/api/tsconfig.json` and `apps/worker/tsconfig.json` alongside Nest `deleteOutDir: true` so repeated builds never skip emitting `dist/` modules.)*

---

## 3. NestJS Modular Monolith & Request Lifecycle

```mermaid
sequenceDiagram
  participant Client as Web SPA / API Client
  participant Nest as NestJS HTTP Pipeline (main.ts)
  participant Guards as JwtAuth -> Tenant -> Permissions -> Entitlement
  participant Ctrl as Domain Controller & Service
  participant DB as PostgreSQL 16 (Prisma)

  Client->>Nest: HTTPS Request (Authorization: Bearer, X-Tenant-Id)
  Nest->>Nest: Throttler (100 req/60s) + SecurityHeadersInterceptor + ValidationPipe
  Nest->>Guards: Execute Guard Chain
  Guards->>DB: Load User, Active OrganisationMember & UserRole->Permission
  alt Unauthorized / Wrong Tenant / Missing Perm
    Guards-->>Client: 401 Unauthorized or 403 Forbidden
  else Authorized
    Guards->>Ctrl: Pass IAuthUser + resolved organisationId
    Ctrl->>DB: Tenant-scoped Prisma query (where: { organisationId })
    DB-->>Ctrl: Domain records
    Ctrl-->>Nest: Response payload
    Nest-->>Client: TransformInterceptor envelope { success, statusCode, data, timestamp }
  end
```

- **Global Filters & Interceptors (`apps/api/src/main.ts`):** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, `AllExceptionsFilter`, `HttpExceptionFilter`, `TransformInterceptor`, and `SecurityHeadersInterceptor` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `CSP`, `Referrer-Policy`, `Permissions-Policy`, strips `X-Powered-By`).
- **Offline-DB Startup Resilience:** `PrismaService.onModuleInit()` and all `17` module startup seeders catch database unavailability gracefully with warnings rather than crashing container boot.

---

## 4. PostgreSQL 16 Data Architecture (`402` Models & Multi-Tenancy)

- **Schema (`apps/api/prisma/schema.prisma`, 9,756 lines):** `402` models + `3` native enums (`OrganisationStatus`, `MemberStatus`, `InvitationStatus`); status/type fields across Phases 2–22 use string columns validated by `@flowreach/shared` enums/DTOs.
- **Logical Multi-Tenancy:** Shared PostgreSQL schema with mandatory `organisationId` foreign keys across tenant models, enforced by `TenantGuard` + service-level query scoping. Phase 18 adds hierarchical corporate models (`EnterpriseGroup`, `OrganisationHierarchy`, `OrganisationUnit`).
- **Domain Model Distribution:**
  - Phases 1–4 (Core IAM, Discovery, CRM, Telegram): `45` models
  - Phases 5–9 (Legacy AI/Workflows, Comms, Sales, CS, BI): `65` models
  - Phases 10–14 (Legacy Billing, Security, Integrations P12, Ops, Mobile): `60` models
  - Phases 15–19 (AI Intel, Revenue Growth, Integration Hub P17, Global SaaS, Support): `85` models
  - Phase 20 (Enterprise Marketing): `20` models
  - Phase 21 (Enterprise Workflows, BRMS, Saga, Approvals, AI Studio, Marketplace): `60` models
  - Phase 22 (SaaS Commercialisation, Payments, Billing, Tax, Licensing, Console, Ledger, Dunning, Contracts, Compliance Audit): `67` models
- **Option C Migration Baseline:** Consolidates Models 1–366 into `20261129235959_phase_22_stage_6_consolidated_baseline` followed by 8 additive Stage 7–14 migrations (`9` active migrations, `822` indexes, `495` foreign keys).

---

## 5. Security, Cryptographic & Privacy Architecture

- **Authentication:** `bcrypt` cost 12 password hashing, 15-minute access JWT + 7-day rotating SHA-256 refresh tokens stored in `UserSession`, 5-attempt / 15-minute lockout (`BruteForceProtectionService`), RFC 6238 HMAC-SHA1 TOTP MFA (`MfaService`, 6 digits, 30s period, ±1 step window, 8 SHA-256 recovery codes).
- **Fail-Closed Symmetric Encryption (`encryption-key.util.ts`):** Six services (`TaxProviderService`, `LicenceCryptoService`, `PaymentSecurityService`, `EnterpriseWorkflowCredentialService`, `ConnectorRegistryService`, `TelegramCryptoService`) enforce exact 32-byte AES-256-GCM keys with auth-tag verification and zero fallback. *(Remaining hygiene item `LIM-SEC-04`: `WebhookManagementService` still falls back to a literal string if `ENCRYPTION_KEY` is unset.)*
- **Asymmetric Licence Signing (`LicenceCryptoService`):** Generates Ed25519 SPKI/PKCS#8 keypairs, wraps private keys via AES-256-GCM (`LICENCE_SIGNING_MASTER_KEY`), canonicalises JSON deterministically (`canonicalizePayload`), and verifies offline/online licence digests with `crypto.timingSafeEqual`.
- **Network & AI Defenses:** Three DNS/CIDR SSRF filters (`ssrf-protection.util.ts`, `EnrichmentService.verifySsrfSafe`, `CustomApiDomainAdapter.isRestrictedHost`) blocking private/loopback/metadata ranges; three prompt-injection & SQL sanitizers (`AiGovernanceService`, `AiBiAnalystService`, `EnterpriseWorkflowAiProviderService`).
- **Privacy Engine (`DataPrivacyDsrService`):** 30-day statutory NDPA/GDPR DSR workflow performing JSON export and FK-preserving PII anonymization (`erased-<id>@deleted.flowreach.ai`).

---

## 6. Financial Precision, Tax Math & Double-Entry Ledger Architecture

- **Zero Floating-Point Monetary Errors:**
  - `packages/shared/src/utils/currency.utils.ts` handles integer minor-unit conversions and formatting across 10 currencies (`USD`, `EUR`, `GBP`, `NGN`, `CAD`, `AUD`, `GHS`, `ZAR`, `KES`, `AED`).
  - `packages/shared/src/utils/tax-math.utils.ts` and `TaxCalculationService` execute scaled `BigInt` half-up rounding with SHA-256 calculation snapshot hashing.
  - `FinancialLedgerService` enforces strict `BigInt` double-entry accounting (`totalDebits === totalCredits`) for every posted journal entry and trial balance export.
  - `BillingPdfService` renders binary vector PDF invoices and credit notes server-side using `pdfkit`.

---

## 7. Frontend SPA, PWA & Mobile Companion Architecture

- **Web SPA (`apps/web`):** Manual History API routing (`window.history.pushState` / `popstate` in `App.tsx`, no `react-router-dom`) with React `lazy()` route code-splitting and Rollup vendor chunks. `ApiClient` (`src/api/client.ts`) prefixes `/api/v1`, injects `Authorization` + `X-Tenant-Id`, unwraps `.data`, and clears auth storage on `401`. *(Known frontend defects: zero client-side RBAC filtering in `Sidebar.tsx`/`App.tsx`, `/portal` route shadow, `workflow-ai.api.ts` bypassing `apiClient`.)*
- **PWA (`apps/web/public/`):** Production-registered Service Worker (`sw.js` v1.14.0) with network-first navigation (`/offline.html` fallback), network-only `/api*` (`503` offline JSON), and stale-while-revalidate static caching.
- **Mobile (`apps/mobile`):** Custom state navigator across 6 tabs / 37 screen files. Currently requires installing native Expo packages (`expo-secure-store`, `expo-local-authentication`, `expo-notifications`, `@react-navigation/*`), replacing in-memory storage/sync stubs, and wiring APNs/FCM push before store builds (`MOBILE_CAPABILITY_REGISTER.md`).

---

## 8. Asynchronous Processing, Redis/BullMQ & Worker Architecture

- **Infrastructure Status:** Redis `7.2.17` connectivity and BullMQ `Queue` + `Worker` round-trip execution from Windows Node are **verified operational** against `flowreach-redis`.
- **Current Application Wiring (`LIM-WRK-01`/`02`):** Neither `apps/api/src` nor `apps/worker/src` currently registers `@Processor`, `WorkerHost`, `BullModule.forRoot`, `new Worker()`, or `@Cron` timers. `QueueProducerService` invokes `EmailService` synchronously, `EnterpriseWorkflowQueueService` queues in-memory, `MarketingQueueService` uses `setImmediate`, and `apps/worker`'s 17 processor classes await BullMQ subscription wiring.

---

## 9. Automated Quality Assurance & CI/CD Architecture

- **GitHub Actions (`.github/workflows/ci.yml`):** Executes workspace typechecks (`tsc --noEmit`), full Jest suites, builds, ephemeral `postgres:16-alpine` `prisma migrate deploy` assertion (`9` migrations, `>= 402` tables), and `terraform validate` (`staging` + `production`).
- **Observed Local Jest Baseline (`204` Suites, `1,192` Tests Passing):**
  - `@flowreach/api`: `159 / 159` suites (`731` tests)
  - `@flowreach/web`: `3 / 3` suites (`11` tests)
  - `@flowreach/tests`: `42 / 42` suites (`450` tests)
  - *Known E2E Config Issue:* `apps/api/test/app.e2e-spec.ts` (`jest-e2e.json`) currently fails Jest ESM transform on `node_modules/fontkit/dist/node/index.js` imported via `pdfkit`.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
