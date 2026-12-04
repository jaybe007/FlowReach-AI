# FlowReach AI — Customer Onboarding Guide (Day 1 to Day 30)

> **Document Reference:** `FR-DOC-USR-002` | **Version:** `1.0.0-stage3` | **Status:** `Draft — Stage 3 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** New Organisation Owners (`ORG_OWNER`), Organisation Administrators (`ORG_ADMIN`), Finance Admins (`FINANCE_ADMIN`), Implementation Leads  
> **Canonical Source:** `docs/flowreach-ai/02-customer-guides/CUSTOMER_ONBOARDING_GUIDE.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Onboarding Roadmap Overview](#2-onboarding-roadmap-overview)
3. [Phase A (Day 1) — Registration, Verification & Workspace Security](#3-phase-a-day-1--registration-verification--workspace-security)
4. [Phase B (Days 1–3) — Plan Selection, Team Invitations & Role Setup](#4-phase-b-days-13--plan-selection-team-invitations--role-setup)
5. [Phase C (Days 3–7) — Core CRM, Channels & First Prospect Discovery](#5-phase-c-days-37--core-crm-channels--first-prospect-discovery)
6. [Phase D (Days 7–30) — Integrations, Workflows, Support & Executive Reporting](#6-phase-d-days-730--integrations-workflows-support--executive-reporting)
7. [Go-Live Onboarding Readiness Checklist](#7-go-live-onboarding-readiness-checklist)
8. [Onboarding Troubleshooting Guide](#8-onboarding-troubleshooting-guide)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-USR-002` |
| Publication Track | `02-customer-guides/` (Stage 3 Deliverable 2 of 2) |
| Journey Alignment | Maps all 17 stages of [`CUSTOMER_JOURNEY_MAP.md`](../CUSTOMER_JOURNEY_MAP.md) (`FR-DOC-S1-007`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage3` | 2026-12-04 | Onboarding & Documentation Audit | Created verified Day 1–30 customer onboarding guide grounded in live PostgreSQL 16 verification. |

---

## 2. Onboarding Roadmap Overview

```mermaid
flowchart LR
  A["Phase A — Day 1<br/>Register, Verify Email,<br/>Org Setup & TOTP MFA"] --> B["Phase B — Days 1–3<br/>Select Plan, Invite Team,<br/>Assign System/Custom Roles"]
  B --> C["Phase C — Days 3–7<br/>Pipelines, ICP, Channels,<br/>First Discovery & Leads"]
  C --> D["Phase D — Days 7–30<br/>Integrations, DAG Workflows,<br/>CS/Support & BI Review"]
```

---

## 3. Phase A (Day 1) — Registration, Verification & Workspace Security

### Step A1 — Create Your Organisation Account
1. **Who Can Perform:** Primary account creator (automatically assigned `ORG_OWNER` with `66` permissions).
2. **Required Permissions:** Public (`POST /api/v1/auth/register`).
3. **Prerequisites:** Work email address, strong password (minimum 8 characters), and legal/trading company name.
4. **Exact Navigation:** Open `/login` -> click **Don't have an account? Create organisation account** (`/register`).
5. **Step-by-Step Instructions:**
   1. Complete **First Name**, **Last Name**, **Work Email Address**, **Password (min. 8 characters)**, optional **Phone Number**, and **Company / Organisation Name**.
   2. Click **Initialize Organisation Account**.
6. **Expected Result:** Your user account, isolated tenant `Organisation`, and `ORG_OWNER` role assignment are provisioned in PostgreSQL, and a verification email token is generated.
7. **Possible Errors:** `409 Conflict` if the email already exists; `500` if backend/database is offline.
8. **Resolution Procedures:** Use **Forgot password?** (`/forgot-password`) if you previously registered, or verify API `/api/v1/health/readiness` status with your operator.

### Step A2 — Verify Email & Complete Workspace Setup
1. **Who Can Perform:** Newly registered `ORG_OWNER`.
2. **Required Permissions:** Public verification token (`POST /api/v1/auth/verify-email`) + authenticated `org:manage`.
3. **Prerequisites:** Access to your email inbox (or local MailHog `http://localhost:8025/` / API console logs in development environments).
4. **Exact Navigation:** Open verification link `/verify-email?token=...`, then sign in at `/login` -> **Organisation Settings** (`/settings/organisation`) & **Enterprise Security Center** (`/security`).
5. **Step-by-Step Instructions:**
   1. Click the emailed verification link (if you have not verified yet, `TopNavbar` displays an unverified-email reminder badge).
   2. If redirected to `/onboarding` (`OrganisationSetupPage`), finish setting your country code, default currency, and workspace metadata.
   3. Open **Administration** -> **Organisation Settings** (`/settings/organisation`) to confirm company details.
   4. Open **Security & Governance** -> **Enterprise Security Center** (`/security`) and enrol **TOTP MFA** immediately for every `ORG_OWNER` and `FINANCE_ADMIN` account, storing the 8 single-use recovery codes offline.
6. **Expected Result:** Verified `ORG_OWNER` session protected by MFA, visible in the live **Security Audit Trail** on `/dashboard`.
7. **Possible Errors:** Missing verification email when SMTP is not configured in self-hosted pilots.
8. **Resolution Procedures:** Confirm `EMAIL_PROVIDER=smtp` and SMTP host/port settings with your system administrator (in local dev, inspect MailHog or API console output).

---

## 4. Phase B (Days 1–3) — Plan Selection, Team Invitations & Role Setup

### Step B1 — Review & Select Your Commercial Plan
1. **Who Can Perform:** `ORG_OWNER` or `FINANCE_ADMIN`.
2. **Required Permissions:** `billing:manage`, `subscriptions:manage`, `payments:initiate`.
3. **Prerequisites:** Target team seat count, monthly search/lead/AI token needs, and configured Paystack, Stripe, or Flutterwave checkout credentials on your host instance.
4. **Exact Navigation:** Sidebar -> **Billing & Monetisation** -> **Plans & Pricing** (`/pricing`) and **Billing & Quotas** (`/billing`).
5. **Step-by-Step Instructions:**
   1. Open `/pricing` to compare the 5 tiers (`Free Starter` \$0, `Starter Pro` \$49/mo, `Professional` \$149/mo, `Business Scale` \$399/mo, `Enterprise Sovereign` \$999/mo) and monthly vs. annual (20% off) pricing.
   2. Click **Start Free Trial** or navigate to **Billing & Quotas** (`/billing`) -> **Upgrade Plan** to select your tier and complete gateway checkout.
   3. Populate your **Billing Profile**, **Billing Contacts**, and **Tax & VAT/GST Compliance** registration details inside `/billing`.
6. **Expected Result:** Subscription activates, `SubscriptionProvisioningService` updates seat/usage quotas automatically, and **Self-Service Portal** (`/portal`) + **Billing & Quotas** (`/billing`) return live HTTP `200` commercial data (`d3aba1f`).
7. **Possible Errors:** `403 Forbidden` if signed in without `ORG_OWNER` or `FINANCE_ADMIN` privileges.
8. **Resolution Procedures:** Verify billing role assignment in `/settings/roles`, and consult your Cloud Current account contact for custom Enterprise Sovereign contracts & Ed25519 licences.

### Step B2 — Invite Team Members & Assign RBAC Roles
1. **Who Can Perform:** `ORG_OWNER` or `ORG_ADMIN`.
2. **Required Permissions:** `members:manage`, `roles:manage`.
3. **Prerequisites:** List of employee emails and intended business responsibilities.
4. **Exact Navigation:** Sidebar -> **Administration** -> **User Management** (`/settings/users`) and **Roles & Permissions** (`/settings/roles`).
5. **Step-by-Step Instructions:**
   1. Open **Roles & Permissions** (`/settings/roles`) first to review the **6 tenant system roles**:
      - `ORG_OWNER` (`66` perms) — Full tenant control (reserve for 1–2 executives).
      - `ORG_ADMIN` (`46` perms) — Operations, user/role management, bots, workflows, CRM.
      - `FINANCE_ADMIN` (`39` perms) — Billing, payments, refunds, reconciliation, tax, tenant contracts.
      - `MANAGER` (`17` perms) — Sales team lead overseeing discovery, leads, pipelines, tasks, ICP, and audit read.
      - `SALES_REP` (`8` perms) — Prospect discovery, lead creation/updates, follow-up tasks, Telegram bot read.
      - `STAFF` (`4` perms) — Read-only baseline workspace visibility.
   2. If you need department-specific roles not included as defaults (for example, *Marketing Coordinator*, *Customer Support Agent*, or *Workflow Designer*), click **Create Role** in `/settings/roles` and select only the exact `PermissionCode` checkboxes needed.
   3. Open **User Management** (`/settings/users`), click **Invite Member**, enter each colleague's email, assign their role, and send the invitation.
6. **Expected Result:** `OrganisationInvitation` records are created and invited employees gain scoped access upon accepting.
7. **Possible Errors:** Invited `STAFF` or `SALES_REP` users asking why Billing or Admin settings are hidden (role-aware Sidebar filtering in `d3aba1f` intentionally restricts those menus to `ORG_OWNER`, `ORG_ADMIN`, and `FINANCE_ADMIN`).
8. **Resolution Procedures:** Verify each user's assigned `RoleCode` in `/settings/users`; backend RBAC guards enforce matching least-privilege access on all API endpoints.

---

## 5. Phase C (Days 3–7) — Core CRM, Channels & First Prospect Discovery

### Step C1 — Configure Sales Pipeline & Ideal Customer Profile (ICP)
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`.
2. **Required Permissions:** `pipelines:manage`, `icp:manage`.
3. **Exact Navigation:** Sidebar -> **Sales & CRM** -> **Sales Pipelines** (`/crm/pipelines`).
4. **Step-by-Step Instructions:**
   1. Review the default 8-stage B2B pipeline (`New Lead` -> `Won`/`Lost`) and confirm win-probability weights match your sales motion.
   2. Review or customize your **Ideal Customer Profile (ICP)** target industries, countries, and scoring weights so newly discovered prospects receive accurate 0–100 fit scores.
5. **Expected Result:** Standardised sales stages and automated lead scoring criteria ready for incoming prospects.

### Step C2 — Connect Telegram & Communication Channels
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`.
2. **Required Permissions:** `bots:manage`, tenant membership.
3. **Exact Navigation:**
   - Sidebar -> **Telegram Assistant** -> **Bot Administration** (`/admin/telegram`) & **Telegram Connect** (`/settings/telegram`)
   - Sidebar -> **Multichannel Engagement** -> **Channel Integrations** (`/communication/channels`).
4. **Step-by-Step Instructions:**
   1. Create a Telegram bot via `@BotFather`, paste the token into **Bot Administration** (`/admin/telegram`) (stored encrypted via fail-closed `TELEGRAM_CRYPTO_KEY`), and link sales reps via `/settings/telegram`.
   2. Configure your organisation's verified **SMTP Email** server and/or **Meta WhatsApp Cloud API (v20.0)** sender credentials under **Channel Integrations** (`/communication/channels`).
   3. Verify SPF, DKIM, and DMARC DNS records on your sending domain before running outbound email sequences.
5. **Expected Result:** Team members receive Telegram alerts and can send/receive tracked prospect emails and WhatsApp messages inside **Unified Inbox** (`/inbox`).

### Step C3 — Execute First Discovery Search & Populate CRM
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP`.
2. **Required Permissions:** `discovery:search`, `leads:write`.
3. **Exact Navigation:** Sidebar -> **Lead Discovery** -> **Discovery Studio** (`/discovery`) -> **Saved Leads** (`/discovery/saved`) -> **Sales & CRM** -> **Lead Management** (`/crm/leads`).
4. **Step-by-Step Instructions:**
   1. Run a targeted search in **Discovery Studio** (`/discovery`) with **SSRF-Safe Website Enrichment** enabled.
   2. Save your first 10–20 qualified businesses to **Saved Leads** (`/discovery/saved`) and convert them into CRM leads.
   3. Assign owners in **Lead Management** (`/crm/leads`), verify they appear on **Sales Pipelines** (`/crm/pipelines`), and run a quick check in **Deduplication** (`/crm/deduplication`).
5. **Expected Result:** Your sales team has live scored prospects, assigned follow-up tasks (`/crm/tasks`), and real Kanban pipeline visibility.

---

## 6. Phase D (Days 7–30) — Integrations, Workflows, Support & Executive Reporting

### Step D1 — Connect Supported External Integrations & API Keys
- **Exact Navigation:** Sidebar -> **Ecosystem & Open API** -> **Integration Directory** (`/integrations`), **Developer Portal & API** (`/developers`), **Outbound Webhooks** (`/webhooks`).
- **Live-Ready Connectors (with credentials):** `HubSpot` (inbound contacts & `create_contact`), `Slack` (webhook / `chat.postMessage`), `Google Workspace` (Calendar events), `Telegram`, `Meta WhatsApp`, `SMTP Email`, `Paystack`, `Stripe`, `Flutterwave`, and `Custom API HTTP` (with SSRF guard).
- **Avoid Enabling in Production Yet:** `Jira`, `Mailchimp`, and `QuickBooks` sync/actions are simulated stubs; `Airtable`, `Resend`, `PayPal`, `Adyen`, and external tax APIs (`Avalara`, `Stripe Tax`, `TaxJar`, `Vertex`, `VIES`) are not yet implemented.
- **Open API Note:** `OpenApiV1Controller` serves `/api/v1/leads`, `/api/v1/opportunities`, `/api/v1/customers`, and `/api/v1/tickets` (normalized in `d3aba1f`; always verify live schemas in `http://<api-host>/api/docs`).

### Step D2 — Publish Your First Approval-Gated Workflow
- **Exact Navigation:** Sidebar -> **AI & Automation** -> **Workflow Studio (P21)** (`/workflows`) -> **Visual Designer** (`/workflows/designer`) -> **AI Workflow Studio** (`/workflows/ai-studio`) -> **Approval Inbox** (`/approvals`).
- Build an initial review-gated workflow (for example, a deal discount approval routing to `MANAGER`/`ORG_OWNER`), validate the DAG, publish version `v1`, and verify an approver can complete the decision inside **Approval Inbox** (`/approvals`). *(Note: Expect manual/event triggers rather than automated cron polling until `LIM-WRK-01` BullMQ workers are wired.)*

### Step D3 — Activate Customer Success, Support & Executive BI
- Populate active customers in **Customer 360** (`/cs/customers`), publish starter help articles in **Knowledge Base** (`/cs/knowledge`), configure SLA rules in `/cs/support` (or `/support` for the Phase 19 Helpdesk with Support AI Modes A/B/C), and schedule weekly leadership reviews on **Executive 360** (`/analytics/executive`).

---

## 7. Go-Live Onboarding Readiness Checklist

| Milestone | Verification Criteria | Owner Role | Target Day |
| :--- | :--- | :--- | :---: |
| [ ] Account & Org Provisioned | `ORG_OWNER` verified email; `/settings/organisation` completed | `ORG_OWNER` | Day 1 |
| [ ] Admin MFA Active | TOTP MFA enrolled + 8 recovery codes stored offline (`/security`) | `ORG_OWNER`, `FINANCE_ADMIN` | Day 1 |
| [ ] Plan & Billing Profile Set | Commercial tier chosen; billing contacts & tax profile confirmed (`/billing`) | `ORG_OWNER`, `FINANCE_ADMIN` | Day 2 |
| [ ] Team Invited & Scoped | All employees active in `/settings/users` with least-privilege roles (`/settings/roles`) | `ORG_ADMIN` | Day 3 |
| [ ] Pipeline & ICP Configured | Stages and ICP weights tailored (`/crm/pipelines`) | `MANAGER` | Day 4 |
| [ ] Channels Connected | Telegram bot (`/admin/telegram`) and/or SMTP/WhatsApp (`/communication/channels`) verified | `ORG_ADMIN` | Day 5 |
| [ ] First Leads Discovered | Initial prospects discovered (`/discovery`), scored, deduplicated (`/crm/deduplication`) | `SALES_REP`, `MANAGER` | Day 7 |
| [ ] First Workflow Validated | Approval workflow published in `/workflows/designer` & tested in `/approvals` | `ORG_ADMIN` | Day 14 |
| [ ] Support & BI Active | Customer 360, Knowledge Base, and Executive 360 reviewed with leadership | `MANAGER`, `ORG_OWNER` | Day 30 |

---

## 8. Onboarding Troubleshooting Guide

| Onboarding Blocker | Likely Root Cause | Resolution |
| :--- | :--- | :--- |
| Invitation or verification email never arrives | `EMAIL_PROVIDER` left on `development` or SMTP credentials invalid | Confirm `EMAIL_PROVIDER=smtp` and working SMTP relay (or check MailHog `http://localhost:8025/` in local dev). |
| Discovery Studio returns demo/limited records | `GOOGLE_PLACES_API_KEY` not configured | Add a valid Google Places Platform (New) key or continue evaluating with OpenStreetMap Nominatim fallback. |
| Need public token portal link for an external customer | Authenticated `/portal` opens the logged-in Self-Service Commercial Portal (`d3aba1f`) | Share `/portal?token=<token>` or `/portal/<token>` (or open `/portal` while signed out). |
| Non-admin user hits `403 Forbidden` on a direct URL | Backend RBAC enforced role scope (Sidebar hides restricted sections automatically as of `d3aba1f`) | Confirm user's `RoleCode` in `/settings/users` and adjust permissions if needed. |
| Mobile team asks for iOS/Android App Store link | `apps/mobile` is currently a pre-release prototype shell (`Status: C/E`) | Instruct mobile users to access the Web Workspace in Safari/Chrome and install it as a PWA (**Add to Home Screen**). |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
