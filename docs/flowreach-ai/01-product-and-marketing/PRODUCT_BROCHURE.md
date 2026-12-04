# FlowReach AI — Executive Product Brochure

> **Document Reference:** `FR-DOC-MKT-002` | **Version:** `1.0.0-stage2` | **Status:** `Draft — Stage 2 Review Edition`  
> **Product:** FlowReach AI  
> **Tagline:** *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Format Target:** Branded Executive PDF & Digital Handout (`09-pdf-publications/` in Stage 8)  
> **Last Updated:** 2026-12-04

---

## Cover Page Specification

- **Brand Emblem:** Existing FlowReach AI rounded indigo-to-violet vector mark ([`apps/web/public/icons/icon-512.svg`](../../../apps/web/public/icons/icon-512.svg))
- **Headline:** **FlowReach AI**
- **Sub-Headline:** *Discover. Connect. Automate. Grow.*
- **Positioning Line:** Integrated AI-Powered Enterprise Business Automation & Revenue Operations Platform
- **Publisher:** Cloud Current International Limited | Document Ref: `FR-DOC-MKT-002` | Version `1.0.0-stage2`

---

## One Platform for the Entire B2B Revenue Lifecycle

Modern businesses lose momentum when lead prospecting, CRM pipelines, customer messaging, operational workflows, support desks, and commercial billing live in separate disconnected tools.

**FlowReach AI** brings your revenue, operations, and finance teams into one multi-tenant workspace—combining targeted prospect discovery, visual CRM deal management, Telegram and omnichannel engagement, visual workflow automation with human approvals, and enterprise billing with cryptographic licensing.

![FlowReach AI Workspace Dashboard](../08-screenshots-and-media/web-dashboard-authenticated.png)

---

## Four Pillars Built to Work Together

| Pillar | What Your Team Can Do | Key Verified Capabilities |
| :--- | :--- | :--- |
| **1. DISCOVER** | Find and prioritise high-fit B2B prospects across target markets. | Natural-language Discovery Studio (`Google Places v1` & `OpenStreetMap`), weighted ICP scoring, and non-destructive duplicate detection. |
| **2. CONNECT** | Reach customers and integrate systems on their preferred channels. | Multi-bot Telegram ecosystem, Meta WhatsApp Cloud API (`v20.0`), SMTP Email, Unified Inbox, OAuth 2.0 + PKCE Open API, and HMAC webhooks. |
| **3. AUTOMATE** | Orchestrate complex business processes with built-in safety gates. | Visual DAG Workflow Studio, sandboxed AST business rules & decision tables, natural-language workflow synthesis, Saga tracking, and Human-in-the-Loop approvals. |
| **4. GROW** | Close deals faster, protect renewals, and govern commercial revenue. | 13-stage sales pipeline, decimal quotes & 14-section proposals, SLA helpdesk & knowledge base, Paystack/Stripe/Flutterwave checkout, vector PDF invoices, native VAT/GST tax math, and Ed25519 enterprise licensing. |

---

## Visual Workspace Highlights

### Visual CRM Pipelines & Weighted Forecasting
Track every deal from initial prospect to closed revenue across an 8-stage B2B Kanban workspace (customisable per organisation) with lead scoring, tasks, interaction timelines, and duplicate protection.

![FlowReach AI CRM Sales Pipelines](../08-screenshots-and-media/web-crm-pipelines.png)

### Visual Workflow Orchestration & Human Approvals
Design multi-step automation graphs, evaluate business rules safely without raw script execution, and route sensitive approvals to designated managers with SLA tracking.

![FlowReach AI Enterprise Workflow Studio](../08-screenshots-and-media/web-workflow-studio.png)

### Open Standards & Interactive API Documentation
Built on a clean REST architecture with interactive OpenAPI 3.0 Swagger documentation (`/api/docs`), scoped API keys, and OAuth 2.0 PKCE support.

![FlowReach AI Swagger OpenAPI Explorer](../08-screenshots-and-media/swagger-api-docs-local.png)

---

## Security & Governance by Design

- **Strict Multi-Tenant Isolation:** Every workspace is isolated via JWT authentication, active organisation membership guards, and role-based permissions (`7` system roles, `94` granular permission codes, plus custom tenant role creation).
- **Fail-Closed Cryptography:** Six independently validated 32-byte AES-256-GCM encryption keys protect stored credentials and Ed25519 enterprise licence signing keys—zero hardcoded fallbacks.
- **Account Protection & Privacy:** `bcrypt` password hashing, rotating refresh tokens, 5-attempt brute-force lockout, RFC 6238 TOTP MFA with recovery codes, DNS SSRF guards, prompt-injection sanitization, and 30-day NDPA/GDPR Data Subject Request export & erasure workflows.
- **Governed AI Oversight:** Server-enforced Autonomy Levels 0–4 and Support AI Modes A/B/C with an instant emergency shutoff ensure humans remain in command of critical decisions.
- **Four-Eyes Financial Controls:** Balanced `BigInt` double-entry financial ledger and Maker-Checker dual authorisation for sensitive platform administration actions.

---

## Transparent 5-Tier Commercial Plans

![FlowReach AI Pricing Comparison](../08-screenshots-and-media/web-pricing-comparison.png)

| Tier | Monthly | Annual *(~20% Off)* | Trial | Seats | Searches / mo | Leads / mo | AI Tokens / mo | Workflows |
| :--- | ---: | ---: | :---: | ---: | ---: | ---: | ---: | ---: |
| **Free Starter** | \$0 | \$0 | — | 1 | 50 | 25 | 25k | 2 |
| **Starter Pro** | \$49 | \$470/yr | 14 days | 3 | 500 | 250 | 250k | 5 |
| **Professional** *(Most Popular)* | \$149 | \$1,430/yr | 14 days | 10 | 2,500 | 1,500 | 1,500k | 20 |
| **Business Scale** | \$399 | \$3,830/yr | 14 days | 25 | 10,000 | 6,000 | 5,000k | 100 |
| **Enterprise Sovereign** | \$999 | \$9,590/yr | 30 days | 100 | 50,000 | 30,000 | 25,000k | 500 |

*Multi-gateway checkout supports Paystack, Stripe, and Flutterwave with automated native VAT/GST tax calculations and downloadable PDF tax invoices. Enterprise Sovereign custom contracts support Ed25519 signed online/offline licensing and bespoke deployment options.*

---

## Flexible Deployment Options

- **Managed SaaS / Single-Node VPS Kit:** Rapid Docker Compose + Caddy HTTPS deployment with PostgreSQL 16, Redis 7.2, automated backups, and one-command migrations.
- **Enterprise Cloud Architecture:** Modular AWS Terraform infrastructure blueprint (`VPC`, `ECS Fargate`, `Multi-AZ RDS PostgreSQL 16`, `ElastiCache Redis 7.2`, `ALB`, `S3`, `CloudWatch`) tailored during enterprise implementation.

---

## Schedule a Live Guided Walkthrough

Experience FlowReach AI across your own prospecting, CRM, workflow, and commercial billing use cases.

- **Publisher:** Cloud Current International Limited
- **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*
- **Evaluation Note:** Live demonstrations are conducted in a dedicated sandbox environment (`Cloud Current International Demo`). Some third-party connectors, external tax API adapters, background queue automation, and native mobile app store builds are currently in active engineering rollout—your Cloud Current solutions architect will confirm exact release availability for your implementation scope.

---

## Revision History

| Version | Date | Summary |
| :--- | :--- | :--- |
| `1.0.0-stage2` | 2026-12-04 | Initial Stage 2 executive brochure authored from verified Stage 1 register and authentic live captures. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
