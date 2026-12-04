# FlowReach AI — Comprehensive Customer User Manual

> **Document Reference:** `FR-DOC-USR-001` | **Version:** `1.0.0-stage3` | **Status:** `Draft — Stage 3 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Workspace Users (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`)  
> **Canonical Source:** `docs/flowreach-ai/02-customer-guides/CUSTOMER_USER_MANUAL.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Getting Started & Workspace Navigation](#2-getting-started--workspace-navigation)
3. [Account Access, Organisation Switching & Security Profile](#3-account-access-organisation-switching--security-profile)
4. [Pillar 1 — Lead Discovery (`Discovery Studio`)](#4-pillar-1--lead-discovery-discovery-studio)
5. [Pillar 2 — Sales CRM, Pipelines, Tasks & Deduplication](#5-pillar-2--sales-crm-pipelines-tasks--deduplication)
6. [Pillar 2 — Telegram Assistant & Multichannel Engagement](#6-pillar-2--telegram-assistant--multichannel-engagement)
7. [Pillar 3 — AI Assistants, Workflow Studio & Approval Inbox](#7-pillar-3--ai-assistants-workflow-studio--approval-inbox)
8. [Pillar 4 — Sales Deal Operations, Proposals & Quotations](#8-pillar-4--sales-deal-operations-proposals--quotations)
9. [Pillar 4 — Customer Success, Support Desk & Knowledge Base](#9-pillar-4--customer-success-support-desk--knowledge-base)
10. [Pillar 4 — Enterprise BI & Executive Analytics](#10-pillar-4--enterprise-bi--executive-analytics)
11. [Billing, Commercial Self-Service & Enterprise Licensing](#11-billing-commercial-self-service--enterprise-licensing)
12. [Progressive Web App (PWA) & Mobile Companion Status](#12-progressive-web-app-pwa--mobile-companion-status)
13. [Customer Troubleshooting & Known Behaviour Notes](#13-customer-troubleshooting--known-behaviour-notes)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-USR-001` |
| Publication Track | `02-customer-guides/` (Stage 3 Deliverable 1 of 2) |
| Procedure Standard | 8-Part Mandatory Standard (`FR-DOC-S1-012`) |
| Related Guides | [Customer Onboarding Guide](./CUSTOMER_ONBOARDING_GUIDE.md), [Role & Permission Matrix](../USER_ROLE_AND_PERMISSION_MATRIX.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage3` | 2026-12-04 | Technical Documentation & QA | Initial Stage 3 Customer User Manual grounded in live PostgreSQL 16 workspace verification and authentic screenshots. |

---

## 2. Getting Started & Workspace Navigation

When you sign into FlowReach AI, the workspace opens inside a dark-themed two-pane layout (`AppLayout`):
- **Top Navigation Bar (`TopNavbar`):**
  - **Left:** Active Organisation dropdown switcher (`switchOrganisation`) + **Create New Organisation** action (`/onboarding`).
  - **Right:** Email verification reminder badge (shown if your email is unverified), Notifications bell icon *(display icon only in current build)*, and your **User Profile** menu showing your active role badge, **Profile Settings** (`/settings/profile`), and **Sign Out**.
- **Left Sidebar (`Sidebar`):** Organised into **15 active sections** (`Platform Core`, `AI & Automation`, `Telegram Assistant`, `Sales & CRM`, `Lead Discovery`, `Multichannel Engagement`, `Enterprise Marketing`, `Sales & Deal Operations`, `Customer Success & Retention`, `Enterprise BI & Analytics`, `Billing & Monetisation`, `Security & Governance`, `Ecosystem & Open API`, `DevOps & Operations`, and `Administration`).

> **Important Role Visibility Note:** In the current release, all 15 sidebar sections remain visible to every logged-in user regardless of role, while the server enforces strict permission checks on every API action. If you open an administrative page outside your assigned role (`STAFF` or `SALES_REP` opening `Administration` or `Platform Revenue Admin`), the API safely blocks mutations with `403 Forbidden`.

![FlowReach AI Authenticated Dashboard](../08-screenshots-and-media/web-dashboard-authenticated.png)
*Figure 1 — Live FlowReach AI workspace dashboard (`/dashboard`) displaying the active organisation header, KPI cards, onboarding setup steps, and real-time Security Audit Trail.*

---

## 3. Account Access, Organisation Switching & Security Profile

### Procedure 3.1 — Sign In and Switch Organisations
1. **Who Can Perform:** Any registered user (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`, `SALES_REP`, `STAFF`, or `SUPER_ADMIN`).
2. **Required Permissions:** Public login (`POST /api/v1/auth/login`); authenticated JWT (`POST /api/v1/auth/switch-organisation`).
3. **Prerequisites:** Active user account created via `/register` or an accepted team invitation.
4. **Exact Navigation:** Open `/login` -> enter credentials -> once signed in, use the **Organisation Switcher** dropdown in the top-left of `TopNavbar`.
5. **Step-by-Step Instructions:**
   1. On **Welcome to FlowReach AI** (`/login`), enter your **Email Address** and **Password**.
   2. Optionally check **Remember me** and click **Sign In to Workspace**.
   3. If TOTP Multi-Factor Authentication (MFA) is enabled on your account, provide the 6-digit code from your authenticator app when prompted.
   4. To switch between organisations you belong to, click the workspace dropdown in `TopNavbar` and select the target organisation.
