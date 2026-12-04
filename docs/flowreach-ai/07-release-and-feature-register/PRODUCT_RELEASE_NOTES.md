# FlowReach AI — Product Release Notes

> **Document Reference:** `FR-DOC-REL-001` | **Version:** `2.22.0+stage7` | **Status:** `Draft — Stage 7 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Canonical Source:** `docs/flowreach-ai/07-release-and-feature-register/PRODUCT_RELEASE_NOTES.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Current Release Summary (`v2.22.0` + Post-Tag Hardening `9271b1d`)](#2-current-release-summary-v2220--post-tag-hardening-9271b1d)
3. [Major Capabilities Delivered (Phases 1–22)](#3-major-capabilities-delivered-phases-122)
4. [Infrastructure, Build & Runtime Stability Fixes (`93f37ae` – `9271b1d`)](#4-infrastructure-build--runtime-stability-fixes-93f37ae--9271b1d)
5. [Database & Migration Notes (`Option C` 9-Migration Baseline)](#5-database--migration-notes-option-c-9-migration-baseline)
6. [Automated Verification & Test Baseline](#6-automated-verification--test-baseline)
7. [Known Limitations in This Release](#7-known-limitations-in-this-release)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-REL-001` |
| Publication Track | `07-release-and-feature-register/` (Stage 7 Deliverable 4 of 4) |
| Git Tag / HEAD Verified | Tag `v2.22.0` (`e6f21cb`) through `main` (`9271b1d`) |
| Feature Classification Source | [`VERIFIED_FEATURE_REGISTER.md`](../VERIFIED_FEATURE_REGISTER.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `2.22.0+stage7` | 2026-12-04 | Release Management & QA Audit | Consolidated verified release notes through Phase 22 Stage 16, Single-VPS kit, runtime startup fixes, and live PostgreSQL 16 verification. |

---

## 2. Current Release Summary (`v2.22.0` + Post-Tag Hardening `9271b1d`)

FlowReach AI **v2.22.0** marks the completion of the 16-stage **Phase 22 Enterprise SaaS Commercialisation** milestone alongside full monorepo build hardening, a turnkey Single-VPS Docker/Caddy production deployment kit, fail-closed 32-byte encryption across all 6 core secret vaults, and live PostgreSQL 16 migration & seed verification (`402` domain tables across `9` sequential migrations).

---

## 3. Major Capabilities Delivered (Phases 1–22)

- **Core Platform, Multi-Tenancy & RBAC (Phases 1 & 11):** Tenant-isolated NestJS API (`49` modules, `88` controllers), `7` system roles (`94` permissions) + custom tenant role creation, RFC 6238 TOTP MFA with 8 recovery codes, brute-force lockouts, global HTTP security headers, DNS SSRF guards, prompt injection sanitization, and 30-day NDPA/GDPR Data Subject Request export & anonymization.
- **Discovery, CRM & Sales Execution (Phases 2, 3 & 7):** Natural-language Business Discovery (`Google Places v1` + `OpenStreetMap`), 8-stage B2B Kanban pipelines, weighted ICP scoring, non-destructive deduplication, 13-stage deal management, decimal quotations, and 14-section proposals.
- **Channels, Customer Success & Support (Phases 4, 6, 8 & 19):** Multi-bot Telegram integration (`TELEGRAM_CRYPTO_KEY`), Meta WhatsApp Cloud API (`v20.0`) & SMTP Email outreach, Customer 360, SLA ticketing with business-hours/holiday pauses, versioned Knowledge Base, and Support AI Modes A/B/C with emergency shutoff.
- **BI, AI Intelligence & Revenue Growth (Phases 9, 15 & 16):** Safe zero-SQL AI BI Analyst, probabilistic forecasting, server-enforced AI Autonomy Levels `0–4`, and collected revenue analytics.
- **Enterprise Marketing & Workflow Automation (Phases 20 & 21):** Brand voice profiles, A/B experiments, attribution, visual DAG Workflow Studio (`14` node archetypes), structural DAG validation, SHA-256 versioning, zero-`eval` sandboxed AST business rules & decision tables, HITL approvals & SLA escalations, Saga rollback ledger, encrypted credential vault (`WORKFLOW_CREDENTIAL_KEY`), and Workflow Marketplace.
- **Enterprise SaaS Commercialisation (Phase 22 — Stages 1–16):** Commercial catalogue & multi-currency price books, subscription lifecycle provisioning, Paystack/Stripe/Flutterwave payment processing & idempotent refunds, vector PDF invoices & credit notes (`pdfkit`), deterministic `BigInt` global VAT/GST compliance (`MANUAL_ENGINE`), Ed25519 online/offline enterprise licensing (`LICENCE_SIGNING_MASTER_KEY`), Cloud Current SaaS Admin Console with 4-eyes Maker-Checker & impersonation ledger, balanced `BigInt` double-entry financial ledger, dunning notifications, enterprise contracts, and automated Compliance & Audit checks.

---

## 4. Infrastructure, Build & Runtime Stability Fixes (`93f37ae` – `9271b1d`)

- **Single-VPS Production Kit (`93f37ae`):** Added `infrastructure/vps/` (`docker-compose.vps.yml`, `Caddyfile` auto-HTTPS, `.env.vps.example`, `bootstrap-vps.sh`, `generate-env.sh`, `deploy.sh`, `backup.sh`, `restore.sh`, and `.github/workflows/cd-vps.yml`).
- **NestJS Production Output Fix (`03a618d` & `9271b1d`):** Set `"rootDir": "./src"` and `"incremental": false` in `apps/api/tsconfig.json` and `apps/worker/tsconfig.json` (plus ignored `*.tsbuildinfo`) so repeated `nest build` runs reliably emit `dist/main.js` and all module artifacts cleanly.
- **Payment Engine DI Self-Alias Fix (`9271b1d`):** Removed redundant `useExisting` self-alias for `PaymentGatewayConfigService` in `payment-engine.module.ts` that crashed production API bootstrap.
- **Graceful Offline-DB Seeder Guards (`9271b1d`):** Added `try/catch` warning guards around startup `onModuleInit()` database seeders in `PaymentGatewayConfigurationService`, `AlertIncidentService`, `BackupRecoveryService`, `CostResourceService`, and `DeploymentManagerService`.
- **Vite Code-Splitting & Web Jest Suite (`e6f21cb`):** Added Rollup vendor/route code-splitting and real `@flowreach/web` Jest tests (`3` suites / `11` tests).

---

## 5. Database & Migration Notes (`Option C` 9-Migration Baseline)

- Superseded fragmented pre-Stage-7 migrations (`12` folders) remain archived with SHA-256 manifests in `apps/api/prisma/migrations_archive_pre_option_c/`.
- Active sequential migration chain (`apps/api/prisma/migrations/`): **`9` migrations** (`20261129235959_phase_22_stage_6_consolidated_baseline` through `20261207_phase_22_stage_14_security_compliance_audit`) yielding **`402` domain tables** (`403` public tables including `_prisma_migrations`), **`822` indexes**, and **`495` foreign keys**.
- Verified live against both GitHub Actions ephemeral `postgres:16-alpine` and local WSL 2 `PostgreSQL 16.16` (`prisma migrate deploy` + idempotent `npm run prisma:seed`).

---

## 6. Automated Verification & Test Baseline

Directly verified against the current release codebase (`0` failures across unit & integration workspaces):
- **Monorepo Builds:** `@flowreach/shared`, `@flowreach/api`, `@flowreach/worker`, `@flowreach/web` (`vite build`) — all exited `0`.
- **Automated Jest Baseline (`204` Suites, `1,192` Tests Passed):**
  - `@flowreach/api`: `159 / 159` suites, **`731 / 731`** tests
  - `@flowreach/web`: `3 / 3` suites, **`11 / 11`** tests
  - `@flowreach/tests`: `42 / 42` suites, **`450 / 450`** tests
- **Known E2E Test Harness Caveat:** `apps/api/test/app.e2e-spec.ts` (`jest-e2e.json`) fails ESM transform on `fontkit` via `pdfkit`.

---

## 7. Known Limitations in This Release

Operators and customers should review [`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md) prior to production rollout. Key open items:
1. **`LIM-API-01`:** `25` NestJS controllers declare `@Controller('api/v1/...')` alongside global `setGlobalPrefix('api/v1')` (affecting Phase 22 `/self-service`, `/billing/overview`, `/admin/console`, and `OpenApiV1Controller`).
2. **`LIM-WEB-01` / `LIM-WEB-02` / `LIM-SEC-01`:** `workflow-ai.api.ts` omits auth headers; Sidebar `/portal` is shadowed by public Phase 8 portal (use `/self-service`); Web Sidebar does not hide admin sections client-side.
3. **`LIM-WRK-01` / `LIM-WRK-02`:** Redis/BullMQ is verified at the infra layer, but application workers and `@Cron` schedulers are not yet bound (`apps/worker` processors are scaffolds).
4. **`LIM-INT-01` / `LIM-FIN-01`:** `6/7` workflow internal domain adapters, Phase 20 marketing bulk dispatch, and `Jira`/`Mailchimp`/`QuickBooks` sync/actions are simulated; external tax APIs (`Avalara`, `Stripe Tax`, `TaxJar`, `Vertex`, `VIES`) and `PayPal`/`Adyen`/`Airtable`/`Resend` are unimplemented.
5. **`LIM-MOB-01` / `LIM-INF-02`:** `apps/mobile` is a pre-release Expo prototype lacking native packages and APNs/FCM push; AWS Terraform ECS container env/secrets and private-RDS migration runners require completion prior to AWS rollout.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
