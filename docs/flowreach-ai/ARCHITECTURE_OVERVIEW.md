# FlowReach AI — Architecture Overview

> **Document Reference:** `FR-DOC-S1-003` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Split Audience — Public Architecture Summary (§2–§4) + Restricted Internal Technical & Infra Audit (§5–§7)  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Monorepo Workspace Topology (Public Summary)](#2-monorepo-workspace-topology-public-summary)
3. [Backend Modular Monolith & Request Security Pipeline](#3-backend-modular-monolith--request-security-pipeline)
4. [Data Architecture & Multi-Tenancy Model](#4-data-architecture--multi-tenancy-model)
5. [Security, Cryptographic Key Management & Privacy Controls (Internal Reference)](#5-security-cryptographic-key-management--privacy-controls-internal-reference)
6. [Asynchronous Infrastructure: Queues, Worker & Scheduling Reality](#6-asynchronous-infrastructure-queues-worker--scheduling-reality)
7. [Deployment Architecture & CI/CD Discrepancy Audit (Internal Ops)](#7-deployment-architecture--cicd-discrepancy-audit-internal-ops)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-S1-003` |
| Publication Track | Technical Documentation (`05-technical-documentation/`) |
| Canonical Source | Markdown (`docs/flowreach-ai/ARCHITECTURE_OVERVIEW.md`) |
| Confidentiality Rule | Contains zero secrets, passwords, API tokens, private keys, or live DB URLs. |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage1` | 2026-12-03 | Principal Software Architect | Verified monorepo architecture, security controls, worker state, and AWS/VPS IaC audit. |

---

## 2. Monorepo Workspace Topology (Public Summary)

FlowReach AI is structured as an npm-workspace TypeScript monorepo (`package.json`):

```mermaid
flowchart LR
  UserWeb["Web Browser / PWA<br/>(apps/web — React 18, Vite 5)"] -->|"REST JSON (/api/v1/*)<br/>Authorization: Bearer + X-Tenant-Id"| Api["NestJS API Server<br/>(apps/api — 49 Modules, 88 Controllers)"]
  UserMob["Mobile Client (Beta/Shell)<br/>(apps/mobile — Expo SDK 51)"] -->|"REST JSON + X-Client-Platform: mobile"| Api
  Api -->|"Prisma ORM 5.22"| Pg[("PostgreSQL 16<br/>402 Models, 9 Migrations")]
  Api <-->|"Shared Contracts & Utils<br/>(80 TS files)"| Shared["@flowreach/shared"]
  Worker["Worker Application<br/>(apps/worker — 17 Injectables)"] -->|"Shared Contracts"| Shared
  Api -->|"Native fetch() / nodemailer"| Ext["External Providers<br/>(OpenAI/Gemini/Anthropic, Google Places,<br/>Paystack/Stripe/Flutterwave, Telegram/WA/SMTP)"]
```

| Workspace | Package Name | Tech Stack | Role |
| :--- | :--- | :--- | :--- |
| `apps/api` | `@flowreach/api` | NestJS, TypeScript, Prisma Client, Passport JWT, `pdfkit`, `nodemailer`, Swagger (`@nestjs/swagger`) | Core API monolith, business engines, RBAC/tenant isolation, Swagger UI (`/api/docs`) |
| `apps/web` | `@flowreach/web` | React 18, TypeScript, Vite 5, Tailwind CSS, `lucide-react`, PWA (`sw.js`, `manifest.json`) | Multi-module web workspace with Rollup vendor/page code-splitting |
| `apps/worker` | `@flowreach/worker` | NestJS ApplicationContext (`WorkerModule`), 17 processor classes | Background execution scaffold (see §6 for Redis/BullMQ wiring status) |
| `apps/mobile` | `@flowreach/mobile` | React Native `0.74.5`, Expo `~51.0.0` | Companion mobile shell with 37 screen files (see `MOBILE_CAPABILITY_REGISTER.md`) |
| `packages/shared` | `@flowreach/shared` | Pure TypeScript (`tsc`) | 80 files of shared DTO interfaces, RBAC enums, queue names, DAG validation, tax/currency math |
| `tests/` | `@flowreach/tests` | Jest, `@nestjs/testing` | 41 integration specs + 1 E2E spec (42 suites, 450 Jest tests passing) |

---

## 3. Backend Modular Monolith & Request Security Pipeline

In `apps/api/src/main.ts`, NestJS configures:
- **Global URI Prefix:** `app.setGlobalPrefix('api/v1')` (line 26). *(Note: 25 controllers explicitly declare `'api/v1...'` in `@Controller(...)`, producing effective paths `/api/v1/api/v1/...`, and 4 declare `'api/...'` -> `/api/v1/api/...` — see [`KNOWN_LIMITATIONS.md`](./KNOWN_LIMITATIONS.md).)*
- **Global Pipes & Interceptors:** Strict `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, global `AllExceptionsFilter` + `HttpExceptionFilter`, `TransformInterceptor`, and `SecurityHeadersInterceptor` (setting `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `CSP`, `Referrer-Policy`, `Permissions-Policy`, removing `X-Powered-By`).
- **Rate Limiting:** `ThrottlerModule.forRoot` configured globally in `AppModule` (`ttl: 60000` ms, `limit: 100`).
- **OpenAPI / Swagger UI:** Mounted at `/api/docs` with Bearer Auth enabled.

### Request Guard Execution Pipeline

```mermaid
flowchart TD
  Req["Incoming HTTP Request"] --> Route{"Public Endpoint?<br/>(@Public() decorator)"}
  Route -- Yes --> Ctrl["Controller Handler"]
  Route -- No --> OpenApi{"Open API Route?<br/>(OpenApiAuthGuard)"}
  OpenApi -- Yes --> KeyCheck["Validate fr_live_* API Key (SHA-256)<br/>or fr_tok_* OAuth2 Token + Scopes"] --> Ctrl
  OpenApi -- No --> Jwt["JwtAuthGuard<br/>(Passport JWT -> Hydrate User, Orgs, Roles, Permissions)"]
  Jwt --> Tenant["TenantGuard<br/>(Extract orgId from param / x-tenant-id / body / query / user.activeOrg;<br/>Verify active OrganisationMember; isSuperAdmin bypasses)"]
  Tenant --> Perm["PermissionsGuard<br/>(Match @Permissions vs UserRole -> RolePermission -> Permission;<br/>isSuperAdmin bypasses)"]
  Perm --> Ent["Optional: EntitlementGuard / SuperAdminGuard / assertSuperAdmin()"]
  Ent --> Ctrl
```

*(Note: Authentication details inside `AuthService` (`apps/api/src/modules/auth/auth.service.ts`) enforce `bcrypt` cost factor 12 password hashing, SHA-256 hashed refresh token rotation inside `UserSession`, 5-attempt / 15-minute brute-force account lockouts, and TOTP MFA challenge checks when `mfaSecret` is present.)*

---

## 4. Data Architecture & Multi-Tenancy Model

- **Engine:** PostgreSQL 16 accessed via Prisma (`apps/api/prisma/schema.prisma`, 9,756 lines).
- **Schema Size:** **402 `model` blocks** and **3 `enum` definitions** (`OrganisationStatus`, `MemberStatus`, `InvitationStatus`). Other workflow/status columns use validated strings matching `@flowreach/shared` constants.
- **Migration Chain ("Option C"):**
  - During Phase 22 Stage 7.11B/7.11D, 12 fragmented historical migrations were archived to `apps/api/prisma/migrations_archive_pre_option_c/` (resolving missing Phase 1–20 baseline SQL and lexical migration-order defects).
  - The current active chain in `apps/api/prisma/migrations/` comprises **`9` sequential migrations** starting from consolidated baseline `20261129235959_phase_22_stage_6_consolidated_baseline` (366 tables) through `20261207_phase_22_stage_14_security_compliance_audit` (402 tables, 822 indexes, 495 foreign keys).
- **Multi-Tenant Isolation:**
  - Tenant-scoped domain models carry `organisationId` foreign keys, enforced at request boundaries by `TenantGuard` + service-level `where: { organisationId }` scoping.
  - Hierarchical multi-tenancy models (`EnterpriseGroup`, `OrganisationHierarchy`, `OrganisationUnit`, `OrganisationUnitMembership`) exist in Phase 18 (`GlobalSaasModule`).
- **Offline Boot Tolerance (`PrismaService`):**
  - `apps/api/src/prisma/prisma.service.ts` catches initial `$connect()` failure and logs a warning so the Nest application can still boot Swagger/health diagnostics in offline development environments; similarly, all 17 `onModuleInit()` startup hooks across modules now catch database unavailability gracefully.

---

## 5. Security, Cryptographic Key Management & Privacy Controls (Internal Reference)

### Cryptographic Key Hardening (`6 / 6` Fail-Closed + `1` Legacy Gap)
`apps/api/src/common/crypto/encryption-key.util.ts` provides `resolveValidated32ByteKey()`, enforcing exact 32-byte keys (64 hex chars or 44 base64 chars) with zero fallback to `JWT_SECRET` or hardcoded literals:

| Service | File | Env Variable | Cipher / Scheme | Fail-Closed? |
| :--- | :--- | :--- | :--- | :--- |
| `TaxProviderService` | `modules/tax/services/tax-provider.service.ts` | `TAX_PROVIDER_ENCRYPTION_KEY` | AES-256-GCM (12B IV) | **Yes** |
| `LicenceCryptoService` | `modules/enterprise-licensing/services/licence-crypto.service.ts` | `LICENCE_SIGNING_MASTER_KEY` | AES-256-GCM + Ed25519 keys | **Yes** |
| `PaymentSecurityService` | `modules/payment-engine/services/payment-security.service.ts` | `PAYMENT_ENCRYPTION_KEY` | AES-256-GCM (16B IV) + HMAC | **Yes** |
| `EnterpriseWorkflowCredentialService` | `modules/enterprise-workflows/services/enterprise-workflow-credential.service.ts` | `WORKFLOW_CREDENTIAL_KEY` | AES-256-GCM (16B IV) | **Yes** |
| `ConnectorRegistryService` | `modules/integrations/services/connector-registry.service.ts` | `CONNECTOR_ENCRYPTION_KEY` (or `ENCRYPTION_KEY`) | AES-256-GCM (16B IV) | **Yes** |
| `TelegramCryptoService` | `modules/telegram/services/telegram-crypto.service.ts` | `TELEGRAM_CRYPTO_KEY` | AES-256-GCM (12B IV) | **Yes** |
| `WebhookManagementService` | `modules/integrations/services/webhook-management.service.ts` | `ENCRYPTION_KEY` -> literal fallback | AES-256-GCM (SHA-256 derived) | **No** (legacy fallback literal present) |

### Additional Implemented Application Defenses
- **RFC 6238 TOTP MFA (`MfaService`):** 20-byte base32 TOTP secret, 6-digit / 30s window, 8 SHA-256 hashed recovery codes. *(Note: `MfaRequiredGuard` checks `user.isMfaVerified === false`, though `JwtStrategy.validate()` does not currently populate `isMfaVerified`.)*
- **SSRF Protection:** DNS-resolving private-IP/loopback/metadata blockers implemented in `ssrf-protection.util.ts`, `EnrichmentService.verifySsrfSafe()`, and `CustomApiDomainAdapter.isRestrictedHost()`. *(Note: `GenericWebhookConnector.executeAction()` itself does not invoke `validateDestinationUrl()` directly.)*
- **Prompt Injection Defense:** Regex signature detection & alert logging in `AiGovernanceService`, SQL/prompt blocking in `AiBiAnalystService`, and length/marker/secret redaction in `EnterpriseWorkflowAiProviderService`.
- **NDPA / GDPR DSR Engine:** `DataPrivacyDsrService` creates 30-day SLA data subject requests (`GDPR_NDPA`) supporting user/lead JSON export and non-FK-breaking anonymization (`erased-<id>@deleted.flowreach.ai`).
- **Four-Eyes Governance:** `MakerCheckerApprovalService` rejects self-approval (`requestedByUserId === reviewerUserId` throws `ForbiddenException`), and `AdminImpersonationService` logs bounded 5–60 minute impersonation sessions to `SaasAdminAuditEvent`. *(Note: Auth JWT issuance/guard consumption is not yet wired to impersonation tokens.)*

---

## 6. Asynchronous Infrastructure: Queues, Worker & Scheduling Reality

Despite listing `bullmq` and `ioredis` in `apps/api/package.json` and `apps/worker/package.json`:
1. **Zero `@Processor`, `WorkerHost`, `BullModule.forRoot`, `new Queue()`, or `new Worker()` instances** exist in either `apps/api/src` or `apps/worker/src`.
2. **`QueueProducerService` (`apps/api/src/modules/queues/queue-producer.service.ts`):** Calls `EmailService.sendEmail()` synchronously in-process and returns synthetic status objects for `audit.queue` and `discovery.queue`.
3. **In-Memory / `setImmediate` Dispatch:** `EnterpriseWorkflowQueueService` stores execution, step, saga, and recovery jobs in local JS arrays (backed by `EnterpriseWorkflowDeadLetter` DB persistence); `MarketingQueueService` schedules batch dispatches via Node `setImmediate()`.
4. **No Active Cron Pollers:** Zero `@Cron` decorators or `setInterval` loops exist in `apps/api` or `apps/worker` (`EnterpriseWorkflowScheduleService` provides cron calculation and `processDueSchedules()`, invoked on demand rather than by a running daemon scheduler).
5. **`apps/worker` (`apps/worker/src/processors/`):** Houses 17 plain `@Injectable()` processor classes registered in `WorkerModule`. Aside from `WorkflowExecutionProcessor` logging and returning `OK` without execution engine wiring, these classes serve as injectable worker scaffolds pending Redis/BullMQ queue subscription wiring.

---

## 7. Deployment Architecture & CI/CD Discrepancy Audit (Internal Ops)

The repository provides **three** deployment topologies alongside GitHub Actions CI/CD (`.github/workflows/`):

| Topology | Directory | Current Repository State & Critical Discrepancies |
| :--- | :--- | :--- |
| **GitHub Actions CI** | `.github/workflows/ci.yml` | Runs workspace typechecks, Jest tests (`api`, `web`, `tests`), builds, ephemeral `postgres:16-alpine` migration assertion (`9` migrations, `>= 402` tables), and `terraform validate` (`staging` + `production`). |
| **AWS ECS + RDS + ElastiCache (Terraform)** | `infrastructure/terraform/` + `cd-staging.yml` + `cd-production.yml` | **Not yet provisioned** (no `.tfstate` files). **Inspected IaC defects:** (1) `modules/ecs/main.tf` defines **no `environment` or `secrets` blocks** on `api`/`worker` containers (missing DB/Redis/JWT/6 encryption keys); (2) `cd-staging/production.yml` execute `prisma migrate deploy` from GitHub-hosted runners, whereas `modules/{vpc,rds,security}` block external `5432` ingress (`ecs_sg` only, non-public RDS); (3) `modules/alb/main.tf` omits `/api/*` listener rules when `certificate_arn == ""` (HTTP-only mode); (4) `cd-production.yml` Trivy scan is non-blocking (`exit-code: '0'`) and auto-rollback only reverts the `api` service. |
| **Single-VPS Docker Compose + Caddy** | `infrastructure/vps/` + `cd-vps.yml` | Self-contained 5-container stack (`caddy` auto-HTTPS, `web`, `api`, `worker`, one-shot `migrate`, `postgres:16-alpine`, `redis:7.2-alpine`) plus `generate-env.sh` generating all 6 fail-closed 32-byte keys. Structurally consistent, though single-node (no Multi-AZ HA) and requires manual trigger (`workflow_dispatch`) or SSH setup. |
| **Local / Sim Docker Compose** | `infrastructure/docker/` | `docker-compose.yml` provides local dev PG16/Redis/Mailhog. **`docker-compose.prod.yml` defects:** mounts `init.sql` granting to `flowreach_dev`/`flowreach_db` while creating `flowreach_prod`/`flowreach_prod_db`, lacks a `migrate` step, and omits the 6 mandatory encryption keys. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