6. **Expected Result:** You land on `/dashboard` showing your active organisation name, and every subsequent API request scopes automatically to that organisation (`X-Tenant-Id`).
7. **Possible Errors:**
   - **Account temporarily locked:** 5 consecutive failed logins trigger a 15-minute brute-force lockout (`AuthService`).
   - **Forgot password:** Click **Forgot password?** (`/forgot-password`) to request a reset token.
   - **Suspended organisation:** Switching to a suspended workspace is rejected by the server.
8. **Resolution Procedures:** Wait 15 minutes for automatic unlock (or contact an administrator), use `/forgot-password` to reset credentials, or confirm active membership status in `/settings/users`.

### Procedure 3.2 — Update Your Profile and Enable TOTP MFA
1. **Who Can Perform:** Any authenticated user.
2. **Required Permissions:** Authenticated user session (`JwtAuthGuard`).
3. **Prerequisites:** Signed-in session and an authenticator app (Google Authenticator, Authy, 1Password, etc.) for MFA.
4. **Exact Navigation:** Top-right User Profile dropdown -> **Profile Settings** (`/settings/profile`) and Sidebar -> **Security & Governance** -> **Enterprise Security Center** (`/security`).
5. **Step-by-Step Instructions:**
   1. Open **Profile Settings** (`/settings/profile`) to review and update your name, contact details, or password.
   2. Open **Enterprise Security Center** (`/security`) to enrol RFC 6238 TOTP MFA, scan the provisioning secret into your authenticator app, confirm a 6-digit code, and store your **8 single-use recovery codes** securely offline.
6. **Expected Result:** Your profile updates immediately and MFA protects subsequent sign-ins.
7. **Possible Errors:** Invalid 6-digit TOTP code due to device clock drift.
8. **Resolution Procedures:** Synchronise your phone's automatic time settings (RFC 6238 allows a ±30-second window) or use one of your 8 saved recovery codes.

---

## 4. Pillar 1 — Lead Discovery (`Discovery Studio`)

