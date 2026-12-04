# FlowReach AI — Known Limitations Register

> **Document Reference:** `FR-DOC-S1-010` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Rule:** Records verified limitations observed directly in code, configs, and test audits without applying unapproved edits during Stage 1.  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Routing, API & Frontend Limitations](#1-routing-api--frontend-limitations)
2. [Authentication, RBAC & Multi-Tenant Limitations](#2-authentication-rbac--multi-tenant-limitations)
3. [Workers, Queues, Scheduling & Background Processing](#3-workers-queues-scheduling--background-processing)
4. [AI Services, Integrations, Payment & Tax Limitations](#4-ai-services-integrations-payment--tax-limitations)
5. [Mobile & PWA Limitations](#5-mobile--pwa-limitations)
6. [Infrastructure, CI/CD & Live Database Limitations](#6-infrastructure-cicd--live-database-limitations)
7. [Historical Documentation & Test-Reporting Discrepancies](#7-historical-documentation--test-reporting-discrepancies)

---

## 1. Routing, API & Frontend Limitations

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-API-01` | **High** | **Double `/api/v1/api/v1/` Route Prefix on 25 Controllers** | `main.ts:26` sets `setGlobalPrefix('api/v1')`, while 25 controllers (`collections-dunning`, `compliance-audit`, `customer-billing`, `customer-portal`, `enterprise-contracts`, `enterprise-licensing`, 6 `enterprise-workflows` controllers, `OpenApiV1Controller`, `EnterpriseIntegrationHubController`, `payment-engine`, `revenue-intelligence`, `saas-admin-console`, `tax`) declare `@Controller('api/v1/...')`. Four legacy integration controllers also mount at `/api/v1/api/...`. Note: Removing `'api/v1/'` from `CustomerBillingController` creates an overlap with Phase 10 `BillingController` on `GET /billing/invoices` unless unified carefully. |
| `LIM-WEB-01` | **High** | **`workflow-ai.api.ts` Omits Auth & Tenant Headers** | `apps/web/src/api/workflow-ai.api.ts:19` uses raw `fetch('/api/v1/enterprise-workflows/ai/...')` instead of `apiClient`, sending neither `Authorization: Bearer` nor `X-Tenant-Id`. |
| `LIM-WEB-02` | **Medium** | **Sidebar `/portal` Link Shadowed by Public Portal** | `App.tsx:277` intercepts `/portal*` publicly for Phase 8 `CustomerPortalPage`, making `CustomerCommercialPortalPage` unreachable via Sidebar `/portal` (only reachable via `/self-service`). |
| `LIM-WEB-03` | **Medium** | **Unrouted & Omitted Web Pages** | `CommercialCatalogueAdminPage.tsx` (plus 5 standalone workflow pages) is not wired into `App.tsx`; `/support`, `/global-admin`, `/admin/subscriptions`, `/admin/payments`, and `/self-service` lack `Sidebar.tsx` entries. |
| `LIM-WEB-04` | **Low** | **Authenticated `/login` & Empty Roadmap Header** | Navigating to `/login` while signed in renders `DashboardPage` without `AppLayout`; `Sidebar.tsx` renders an `"Upcoming Modules (Roadmap)"` heading over an empty `[]` array; `TopNavbar.tsx` notification bell has no popover handler. |

---

## 2. Authentication, RBAC & Multi-Tenant Limitations

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-SEC-01` | **Medium** | **Zero Client-Side Role Filtering in Web UI** | `Sidebar.tsx` and `App.tsx` render all 15 sections (69 links), including Cloud Current `SUPER_ADMIN` consoles, to every signed-in user (server-side APIs still block unauthorized calls with `403`). |
| `LIM-SEC-02` | **Medium** | **`MfaRequiredGuard` `isMfaVerified` Flag Unpopulated** | `JwtStrategy.validate()` does not populate `user.isMfaVerified`; login-time MFA check in `AuthService` enforces TOTP, while route-level `MfaRequiredGuard` cannot distinguish MFA-verified JWTs reliably. |
| `LIM-SEC-03` | **Medium** | **Admin Impersonation Auth Flow Incomplete** | `AdminImpersonationService` records bounded 5–60 min impersonation sessions in DB, but `AuthService`/`JwtStrategy` does not mint or consume impersonation tokens. |
| `LIM-SEC-04` | **Medium** | **Webhook Secret Encryption Uses Legacy Fallback Literal** | `WebhookManagementService` (`webhook-management.service.ts:22-59`) falls back to a literal string if `ENCRYPTION_KEY` is unset (unlike the 6 fail-closed `32`-byte key services). `GenericWebhookConnector` also skips `validateDestinationUrl()` SSRF validation. |
| `LIM-SEC-05` | **Low** | **No Explicit Marketing / HR / Support System Roles** | `RoleCode` only seeds `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`; missing personas must use custom tenant roles via `RolesController`. |

---

## 3. Workers, Queues, Scheduling & Background Processing

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-WRK-01` | **High** | **No Active Redis/BullMQ Workers or `@Cron` Poll Loops** | Neither `apps/api/src` nor `apps/worker/src` instantiates `@Processor`, `WorkerHost`, `BullModule.forRoot`, `new Queue()`, `new Worker()`, or `@Cron`. `QueueProducerService` sends email synchronously and stubs audit/discovery queues; `EnterpriseWorkflowQueueService` uses in-memory arrays; `MarketingQueueService` uses `setImmediate`; `apps/worker` `WorkflowExecutionProcessor` is a no-op stub. |
| `LIM-WRK-02` | **High** | **Scheduled Workflows, Dunning Retries & Threat Scans Not Auto-Polled** | Cron parser `EnterpriseWorkflowScheduleService` and worker processors (`CustomerRenewalProcessor`, `SaasSubscriptionProcessor`, `SecurityThreatMonitorProcessor`, `AnalyticsAggregationProcessor`) require external/scheduled invocation — no daemon timer ticks automatically. |

---

## 4. AI Services, Integrations, Payment & Tax Limitations

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-AI-01` | **Medium** | **7 AI Classes Never Invoke External LLMs + No `tools` in Telegram OpenAI Call** | `AiBiAnalystService`, `SalesAssistantService`, `AiSupportHelpdeskService`, `AiContentStudioService` (saves `modelUsed: 'gpt-4o'`), `AiMarketingStrategyService`, `AiCustomerSuccessAgentService`, and `AiCustomerSupportAgentService` read `OPENAI_API_KEY` into a property without calling `fetch`. `AiOrchestratorService` uses static regex/constants. `BusinessDecisionService` & `ModelGovernanceService.getCostBreakdown()` return seeded/hardcoded metrics. `TelegramAiAssistantService.executeOpenAiToolLoop()` calls OpenAI without `tools` definitions. |
| `LIM-INT-01` | **High** | **Enterprise Workflow Action & Marketing Dispatch Simulations** | In Phase 21, 6 of 7 internal domain adapters (`Finance`, `Sales`, `Marketing`, `Support`, `Operations`, `HR`) are simulated stubs (`CrmDomainAdapter` touches Prisma only for `update_lead_score`); only `CustomApiDomainAdapter` makes real HTTP requests. In Phase 20, `MultichannelDispatcherService.executeProviderSend()` returns fake `msg_*` IDs and `MarketingJourneyService` skips `action`/`condition` nodes. |
| `LIM-INT-02` | **Medium** | **Third-Party Connectors Mix Real HTTP & Simulation Stubs; Missing Airtable/Resend** | `Jira`, `Mailchimp`, and `QuickBooks` sync/actions are simulated stubs; `Salesforce`, `Shopify`, `Twilio` mix HTTP + mock fallbacks; `Airtable` and `Resend` do not exist in code. |
| `LIM-FIN-01` | **High** | **External Tax Providers, Tax ID Verification & PayPal/Adyen Unimplemented** | `STRIPE_TAX`, `AVALARA`, `TAXJAR`, `VERTEX`, EU `VIES`, `PayPal`, and `Adyen` have no HTTP adapters (native `MANUAL_ENGINE` `BigInt` tax math and Paystack/Stripe/Flutterwave payment adapters are implemented). |

---

## 5. Mobile & PWA Limitations

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-MOB-01` | **High** | **Native Dependencies, Persistent Storage & Push Unwired** | `apps/mobile` lacks `@react-navigation`, `expo-secure-store`, `expo-local-authentication`, `expo-notifications`, `eas.json`, `./assets/notification.wav`, and real PNG assets (`70`-byte stubs). Auth tokens & offline drafts reside in memory only, `biometricLogin()` is a mock check, failed login silently grants mock admin offline access, 16 of 37 screens are static local state, `api.service.ts` hardcodes `localhost:3000`, and `MobilePushService.sendToProvider()` logs without calling APNs/FCM/Expo. |
| `LIM-PWA-01` | **Low** | **Manifest Shortcut Mismatch & Missing `vite.svg`** | `apps/web/public/manifest.json` links to `/pipeline`, `/leads`, `/agents`, `/analytics` (falling through to `DashboardPage`); `index.html` references missing `/vite.svg`. |

---

## 6. Infrastructure, CI/CD & Live Database Limitations

| ID | Severity | Limitation | Evidence & Impact |
| :--- | :---: | :--- | :--- |
| `LIM-INF-01` | **High** | **Live Production Database Not Yet Migrated (`DB-01`) & No Live AWS State** | Local workstation lacks PostgreSQL/Redis/Docker (`apps/api` boots in offline-DB mode taking ~1.5–2.5 min while seeders hit `localhost:5432` timeouts). CI validates `9` migrations cleanly on ephemeral `postgres:16-alpine`, **but** target staging/prod DB deployment (`prisma migrate deploy`) remains pending. |
| `LIM-INF-02` | **High** | **Terraform AWS ECS/RDS/ALB Gaps** | `infrastructure/terraform/modules/ecs/main.tf` omits container `environment`/`secrets` definitions (including the 6 mandatory fail-closed encryption keys); `cd-{staging,production}.yml` run migrations from GitHub runners unreachable from private RDS; `modules/alb/main.tf` omits `/api/*` routing when HTTPS ACM cert is unset; `cd-production.yml` rolls back only `api` on failure. |
| `LIM-INF-03` | **Medium** | **`docker-compose.prod.yml` Config Mismatches** | Mounts `init.sql` (which grants to `flowreach_dev`/`flowreach_db` while composing `flowreach_prod`), lacks a `migrate` service, and omits the 6 mandatory encryption keys (use `infrastructure/vps/docker-compose.vps.yml` instead for single-node Docker). |

---

## 7. Historical Documentation & Test-Reporting Discrepancies

- **Phase 20 Marketing (`116/116` Claim):** `PHASE_20_END_TO_END_TEST_REPORT.md` table rows sum to **`118`**, while static test counts across the actual referenced specs sum to **`117`**. Web/mobile checks were compile checks (`N/A` tests), not UI/device E2E suites.
- **Phase 21 Workflows (`PHASE_21_FINAL_TEST_VERIFICATION_REPORT.md` & `STAGE_14`):** Cited **`5` non-existent API spec files**, diverged from real test counts across 20 of 26 integration files and most API files (`ast-expression` has **20** real tests vs **4** reported), Stage 12 reported `260` tests while listing files summing to `211`, and Phase 21 reports falsely claimed passing `apps/web` tests before `apps/web/src/__tests__/` existed.
- **Stage 16 Terraform Note Stale:** `PHASE_22_STAGE_16` noted only partial `staging/main.tf` wiring; later commit `f6a380d` completed staging Terraform modules/outputs.
- **Authoritative Current Baseline:** Direct Jest execution in this session confirmed **`204` suites / `1,192` passing tests** (`159/731` API + `3/11` Web + `42/450` Integration/E2E), `0` Worker tests, and `0` Mobile tests.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
