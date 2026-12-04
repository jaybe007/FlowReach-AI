# FlowReach AI — Role-Based Training Handbook

> **Document Reference:** `FR-DOC-SUP-001` | **Version:** `1.0.0-stage7` | **Status:** `Draft — Stage 7 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Customer Enablement Trainers, Organisation Admins, End-Users, Cloud Current Operations Staff  
> **Canonical Source:** `docs/flowreach-ai/06-training-and-support/TRAINING_HANDBOOK.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Role-Based Curriculum Matrix](#2-role-based-curriculum-matrix)
3. [Track 1 — Core Workspace Essentials (All Users — 60 Minutes)](#3-track-1--core-workspace-essentials-all-users--60-minutes)
4. [Track 2 — Discovery, CRM & Revenue Operations (`SALES_REP` & `MANAGER` — 90 Minutes)](#4-track-2--discovery-crm--revenue-operations-sales_rep--manager--90-minutes)
5. [Track 3 — Commercial Finance, Billing, Tax & Licensing (`FINANCE_ADMIN` & `ORG_OWNER` — 60 Minutes)](#5-track-3--commercial-finance-billing-tax--licensing-finance_admin--org_owner--60-minutes)
6. [Track 4 — Organisation Administration, Security & Workflows (`ORG_OWNER` & `ORG_ADMIN` — 120 Minutes)](#6-track-4--organisation-administration-security--workflows-org_owner--org_admin--120-minutes)
7. [Track 5 — Cloud Current Platform Operations (`SUPER_ADMIN` Internal — 90 Minutes)](#7-track-5--cloud-current-platform-operations-super_admin-internal--90-minutes)
8. [Hands-On Sandbox Labs & Readiness Assessment](#8-hands-on-sandbox-labs--readiness-assessment)
9. [Instructor Delivery Notes & Current Release Caveats](#9-instructor-delivery-notes--current-release-caveats)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-SUP-001` |
| Publication Track | `06-training-and-support/` (Stage 7 Deliverable 1 of 4) |
| Training Environment | Seeded `Cloud Current International Demo` (`cloud-current-demo`) on PostgreSQL 16 |
| Companion Guides | [Customer User Manual](../02-customer-guides/CUSTOMER_USER_MANUAL.md), [Org Admin Manual](../03-administrator-guides/ORGANISATION_ADMINISTRATOR_MANUAL.md), [AI & Workflow Manuals](../04-ai-and-automation/README.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage7` | 2026-12-04 | Training & Enablement Audit | Initial Stage 7 role-based training handbook aligned strictly to real `RoleCode` definitions and verified workspace paths. |

---

## 2. Role-Based Curriculum Matrix

| Track | Target `RoleCode` | Duration | Core Modules Covered | Prerequisite |
| :--- | :--- | :---: | :--- | :--- |
| **Track 1: Core Essentials** | All roles (`STAFF`..`ORG_OWNER`) | 60 min | Sign-in, Org Switcher, Sidebar navigation, Profile & TOTP MFA | Active user account |
| **Track 2: Sales & Discovery** | `SALES_REP`, `MANAGER` | 90 min | `/discovery`, `/crm/pipelines`, `/crm/leads`, `/crm/deduplication`, `/inbox`, `/sales/*` | Track 1 |
| **Track 3: Finance & Billing** | `FINANCE_ADMIN`, `ORG_OWNER` | 60 min | `/pricing`, `/billing`, PDF invoices/credit notes, tax exemptions, `/licensing` | Track 1 |
| **Track 4: Org Admin & Workflows** | `ORG_OWNER`, `ORG_ADMIN` | 120 min | `/settings/*`, `/security`, `/admin/telegram`, `/integrations`, `/workflows/designer`, `/approvals` | Track 1 |
| **Track 5: Platform Super Admin** | `SUPER_ADMIN` *(Internal only)* | 90 min | `/admin/console`, Maker-Checker, `/admin/tax`, `/admin/licensing`, `/admin/revenue-intelligence`, `/admin/compliance-audit` | Internal clearance + TOTP MFA |

---

## 3. Track 1 — Core Workspace Essentials (All Users — 60 Minutes)

- **Module 1.1 (15 min) — Authentication & Session Security:** Signing in at `/login`, understanding the 15-minute access JWT and 5-attempt / 15-minute lockout rule, resetting passwords via `/forgot-password`, and enrolling RFC 6238 TOTP MFA under `/security` -> **MFA & Sessions** (saving the 8 recovery codes offline).
- **Module 1.2 (20 min) — Multi-Tenant Workspace Navigation:** Using `TopNavbar` to verify your active organisation (`X-Tenant-Id`), switching between workspaces safely, and understanding why all 15 Sidebar sections appear while backend RBAC restricts unauthorized clicks (`403 Forbidden`).
- **Module 1.3 (25 min) — Profile Hygiene & PWA Access:** Updating contact preferences in `/settings/profile` and installing the FlowReach AI Web PWA on desktop/mobile browsers (clarifying that native iOS/Android store builds are pre-release).

---

## 4. Track 2 — Discovery, CRM & Revenue Operations (`SALES_REP` & `MANAGER` — 90 Minutes)

- **Module 2.1 (25 min) — Natural-Language Prospecting (`/discovery`):** Writing specific queries (industry + geography + website requirement), previewing filters with **AI Parse**, enabling **SSRF-Safe Website Enrichment**, reviewing **Saved Leads** (`/discovery/saved`), and monitoring search quota on `/discovery/analytics`.
- **Module 2.2 (30 min) — Visual Pipelines, ICP Scoring & Deduplication (`/crm/*`):** Navigating the 8-stage Kanban board (`/crm/pipelines`), creating and scoring leads (`/crm/leads`), using **Lead 360 Detail** (`/crm/leads/:id`) for contacts, timelines, and AI message drafts, managing reminders (`/crm/tasks`), and resolving duplicates cleanly (`/crm/deduplication`).
- **Module 2.3 (35 min) — Channels & Deal Closing (`/inbox`, `/sales/*`):** Linking personal Telegram accounts (`/settings/telegram`), replying via **Unified Inbox** (`/inbox`), tracking 13-stage deals (`/sales/pipelines`), building decimal quotes (`/sales/quotations`), requesting margin approvals, and generating 14-section proposals (`/sales/proposals`).

---

## 5. Track 3 — Commercial Finance, Billing, Tax & Licensing (`FINANCE_ADMIN` & `ORG_OWNER` — 60 Minutes)

- **Module 3.1 (20 min) — Plans, Quotas & Billing Portal (`/pricing`, `/billing`):** Comparing the 5 tiers (`Free Starter` through `Enterprise Sovereign`), tracking seat/search/lead/AI token quotas, and maintaining billing profiles and billing contacts.
- **Module 3.2 (20 min) — Payments, Refunds, Credit Notes & Tax:** Understanding Paystack, Stripe, and Flutterwave checkout/webhook verification, minor-unit invoicing, downloading vector PDFs, submitting refund requests/approvals, and managing VAT/GST tax registrations and exemptions under `MANUAL_ENGINE`.
- **Module 3.3 (20 min) — Enterprise Licensing (`/licensing`):** Inspecting Ed25519-signed licences, verifying offline activation bundles, and managing active deployment seats.

---

## 6. Track 4 — Organisation Administration, Security & Workflows (`ORG_OWNER` & `ORG_ADMIN` — 120 Minutes)

- **Module 4.1 (30 min) — Users & Custom RBAC Roles (`/settings/users`, `/settings/roles`):** Inviting employees, suspending former staff cleanly, understanding the 6 tenant system roles, and creating custom least-privilege roles (e.g., *Workflow Designer* with `workflows:manage`, or *Support Lead* with `portal:support:manage`).
- **Module 4.2 (30 min) — Security Operations & NDPA/GDPR Privacy (`/security`):** Monitoring MFA adoption, triaging brute-force and prompt-injection alerts, and executing 30-day Data Subject Request exports and FK-safe anonymization.
- **Module 4.3 (30 min) — Channels & Integrations (`/admin/telegram`, `/communication/channels`, `/integrations`):** Connecting Telegram bots, verifying SMTP/WhatsApp credentials, generating scoped `fr_live_*` API keys, configuring SSRF-safe HMAC webhooks, and distinguishing real-HTTP connectors (`HubSpot`, `Slack`, `Google Workspace`) from simulated scaffolds (`Jira`, `Mailchimp`, `QuickBooks`).
- **Module 4.4 (30 min) — Visual Workflow Designer & Approvals (`/workflows/designer`, `/approvals`):** Assembling DAGs with the 14 node archetypes, validating graphs before publishing SHA-256 versions, writing safe AST business rules (zero `eval`), configuring **Custom API HTTP** actions, and processing multi-level approvals in `/approvals`.

---

## 7. Track 5 — Cloud Current Platform Operations (`SUPER_ADMIN` Internal — 90 Minutes)

- **Module 5.1 (30 min) — SaaS Admin Console & Governance (`/admin/console`):** Navigating Customer 360, Usage Observability, Support SLA Queue, executing 4-eyes **Maker-Checker** approvals (72h expiry, self-approval blocked), and logging bounded **Admin Impersonation Sessions** (5–60 min TTL).
- **Module 5.2 (30 min) — Financial Ledger, Collections & Enterprise Contracts:** Verifying balanced `BigInt` double-entry ledger trial balances (`/admin/revenue-intelligence`), running dunning schedules (`/admin/collections`), countersigning contracts (`/admin/contracts`), and managing Ed25519 signing keys (`/admin/licensing`).
- **Module 5.3 (30 min) — Automated Compliance & Integrity Audits (`/admin/compliance-audit`):** Running `FinancialIntegrityCheckRun` to certify RBAC least-privilege, `6/6` fail-closed encryption keys, Maker-Checker integrity, and balanced ledgers.

---

## 8. Hands-On Sandbox Labs & Readiness Assessment

| Lab # | Track | Practical Exercise | Pass Criteria |
| :---: | :---: | :--- | :--- |
| **Lab 1** | Track 1 | Sign in to demo workspace, enrol TOTP MFA, verify `auth.login` appears in `/dashboard` Security Audit Trail | MFA enabled + live audit event observed |
| **Lab 2** | Track 2 | Run a Discovery search in `/discovery`, save 2 businesses, create a lead on `/crm/pipelines`, advance from `New Lead` to `Qualified` | Weighted pipeline value & stage updated |
| **Lab 3** | Track 4 | Create a custom tenant role `"Workflow Designer"` in `/settings/roles` with `workflows:read` + `workflows:manage` | Role saved with `isSystemRole: false` |
| **Lab 4** | Track 4 | Build a 3-node DAG (`Trigger` -> `Condition` -> `Approval` -> `Terminal End`) in `/workflows/designer` and click **Validate Graph** | Zero cycle/validation errors |
| **Lab 5** | Track 5 | Verify `6 / 6` fail-closed encryption key posture and check `prisma migrate status` (`9` applied migrations) | All `6` keys valid, schema up to date |

---

## 9. Instructor Delivery Notes & Current Release Caveats

Trainers delivering live workshops on the current build must brief attendees proactively on these verified quirks:
1. Direct attendees to `/self-service` (not Sidebar `/portal`, which routes to the Phase 8 public portal) and note that Phase 22 commercial APIs require `LIM-API-01` prefix remediation before live `/self-service` and `/admin/console` panels populate from the API.
2. Conduct Workflow labs inside **Visual Designer** (`/workflows/designer`) rather than submitting live AI synthesis in `/workflows/ai-studio` (`LIM-WEB-01`).
3. Demonstrate live email/WhatsApp campaigns inside **Multichannel Engagement** (`/campaigns`) rather than Phase 20 `/marketing` bulk dispatch (`LIM-INT-01`).

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