### Procedure 4.1 — Discover and Save B2B Prospects
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP` (`STAFF` has read-only access).
2. **Required Permissions:** `discovery:read`, `discovery:search`, `discovery:manage`.
3. **Prerequisites:** Active organisation workspace; optional `GOOGLE_PLACES_API_KEY` configured by your administrator for live Google Places v1 results (otherwise OpenStreetMap Nominatim or demo fallback data is used).
4. **Exact Navigation:** Sidebar -> **Lead Discovery** -> **Discovery Studio** (`/discovery`).
5. **Step-by-Step Instructions:**
   1. Type a plain-English query into the search bar (e.g., *"Find agro-allied companies in Lagos, Nigeria"*) or click one of the 4 built-in **Suggestions** pills.
   2. Optionally click **AI Parse** to inspect how FlowReach AI extracts industry, country, and keyword filters, or click **Show Structured Parameters & Quota Controls** to adjust filters manually.
   3. Keep **SSRF-Safe Website Enrichment** checked to safely enrich discovered business websites.
   4. Click **Discover** to execute the search.
   5. Review discovered prospects, click a business to inspect its full profile (`/discovery/business/:id`), and save high-fit companies to **Saved Leads** (`/discovery/saved`) or promote them to the CRM.
6. **Expected Result:** Matching businesses appear in the results panel and saved prospects are accessible under **Lead Discovery** -> **Saved Leads** (`/discovery/saved`) with usage tracked under **Discovery Analytics** (`/discovery/analytics`).
7. **Possible Errors:** Monthly discovery search quota reached (`EntitlementGuard`), or `403 Forbidden` if signed in as `STAFF`.
8. **Resolution Procedures:** Monitor quota consumption on `/discovery/analytics` or `/billing`, or ask your `ORG_OWNER`/`ORG_ADMIN` to upgrade your plan or adjust your role.

![FlowReach AI Business Discovery Studio](../08-screenshots-and-media/web-discovery-studio.png)
*Figure 2 — Live Business Discovery Studio (`/discovery`) showing the natural-language search bar, `AI Parse`, `Discover`, built-in suggestion chips, structured parameter toggle, and `SSRF-Safe Website Enrichment` option.*

---

## 5. Pillar 2 — Sales CRM, Pipelines, Tasks & Deduplication

### Procedure 5.1 — Manage Leads Across the Visual Sales Pipeline
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP` (`STAFF` read-only).
2. **Required Permissions:** `leads:read`, `leads:write`, `pipelines:manage`, `tasks:manage`, `icp:manage`.
3. **Prerequisites:** At least one active sales pipeline (seeded automatically with **Standard B2B Sales Pipeline** containing 8 stages: `New Lead` 10%, `Contacted` 25%, `Qualified` 40%, `Meeting Scheduled` 60%, `Proposal Sent` 75%, `Negotiation` 90%, `Won` 100%, `Lost` 0%).
4. **Exact Navigation:** Sidebar -> **Sales & CRM** -> **Sales Pipelines** (`/crm/pipelines`), **Lead Management** (`/crm/leads`), **Follow-ups & Tasks** (`/crm/tasks`), **Deduplication** (`/crm/deduplication`), and **CRM Analytics** (`/crm/analytics`).
5. **Step-by-Step Instructions:**
   1. Open **Sales Pipelines** (`/crm/pipelines`) to review `TOTAL DEALS`, `PIPELINE VALUE`, `AVG LEAD SCORE`, and `PIPELINE STAGES`.
   2. Click **+ Manage Leads** (or open **Lead Management** at `/crm/leads`) to create a new lead, assign an owner, and run ICP/BANT qualification scoring.
   3. Click any lead row to open the **Lead 360 Detail** view (`/crm/leads/:id`), where you can manage multiple contacts, review the interaction timeline, upload sales documents, and generate AI-assisted message drafts or lead summaries.
   4. Progress leads across pipeline stages on `/crm/pipelines` and schedule follow-up reminders in **Follow-ups & Tasks** (`/crm/tasks`).
   5. Periodically open **Deduplication** (`/crm/deduplication`) to review flagged duplicate records and resolve them non-destructively.
6. **Expected Result:** Pipeline totals, weighted win probabilities, lead scores, and stage history update in real time inside PostgreSQL.
7. **Possible Errors:** Missing `leads:delete` permission (only `ORG_OWNER` and `ORG_ADMIN` can delete leads); AI drafts using deterministic templates if `OPENAI_API_KEY` is unconfigured.
8. **Resolution Procedures:** Archive/mark leads as `Lost` instead of deleting if operating as `MANAGER`/`SALES_REP`, and ask your admin to configure `OPENAI_API_KEY` for live LLM drafting.

