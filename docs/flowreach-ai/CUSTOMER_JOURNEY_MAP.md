# FlowReach AI — Customer Journey Map (17-Stage Lifecycle)

> **Document Reference:** `FR-DOC-S1-007` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [End-to-End 17-Stage Customer Journey Overview](#1-end-to-end-17-stage-customer-journey-overview)
2. [Operational Status Legend](#2-operational-status-legend)
3. [Stage-by-Stage Journey Mapping (Exact Routes, Permissions, Steps & Gaps)](#3-stage-by-stage-journey-mapping-exact-routes-permissions-steps--gaps)
4. [Critical Friction Points & Unavailable Steps](#4-critical-friction-points--unavailable-steps)

---

## 1. End-to-End 17-Stage Customer Journey Overview

```mermaid
flowchart LR
  S1["1. Discover"] --> S2["2. Register"] --> S3["3. Verify Email"] --> S4["4. Create / Join Org"] --> S5["5. Onboarding"]
  S5 --> S6["6. Select Plan"] --> S7["7. Configure Workspace"] --> S8["8. Invite Team"] --> S9["9. Assign Roles"]
  S9 --> S10["10. Configure Modules"] --> S11["11. Connect Apps"] --> S12["12. Import / Create Records"]
  S12 --> S13["13. Create Workflows"] --> S14["14. Operate"] --> S15["15. Monitor Results"]
  S15 --> S16["16. Manage Subscriptions"] --> S17["17. Obtain Support"]
```

---

## 2. Operational Status Legend

Every journey step carries its real Stage 1 evidence status:
- **Live UI Verified (Client Only):** Rendered cleanly on local Vite (`:5173`), database submission untested without live PostgreSQL.
- **Implemented (Live DB / SMTP / Gateway Required):** Full code path & unit tests exist; requires PostgreSQL 16 + configured provider env vars.
- **Partially / Blocked:** Has a verified routing conflict, missing UI path, or simulated adapter behavior.

---

## 3. Stage-by-Stage Journey Mapping (Exact Routes, Permissions, Steps & Gaps)

### Stage 1 — Discover FlowReach AI (`Live UI Verified`)
- **Who Can Perform:** Prospective buyer / anonymous visitor.
- **Required Permissions:** Public (`@Public()`).
- **Prerequisites:** Web browser connected to FlowReach AI URL (`http://localhost:5173/` locally).
- **Exact Navigation:** Open `/pricing` (Pricing Comparison) or `/login`. *(Note: `/` renders `LoginPage` when logged out; there is no separate marketing homepage route in `App.tsx`.)*
- **Step-by-Step Instructions:**
  1. Navigate to `/pricing`.
  2. Switch between `Monthly Billing` and `Annual Billing Save 20%`.
  3. Inspect the 5 plan cards (`Free Starter` $0/mo, `Starter Pro` $49/mo, `Professional` $149/mo, `Business Scale` $399/mo, `Enterprise Sovereign` $999/mo) and the `Comprehensive Feature Entitlement Matrix`.
- **Expected Result:** Clear visibility into tiers, seat/usage quotas, and FAQ guidance.
- **Possible Errors & Resolution:** Visiting `/` lands directly on Sign In rather than a marketing hero page; link marketing campaigns directly to `/pricing` or a dedicated marketing landing domain.

### Stage 2 — Register (`Live UI Verified` -> DB pending)
- **Who Can Perform:** New prospective `ORG_OWNER` or invited team user.
- **Required Permissions:** Public (`POST /api/v1/auth/register`).
- **Prerequisites:** Valid work email address and company name; PostgreSQL running cleanly.
- **Exact Navigation:** `/login` -> click **Don't have an account? Create organisation account** -> `/register` (`RegisterPage`).
- **Step-by-Step Instructions:**
  1. Enter `First Name`, `Last Name`, `Work Email Address`, `Password (min. 8 characters)`, optional `Phone Number`, and `Company / Organisation Name`.
  2. Click **Initialize Organisation Account**.
- **Expected Result:** User account + initial `Organisation` + `ORG_OWNER` role assignment created in DB; verification token issued.
- **Possible Errors & Resolution:** HTTP `500` / network error if local DB is offline; duplicate email returns HTTP `409 Conflict` (`AuthService` validation).

### Stage 3 — Verify Identity or Email (`Implemented — SMTP Dependent`)
- **Who Can Perform:** Newly registered user (or KYC-verified commercial customer).
- **Required Permissions:** Public (`POST /api/v1/auth/verify-email`) + `commercial:customers:manage` for business KYC (`CommercialVerificationController`).
- **Prerequisites:** Configured `EMAIL_PROVIDER=smtp` (or dev console log inspection when running locally without SMTP).
- **Exact Navigation:** Click verification link `/verify-email?token=...` (`VerifyEmailPage`) or TopNavbar **Unverified Email** badge.
- **Step-by-Step Instructions:** Open verification URL with token parameter -> UI automatically submits verification -> navigate to `/login`.
- **Expected Result:** `isEmailVerified` set `true`.
- **Possible Errors & Resolution:** In local dev without SMTP, raw verification tokens are logged via `EmailService` console fallback rather than delivered to a real inbox.

### Stage 4 — Create or Join an Organisation (`Implemented`)
- **Who Can Perform:** Authenticated user (`JwtAuthGuard`).
- **Required Permissions:** Authenticated user (`POST /api/v1/organisations` or `POST /api/v1/auth/switch-organisation`).
- **Prerequisites:** Signed-in user without `activeOrganisationId`, or existing member creating another workspace.
- **Exact Navigation:** Automatic redirect to `/onboarding` (`OrganisationSetupPage`), or TopNavbar Workspace dropdown -> **Create New Organisation**.
- **Step-by-Step Instructions:** Enter organisation details -> submit -> active tenant token context updates (`X-Tenant-Id`).
- **Expected Result:** Active organisation created and selected across `AppLayout`.
- **Possible Errors & Resolution:** Switching to a suspended org fails inside `AuthService.switchOrganisation()`.

### Stage 5 — Complete Onboarding (`Implemented — Split Paths`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Required Permissions:** `org:manage` / `commercial:customers:manage`.
- **Prerequisites:** Active organisation.
- **Exact Navigation:**
  - Workspace Onboarding: `/onboarding` (`OrganisationSetupPage`)
  - Customer Delivery Onboarding: Sidebar -> **Sales & Deal Operations** -> **Customer Onboarding** (`/sales/onboarding`)
  - Commercial Onboarding: `POST /api/v1/customer-onboarding` (`CommercialOnboardingController`).
- **Step-by-Step Instructions:** Complete profile & regional defaults -> proceed to workspace Dashboard (`/dashboard`).
- **Expected Result:** Organisation status transitions ready for billing and operational modules.
- **Possible Errors & Resolution:** Offline PostgreSQL prevents persisting setup state.

### Stage 6 — Select a Commercial Plan (`Partially Blocked on Route / Auth Wiring`)
- **Who Can Perform:** `ORG_OWNER`, `FINANCE_ADMIN`.
- **Required Permissions:** `subscriptions:manage`, `billing:manage`, `payments:initiate`.
- **Prerequisites:** Configured Paystack, Stripe, or Flutterwave secrets for live checkout (or mock keys in sandbox).
- **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Plans & Pricing** (`/pricing`) or **Billing & Quotas** (`/billing`).
- **Step-by-Step Instructions:** Select plan tier/cycle -> trigger upgrade/checkout -> verify callback.
- **Expected Result:** `SaasSubscription` active; `SubscriptionProvisioningService` writes `SaasEntitlement` & `EnterpriseWorkflowQuota`.
- **Possible Errors & Resolution:** Selecting **Self-Service Portal** (`/portal`) in the Sidebar currently hits the **public Phase 8 portal (`CustomerPortalPage`)** instead of the authenticated Phase 22 **Commercial Self-Service Portal (`CustomerCommercialPortalPage` at `/self-service`)** (`App.tsx` L277). Navigate directly to `/self-service` until Stage 2+ code remediation is approved.

### Stage 7 — Configure Workspace (`Implemented`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Required Permissions:** `org:manage`.
- **Exact Navigation:** Sidebar -> **Administration** -> **Organisation Settings** (`/settings/organisation`) + optional **Security & Governance** -> **Enterprise Security Center** (`/security`) for TOTP MFA setup.
- **Expected Result:** Tenant metadata, white-label settings (`/global-saas`), and user MFA security active.

### Stage 8 — Invite Employees (`Implemented`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Required Permissions:** `members:manage` (`POST /api/v1/organisations/:orgId/members/invite`).
- **Exact Navigation:** Sidebar -> **Administration** -> **User Management** (`/settings/users`).
- **Expected Result:** `OrganisationInvitation` created (and emailed if SMTP configured); user joins with `MemberStatus.active` upon acceptance.

### Stage 9 — Assign Roles (`Implemented on API, Custom Roles Supported`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Required Permissions:** `roles:manage` (`RolesController` `'roles'`).
- **Exact Navigation:** Sidebar -> **Administration** -> **Roles & Permissions** (`/settings/roles`).
- **Step-by-Step Instructions:** Assign one of the 6 tenant `RoleCode` roles (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`) or define a custom tenant `Role` mapping specific `PermissionCode` entries (e.g., for Marketing or Support staff).
- **Possible Errors & Resolution:** Client UI does not hide disallowed sidebar items (`Sidebar.tsx`), so low-privilege roles (`STAFF`, `SALES_REP`) will receive HTTP `403 Forbidden` if clicking admin links manually.

### Stage 10 — Configure Available Modules (`Implemented`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Exact Navigation:**
  - Pipelines & ICPs: `/crm/pipelines` (`pipelines:manage`, `icp:manage`)
  - Telegram Bots: `/settings/telegram` & `/admin/telegram` (`bots:manage`)
  - Multichannel Channels (SMTP/WhatsApp): `/communication/channels`
  - Tax Registrations & Exemptions: `/admin/tax` (global) or tax settings
  - Support SLA & AI Modes: `/support` (direct route; not in Sidebar).
- **Possible Errors & Resolution:** `/support` and `/global-saas` are omitted from `Sidebar.tsx` links and must be opened via URL or in-app navigation buttons.

### Stage 11 — Connect External Applications (`Partially Implemented`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Exact Navigation:** Sidebar -> **Ecosystem & Open API** -> **Integration Directory** (`/integrations`), **Developer Portal & API** (`/developers`), **Outbound Webhooks** (`/webhooks`).
- **Step-by-Step Instructions:** Select connector -> authenticate via OAuth2/API Key -> test connection.
- **Expected Result & Limitations:** `HubSpot`, `Slack`, `Google Workspace`, `Telegram`, `WhatsApp`, and `Google Places` execute live HTTP calls when credentials are set; `Jira`, `Mailchimp`, and `QuickBooks` sync/actions are simulated stubs; **`Airtable` is not available**; `OpenApiV1Controller` exposes endpoints under `/api/v1/api/v1/...` due to double-prefixing.

### Stage 12 — Import or Create Business Records (`Implemented`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP`.
- **Exact Navigation:**
  - Discover & Save: Sidebar -> **Lead Discovery** -> **Discovery Studio** (`/discovery`) -> **Saved Leads** (`/discovery/saved`)
  - Manual/CRM Lead Creation: Sidebar -> **Sales & CRM** -> **Lead Management** (`/crm/leads`)
  - Deduplication: `/crm/deduplication`.
- **Expected Result:** Leads created, scored via `ScoringService`, and placed on Kanban board (`/crm/pipelines`).

### Stage 13 — Create Workflows (`Partially Implemented for Autonomous Cron/Domain Actions`)
- **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
- **Required Permissions:** `workflows:manage`.
- **Exact Navigation:** Sidebar -> **AI & Automation** -> **Workflow Studio (P21)** (`/workflows`), **Visual Designer** (`/workflows/designer`), **AI Workflow Studio** (`/workflows/ai-studio`).
- **Step-by-Step Instructions:** Prompt AI Studio or drag nodes on `VisualWorkflowCanvas` -> validate DAG -> save & publish version.
- **Known Blockers:**
  - `workflow-ai.api.ts` omits `Authorization` and `X-Tenant-Id` headers on raw `fetch` calls.
  - Background queue runs in-memory (`EnterpriseWorkflowQueueService`) with no cron daemon polling scheduled workflows automatically.
  - 6 of 7 internal domain action adapters return simulated data (only `CustomApiDomainAdapter` HTTP & `CrmDomainAdapter.update_lead_score` write real changes).

### Stage 14 — Begin Business Operations (`Implemented w/ Feature Splits`)
- **Daily Workspaces:** CRM (`/crm/pipelines`, `/crm/tasks`), Inbox (`/inbox`), Sales Proposals/Quotes (`/sales/pipelines`, `/sales/quotations`), Customer Success (`/cs/command`, `/cs/support`), Marketing (`/marketing` — dispatch & journeys are currently stubbed/in-memory), Approvals (`/approvals`).

### Stage 15 — Monitor Results (`Implemented`)
- **Exact Navigation:** Sidebar -> **Enterprise BI & Analytics** -> **Executive 360** (`/analytics/executive`), **Sales Funnel** (`/analytics/sales`), **Attribution** (`/analytics/marketing`), **Report Builder** (`/analytics/reports`), **Execution Monitor** (`/workflows/executions`), **Enterprise AI (P15)** (`/intelligence`), **Revenue Growth (P16)** (`/revenue`).
- *(Note: `EnterpriseAiCommandCenterPage` `getCostBreakdown()` and agent summaries currently render seeded/static values alongside live telemetry.)*

### Stage 16 — Manage Subscriptions (`Implemented` — Prefix Caveat)
- **Who Can Perform:** `ORG_OWNER`, `FINANCE_ADMIN`.
- **Exact Navigation:** `/billing` (`CustomerBillingPortalPage` — invoices, PDF downloads, payments, credit notes) and `/self-service` (`CustomerCommercialPortalPage` — upgrades/downgrades/cancellation/payment methods).

### Stage 17 — Obtain Support (`Implemented w/ Route Note`)
- **Who Can Perform:** Customer members (`portal:support:manage`) or portal token holders.
- **Exact Navigation:**
  - Authenticated Commercial Portal Tickets: `/self-service`
  - Public/Customer Success Portal: `/portal` or `/cs/support`
  - Enterprise Support Helpdesk & Knowledge Base: `/support`, `/cs/knowledge`.

---

## 4. Critical Friction Points & Unavailable Steps

| Priority | Friction Point | Exact Impact on Customer Journey | Root Source Reference |
| :---: | :--- | :--- | :--- |
| **1** | **Public `/portal` Shadows `/self-service`** | Clicking `Self-Service Portal` in Sidebar opens Phase 8 public portal instead of Phase 22 commercial portal. | `apps/web/src/App.tsx:277` vs `Sidebar.tsx` |
| **2** | **Double `/api/v1/api/v1/` Global Prefix (25 Controllers)** | Direct external REST callers & Swagger UI show `/api/v1/api/v1/...` for Phase 21 AI/Approvals/Rules & Phase 22 Commercial APIs (while frontend `apiClient` expects `/api/v1/...`). | `apps/api/src/main.ts:26` + 25 `@Controller('api/v1/...')` files |
| **3** | **`workflow-ai.api.ts` Missing Auth Headers** | Interactive AI Workflow Studio endpoints bypass `apiClient`, omitting `Bearer` JWT and `X-Tenant-Id`. | `apps/web/src/api/workflow-ai.api.ts:19` |
| **4** | **`CommercialCatalogueAdminPage` & 5 Pages Unrouted** | Catalogue admin UI exists in `pages/` but cannot be reached in `App.tsx`; `/support` & `/global-admin` lack Sidebar links. | `apps/web/src/App.tsx`, `Sidebar.tsx` |
| **5** | **No Live Queue Worker / Cron Daemon** | Automated campaign dispatching, marketing journey steps (`action`/`condition`), and workflow cron triggers do not execute asynchronously via Redis/BullMQ. | `apps/worker/src/`, `apps/api/src/modules/queues/` |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
