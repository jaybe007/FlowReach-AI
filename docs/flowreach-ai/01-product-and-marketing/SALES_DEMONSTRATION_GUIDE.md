# FlowReach AI — Sales Demonstration Guide

> **Document Reference:** `FR-DOC-MKT-003` | **Version:** `1.0.0-stage2` | **Status:** `Draft — Stage 2 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Solutions Architects, Pre-Sales Engineers, Account Executives  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Demo Procedure Specification (8-Part Standard)](#2-demo-procedure-specification-8-part-standard)
3. [Pre-Demo Environment Verification Checklist](#3-pre-demo-environment-verification-checklist)
4. [30-Minute Structured Live Demo Script (Four Pillars + Commercialisation)](#4-30-minute-structured-live-demo-script-four-pillars--commercialisation)
5. [Verified UI Quirks & Live Demo Pitfalls to Avoid](#5-verified-ui-quirks--live-demo-pitfalls-to-avoid)
6. [Honest Buyer Q&A & Objection Handling](#6-honest-buyer-qa--objection-handling)
7. [Post-Demo Troubleshooting Quick Reference](#7-post-demo-troubleshooting-quick-reference)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-MKT-003` |
| Publication Track | `01-product-and-marketing/` (Stage 2 Deliverable 3 of 3) |
| Seeded Demo Workspace | `Cloud Current International Demo` (`slug: cloud-current-demo`) |
| Related Governance | [`KNOWN_LIMITATIONS.md`](../KNOWN_LIMITATIONS.md), [`CUSTOMER_JOURNEY_MAP.md`](../CUSTOMER_JOURNEY_MAP.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage2` | 2026-12-04 | Pre-Sales & QA Audit | Created live walkthrough playbook verified directly against running PostgreSQL 16, NestJS API, and React Web UI. |

---

## 2. Demo Procedure Specification (8-Part Standard)

1. **Who Can Perform:** Cloud Current Pre-Sales Engineer, Solutions Architect, or Account Executive using a local or staging demo instance.
2. **Required Permissions:** Seeded demo account (`admin@cloudcurrent.com` holding `SUPER_ADMIN` + `ORG_OWNER` in `Cloud Current International Demo`), or a dedicated tenant `ORG_OWNER` account (`66` permissions) when demonstrating customer-only views.
3. **Prerequisites:**
   - PostgreSQL 16 (`flowreach-postgres`) and Redis 7.2 (`flowreach-redis`) containers healthy.
   - All `9` Prisma migrations applied (`prisma migrate deploy`) and `npm run prisma:seed` executed.
   - NestJS API running on `http://localhost:3000/api/v1` (Swagger `/api/docs`) and Web app running on `http://localhost:5173/`.
   - Optional: MailHog running on `http://localhost:8025/` (`EMAIL_PROVIDER=smtp`) if demonstrating live verification/dunning emails.
4. **Exact Navigation:** Public `/pricing` -> `/login` -> authenticated Sidebar sections (`Platform Core`, `Lead Discovery`, `Sales & CRM`, `AI & Automation`, `Billing & Monetisation`, `Security & Governance`, `Administration`) -> Swagger `http://localhost:3000/api/docs`.
5. **Step-by-Step Instructions:** Follow Section 4 below in sequence (total runtime: 25–30 minutes).
6. **Expected Result:** Clean browser transitions with zero console errors, live database-backed audit logs and seeded 8-stage pipeline, interactive Pricing & Workflow Studio UI, and live OpenAPI 3.0 explorer.
7. **Possible Errors:** WSL 2 container sleep (causes `500` / offline DB), clicking Sidebar `Self-Service Portal` (`/portal` opens Phase 8 public portal instead of `/self-service`), clicking AI Studio synthesis endpoints without fixing `workflow-ai.api.ts` auth headers, or navigating to unconfigured third-party connectors.
8. **Resolution Procedures:** See Section 5 (Known UI Pitfalls) and Section 7 (Troubleshooting).

---

## 3. Pre-Demo Environment Verification Checklist

Run these 4 quick checks 5 minutes before joining a customer call:

| Step | Action | Expected Result |
| :---: | :--- | :--- |
| 1 | Open `http://localhost:5173/api/v1/health/readiness` | HTTP `200 OK` JSON with `"status":"ready","database":"ready"` |
| 2 | Open `http://localhost:5173/pricing` | All 5 pricing tiers render cleanly without spinners |
| 3 | Sign in at `http://localhost:5173/login` with your demo credentials (stored privately in local `.env` — never screen-share `.env`) | Redirects to `/dashboard` showing `Cloud Current International Demo` and a fresh `auth.login` entry in `Security Audit Trail` |
| 4 | Open `http://localhost:3000/api/docs` in a second tab | `FlowReach AI Enterprise API 1.0.0 (OAS 3.0)` loads cleanly |

---

## 4. 30-Minute Structured Live Demo Script (Four Pillars + Commercialisation)

### Act 0 — Opening & Commercial Clarity (Minutes 0–3)
- **Navigate to:** `http://localhost:5173/pricing`
- **What to Show:** Toggle between **Monthly Billing** and **Annual Billing (Save 20%)**. Walk through the 5 tiers (`Free Starter` \$0 to `Enterprise Sovereign` \$999/mo) and scroll to the **Comprehensive Feature Entitlement Matrix**.
- **Talking Point:** *"FlowReach AI scales from a single founder exploring lead discovery to a 100-seat enterprise team with governed AI quotas and custom licensing."*

### Act 1 — Workspace Security & Tenant Isolation (Minutes 3–7)
- **Navigate to:** `http://localhost:5173/login` -> Sign in -> `/dashboard`
- **What to Show:**
  1. Point out the TopNavbar organisation switcher (`Cloud Current International Demo`) and explain how every API request scopes data strictly by active `X-Tenant-Id`.
  2. Highlight the live **Security Audit Trail** card on the right showing your real `auth.login` timestamp recorded in PostgreSQL.
  3. Open **Administration** -> **Roles & Permissions** (`/settings/roles`) to show the `7` system roles (`94` granular permissions) plus custom tenant role creation.
  4. *(Optional Security Stop)* Open **Security & Governance** -> **Enterprise Security Center** (`/security`) to discuss TOTP MFA, brute-force protection, and 30-day NDPA/GDPR Data Subject Requests.
- **Presenter Tip (Dashboard Legacy Copy):** Do **not** get tripped up by the two Dashboard summary cards showing legacy `"Unlocks in Phase 2"` badges — explain concisely that Discovery Studio and Telegram Connect are fully live in the left Sidebar immediately below.

### Act 2 — Pillar 1 & 2: Discover & Connect (Minutes 7–14)
- **Navigate to:** **Lead Discovery** -> **Discovery Studio** (`/discovery`)
- **What to Show:** Demonstrate entering a natural-language B2B query (e.g., *"logistics companies in Lagos"*). Explain that when `GOOGLE_PLACES_API_KEY` is configured it queries Google Places v1, falling back cleanly to OpenStreetMap Nominatim (or demo fallback data) when unconfigured.
- **Navigate to:** **Sales & CRM** -> **Sales Pipelines** (`/crm/pipelines`)
- **What to Show:** Show the seeded **8-stage B2B Kanban board** (`New Lead` 10%, `Contacted` 25%, `Qualified` 40%, `Meeting Scheduled` 60%, `Proposal Sent` 75%, `Negotiation` 90%, `Won` 100%, `Lost` 0%).
- **Click `+ Manage Leads`** (`/crm/leads`) to show lead capture, ICP scoring, and **Deduplication** (`/crm/deduplication`).
- **Brief Channel Tour:** Point out **Telegram Assistant** -> **Telegram Connect** (`/settings/telegram`) and **Multichannel Engagement** -> **Unified Inbox** (`/inbox`) & **Channel Integrations** (`/communication/channels`) for Meta WhatsApp Cloud API & SMTP email.

### Act 3 — Pillar 3: Automate with Human Oversight (Minutes 14–21)
- **Navigate to:** **AI & Automation** -> **Workflow Studio (P21)** (`/workflows`)
- **What to Show:**
  1. Walk through the top studio tabs: **Dashboard**, **Visual Designer**, **AI Studio**, **Live Monitor**, **Approvals**, and **Versions & Diff**.
  2. Click **+ New Workflow** or **Visual Designer** (`/workflows/designer`) to show visual DAG node-and-edge construction and structural validation.
  3. Click **Approval Inbox** (`/approvals`) to explain how sensitive actions pause cleanly for human approval with SLA escalation timers rather than firing unchecked.
- **Presenter Tip:** Mention honestly that the Workflow Studio's sandboxed AST rules engine, versioning, approvals, and Custom HTTP API adapter (with SSRF protection) are live, while internal cross-module domain adapters and Redis/BullMQ background scheduling are scheduled for upcoming engineering wiring before full autonomous production runs.

### Act 4 — Pillar 4: Grow, Commercialise & Technical Standards (Minutes 21–30)
- **Navigate to:** **Sales & Deal Operations** -> **Proposals Studio** (`/sales/proposals`) & **Quotations & Pricing** (`/sales/quotations`) — briefly highlight decimal pricing and 14-section proposals.
- **Navigate to:** **Billing & Monetisation** -> **Billing & Quotas** (`/billing`) — explain automated invoicing, vector PDF invoice generation (`pdfkit`), and Paystack/Stripe/Flutterwave support.
- **Navigate to:** `http://localhost:5173/self-service` *(type URL directly — do not click Sidebar `Self-Service Portal`, see Section 5)* — show the Phase 22 Commercial Self-Service Portal.
- *(For Technical / Platform Buyers)* Show:
  - **Billing & Monetisation** -> **Global Tax Governance** (`/admin/tax`) — deterministic `BigInt` VAT/GST engine (`MANUAL_ENGINE`).
  - **Billing & Monetisation** -> **Compliance & Audit** (`/admin/compliance-audit`) — automated posture verification across `6/6` fail-closed encryption keys, RBAC least-privilege, Maker-Checker, and double-entry ledger balance.
  - Second browser tab: `http://localhost:3000/api/docs` — demonstrate interactive **OpenAPI 3.0 Swagger** documentation across `75` API tag groups.

---

## 5. Verified UI Quirks & Live Demo Pitfalls to Avoid

| Pitfall / Quirk | What Happens on Screen | How the Presenter Should Handle It |
| :--- | :--- | :--- |
| **Clicking Sidebar `Self-Service Portal` (`/portal`)** | Opens the Phase 8 public token portal instead of the Phase 22 authenticated commercial portal (`App.tsx:277` route shadow). | Type `http://localhost:5173/self-service` directly into the address bar during the demo. |
| **Clicking live AI synthesis submit in `/workflows/ai-studio`** | `workflow-ai.api.ts` uses raw `fetch` without `Bearer` / `X-Tenant-Id` headers, causing `401 Unauthorized` on protected calls. | Demonstrate the AI Studio UI layout and prompt safety architecture visually, or demonstrate DAG building directly in **Visual Designer**. |
| **Empty Workflow Studio `wf-demo-1` 404 & Baseline KPIs** | On a freshly seeded workspace, DevTools shows a background 404 for `wf-demo-1`, and KPI cards show default `95%` / `1.42s` baseline placeholders when `totalRuns = 0`. | Create 1 real draft workflow beforehand if showing DevTools, or explain that the workspace is freshly seeded with `0` executions. |
| **Dashboard `"Unlocks in Phase 2"` Labels** | Two summary tiles on `/dashboard` carry legacy Phase 1 onboarding copy even though Discovery & Telegram are active. | Point directly to the active **Lead Discovery** and **Telegram Assistant** sidebar sections. |
| **Sidebar Visibility for Non-Admin Personas** | All 15 sidebar sections (including Platform Super Admin menus) are visible in the UI regardless of role, though backend APIs return `403`. | Demo using `ORG_OWNER` / `SUPER_ADMIN`, and note that client-side menu filtering is on the UI polish backlog while API enforcement is already active. |
| **Simulated Connectors / Marketing Bulk Dispatch** | Clicking live sync on `Jira`, `Mailchimp`, or `QuickBooks`, or dispatching a Phase 20 campaign, returns simulated IDs. | Demonstrate real HTTP-ready surfaces (Discovery, CRM, Swagger, Billing/Tax, Workflow Designer) and transparently state connector status per [`INTEGRATION_INVENTORY.md`](../INTEGRATION_INVENTORY.md). |

---

## 6. Honest Buyer Q&A & Objection Handling

| Buyer Question | Accurate, Verifiable Answer |
| :--- | :--- |
| *"Are you SOC 2 Type II or ISO 27001 certified today?"* | *"FlowReach AI includes built-in compliance control matrices mapped to ISO 27001, SOC 2, NDPA, and GDPR, plus automated security posture audits (`6/6` fail-closed AES-256-GCM keys, TOTP MFA, Maker-Checker, audit trails). Formal third-party CPA/ISO attestation is not yet claimed."* |
| *"Does FlowReach AI support Salesforce, HubSpot, Jira, and QuickBooks?"* | *"Our Integration Hub includes 10 connectors with encrypted credential vaults. HubSpot, Slack, Google Workspace, Telegram, WhatsApp, Paystack, Stripe, and Flutterwave execute real HTTP APIs; Salesforce, Shopify, and Twilio combine live API calls with sandbox fallbacks; Jira, Mailchimp, and QuickBooks connectors are currently integration scaffolds that can be activated during enterprise implementation."* |
| *"Can we use FlowReach AI on iOS and Android?"* | *"The web workspace ships as an installable Progressive Web App (PWA). A React Native / Expo companion app (`apps/mobile`) is in our monorepo with 37 screen layouts, and native store packaging plus physical APNs/FCM push notifications are scheduled before public App Store / Google Play release."* |
| *"How do you prevent AI from making unauthorized changes or leaking data?"* | *"AI autonomy is gated server-side by Autonomy Levels 0–4 (default Level 2 requires human approval), Support AI includes an instant emergency shutoff, and prompt sanitizers strip injection attempts and redact secrets/PII before LLM requests."* |
| *"Can we self-host on a VPS or deploy to AWS?"* | *"Yes. We provide a turnkey single-VPS Docker Compose + Caddy HTTPS kit (`infrastructure/vps/`) for fast pilots and modular AWS Terraform blueprints (`ECS Fargate`, `RDS PostgreSQL 16`, `ElastiCache Redis 7.2`) for Multi-AZ cloud deployments."* |

---

## 7. Post-Demo Troubleshooting Quick Reference

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| Login fails with `500` or connection refused | WSL 2 Ubuntu auto-suspended after terminal inactivity | Open an Ubuntu WSL terminal (`wsl -d Ubuntu`) and verify `docker ps` shows `flowreach-postgres` and `flowreach-redis` `healthy`. |
| API port `:3000` does not respond | NestJS server stopped | Run `npm run start:prod --workspace=@flowreach/api` from repo root. |
| Frontend `:5173` blank or proxy `ECONNREFUSED` | Vite or API server down | Confirm both `:3000` (`api`) and `:5173` (`web`) are running and test `http://localhost:5173/api/v1/health/readiness`. |
| Verification emails not appearing in MailHog (`:8025`) | `.env` has `EMAIL_PROVIDER=development` (console logs only) | Set `EMAIL_PROVIDER=smtp` in `.env` (keeping `SMTP_HOST=localhost`, `SMTP_PORT=1025`) and restart `apps/api`. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