![FlowReach AI CRM Sales Pipelines](../08-screenshots-and-media/web-crm-pipelines.png)
*Figure 3 — Live CRM Sales Pipelines Kanban workspace (`/crm/pipelines`) showing all 8 seeded B2B stages and pipeline KPI cards.*

---

## 6. Pillar 2 — Telegram Assistant & Multichannel Engagement

### Procedure 6.1 — Connect Your Telegram Account & Manage Omnichannel Outreach
1. **Who Can Perform:** `SALES_REP`+ can link their Telegram account (`bots:read`); `ORG_OWNER` and `ORG_ADMIN` configure bots and channels (`bots:manage`).
2. **Required Permissions:** `bots:read`, `bots:manage`, plus tenant membership for `/inbox` and `/campaigns`.
3. **Prerequisites:** A BotFather token configured under **Bot Administration** (`/admin/telegram`) for Telegram; SMTP credentials or Meta WhatsApp Cloud API credentials under **Channel Integrations** (`/communication/channels`) for live email/WhatsApp sending.
4. **Exact Navigation:**
   - Telegram: Sidebar -> **Telegram Assistant** -> **Telegram Connect** (`/settings/telegram`)
   - Omnichannel: Sidebar -> **Multichannel Engagement** -> **Unified Inbox** (`/inbox`), **Outreach Campaigns** (`/campaigns`), **Channel Integrations** (`/communication/channels`), **Engagement Analytics** (`/communication/analytics`).
