# FlowReach AI — Complete Module, Navigation, Route, API & Model Inventory

> **Document Reference:** `FR-DOC-S1-005` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Module Inventory Summary](#1-module-inventory-summary)
2. [Backend Module-by-Module Inventory (49 NestJS Modules, 88 Controllers)](#2-backend-module-by-module-inventory-49-nestjs-modules-88-controllers)
3. [Exact Web Application Sidebar Menu Structure (`Sidebar.tsx`)](#3-exact-web-application-sidebar-menu-structure-sidebartsx)
4. [Complete Web Frontend Route Map (`App.tsx` & 92 Page Files)](#4-complete-web-frontend-route-map-apptsx--92-page-files)
5. [Unrouted Web Pages, Route Conflicts & Client API Notes](#5-unrouted-web-pages-route-conflicts--client-api-notes)

---

## 1. Module Inventory Summary

- **Backend (`apps/api/src/app.module.ts`):** `49` feature modules (`44` controller-exposing modules + `5` service-only modules), `88` NestJS controllers (`63` standard relative prefixes mounted under `/api/v1/...`, `25` double-prefixed `@Controller('api/v1...')` mounted under `/api/v1/api/v1/...`, plus `4` in `integrations` using `'api/...'` mounted under `/api/v1/api/...` counted within the 63).
- **Database (`apps/api/prisma/schema.prisma`):** `402` models and `3` enums across `9` active migrations.
- **Web (`apps/web/src/`):** `15` active Sidebar sections (`69` menu links) + `1` empty `"Roadmap"` placeholder section; `92` page component files (`83` top-level + `9` in `workflow-studio/`); `15` API client files.
- **Mobile (`apps/mobile/src/`):** `6` bottom tabs, `35` stack route cases, `37` screen `.tsx` files (`15` API-backed w/ offline fallbacks, `6` aliases, `16` hardcoded/local-state).

---

## 2. Backend Module-by-Module Inventory (49 NestJS Modules, 88 Controllers)

| # | NestJS Module | Purpose & Business Value | Controllers (`@Controller(...)`) | Primary Roles & Key Permissions | Key DB Models (Scope) | AI / Mobile / Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `AuthModule` | User registration, JWT login/refresh, email verification, password reset, org switch | `auth` (`AuthController`) | Public auth routes + `@UseGuards(JwtAuthGuard)` | `User`, `UserSession`, `EmailVerificationToken`, `PasswordResetToken` | No AI; Mobile `LoginScreen` (**B**) |
| 2 | `UsersModule` | User profile & account management | `users` (`UsersController`) | Authenticated user / `users:read`, `users:manage` | `User` | No AI; Mobile profile (**B**) |
| 3 | `OrganisationsModule` | Tenant workspace CRUD & org setup | `organisations` (`OrganisationsController`) | `ORG_OWNER`..`STAFF` (`org:read`, `org:manage`) | `Organisation`, `OrganisationMember` | No AI; Mobile `ProfileOrg`/`TenantSwitcher` (**B**) |
| 4 | `MembersModule` | Team member invitations & org membership management | `organisations/:orgId/members` | `ORG_OWNER`, `ORG_ADMIN` (`members:read`, `members:manage`) | `OrganisationMember`, `OrganisationInvitation` | No AI (**B**) |
| 5 | `RolesModule` | System & custom tenant RBAC roles and permission assignment | `roles` (`RolesController`) | `ORG_OWNER`, `ORG_ADMIN`, `MANAGER` (`roles:read`, `roles:manage`) | `Role`, `Permission`, `RolePermission`, `UserRole` | No AI (**B**) |
| 6 | `AuditModule` | Tenant security & mutation audit trail logs | `audit-logs` (`AuditController`) | `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER` (`audit:read`) | `AuditLog` | No AI (**B**) |
| 7 | `HealthModule` | Container readiness/liveness/deep DB diagnostics | `health` (`HealthController`) | `@Public()` | Read check via Prisma | No AI (**A** local liveness / **B** deep DB) |
| 8 | `CategoriesModule` | Business industry category taxonomy | `categories` (`CategoriesController`) | Public/Auth taxonomy read | `BusinessCategory` | No AI (**B**) |
| 9 | `LocationsModule` | Country & geographic location lookup | `locations` (`LocationsController`) | Public/Auth taxonomy read | `Country`, `GeographicLocation` | No AI (**B**) |
| 10 | `ProvidersModule` | External discovery provider adapters (Google Places v1, OSM Nominatim, Mock) | `providers` (`ProvidersController`) | Discovery / Admin | `BusinessProviderRecord`, `ProviderUsageRecord` | Google Places API key optional (**B**) |
| 11 | `DiscoveryModule` | NL prospect search jobs, saved businesses, enrichment triggers | `discovery` (`DiscoveryController`) | `discovery:read`, `discovery:search`, `discovery:manage` | `DiscoverySearch`, `DiscoverySearchJob`, `BusinessProfile`, `SavedBusiness`, `ProspectRecord` | Uses `SearchInterpreterService` (OpenAI + fallback) (**B**) |
| 12 | `AiInterpreterModule` | *Service-only:* Converts NL queries into structured search JSON | *None* | Internal (`DiscoveryModule`) | None | OpenAI `gpt-4o-mini` + regex/rule fallback (**B**) |
| 13 | `EnrichmentModule` | *Service-only:* SSRF-safe domain/company enrichment fetcher | *None* | Internal (`DiscoveryModule`) | `BusinessEnrichmentRecord` | No LLM (**B**) |
| 14 | `DeduplicationModule` | *Service-only:* Non-destructive CRM duplicate detection & merge | *None* | Internal (`CrmModule`) | `CrmDuplicateMatch` | Heuristic matching (**B**) |
| 15 | `CrmModule` | Kanban pipelines, leads, contacts, ICP scoring, tasks, timeline, AI drafts, docs | `crm/ai`, `crm/analytics`, `crm` (`Contacts`, `Scoring`), `crm/deduplication`, `crm/leads/:leadId/documents`, `crm/leads`, `crm/pipelines`, `crm/tasks`, `crm/timeline` (10 controllers) | `leads:read`, `leads:write`, `leads:delete`, `pipelines:manage`, `tasks:manage`, `icp:manage` | 13 models (`SalesPipeline`, `PipelineStage`, `Lead`, `LeadContact`, `IdealCustomerProfile`, `SalesTask`, etc.) | OpenAI in `AiAssistantService` & `ScoringService` + fallbacks; Mobile `CrmLeads`/`LeadDetail` (**B**) |
| 16 | `TelegramModule` | Multi-bot registration, account linking, webhook & conversational CRM assistant | `telegram/admin`, `telegram/user`, `telegram/webhook` (3 controllers) | `bots:read`, `bots:manage`, Public webhook w/ token | 8 models (`TelegramBot`, `TelegramUserLink`, `TelegramConversationState`, etc.) | `TelegramAiAssistantService` (plain OpenAI or deterministic CRM tools); fail-closed `TELEGRAM_CRYPTO_KEY` (**B**) |
| 17 | `AgentsModule` | Legacy AI agent registry & goal/task orchestration w/ approval gates | `agents` (`AgentController`) | Authenticated org members | 10 models (`AiAgent`, `AiAgentExecution`, `AiContextMemory`, etc.) | Regex/template orchestrator (no real LLM) (**C**) |
| 18 | `ApprovalsModule` | Generic AI/workflow approval inbox & resolution | `approvals` (`ApprovalController`) | Managers / Approvers | `AutomationApproval` | Human gate for `AgentsModule`/`WorkflowsModule` (**B**) |
| 19 | `WorkflowsModule` | Legacy Phase 5 automation templates & linear/DAG workflows | `workflows` (`WorkflowController`) | `workflows:read`, `workflows:manage` | 6 models (`AutomationWorkflow`, `AutomationTemplate`, etc.) | Superseded by `EnterpriseWorkflowsModule` (**C/G**) |
| 20 | `CommunicationModule` | Omnichannel campaigns, sequences, WhatsApp Cloud API, SMTP email & inbox | `communication` (`CommunicationController`, `CommunicationWebhookController`) | Org sales/comms roles + WhatsApp HMAC webhook | 12 models (`CommunicationChannelAccount`, `CommunicationCampaign`, `CommunicationConversation`, etc.) | OpenAI reply classification & outreach w/ fallback; Mobile UI static (**B**) |
| 21 | `EmailModule` | *Service-only:* SMTP mailer via `nodemailer` with dev console log fallback | *None* | Internal (`AuthModule`, `CollectionsDunning`, etc.) | None | No AI (**B**) |
| 22 | `QueuesModule` | *Service-only:* Direct/synthetic queue producer fallback (no live Redis/BullMQ bind) | *None* | Internal | None | In-process synchronous email + synthetic jobs (**C**) |
| 23 | `SalesModule` | 13-stage opportunities, products, decimal quotes, 14-section proposals, contracts | `sales` (`SalesController`) | Org sales roles | 14 models (`SalesOpportunity`, `SalesQuotation`, `SalesProposal`, `SalesContract`, etc.) | `DealStrategyAgentService` + `SalesProposalService` (optional OpenAI); `SalesAssistantService` deterministic (**B**) |
| 24 | `CustomerSuccessModule` | Customer health scores, onboarding templates, SLA tickets, retention & legacy portal | `customer-portal`, `customer-success` (2 controllers) | Org CS roles + portal token | 16 models (`CustomerAccount`, `CustomerOnboardingRecord`, `CustomerHealthHistory`, `CustomerSupportTicket`, etc.) | Deterministic CS/Support agent (**B**) |
| 25 | `AnalyticsModule` | Executive KPIs, snapshots, forecasting, report builder/export, AI BI Analyst | `analytics` (`AnalyticsController`) | Authenticated org/exec roles | 7 models (`AnalyticsEvent`, `AnalyticsSnapshot`, `AnalyticsReportDefinition`, etc.) | `AiBiAnalystService` deterministic (no OpenAI call) (**B/C**) |
| 26 | `BillingModule` | Legacy Phase 10 plans, subscriptions, quotas, Paystack/Stripe adapters, Super Admin | `billing`, `webhooks/payments`, `platform-admin` (3 controllers) | `billing:*`, `SuperAdminGuard` | 14 models (`SaasPlan`, `SaasSubscription`, `SaasEntitlement`, `SaasInvoice`, `SaasPayment`, etc.) | No AI; overlaps `/billing/invoices` w/ Phase 22 (**B**) |
| 27 | `SecurityModule` | MFA TOTP, brute-force alerts, incidents, compliance controls, DSR, AI registry | `security` (`SecurityController`) | `ORG_OWNER`/`ORG_ADMIN`/`SUPER_ADMIN` | 10 models (`SecurityEvent`, `SecurityIncident`, `SecurityComplianceControl`, `SecurityDataSubjectRequest`, etc.) | Regex prompt injection guard (**B**) |
| 28 | `IntegrationsModule` | Open API `/api/v1` (double-prefixed), OAuth2 PKCE, API keys, webhooks, 10 connectors | `api/developers`, `api/v1/integrations`*, `api/integrations/marketplace`, `api/integrations/sync`, `oauth`, `api/v1`*, `api/integrations/webhooks` (7 controllers) | Org admin + `OpenApiAuthGuard` / `RequireScopesGuard` | 31 models (P12 + P17: `IntegrationProvider`, `IntegrationApiKey`, `IntegrationOAuthClient`, `EnterpriseIntegrationAccount`, etc.) | Mix of real HTTP & simulated connectors; 6 double/legacy prefix controllers (**C**) |
| 29 | `OperationsModule` | Deployment releases, infra resource catalog, backup records, incident alerts | `operations` (`OperationsController`) | Platform / Ops admins | 10 models (`DeploymentEnvironment`, `DeploymentRelease`, `InfrastructureResource`, `BackupRecord`, etc.) | No AI; seeded telemetry (**B**) |
| 30 | `MobileModule` | Mobile device registration, JWT sessions, push token prefs, offline batch sync | `mobile` (`MobileController`) | Mobile auth users | 10 models (`MobileDevice`, `MobilePushToken`, `MobileOfflineDraft`, `MobileSyncJob`, etc.) | `sendToProvider()` log-only push stub (**C**) |
| 31 | `IntelligenceModule` | Phase 15 Decision Engine, Autonomy Levels 0–4, Anomaly Detection, AI Registry/Experiments | `intelligence` (`IntelligenceController`) | Exec / Admin users | 16 models (`AiRecommendation`, `AiForecastRun`, `AiAutonomyPolicy`, `AiAnomalyEvent`, etc.) | Seeded sample recommendations & hardcoded cost/perf summaries (**C**) |
| 32 | `RevenueGrowthModule` | Collected revenue MRR/ARR/NRR, 13-stage lifecycle, NBA, leakage & territory quotas | `revenue` (`RevenueGrowthController`) | Revenue / Sales / Finance admins | 14 models (`RevenueMetricSnapshot`, `CustomerLifecycleEvent`, `RevenueLeakageAlert`, etc.) | Deterministic + advisory scoring (**B**) |
| 33 | `GlobalSaasModule` | Enterprise org hierarchy, white-label branding, custom domain DNS verification, resellers | `global-saas` (`GlobalSaasController`) | Global / Reseller / Org Admins | 20 models (`EnterpriseGroup`, `WhiteLabelBranding`, `CustomDomain`, `ResellerAccount`, etc.) | `PayPal`/`Adyen` constants only (**B/C**) |
| 34 | `SupportModule` | Enterprise helpdesk, departments, business hours/holidays, livechat widget, AI Modes A–C | `support` (`SupportController`) | Support agents & admins + livechat public session | 20 models (`SupportDepartment`, `SupportSlaPolicy`, `SupportAiConfig`, `SupportConversation`, etc.) | `AiSupportHelpdeskService` rule/template-based (Mode A/B/C + shutoff) (**B**) |
| 35 | `MarketingModule` | Phase 20 campaigns, brand voice, approvals, segments, journeys, A/B tests, attribution | `marketing` (`MarketingController`) | Marketing / Org Admins | 20 models (`MarketingCampaign`, `MarketingBrandProfile`, `MarketingExperiment`, etc.) | `executeProviderSend` & AI copy use stubs/templates; `setImmediate` queue (**B/C**) |
| 36 | `EnterpriseWorkflowsModule` | Phase 21 DAG studio, AST BRMS rules, decision tables, Saga/DLQ/leases, HITL approvals, AI synthesis, marketplace (12 controllers; 6 double-prefixed) | `enterprise-workflows*`, `api/v1/enterprise-workflows/{ai,approvals,decision-tables,rules,simulation}`*, `marketplace` (dual), `distributed` | `workflows:read`, `workflows:manage` + Approver tokens/assignments | 60 models (`EnterpriseWorkflow*`, Models 274/276–335) | OpenAI/Gemini/Anthropic + fallback; 6 simulated domain adapters; in-memory queue (**B/C**) |
| 37 | `CommercialCustomersModule` | Phase 22 commercial profiles, onboarding workflows, KYC verification & privacy requests | `customers`, `customer-onboarding`, `customer-data-requests`, `customer-verification` (4 controllers) | `commercial:customers:*` | 3 models (`CommercialCustomerProfile`, `CustomerPrivacyRequest`, `CustomerLifecycleAudit`) | No AI (**B**) |
| 38 | `CommercialCatalogueModule` | Commercial products, plans, versioned multi-currency price books, add-ons, features | `admin/commercial-catalogue`, `commercial-catalogue` (2 controllers) | Public catalogue read + Admin CRUD | 6 models (`CommercialProduct`, `CommercialPrice`, `CommercialAddon`, `CommercialFeature`, etc.) | `PricingComparisonPage` verified live (**B**) |
| 39 | `SubscriptionLifecycleModule` | Upgrades, downgrades, cancellations, trials, add-ons & entitlement provisioning | `admin/subscriptions`, `subscriptions` (2 controllers) | `subscriptions:*` (`ORG_OWNER`..`FINANCE_ADMIN`) | 6 models (`SubscriptionChangeRequest`, `SubscriptionProvisioningRecord`, etc.) | No AI (**B**) |
| 40 | `PaymentEngineModule` | Multi-gateway Paystack/Stripe/Flutterwave checkout, HMAC webhooks, idempotent refunds, reconciliation | `api/v1/{admin/payments,payments,payments/webhooks}`* (3 controllers) | `payments:*` (`FINANCE_ADMIN`, `ORG_OWNER`), Public HMAC webhooks | 8 models (`PaymentTransaction`, `PaymentRefund`, `PaymentReconciliationBatch`, etc.) | Fail-closed `PAYMENT_ENCRYPTION_KEY`; real HTTP + mock mode (**B**) |
| 41 | `CustomerBillingModule` | Customer billing overview, vector PDF invoices/credit notes (`pdfkit`), allocations, contacts | `api/v1/{admin/billing,billing}`* (2 controllers) | `billing:*`, `BILLING_INVOICES_READ` | 8 models (`BillingProfile`, `CreditNote`, `BillingDocument`, etc.) | `pdfkit` binary PDFs (**B**) |
| 42 | `TaxModule` | Deterministic `BigInt` global VAT/GST engine, exemptions, filing reports, tax provider vault | `api/v1/{admin/tax,tax}`* (2 controllers) | `tax:*` (`FINANCE_ADMIN`, `ORG_OWNER`) | 15 models (`TaxJurisdiction`, `TaxRate`, `TaxRule`, `TaxCalculation`, etc.) | External HTTP tax providers (`STRIPE_TAX`, `AVALARA`, `TAXJAR`, `VERTEX`, `VIES`) not implemented (**B/D**) |
| 43 | `EnterpriseLicensingModule` | Ed25519 licence signing keys, online/offline licence bundles, deployment seats & audit | `api/v1/{admin/licensing,licensing}`* (2 controllers) | `licensing:*` + `SUPER_ADMIN` | 5 models (`LicenceSigningKey`, `EnterpriseLicence`, `LicenceDeployment`, etc.) | Fail-closed `LICENCE_SIGNING_MASTER_KEY` (**B**) |
| 44 | `CustomerPortalModule` | Unified customer self-service overview, usage, payment methods & commercial support tickets | `api/v1/portal`* (`CustomerPortalController`) | `portal:*` | 2 models (`CustomerPaymentMethod`, `CustomerCommercialTicket`) | `/portal` web route shadowed by public portal (**C**) |
| 45 | `SaasAdminConsoleModule` | Cloud Current platform overview, customer 360, maker-checker approvals, impersonation logs | `api/v1/admin/console`* (`SaasAdminConsoleController`) | Strictly `SUPER_ADMIN` (`assertSuperAdmin` + `saas_admin:*`) | 3 models (`MakerCheckerApproval`, `AdminImpersonationSession`, `SaasAdminAuditEvent`) | Impersonation logs exist; JWT swap not wired (**B/C**) |
| 46 | `RevenueIntelligenceModule` | Daily revenue snapshots, cohort retention, revenue recognition & balanced double-entry ledger | `api/v1/admin/revenue-intelligence`* (`RevenueIntelligenceController`) | Strictly `SUPER_ADMIN` (`revenue_intel:*`) | 3 models (`RevenueDailySnapshot`, `FinancialLedgerEntry`, `FinancialReportExport`) | `BigInt` ledger validation (**B**) |
| 47 | `CollectionsDunningModule` | AR aging, renewal schedules, dunning retry policies & commercial email notifications | `api/v1/{admin/collections,collections/notifications}`* (2 controllers) | Strictly `SUPER_ADMIN` (`collections:*`/`dunning:*`) + tenant notifications | 3 models (`DunningPolicy`, `DunningExecutionRecord`, `CommercialNotificationLog`) | Real SMTP email notification (**B**) |
| 48 | `EnterpriseContractsModule` | Custom enterprise agreements, countersignatures, milestone schedules & provisioning orders | `api/v1/{admin/contracts,contracts}`* (2 controllers) | `SUPER_ADMIN` (`contracts:*`/`provisioning:*`) + tenant contract view (`contracts:tenant:read`) | 3 models (`CommercialContract`, `EnterpriseProvisioningOrder`, `ContractMilestoneSchedule`) | Provisions `EnterpriseLicence` + workflow quota (**B**) |
| 49 | `ComplianceAuditModule` | Automated checks across RBAC boundaries, 6/6 encryption keys, maker-checker & double-entry ledger | `api/v1/admin/compliance-audit`* (`ComplianceAuditController`) | Strictly `SUPER_ADMIN` (`compliance_audit:*`) | 2 models (`FinancialIntegrityCheckRun`, `ComplianceAuditFinding`) | Automated self-audit engine (**B**) |

*\* Controllers marked with `*` explicitly declare `@Controller('api/v1/...')`, which combined with `app.setGlobalPrefix('api/v1')` exposes routes at `/api/v1/api/v1/...`.*

---

## 3. Exact Web Application Sidebar Menu Structure (`Sidebar.tsx`)

The Web workspace displays **15 active navigation sections (69 links)** plus 1 empty roadmap header to **all authenticated users without client-side role filtering** (`apps/web/src/components/layout/Sidebar.tsx`):

| Section (Badge) | Exact Menu Labels & Paths |
| :--- | :--- |
| **Platform Core** *(no badge)* | `Dashboard` (`/dashboard`) |
| **AI & Automation** (`Active`) | `Enterprise AI (P15)` (`/intelligence`), `AI Command Centre` (`/ai/command`), `Specialised Agents` (`/ai/agents`), `Workflow Studio (P21)` (`/workflows`), `Visual Designer` (`/workflows/designer`), `AI Workflow Studio` (`/workflows/ai-studio`), `Execution Monitor` (`/workflows/executions`), `Approval Inbox` (`/approvals`), `AI Usage & Analytics` (`/ai/analytics`) |
| **Telegram Assistant** (`Active`) | `Telegram Connect` (`/settings/telegram`), `Bot Administration` (`/admin/telegram`) |
| **Sales & CRM** (`Active`) | `Sales Pipelines` (`/crm/pipelines`), `Lead Management` (`/crm/leads`), `Follow-ups & Tasks` (`/crm/tasks`), `CRM Analytics` (`/crm/analytics`), `Deduplication` (`/crm/deduplication`) |
| **Lead Discovery** (`Active`) | `Discovery Studio` (`/discovery`), `Saved Leads` (`/discovery/saved`), `Discovery Analytics` (`/discovery/analytics`) |
| **Multichannel Engagement** *(no badge)* | `Unified Inbox` (`/inbox`), `Outreach Campaigns` (`/campaigns`), `Channel Integrations` (`/communication/channels`), `Engagement Analytics` (`/communication/analytics`) |
| **Enterprise Marketing** (`Phase 20`) | `Marketing Command Centre` (`/marketing`) |
| **Sales & Deal Operations** (`Phase 7`) | `Revenue Growth (P16)` (`/revenue`), `Sales Command Centre` (`/sales/command`), `Visual Deal Pipeline` (`/sales/pipelines`), `Proposals Studio` (`/sales/proposals`), `Quotations & Pricing` (`/sales/quotations`), `Contracts & E-Sign` (`/sales/contracts`), `Customer Onboarding` (`/sales/onboarding`), `Revenue Forecasting` (`/sales/analytics`) |
| **Customer Success & Retention** *(no badge)* | `CS Command Centre` (`/cs/command`), `Customer 360` (`/cs/customers`), `Support & SLAs` (`/cs/support`), `Knowledge Base` (`/cs/knowledge`), `Retention & Churn` (`/cs/retention`), `Contract Renewals` (`/cs/renewals`) |
| **Enterprise BI & Analytics** (`Phase 9`) | `Executive 360` (`/analytics/executive`), `AI BI Analyst` (`/analytics/ai-analyst`), `Sales Funnel Analytics` (`/analytics/sales`), `Attribution & Campaigns` (`/analytics/marketing`), `Predictive Forecasting` (`/analytics/forecasting`), `AI Operations & Cost` (`/analytics/ai-operations`), `Report Builder & Export` (`/analytics/reports`), `Data Quality Observability` (`/analytics/data-quality`) |
| **Billing & Monetisation** (`Phase 10`) | `Self-Service Portal` (`/portal`), `Billing & Quotas` (`/billing`), `Plans & Pricing` (`/pricing`), `Enterprise Licensing` (`/licensing`), `Platform Revenue Admin` (`/platform-admin`), `Global Tax Governance` (`/admin/tax`), `Licensing Governance` (`/admin/licensing`), `SaaS Admin Console` (`/admin/console`), `Revenue Intelligence` (`/admin/revenue-intelligence`), `Renewals & Dunning` (`/admin/collections`), `Enterprise Contracts` (`/admin/contracts`), `Compliance & Audit` (`/admin/compliance-audit`) |
| **Security & Governance** (`Phase 11`) | `Enterprise Security Center` (`/security`) |
| **Ecosystem & Open API** (`Phase 12`) | `Integration Directory` (`/integrations`), `Developer Portal & API` (`/developers`), `Outbound Webhooks` (`/webhooks`) |
| **DevOps & Operations** (`Phase 13`) | `DevOps & Operations` (`/operations`) |
| **Administration** *(no badge)* | `Organisation Settings` (`/settings/organisation`), `User Management` (`/settings/users`), `Roles & Permissions` (`/settings/roles`), `Profile Settings` (`/settings/profile`) |
| **Upcoming Modules** (`Roadmap`) | *(Empty array `upcomingFeatures = []`)* |

**Sidebar Entries Present in `App.tsx` but Omitted from `Sidebar.tsx`:** `/support` (`EnterpriseSupportPage`), `/global-admin` (`GlobalSaaSAdminPage`), `/admin/subscriptions` (`SubscriptionLifecycleAdminPage`), `/admin/payments` (`PaymentManagementAdminPage`), `/self-service` (`CustomerCommercialPortalPage`).

---

## 4. Complete Web Frontend Route Map (`App.tsx` & 92 Page Files)

Routing in `apps/web/src/App.tsx` is implemented with manual `window.history.pushState` / `switch (currentPath)`:

- **Public Unauthenticated Routes (matched first):** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/portal*` (`CustomerPortalPage`), `/pricing` (`PricingComparisonPage`). Any other unauthenticated path renders `LoginPage`.
- **Authenticated Dynamic Prefix Routes:** `/crm/leads/:id`, `/discovery/business/:id`, `/workflows/designer/:id`, `/workflows/executions/:id`, `/workflows/builder`, `/campaigns/builder/:id`, `/sales/opportunities/:id`.
- **Authenticated Static Routes:** Cover all Sidebar paths plus `/admin/subscriptions` (`SubscriptionLifecycleAdminPage`), `/admin/payments` (`PaymentManagementAdminPage`), `/self-service` (`CustomerCommercialPortalPage`), `/global-admin` / `/global-saas` / `/white-label` / `/resellers` (`GlobalSaaSAdminPage`), `/support` / `/helpdesk` / `/support-centre` (`EnterpriseSupportPage`), `/onboarding` (`OrganisationSetupPage`), `/workflows/versions`, `/workflows/templates`, `/workflows/analytics`, `/workflows/integrations`, and `default` -> `DashboardPage`.
- **92 Page Files (`apps/web/src/pages/`):** 83 top-level pages + 9 studio subviews inside `apps/web/src/pages/workflow-studio/`.

---

## 5. Unrouted Web Pages, Route Conflicts & Client API Notes

1. **`/portal` Route Collision:** Sidebar `Self-Service Portal` links to `/portal`, which hits public `CustomerPortalPage` (Phase 8, matched at `App.tsx` L277) before reaching authenticated `CustomerCommercialPortalPage` (Phase 22, only reachable via `/self-service`).
2. **`/pricing` Protected Branch Unreachable:** Public `/pricing` match (`App.tsx` L286) intercepts before the authenticated `switch` case.
3. **Logged-in `/login` Shellless Render:** Visiting `/login` while authenticated renders `DashboardPage` without `AppLayout` (`Sidebar` + `TopNavbar`).
4. **6 Standalone Unrouted Files in `apps/web/src/pages/`:** `CommercialCatalogueAdminPage.tsx` (important: has no route in `App.tsx`!), plus 5 legacy/standalone workflow files (`AiWorkflowStudioPage.tsx`, `ApprovalInboxPage.tsx`, `EnterpriseWorkflowApprovalsPage.tsx`, `VisualWorkflowBuilderPage.tsx`, `WorkflowListPage.tsx`) consolidated inside `EnterpriseWorkflowStudioPage.tsx`.
5. **Web `workflow-ai.api.ts` Header Gap:** Unlike all 14 other clients using `apiClient`, `apps/web/src/api/workflow-ai.api.ts` calls raw `fetch('/api/v1/enterprise-workflows/ai/...')` without `Authorization` or `X-Tenant-Id` headers.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
