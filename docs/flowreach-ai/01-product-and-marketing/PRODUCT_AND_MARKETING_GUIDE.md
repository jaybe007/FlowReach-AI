# FlowReach AI — Product and Marketing Guide

> **Document Reference:** `FR-DOC-MKT-001` | **Version:** `1.0.0-stage2` | **Status:** `Draft — Stage 2 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Executive Buyers, Marketing Teams, Pre-Sales Consultants, Strategic Partners  
> **Canonical Source:** `docs/flowreach-ai/01-product-and-marketing/PRODUCT_AND_MARKETING_GUIDE.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Executive Product Positioning](#2-executive-product-positioning)
3. [The Four Strategic Pillars: Discover. Connect. Automate. Grow.](#3-the-four-strategic-pillars-discover-connect-automate-grow)
4. [Verified Module Value Propositions](#4-verified-module-value-propositions)
5. [Target Personas & Role Alignment](#5-target-personas--role-alignment)
6. [Governed AI Architecture & Human Oversight](#6-governed-ai-architecture--human-oversight)
7. [Security, Multi-Tenancy & Privacy Architecture](#7-security-multi-tenancy--privacy-architecture)
8. [Commercial Packaging & Pricing Tiers](#8-commercial-packaging--pricing-tiers)
9. [Integration Ecosystem & Honest Availability Boundaries](#9-integration-ecosystem--honest-availability-boundaries)
10. [Deployment Topologies & Technical Readiness](#10-deployment-topologies--technical-readiness)
11. [Messaging Guardrails & Claims Compliance Policy](#11-messaging-guardrails--claims-compliance-policy)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-MKT-001` |
| Publication Track | `01-product-and-marketing/` (Stage 2 Deliverable 1 of 3) |
| Brand Asset Reference | Existing SVG Icon [`apps/web/public/icons/icon-192.svg`](../../../apps/web/public/icons/icon-192.svg) |
| Evidence Baseline | [`VERIFIED_FEATURE_REGISTER.md`](../VERIFIED_FEATURE_REGISTER.md) (`FR-DOC-S1-004`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage2` | 2026-12-04 | Product Marketing & Architecture Audit | Initial Stage 2 edition grounded in verified repository code, live PostgreSQL 16 verification, and authentic screenshots. |

---

## 2. Executive Product Positioning

### The Operational Challenge
Growing B2B organisations frequently stitch together six or more disconnected tools: a prospecting database, a CRM, messaging bots, an outreach sequencer, a workflow orchestrator, a helpdesk, and separate invoicing/billing platforms. Data fragments across silos, security governance weakens, and finance teams struggle to reconcile operational pipelines with collected revenue.

### The FlowReach AI Solution
**FlowReach AI**, owned and commercially operated by **Cloud Current International Limited**, consolidates business discovery, multi-pipeline CRM, omnichannel engagement, governed AI assistance, visual Directed Acyclic Graph (DAG) workflow orchestration, customer success, and enterprise SaaS commercialisation into **one tenant-isolated platform**.

```mermaid
flowchart LR
  D["DISCOVER<br/>Natural-Language Search<br/>Google Places / OSM<br/>ICP Scoring & Dedup"] --> C["CONNECT<br/>Telegram Bots, WhatsApp,<br/>SMTP Email, Unified Inbox,<br/>Open API & Webhooks"]
  C --> A["AUTOMATE<br/>DAG Workflow Studio,<br/>AST Rules & Decision Tables,<br/>HITL Approvals & AI"]
  A --> G["GROW<br/>13-Stage Deal Closing,<br/>Customer Success & SLAs,<br/>BI, Billing, Tax & Licensing"]
```

![FlowReach AI Authenticated Workspace Dashboard](../08-screenshots-and-media/web-dashboard-authenticated.png)
*Figure 1 — Authentic capture of the live FlowReach AI workspace dashboard (`Cloud Current International Demo`), showing tenant isolation indicators, workspace onboarding checklist, navigation sidebar, and live Security Audit Trail.*

---

## 3. The Four Strategic Pillars: Discover. Connect. Automate. Grow.

### Pillar 1 — Discover
*Identify target accounts across global markets and qualify them systematically.*
- **Natural-Language Discovery Studio (`/discovery`):** Converts plain-English prospecting prompts into structured industry and location queries via OpenAI (`gpt-4o-mini`) with automatic deterministic rule fallback when external LLM keys are absent. Queries **Google Places Platform (v1)** or **OpenStreetMap Nominatim** across seeded country and 20-industry taxonomies (`NG`, `GB`, `US`, `AU`, `CA`, `DE`, `AE`, `ZA`).
- **ICP Scoring & Non-Destructive Deduplication (`/crm/leads`, `/crm/deduplication`):** Evaluates prospects against weighted Ideal Customer Profile criteria (industry fit, geography, web presence, contact completeness) and flags duplicate matches cleanly without destructive merges.

### Pillar 2 — Connect
*Engage leads, customers, and business systems across preferred channels.*
- **Telegram Multi-Bot Ecosystem (`/settings/telegram`, `/admin/telegram`):** Connects organisation-owned Telegram bots via encrypted tokens (`AES-256-GCM`) to handle interactive conversations, account linking, notifications, and CRM queries.
- **Omnichannel Outreach & Unified Inbox (`/inbox`, `/campaigns`, `/communication/channels`):** Supports **Meta WhatsApp Cloud API (v20.0)** with 24-hour session window & template enforcement plus HMAC-SHA256 webhook verification, and **SMTP Email** (`nodemailer`) with `List-Unsubscribe` compliance headers.
- **Developer Platform & Open API (`/integrations`, `/developers`, `/webhooks`):** Provides scoped API keys (`fr_live_*` stored as SHA-256 hashes), an RFC 6749 OAuth 2.0 + PKCE server, outbound HMAC-SHA256 webhooks with DNS SSRF protection, and a connector directory.

### Pillar 3 — Automate
*Turn repeatable processes into auditable, human-governed workflows.*
- **Enterprise Workflow Studio (`/workflows`, `/workflows/designer`):** Visual DAG designer with cycle and structural validation, SHA-256 versioned snapshots, sandboxed custom AST expression and decision-table rule evaluation (zero `eval()` execution risk), Saga compensation tracking, and multi-level **Human-in-the-Loop (HITL) Approvals** (`/approvals`) with SLA timers and delegations.
- **Natural-Language Workflow Synthesis (`/workflows/ai-studio`):** Accepts plain-English automation requirements using OpenAI, Google Gemini, or Anthropic Claude (with deterministic mock synthesis fallback), protected by prompt-injection stripping and context PII redaction.

![FlowReach AI Enterprise Workflow Studio](../08-screenshots-and-media/web-workflow-studio.png)
*Figure 2 — Authentic capture of the live Enterprise Workflow Studio (`/workflows`), showing studio tabs (`Dashboard`, `Visual Designer`, `AI Studio`, `Live Monitor`, `Approvals`, `Versions & Diff`), KPI overview, and workflow search controls.*

### Pillar 4 — Grow
*Convert pipeline opportunities into collected revenue, retained customers, and auditable financial books.*
- **Sales Deal Closing & Proposals (`/sales/pipelines`, `/sales/quotations`, `/sales/proposals`):** Visual 13-stage opportunity management, decimal-precision quotations with discount approval rules, 14-section proposals, and contract tracking.
- **Customer Success & Enterprise Helpdesk (`/cs/command`, `/cs/support`, `/support`, `/cs/knowledge`):** Customer 360 views, onboarding checklists, business-hours & holiday-aware SLA timers, versioned knowledge base articles, CSAT tracking, and support AI drafting with Modes A/B/C and an instant emergency shutoff.
- **Enterprise SaaS Commercialisation (`/billing`, `/licensing`, `/admin/console`, `/admin/revenue-intelligence`):** Multi-currency catalogue and price books, subscription upgrades/downgrades/cancellations, **Paystack**, **Stripe**, and **Flutterwave** payment processing, vector PDF invoices & credit notes (`pdfkit`), zero-float `BigInt` global VAT/GST tax rule calculations (`MANUAL_ENGINE`), **Ed25519 cryptographically signed** online/offline enterprise licences, balanced double-entry financial ledger reporting, and a Cloud Current SaaS Admin Console with four-eyes Maker-Checker approval governance.

---

## 4. Verified Module Value Propositions

| Business Domain | Web Navigation Entry | Primary Business Value | Current Verification Status |
| :--- | :--- | :--- | :---: |
| **Business Discovery** | `Lead Discovery` -> `Discovery Studio` (`/discovery`) | Rapidly build verified B2B prospect lists across target regions without manual scraping. | **B** *(live DB + optional Google Places key)* |
| **CRM & Pipelines** | `Sales & CRM` -> `Sales Pipelines` (`/crm/pipelines`) | Visual Kanban stage progression, weighted win probabilities, tasks, and lead deduplication. | **B** *(verified live locally)* |
| **Telegram Assistant** | `Telegram Assistant` -> `Telegram Connect` (`/settings/telegram`) | Bring CRM alerts and bot-assisted prospect engagement directly into Telegram. | **B** *(requires BotFather token)* |
| **Multichannel Engagement** | `Multichannel Engagement` -> `Unified Inbox` (`/inbox`) | Centralise SMTP Email and Meta WhatsApp outreach with suppression & consent tracking. | **B** *(SMTP / WhatsApp env vars)* |
| **Sales Deal Operations** | `Sales & Deal Operations` -> `Visual Deal Pipeline` (`/sales/pipelines`) | Standardise quotes, margin controls, 14-section proposals, and revenue forecasting. | **B** |
| **Customer Success & Support** | `Customer Success & Retention` (`/cs/command`) & `/support` | Protect renewals with health scores, SLA tracking, knowledge bases, and Mode A/B/C AI triage. | **B** |
| **Enterprise BI & Analytics** | `Enterprise BI & Analytics` -> `Executive 360` (`/analytics/executive`) | Unify funnel, campaign attribution, forecasting, and safe zero-SQL semantic BI queries. | **B / C** *(scheduled reports need cron daemon)* |
| **Enterprise Workflow Studio** | `AI & Automation` -> `Workflow Studio (P21)` (`/workflows`) | Design, validate, version, and audit DAG processes with sandboxed rules and HITL approvals. | **B / C** *(6/7 internal domain adapters & queues currently simulated/in-memory)* |
| **Enterprise Marketing** | `Enterprise Marketing` -> `Marketing Command Centre` (`/marketing`) | Govern brand voice, four-eyes campaign approvals, A/B experiments, budgets, and attribution. | **B / C** *(live provider send & journey action nodes pending wiring)* |
| **Billing, Tax & Licensing** | `Billing & Monetisation` -> `Billing & Quotas` (`/billing`), `/licensing` | Automate invoicing PDFs, Paystack/Stripe/Flutterwave checkout, native VAT/GST, and Ed25519 licences. | **B** *(external tax APIs & PayPal/Adyen not yet implemented)* |

![FlowReach AI CRM Sales Pipelines Kanban Board](../08-screenshots-and-media/web-crm-pipelines.png)
*Figure 3 — Authentic capture of the live CRM Sales Pipelines Kanban workspace (`/crm/pipelines`), displaying the seeded 8-stage B2B pipeline (`New Lead` through `Lost`) with weighted win probabilities.*

---

## 5. Target Personas & Role Alignment

FlowReach AI ships with **7 system roles (`RoleCode`)** and **94 granular permissions (`PermissionCode`)**, plus tenant-scoped **Custom Role Creation** (`/settings/roles`) so organisations can tailor roles for marketing, support, or operations teams:

| Buyer / Operator Persona | Mapped System Role (`RoleCode`) | What They Gain in FlowReach AI |
| :--- | :--- | :--- |
| **Founder / Managing Director** | `ORG_OWNER` (`66` perms) | Complete workspace ownership, team/role governance, billing, payments, tax, licensing, CRM, and audit visibility. |
| **Head of Operations / IT Admin** | `ORG_ADMIN` (`46` perms) | Workspace configuration, user onboarding, custom roles, Telegram bots, workflows, integrations, and security settings. |
| **Finance Director / Controller** | `FINANCE_ADMIN` (`39` perms) | Invoicing, PDF credit notes, Paystack/Stripe/Flutterwave payment reconciliation, refund approvals, tax rules, and tenant contracts. |
| **Sales Manager / Team Lead** | `MANAGER` (`17` perms) | Pipeline visibility, ICP scoring setup, prospect discovery management, team task oversight, and audit review. |
| **Account Executive / SDR** | `SALES_REP` (`8` perms) | Daily prospecting in Discovery Studio, lead qualification, follow-up tasks, and Telegram bot notifications. |
| **General Workspace Member** | `STAFF` (`4` perms) | Safe read-only visibility into workspace directory, discovery records, and assigned leads. |
| **Cloud Current Platform Operator** | `SUPER_ADMIN` (`94` perms) | Strictly isolated platform administration: SaaS Admin Console, 4-eyes Maker-Checker approvals, double-entry ledger, dunning, contracts, and compliance audit. |

---

## 6. Governed AI Architecture & Human Oversight

FlowReach AI is engineered around **governed, fall-safe AI** rather than unchecked autonomous execution:
- **Human-in-the-Loop by Default:** `AutonomousExecutionService` enforces server-side **Autonomy Levels 0–4** (defaulting to Level 2 — held for human approval), daily spend caps, and a hardcoded list of critical actions that always require explicit human sign-off.
- **Support AI Emergency Shutoff:** Customer support automation (`SupportAiConfig`) supports **Mode A** (human-reviewed drafts only), **Mode B**, and **Mode C** alongside confidence thresholds, restricted-keyword filters, and an instant emergency kill switch.
- **Deterministic Fallbacks:** Services calling external LLM APIs (`OpenAI`, and `Gemini`/`Anthropic` in Workflow AI) degrade gracefully to deterministic rule engines and templates when API keys are omitted or upstream calls fail.
- **Prompt Injection & PII Redaction:** Built-in prompt sanitizers scan for jailbreak and SQL-injection patterns (`AiGovernanceService`, `AiBiAnalystService`, `EnterpriseWorkflowAiProviderService`) and mask Bearer tokens, secrets, emails, and phone numbers before LLM synthesis.

> **Honest Capability Note:** Some secondary AI modules (including `AiBiAnalystService`, `AiSupportHelpdeskService`, `AiContentStudioService`, and `AiOrchestratorService`) currently operate via deterministic rules and structured templates rather than live LLM calls. Marketing and sales collateral must describe these accurately as *guided intelligent assistance* rather than claiming autonomous LLM execution across every module.

---

## 7. Security, Multi-Tenancy & Privacy Architecture

- **Tenant Isolation:** Every tenant-scoped API request passes through `JwtAuthGuard` -> `TenantGuard` (validating active `OrganisationMember` status for the resolved `X-Tenant-Id`) -> `PermissionsGuard`. Database tables across all 402 models enforce `organisationId` scoping.
- **Cryptographic Key Hardening (`6 / 6` Fail-Closed):** Sensitive provider credentials and Ed25519 signing keys are encrypted at rest with AES-256-GCM using six independently validated 32-byte keys (`resolveValidated32ByteKey`) with zero fallback to `JWT_SECRET` or hardcoded defaults.
- **Account & Transport Hardening:** `bcrypt` (cost 12) password hashing, rotating SHA-256 refresh tokens, 5-attempt / 15-minute brute-force lockouts, RFC 6238 TOTP MFA with 8 hashed recovery codes, global HTTP security headers (`HSTS`, `CSP`, `X-Frame-Options: DENY`), and DNS-resolving SSRF filters on enrichment and webhook destinations.
- **NDPA & GDPR Data Privacy Tooling:** Built-in 30-day statutory Data Subject Request (`DSR`) workflow supporting user/lead JSON exports and foreign-key-safe PII anonymization.
- **Governance & Audit Trails:** Immutable mutation audit logs (`AuditLog`), four-eyes Maker-Checker dual authorisation on sensitive platform operations, and automated self-audit checks (`ComplianceAuditModule`) mapped against ISO 27001, SOC 2, NDPA, and GDPR control checklists. *(These are internal compliance readiness matrices and automated posture checks — not third-party external audit certifications.)*

---

## 8. Commercial Packaging & Pricing Tiers

Directly aligned with [`DEFAULT_SAAS_PLANS`](../../../packages/shared/src/constants/billing.constants.ts) rendered live on `/pricing`:

![FlowReach AI Pricing Comparison Page](../08-screenshots-and-media/web-pricing-comparison.png)
*Figure 4 — Authentic capture of the live public Pricing Comparison screen (`/pricing`), illustrating all five tiers and monthly/annual billing toggle.*

| Plan Tier | Monthly (USD) | Annual (USD / yr) | Free Trial | Seats | Searches / mo | Leads / mo | AI Tokens / mo | Emails / mo | WhatsApp / mo | Workflows |
| :--- | ---: | ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Free Starter** | \$0 | \$0 | None | 1 | 50 | 25 | 25,000 | 100 | 0 | 2 |
| **Starter Pro** | \$49 | \$470 | 14 days | 3 | 500 | 250 | 250,000 | 1,500 | 0 | 5 |
| **Professional** *(Most Popular)* | \$149 | \$1,430 | 14 days | 10 | 2,500 | 1,500 | 1,500,000 | 10,000 | 2,000 | 20 |
| **Business Scale** | \$399 | \$3,830 | 14 days | 25 | 10,000 | 6,000 | 5,000,000 | 50,000 | 10,000 | 100 |
| **Enterprise Sovereign** | \$999 | \$9,590 | 30 days | 100 | 50,000 | 30,000 | 25,000,000 | 250,000 | 50,000 | 500 |

*(Note: Enterprise Sovereign includes `Enterprise SSO & SAML`, `Dedicated Customer Success Manager`, and `99.9% Uptime SLA` as commercial contract entitlements — SAML/Okta/Azure AD SSO identity provider adapters are provisioned per enterprise onboarding roadmap rather than out-of-the-box self-serve today.)*

---

## 9. Integration Ecosystem & Honest Availability Boundaries

| Category | Verified Live HTTP-Capable (With Customer/Operator Credentials) | Hybrid / Sandbox-Simulated or Roadmap |
| :--- | :--- | :--- |
| **Discovery & Maps** | Google Places Platform (v1), OpenStreetMap Nominatim | Mock fallback provider when unconfigured |
| **Messaging & Email** | Telegram Bot API, Meta WhatsApp Cloud API (v20.0), SMTP Email (`nodemailer`) | Resend email & Vonage SMS not implemented; Marketing P20 bulk dispatcher currently simulated |
| **Payments** | Paystack, Stripe, Flutterwave (all with HMAC / signature verification & sandbox fallback) | PayPal & Adyen are schema constants only (not implemented) |
| **Tax Engines** | FlowReach Native `MANUAL_ENGINE` (`BigInt` global VAT/GST, exemptions, reverse charge) | External HTTP adapters for Stripe Tax, Avalara, TaxJar, Vertex, and EU VIES are not yet implemented |
| **CRM / Business Apps** | HubSpot (inbound & `create_contact`), Slack (bot/webhook), Google Workspace (Calendar event), Custom API HTTP (with SSRF guard) | Salesforce, Shopify & Twilio mix HTTP + simulated fallbacks; Jira, Mailchimp & QuickBooks sync/actions are simulated stubs; Airtable not implemented |
| **Mobile Companion** | Web Progressive Web App (PWA) installable shell with offline fallback (`sw.js`) | React Native / Expo companion (`apps/mobile`) is an early prototype shell requiring native SDK packaging and APNs/FCM push setup before App Store / Play Store release |

---

## 10. Deployment Topologies & Technical Readiness

FlowReach AI is distributed as a containerised TypeScript monorepo (`Node 20`, `PostgreSQL 16`, `Redis 7.2`) supporting two primary infrastructure paths:
1. **Single-VPS Production Kit (`infrastructure/vps/`):** Complete Docker Compose + Caddy (automatic HTTPS) stack with automated environment key generation (`generate-env.sh`), one-shot Prisma migration container, PostgreSQL 16, Redis 7.2, backup/restore scripts, and manual-dispatch GitHub Actions deployment (`cd-vps.yml`). Well-suited for pilot deployments and single-node cost efficiency.
2. **AWS Multi-AZ Enterprise Architecture (`infrastructure/terraform/`):** Modular Terraform definitions covering VPC, ALB, ECS Fargate, Multi-AZ RDS PostgreSQL 16, ElastiCache Redis 7.2, S3, IAM, and CloudWatch monitoring (`staging` and `production` environments). *Engineering Note: Before live AWS production rollout, ECS container environment/secret injection and private-RDS migration runner networking must be completed per [`ARCHITECTURE_OVERVIEW.md`](../ARCHITECTURE_OVERVIEW.md).*

---

## 11. Messaging Guardrails & Claims Compliance Policy

All external sales decks, website copy, social posts, and proposals derived from this guide **MUST** observe these strict rules:
1. **Never fabricate** customer counts, named testimonials, revenue/ARR figures, AI accuracy percentages, or time-saved/ROI percentages.
2. **Never claim** third-party security certifications (`SOC 2 Type II certified`, `ISO 27001 certified`); state accurately *"engineered with mapped compliance controls and automated internal security posture checks"*.
3. **Never claim** live production availability for simulated connectors (`Jira`, `Mailchimp`, `QuickBooks`), unimplemented providers (`Airtable`, `Resend`, `PayPal`, `Adyen`, `Avalara`, `Stripe Tax`), or native iOS/Android App Store availability prior to Phase 2+ engineering completion.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