5. **Step-by-Step Instructions:**
   1. In **Telegram Connect** (`/settings/telegram`), generate a one-time linking token and send it to your organisation's linked Telegram bot to receive lead alerts and run quick CRM queries from Telegram.
   2. In **Channel Integrations** (`/communication/channels`), verify your organisation's SMTP Email or Meta WhatsApp Cloud API (`v20.0`) sender account.
   3. Open **Outreach Campaigns** (`/campaigns`) to build multi-step email/WhatsApp sequences (respecting WhatsApp's 24-hour session window, template approvals, and email unsubscribe suppression lists).
   4. Monitor incoming prospect replies centrally in **Unified Inbox** (`/inbox`).
6. **Expected Result:** Linked Telegram accounts receive workspace notifications, and multichannel conversations sync into Unified Inbox with reply intent classification.
7. **Possible Errors:**
   - **Simulated delivery IDs (`wamid.simulated.*` / `sim-mail-*`):** Occurs when Meta WhatsApp or SMTP env credentials are not yet configured.
   - **Enterprise Marketing (`/marketing`) Campaign Dispatch:** Phase 20's bulk `MultichannelDispatcherService` currently simulates outbound sends (`msg_*` IDs) rather than calling live SMTP/WhatsApp providers — use **Multichannel Engagement** (`/campaigns`) for live SMTP/WhatsApp sequences today.
8. **Resolution Procedures:** Ask your Organisation Administrator to verify live channel credentials in `/communication/channels` and `.env`.

---

## 7. Pillar 3 — AI Assistants, Workflow Studio & Approval Inbox

*For in-depth DAG authoring, AST rules, decision tables, and AI autonomy tuning, see the dedicated Stage 5 manuals (`04-ai-and-automation/`).*

### Procedure 7.1 — Design Workflows & Action Pending Approvals
1. **Who Can Perform:** `ORG_OWNER` and `ORG_ADMIN` create/publish workflows (`workflows:manage`); `MANAGER` has read access (`workflows:read`); designated users/roles review items in **Approval Inbox** (`/approvals`).
2. **Required Permissions:** `workflows:read`, `workflows:manage`.
3. **Prerequisites:** Active organisation workspace.
4. **Exact Navigation:** Sidebar -> **AI & Automation** -> **Workflow Studio (P21)** (`/workflows`), **Visual Designer** (`/workflows/designer`), **Approval Inbox** (`/approvals`), **Execution Monitor** (`/workflows/executions`).
5. **Step-by-Step Instructions:**
   1. Open **Workflow Studio (P21)** (`/workflows`) to view workflow counts, running executions, pending approvals, and SLA breaches.
   2. Click **+ New Workflow** or switch to the **Visual Designer** tab to assemble trigger, condition/decision-table, approval, and HTTP action nodes, then validate the DAG before publishing a version.
   3. When a workflow pauses at a human gate, assigned approvers open **Approval Inbox** (`/approvals`) to inspect context, fill out any attached approval form, and click Approve or Reject before the SLA timer escalates.
   4. Inspect execution traces and step logs under **Execution Monitor** (`/workflows/executions`).
6. **Expected Result:** Validated workflows save as immutable SHA-256 versioned snapshots, and human approval decisions are recorded with full audit history.
7. **Possible Errors & Current Limitations:**
   - **AI Workflow Studio (`/workflows/ai-studio`):** Frontend `workflow-ai.api.ts` currently omits `Authorization` / `X-Tenant-Id` headers on raw `fetch` calls, which may return `401 Unauthorized` on live synthesis requests (`LIM-WEB-01`).
   - **Scheduled & Cross-Module Actions:** Background cron polling and Redis/BullMQ worker execution are not yet running automatically (`LIM-WRK-01`), and `6` of `7` internal domain action adapters run in simulation mode (while `Custom API HTTP` executes real SSRF-checked requests).
8. **Resolution Procedures:** Build and validate DAG graphs directly in **Visual Designer** (`/workflows/designer`), trigger test runs manually from the UI, and use **Custom API HTTP** nodes for real outbound calls.

![FlowReach AI Enterprise Workflow Studio](../08-screenshots-and-media/web-workflow-studio.png)
*Figure 4 — Live Enterprise Workflow Studio (`/workflows`) displaying studio tabs, KPI cards, and search/filter controls.*

---

## 8. Pillar 4 — Sales Deal Operations, Proposals & Quotations

### Procedure 8.1 — Create a Quotation and Generate a 14-Section Proposal
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP`.
2. **Required Permissions:** Active tenant membership (`JwtAuthGuard` + `TenantGuard`).
3. **Prerequisites:** Existing lead or sales opportunity record.
4. **Exact Navigation:** Sidebar -> **Sales & Deal Operations** -> **Sales Command Centre** (`/sales/command`), **Visual Deal Pipeline** (`/sales/pipelines`), **Quotations & Pricing** (`/sales/quotations`), **Proposals Studio** (`/sales/proposals`), **Contracts & E-Sign** (`/sales/contracts`).
5. **Step-by-Step Instructions:**
   1. Track active revenue deals on **Visual Deal Pipeline** (`/sales/pipelines`) and click any opportunity (`/sales/opportunities/:id`) for deal strategy recommendations.
   2. Open **Quotations & Pricing** (`/sales/quotations`) to build line-item quotes with exact decimal calculations; discounts exceeding configured thresholds route to discount approval automatically.
   3. Open **Proposals Studio** (`/sales/proposals`) to generate a structured 14-section customer proposal (with optional OpenAI enhancement on 3 sections when `OPENAI_API_KEY` is configured).
   4. Track signature milestones in **Contracts & E-Sign** (`/sales/contracts`) and transition won deals to **Customer Onboarding** (`/sales/onboarding`).
6. **Expected Result:** Quotations, discount requests, proposals, and contracts persist cleanly against the opportunity record.
7. **Possible Errors:** Discount approval required before finalizing quotes above margin policy limits.
8. **Resolution Procedures:** Submit the discount request for `MANAGER` / `ORG_OWNER` sign-off and re-export once approved.

---

## 9. Pillar 4 — Customer Success, Support Desk & Knowledge Base

### Procedure 9.1 — Monitor Customer Health & Resolve Support Tickets
1. **Who Can Perform:** Customer Success & Support operators (`ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, or custom support roles).
2. **Required Permissions:** Tenant membership; `portal:support:manage` for commercial portal tickets.
3. **Prerequisites:** Customer account records in **Customer 360** (`/cs/customers`).
4. **Exact Navigation:** Sidebar -> **Customer Success & Retention** -> **CS Command Centre** (`/cs/command`), **Customer 360** (`/cs/customers`), **Support & SLAs** (`/cs/support`), **Knowledge Base** (`/cs/knowledge`), **Retention & Churn** (`/cs/retention`), **Contract Renewals** (`/cs/renewals`). *(For the Phase 19 Enterprise Helpdesk with business hours, departments, LiveChat, and Support AI Modes A/B/C, open `http://<your-host>/support` directly — not yet linked in Sidebar.)*
5. **Step-by-Step Instructions:**
   1. Review portfolio health trends and at-risk accounts on **CS Command Centre** (`/cs/command`) and drill into **Customer 360** (`/cs/customers`).
   2. Manage customer tickets and SLA breach timers under **Support & SLAs** (`/cs/support`) or `/support`.
   3. Publish and version self-help documentation under **Knowledge Base** (`/cs/knowledge`) to measure ticket deflection.
   4. Track upcoming renewals and retention playbooks in **Retention & Churn** (`/cs/retention`) and **Contract Renewals** (`/cs/renewals`).
