# FlowReach AI — Product Overview

> **Document Reference:** `FR-DOC-S1-002` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Executive Stakeholders, Product Marketing, Pre-Sales, Technical Writers, Customer Teams  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [What FlowReach AI Is](#2-what-flowreach-ai-is)
3. [The Four Strategic Pillars](#3-the-four-strategic-pillars)
4. [Platform Architecture Summary for Non-Technical Readers](#4-platform-architecture-summary-for-non-technical-readers)
5. [Realistic End-to-End Business Scenarios](#5-realistic-end-to-end-business-scenarios)
6. [Accurate Commercial Positioning & Claims Policy](#6-accurate-commercial-positioning--claims-policy)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-S1-002` |
| Publication Track | Product & Marketing Foundation (`01-product-and-marketing/`) |
| Canonical Source | Markdown (`docs/flowreach-ai/PRODUCT_OVERVIEW.md`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage1` | 2026-12-03 | Principal Audit & Product Strategy | Authored evidence-verified product narrative across Phases 1–22. |

---

## 2. What FlowReach AI Is

**FlowReach AI** is an integrated, multi-tenant B2B enterprise business automation and revenue operations SaaS platform owned and developed by **Cloud Current International Limited**. Built as a unified TypeScript monorepo (`@flowreach/shared`, `@flowreach/api`, `@flowreach/web`, `@flowreach/worker`, and a React Native / Expo companion `@flowreach/mobile`), it combines lead discovery, CRM pipeline management, Telegram and omnichannel customer engagement, governed AI assistants, DAG workflow orchestration, customer success/helpdesk ticketing, and enterprise SaaS commercialisation under a single tenant-isolated platform.

At the time of this Stage 1 baseline inspection (`2026-12-03`), the codebase contains **49 NestJS backend modules**, **402 Prisma PostgreSQL models** across **9 sequential SQL migrations**, **92 web React page components**, and **204 passing Jest test suites (1,192 automated tests)** across `@flowreach/api`, `@flowreach/web`, and `@flowreach/tests`.

---

## 3. The Four Strategic Pillars

FlowReach AI is organised around four operational pillars reflected in its brand tagline: **Discover. Connect. Automate. Grow.**

### Pillar 1 — **Discover**
*Find verified business prospects and surface actionable intelligence.*

- **Natural-Language Business Discovery (`DiscoveryModule`, `ProvidersModule`, `AiInterpreterModule`):** Translates user search prompts (such as *"logistics companies in Lagos with active websites"*) via OpenAI `gpt-4o-mini` (with a deterministic keyword-rule fallback when no API key is present) into structured searches across **Google Places API v1**, **OpenStreetMap Nominatim**, and saved prospect workspaces across seeded country/industry taxonomies (8 countries, 20 core categories in `prisma/seed.ts`).
- **Lead Intelligence & Scoring (`CrmModule`, `IntelligenceModule`, `AnalyticsModule`):** Scores leads against Ideal Customer Profiles (`IdealCustomerProfile` / BANT assessments), detects duplicate contacts non-destructively (`CrmDeduplicationController`), and monitors statistical anomalies across workspace telemetry.

### Pillar 2 — **Connect**
*Engage prospects, customers, partners, and external tools across every channel.*

- **Omnichannel Engagement (`CommunicationModule`, `TelegramModule`, `SupportModule`):** Centralises outbound and inbound conversations across SMTP Email (`nodemailer`), Meta WhatsApp Cloud API (`v20.0`), Telegram Bots (`TelegramApiService`), Customer Self-Service Portals, and Live Chat tickets.
- **Third-Party Ecosystem & Open API (`IntegrationsModule`):** Provides RESTful Open API endpoints secured by SHA-256 hashed scoped API keys (`fr_live_*`) and an OAuth 2.0 + PKCE server (`OAuthServerController`), outbound HMAC-SHA256 webhooks with SSRF protection, and a 10-connector registry. *(Note: Real HTTP execution varies by connector — see [`INTEGRATION_INVENTORY.md`](./INTEGRATION_INVENTORY.md).)*
- **Multi-Entity Hierarchy & White-Label Branding (`GlobalSaasModule`):** Supports corporate hierarchies (`EnterpriseGroup`, `OrganisationHierarchy`, `OrganisationUnit`), custom domain DNS verification records, and white-label brand configuration in code and database models.

### Pillar 3 — **Automate**
*Orchestrate multi-step business logic with deterministic guardrails and human oversight.*

- **Enterprise DAG Workflow Engine (`EnterpriseWorkflowsModule`, Phase 21):** Visual node-and-edge workflow designer (`EnterpriseWorkflowStudioPage`), structural DAG validation, custom AST expression & decision-table rule evaluation (sandboxed — no `eval()`), backward-compensating Saga execution tracking, and multi-level Human-in-the-Loop (HITL) approvals with SLA timers and escalation paths.
- **Natural-Language Workflow Studio:** Converts plain-English process descriptions into draft workflow graphs via OpenAI, Gemini, or Anthropic (or deterministic rule fallback) with prompt-injection stripping and context PII redaction.
- **Governed Autonomous AI Policies (`IntelligenceModule`, `AgentsModule`, `SupportModule`):** Server-enforced Autonomy Levels **0–4** (`AutonomousExecutionService`) and Support AI Modes **A/B/C** (`AiSupportHelpdeskService`) keep sensitive actions behind explicit human approval gates and emergency shutoff controls.

### Pillar 4 — **Grow**
*Manage deals, customer retention, commercial billing, enterprise contracts, and revenue governance.*

- **Sales Deal Closing & Proposals (`SalesModule`, `CrmModule`):** 13-stage opportunity pipeline, decimal-safe quotations with margin/discount governance, 14-section proposals, contract tracking, and sales target management.
- **Customer Success & Helpdesk (`CustomerSuccessModule`, `SupportModule`):** Customer 360 views, onboarding checklists, SLA policies paused by business hours/holiday calendars, knowledge base articles with deflection tracking, CSAT surveys, and retention/renewal workflows.
- **Enterprise SaaS Commercialisation (`Phase 22` Modules):** Product & multi-currency price-book catalogue, subscription lifecycle upgrades/downgrades/cancellations, Paystack/Flutterwave/Stripe payment processing, double-entry `BigInt` financial ledger, vector PDF invoice & credit-note generation (`pdfkit`), native deterministic tax rules engine, Ed25519 signed offline/online enterprise licences, automated dunning schedules, and a Cloud Current SaaS Admin Console with strict four-eyes Maker-Checker approval enforcement.

---

## 4. Platform Architecture Summary for Non-Technical Readers

| Workspace Layer | Plain-English Role | Real Deployment State in Repo |
| :--- | :--- | :--- |
| **Web Workspace** (`apps/web`) | Browser interface (React 18 + Vite + Tailwind + PWA) where users discover leads, design workflows, inspect BI analytics, and manage billing/admin consoles. | Compiles cleanly (`vite build`), passes 3 web Jest suites (11 tests), and serves locally on `:5173`. Role-based menu filtering is not yet enforced in the UI (enforced server-side). |
| **Backend API** (`apps/api`) | NestJS application housing 49 business modules, RBAC/tenant isolation, cryptographic signing, OpenAPI/Swagger (`/api/docs`), and PostgreSQL access via Prisma. | Compiles cleanly, passes 159 Jest suites (731 tests), boots locally on `:3000` (with offline-DB startup tolerance added cleanly for dev inspection). |
| **PostgreSQL Database** (`prisma/schema.prisma`) | Central relational data store containing 402 domain models scoped by `organisationId`, governed by 9 sequential SQL migrations. | Migrations validated in GitHub Actions against ephemeral `postgres:16-alpine`; live AWS/VPS production DB migration remains an operator deployment step (`DB-01`). |
| **Background Worker** (`apps/worker`) | Standalone NestJS worker process housing 17 processor classes for async tasks. | Compiles cleanly, **currently lacks Redis/BullMQ queue worker bindings** (API queues execute directly, in-memory, or via `setImmediate`). |
| **Mobile App** (`apps/mobile`) | Expo SDK 51 React Native companion interface with 37 screen files. | Type-checks cleanly against ambient stubs, **requires native Expo package installation, persistent storage, and APNs/FCM credentials before store release**. |

---

## 5. Realistic End-to-End Business Scenarios

### Scenario A — Multi-Market B2B Prospecting to Deal Closing
1. A **Sales Manager** (`MANAGER` role) or **Sales Representative** (`SALES_REP`) logs into the Web Workspace and opens **Discovery Studio** (`/discovery`), entering `"cold chain logistics operators in Abuja and Lagos"`.
2. The AI Search Interpreter converts the query into industry and geographic filters. If `GOOGLE_PLACES_API_KEY` is configured, Google Places v1 returns verified business records; otherwise OpenStreetMap Nominatim (or local mock fallback) provides candidate records.
3. Selected prospects are saved to the **CRM Pipeline** (`/crm/leads`), auto-scored against the organisation's **Ideal Customer Profile (ICP)**, checked for duplicates, and routed to sales tasks or **Telegram** / **WhatsApp** / **Email** outreach sequences.
4. Qualified opportunities move to **Visual Deal Pipeline** (`/sales/pipelines`), generating **Quotations** (`/sales/quotations`), discount approvals, and 14-section **Proposals** (`/sales/proposals`).

### Scenario B — Governed Workflow Automation with Human Approval
1. An **Organisation Administrator** (`ORG_ADMIN`) opens **Workflow Studio** (`/workflows/ai-studio`) and asks the AI Studio to *"build a contract discount escalation workflow that requires manager approval above 15%"*.
2. The workflow engine validates the generated DAG for cycles/unreachable nodes, attaches a **Decision Table** rule and **Approval Request** step with an SLA timer, and leaves execution paused at the approval gate until an assigned approver responds via the **Approval Inbox** (`/approvals`).

### Scenario C — SaaS Subscription Checkout & Enterprise Licensing (Cloud Current Commercial Operations)
1. A commercial buyer reviews plans (`/pricing`), onboards their organisation, completes payment via configured **Paystack**, **Stripe**, or **Flutterwave** gateways, and automatically receives a `BigInt`-verified **VAT/GST tax calculation**, a PDF invoice (`/billing`), and updated plan entitlements.
2. For an enterprise contract (`ORG_OWNER` + Cloud Current `SUPER_ADMIN`), a Platform Super Administrator issues an **Ed25519 cryptographically signed enterprise licence** (`/admin/licensing`), countersigns contracts (`/admin/contracts`), and relies on four-eyes **Maker-Checker** approvals (`/admin/console`) for sensitive administrative mutations.

---

## 6. Accurate Commercial Positioning & Claims Policy

In strict adherence to Cloud Current International Limited's truth-in-marketing standard, external brochures and Stage 2–8 manuals **MUST NOT** claim or invent:
- Customer counts, named customer testimonials, NPS scores, or live ARR/revenue metrics.
- Quantitative uplift claims (such as *"80% cost reduction"* or *"3x conversion rate"*) except where citing an internal configuration parameter explicitly labelled as a target/model design assumption.
- Live third-party security or compliance certifications (`SOC 2 Type II`, `ISO 27001`) — documentation must accurately state that FlowReach AI includes **mapped compliance control matrices and internal audit tooling** (`ComplianceAuditModule`, `SecurityModule`), not third-party CPA/ISO audit attestation certificates.
- Live availability of external adapters that exist only as configuration schemas or simulation stubs in the current codebase (e.g., `Jira`, `Mailchimp`, `QuickBooks`, `Avalara`, `TaxJar`, `Vertex`, `STRIPE_TAX`, `VIES`, `PayPal`, `Adyen`, `Resend`, or `Airtable` — see [`INTEGRATION_INVENTORY.md`](./INTEGRATION_INVENTORY.md)).

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