6. **Expected Result:** Health scores, SLA events, ticket responses, and renewal records update cleanly in the tenant workspace.
7. **Possible Errors:** Unable to locate Enterprise Helpdesk in Sidebar.
8. **Resolution Procedures:** Navigate directly to `/support` (or bookmark it) for the Phase 19 Helpdesk workspace.

---

## 10. Pillar 4 — Enterprise BI & Executive Analytics

- **Navigation:** Sidebar -> **Enterprise BI & Analytics**:
  - **Executive 360** (`/analytics/executive`) — cross-module KPI summary.
  - **AI BI Analyst** (`/analytics/ai-analyst`) — natural-language KPI Q&A protected by prompt/SQL-injection guardrails *(runs deterministic safe queries against real Prisma analytics services — zero raw SQL execution)*.
  - **Sales Funnel Analytics** (`/analytics/sales`), **Attribution & Campaigns** (`/analytics/marketing`), **Predictive Forecasting** (`/analytics/forecasting`), **AI Operations & Cost** (`/analytics/ai-operations`), **Report Builder & Export** (`/analytics/reports`), and **Data Quality Observability** (`/analytics/data-quality`).
- **Known Note:** Scheduled automated report email dispatches require a background cron trigger (`LIM-WRK-02`); run on-demand exports directly from `/analytics/reports`.

---

## 11. Billing, Commercial Self-Service & Enterprise Licensing

### Procedure 11.1 — Review Invoices, Usage Quotas & Enterprise Licences
1. **Who Can Perform:** `ORG_OWNER` and `FINANCE_ADMIN` (`ORG_ADMIN` has read access to billing/invoices and licence deployment management).
2. **Required Permissions:** `billing:read`, `billing:invoices:read`, `billing:manage`, `subscriptions:manage`, `portal:overview:read`, `licensing:read`, `licensing:deployments:manage`.
3. **Prerequisites:** Active organisation workspace; configured Paystack, Stripe, or Flutterwave gateway for live checkout.
4. **Exact Navigation:**
   - Sidebar -> **Billing & Monetisation** -> **Billing & Quotas** (`/billing`)
   - Sidebar -> **Billing & Monetisation** -> **Plans & Pricing** (`/pricing`)
   - Sidebar -> **Billing & Monetisation** -> **Enterprise Licensing** (`/licensing`)
   - Direct URL -> `/self-service` *(Phase 22 Commercial Self-Service Portal)*.
5. **Step-by-Step Instructions:**
   1. Open **Billing & Quotas** (`/billing`) to inspect tabs for **Overview**, **Subscription & Usage**, **Invoices & Receipts**, **Payment History**, **Credit Notes**, **Billing Contacts**, **Billing Profile**, and **Tax & VAT/GST Compliance**.
   2. Click **Compare Plans** (`/pricing`) or **Upgrade Plan** to review seat, search, lead, AI token, email, WhatsApp, and workflow quotas across all 5 tiers.
   3. Click **PDF** beside an issued invoice or credit note to download a vector PDF (`pdfkit`).
   4. Open **Enterprise Licensing** (`/licensing`) to view assigned Ed25519-signed licences, verify offline activation bundles, and manage active deployment seats.
6. **Expected Result:** Billing history, tax invoices, usage limits, and active licence keys are visible to authorised finance/owner roles.
7. **Possible Errors (Verified Live in Current Build):**
   - **Clicking Sidebar `Self-Service Portal` (`/portal`):** Opens the Phase 8 public token portal instead of the authenticated Phase 22 commercial portal (`LIM-WEB-02`).
   - **`Cannot GET /api/v1/portal/overview` on `/self-service` and 404 on `/api/v1/billing/overview`:** Caused by `LIM-API-01` (Phase 22 controllers currently mounted at `/api/v1/api/v1/...`); `/billing` displays sample preview fallback data while `/self-service` shows the inline API error banner.
8. **Resolution Procedures:** Use `/self-service` directly rather than `/portal` once Engineering normalises the `/api/v1` controller prefixes, and verify live Phase 10 subscription status via `/billing` (`BillingController` routes at `/api/v1/billing/plans` & `/api/v1/billing/subscription`).

![FlowReach AI Customer Billing Portal](../08-screenshots-and-media/web-billing-portal.png)
*Figure 5 — Authentic capture of the Customer Billing Portal (`/billing`) displaying the 8 billing tabs, plan status, and invoice table. Note: On a freshly seeded local instance prior to `LIM-API-01` route prefix remediation, the page renders sample preview invoices when `GET /api/v1/billing/overview` returns HTTP 404.*

---

## 12. Progressive Web App (PWA) & Mobile Companion Status

- **Installable Web PWA (`apps/web`):** In production builds, FlowReach AI registers a Service Worker (`sw.js` v1.14.0) with offline fallback (`/offline.html`). You can install the web app to your desktop or mobile home screen via your browser's **Install App / Add to Home Screen** prompt. *(Known minor issue: 4 OS app-icon shortcuts in `manifest.json` currently open `/dashboard` rather than deep-linking directly to CRM/Agents.)*
- **Native Mobile App (`apps/mobile`):** A React Native / Expo companion app exists in the repository as an early prototype shell (`Status: C/E`). It is **not yet available** on the Apple App Store or Google Play Store and does not currently deliver live physical push notifications. Use the responsive Web Workspace / PWA on mobile browsers in the interim.

---

## 13. Customer Troubleshooting & Known Behaviour Notes

| Issue | Cause | User / Admin Resolution |
| :--- | :--- | :--- |
| **`403 Forbidden` when opening a Sidebar link** | Client Sidebar shows all 15 sections unconditionally; backend RBAC rejected an action outside your `RoleCode`. | Ask your `ORG_OWNER` or `ORG_ADMIN` to confirm your role under `/settings/roles` and `/settings/users`. |
| **Account locked after wrong password** | 5 consecutive failed logins trigger an automatic 15-minute brute-force lock. | Wait 15 minutes and retry, or use **Forgot password?** (`/forgot-password`). |
| **Sidebar `Self-Service Portal` shows public token screen** | `/portal` routes to the Phase 8 public portal (`LIM-WEB-02`). | Navigate directly to `/self-service` in your browser bar. |
| **`Cannot GET /api/v1/portal/overview` or sample invoices on `/billing`** | Phase 22 double `/api/v1/api/v1/` backend prefix (`LIM-API-01`). | Report to your FlowReach AI platform administrator; pending Engineering route prefix normalisation. |
| **AI Studio synthesis fails with `401`** | `workflow-ai.api.ts` omits auth headers (`LIM-WEB-01`). | Build workflows directly via **Visual Designer** (`/workflows/designer`) until resolved. |
| **Verification email not received in local dev** | `.env` defaults to `EMAIL_PROVIDER=development` (logs links to API console). | Check API server logs or ask your local operator to set `EMAIL_PROVIDER=smtp` pointing to MailHog (`localhost:1025`). |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
