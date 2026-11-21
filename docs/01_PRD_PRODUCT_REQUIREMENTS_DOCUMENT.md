# FlowReachAI - Product Requirements Document (PRD)

**Document Reference:** CC-PRD-001  
**Project Owner:** Cloud Current International Limited  
**Product Name:** FlowReachAI  
**Classification:** Proprietary Enterprise Software  
**Version:** 1.0.0 (Phase 0 Baseline)  
**Date:** November 2026  
**Status:** Under Architectural Review  

---

## 1. Executive Summary & Vision

### 1.1 Vision Statement
FlowReachAI is an enterprise-grade, multi-tenant B2B SaaS platform engineered and commercially operated by **Cloud Current International Limited**. The platform empowers businesses across Nigeria, the United Kingdom, the United States, Australia, Canada, and global markets to automate lead discovery, qualification, customer relationship management, and sales communications by bridging **Telegram's 900M+ user ecosystem** and high-velocity web workspaces with **autonomous AI agents** and seamless third-party data ecosystems (Airtable, Google Maps Platform, Google Sheets, and CRMs).

### 1.2 Core Value Proposition
- **High-Velocity Lead Acquisition:** Query business data by geographic target, industry, and keyword (via Google Places API and verified data partners) with automated deduplication, normalization, and contact enrichment.
- **Autonomous Telegram Commerce & Lead Routing:** Turn Telegram into a 24/7 autonomous sales and customer service front-line. AI agents handle qualifying questions, booking meetings, logging customer intent, and triggering downstream workflows.
- **Bi-Directional No-Code Integration:** Real-time bi-directional synchronization with Airtable, Google Sheets, and native CRM pipelines without developer intervention.
- **Enterprise Multi-Tenancy & Governance:** Built from day one for rigorous organizational data isolation, robust role-based access control (RBAC), multi-currency commercial subscriptions, and full compliance with Nigeria's **NDPA (2023)**, **GDPR**, **CAN-SPAM**, **CASL**, and Australian **Privacy Act**.

---

## 2. Target Markets & Personas

### 2.1 Geographic Coverage & International Requirements
1. **Nigeria & West Africa:**
   - Primary channels: Telegram, WhatsApp, Email.
   - Compliance: Nigeria Data Protection Act (NDPA 2023), NDPC registration guidelines.
   - Payments: Multi-currency support (NGN via Paystack/Flutterwave, USD via Stripe).
2. **United Kingdom & European Union:**
   - Compliance: UK GDPR, Data Protection Act 2018, EU GDPR, PECR.
   - Payments: GBP (£), EUR (€) with VAT/tax handling via Stripe.
3. **United States & Canada:**
   - Compliance: CAN-SPAM Act, TCPA, California CCPA/CPRA, Canada PIPEDA and CASL.
   - Payments: USD ($), CAD ($) via Stripe.
4. **Australia:**
   - Compliance: Privacy Act 1988, Australian Privacy Principles (APPs), Spam Act 2003.
   - Payments: AUD ($) via Stripe.

### 2.2 User Personas

| Persona ID | Role Title | Key Job-to-be-Done | Core Frustrations Addressed |
|---|---|---|---|
| **PER-01** | **B2B Agency Owner / Lead Gen Specialist** | Sourcing targeted local businesses (e.g. dentists in London, logistics firms in Lagos) and funneling them into CRM & automated nurture sequences. | Manual scraping, high bounce rates, disjointed tools between lead finding and client messaging. |
| **PER-02** | **SME Sales & Operations Director** | Managing incoming inquiries across Telegram groups and channels, qualifying leads instantly without missing prospects after hours. | Delayed response times, lost leads in personal chat logs, lack of CRM synchronization. |
| **PER-03** | **Enterprise Account Executive / Growth Lead** | Orchestrating multi-step outbound & inbound workflows, pushing enriched leads into corporate Airtable bases and CRMs with audit tracking. | Duplicate data, manual data entry errors, lack of role permissions in small tools. |
| **PER-04** | **Cloud Current Super Administrator** | Monitoring platform-wide health, tenant provisioning, subscription lifecycle, AI credit consumption, security audit trails, and revenue metrics. | Fragmented billing, inability to adjust quotas per tenant, security blind spots. |

---

## 3. Product Modules Scope & Functional Requirements

The platform is decomposed into **12 distinct, fully articulated enterprise modules**:

### 3.1 Module 1: Telegram Bot Management
- **FR-1.1 Custom Bot Provisioning:** Tenants can connect their own Telegram bots by providing their BotFather API token. The system verifies token validity, extracts bot metadata, and securely provisions unique webhook endpoints.
- **FR-1.2 Webhook Routing & Security:** Webhooks are verified using Telegram Secret Token headers (`X-Telegram-Bot-Api-Secret-Token`). Incoming payloads are queued into BullMQ workers for asynchronous execution.
- **FR-1.3 Group & Private Chat Handling:** Bot operates in 1-on-1 direct conversations, business groups, and channels with granular capability toggles per context.
- **FR-1.4 Human Handoff (Live Chat Takeover):** When user intent signals human escalation, or when an agent/admin intervenes from the web dashboard, the bot pauses autonomous responses for that conversation and routes messages directly to human operators.
- **FR-1.5 Broadcasts & Push Campaigns:** Segmented outbound messaging to consented subscribers respecting Telegram rate limits (30 msgs/sec globally, 1 msg/sec per direct chat) with opt-out mechanisms.

### 3.2 Module 2: AI Intelligence Engine
- **FR-2.1 Pluggable LLM Provider Architecture:** Native integration with OpenAI models (GPT-4o, GPT-4o-mini, o1/o3-mini) with abstraction for Anthropic Claude or local open-weights fallbacks.
- **FR-2.2 Tool / Function Calling Engine:** Structured execution of business actions (e.g., `search_leads`, `create_crm_contact`, `book_appointment`, `lookup_faq`, `trigger_airtable_sync`).
- **FR-2.3 Conversation Memory & Context Management:** Sliding window context buffer with vector embeddings / semantic compression for long-running customer conversations.
- **FR-2.4 Guardrails & Content Safety:** System prompts enforcing tenant personality, domain boundaries, PII redacting, and hallucination containment.
- **FR-2.5 Token & Cost Tracking:** Exact input/output token metering per interaction attributed directly to the tenant's monthly billing quota.

### 3.3 Module 3: Business Discovery and Lead Generation
- **FR-3.1 Targeted Geographic & Category Search:** Integration with Google Places API (New) and verified business registers. Search by location (lat/long or address/country), radius, keyword, and industry category.
- **FR-3.2 Contact Enrichment Pipeline:** Automatic extraction and verification of website, international phone number format (E.164), email (via MX validation), business address, Google rating, review count, and social links.
- **FR-3.3 Deduplication Engine:** Hash-based and fuzzy-matching deduplication against tenant existing leads using phone, email, and normalized domain.
- **FR-3.4 Lead Scoring Engine:** Configurable scoring algorithm (0-100) based on data completeness, digital presence, reviews, and ideal customer profile (ICP) fit.
- **FR-3.5 Bulk Search & Asynchronous Processing:** Background search jobs with real-time SSE (Server-Sent Events) progress indicators in the web dashboard.

### 3.4 Module 4: CRM and Lead Management
- **FR-4.1 Kanban & Table Pipeline Views:** Customizable pipeline stages (New, Contacted, Qualified, Proposal, Won, Lost, Do Not Contact).
- **FR-4.2 Lead 360-Degree Profile:** Consolidated view including lead details, conversation transcripts, AI summaries, notes, activity history, and scheduled follow-ups.
- **FR-4.3 Lead Assignment & Routing:** Automatic round-robin, rule-based, or manual assignment of leads to team members.
- **FR-4.4 Follow-Up Reminders & Tasks:** Calendar-linked or timestamped follow-up tasks with notifications via Telegram and Web UI.
- **FR-4.5 Custom Fields:** Tenants can define typed custom fields (text, number, date, dropdown, boolean) on lead profiles.

### 3.5 Module 5: Airtable Integration
- **FR-5.1 Secure Connection Lifecycle:** Support for Airtable Personal Access Tokens (PAT) and OAuth 2.0 with encrypted storage.
- **FR-5.2 Dynamic Schema Introspection:** Automatic fetching of Airtable Bases, Tables, and Fields for visual point-and-click mapping.
- **FR-5.3 Bi-directional Synchronization:**
  - *Outbound:* FlowReachAI leads automatically created/updated in Airtable.
  - *Inbound:* Airtable webhooks/delta polling updating FlowReachAI records.
- **FR-5.4 Rate-Limit Aware Sync Queue:** Strict adherence to Airtable's 5 requests/sec per base limit using BullMQ rate-limited workers and exponential backoff.
- **FR-5.5 Conflict Resolution:** Configurable conflict resolution strategies (*FlowReachAI Wins*, *Airtable Wins*, or *Latest Timestamp Wins*).

### 3.6 Module 6: Workflow Automation Engine
- **FR-6.1 Visual Trigger-Condition-Action Model:** Node-based workflow execution engine.
- **FR-6.2 Supported Triggers:** Lead Created, Lead Stage Changed, Telegram Message Received, Form Submitted, Airtable Record Updated, Inactivity Timer Expired.
- **FR-6.3 Supported Conditions:** Filter by lead score, tags, country, custom fields, time of day, sentiment.
- **FR-6.4 Supported Actions:** Send Telegram message, send email (via SendGrid/Amazon SES), update lead status, assign user, call external webhook, add tag, delay execution.
- **FR-6.5 Execution History & Replay:** Full execution logs with step-by-step inputs, outputs, timestamps, and one-click replay for failed workflows.

### 3.7 Module 7: User and Organisation Management
- **FR-7.1 Multi-Tenant Organization Hierarchy:** Every tenant is a distinct organization with unique workspace boundaries, configurations, and isolated data.
- **FR-7.2 Role-Based Access Control (RBAC):** Default roles (`Owner`, `Admin`, `Manager`, `Agent`, `Viewer`) with granular permission flags across leads, bots, billing, workflows, and integrations.
- **FR-7.3 Team Collaboration & Invitations:** Email invitation flow with tokenized secure activation, role assignment, and seat limit enforcement.
- **FR-7.4 User Profiles & Authentication:** Secure JWT with HTTP-only refresh tokens, password complexity rules, Argon2id hashing, and optional Two-Factor Authentication (TOTP 2FA).

### 3.8 Module 8: Subscription and Billing
- **FR-8.1 Multi-Tier Subscription Plans:** Starter, Professional, Business, and Enterprise plans with configurable limits on users, bot connections, AI tokens, lead searches, and workflows.
- **FR-8.2 Dynamic Pricing & Multi-Currency:** Dynamic plan pricing defined by Super Admin (USD, GBP, NGN, AUD, CAD) with monthly and annual billing cycles.
- **FR-8.3 Payment Gateway Integrations:** Stripe Billing (global cards, direct debits) and Paystack/Flutterwave (Nigerian cards, bank transfers, USSD).
- **FR-8.4 Metered Usage & Overage Protection:** Automated throttling or soft-cap notifications when monthly AI token or lead search limits are reached, with immediate upgrade options.
- **FR-8.5 Invoicing & Tax Compliance:** Automated invoice generation with VAT/tax breakdowns and download in PDF format.

### 3.9 Module 9: Analytics and Reporting
- **FR-9.1 Real-Time Dashboard KPI Cards:** Total leads, conversion rate, bot conversations, active inquiries, lead cost, AI token spend.
- **FR-9.2 Funnel & Attribution Analytics:** Conversion funnel from discovery -> lead -> qualified -> won, broken down by country, category, and acquisition channel.
- **FR-9.3 Agent & Bot Performance:** Average response time, resolution rate, human handoff rate, message sentiment score.
- **FR-9.4 Export Capabilities:** CSV, Excel, and JSON exports of analytics reports with scheduled email delivery.

### 3.10 Module 10: Integration Marketplace
- **FR-10.1 Modular Integration Framework:** Standardized adapter pattern for third-party services.
- **FR-10.2 Supported Connectors (Roadmap):**
  - Data: Google Maps Platform, Airtable, Google Sheets.
  - Messaging: Telegram Bot API, WhatsApp Business Cloud API.
  - Email: Amazon SES, SendGrid, Resend.
  - Webhooks: Generic inbound and outbound signed webhooks (Zapier/Make compatible).
- **FR-10.3 Connection Health Monitoring:** Automated health checks, error logging, and alert notifications for broken API credentials.

### 3.11 Module 11: Security and Audit Management
- **FR-11.1 Immutable Audit Log:** Full chronological log of every sensitive action (login, export, role change, lead deletion, workflow modification) recording user ID, IP address, user-agent, timestamp, and diff.
- **FR-11.2 Data Encryption:** AES-256-GCM encryption for stored API tokens (Telegram bots, Airtable keys, OpenAI keys) using tenant-specific or master KMS key envelope encryption. TLS 1.3 in transit.
- **FR-11.3 Rate Limiting & Abuse Prevention:** IP and Tenant token-bucket rate limiting via Redis on all public and authenticated endpoints.
- **FR-11.4 Compliance Controls (NDPA/GDPR):** Data subject access request (DSAR) export tool, right-to-be-forgotten automated purge, explicit opt-out/suppression lists, and consent audit records.

### 3.12 Module 12: Super Administrator Control Centre
- **FR-12.1 Master Multi-Tenant Overview:** Global dashboard showing total active organizations, platform revenue, system load, API health, and aggregate lead/message volume.
- **FR-12.2 Plan & Pricing Management:** UI to create/modify plans, feature flags, quota limits, and pricing across currencies without deploying code.
- **FR-12.3 Tenant Impersonation & Support Access:** Secure, time-limited, audit-logged admin impersonation of tenant workspaces to troubleshoot customer issues.
- **FR-12.4 System Configuration & Maintenance:** Global maintenance mode toggles, global announcement banners, API key management for platform-level providers, and circuit breakers for external APIs.

---

## 4. Non-Functional Requirements (NFRs)

### 4.1 Performance & Scalability
- **NFR-1 Latency:** 95% of standard API endpoints respond in `< 150ms`. Telegram webhook ACK returned within `< 500ms` prior to queueing.
- **NFR-2 Concurrency:** Initial architecture supports 10,000 concurrent bot conversations and 500 active web dashboard sessions on baseline cluster.
- **NFR-3 Throughput:** BullMQ distributed worker pool capable of processing 250 jobs/sec across lead discovery and message delivery.

### 4.2 Availability & Reliability
- **NFR-4 SLA:** 99.9% uptime target for production infrastructure.
- **NFR-5 Disaster Recovery:** Recovery Point Objective (RPO) `< 1 hour`; Recovery Time Objective (RTO) `< 2 hours`. Automated hourly PostgreSQL snapshots and continuous WAL archiving to AWS S3.

### 4.3 Security & Compliance
- **NFR-6 Zero-Trust Tenant Isolation:** Enforced both in software (ORM query interceptors) and database (PostgreSQL Row-Level Security where applicable).
- **NFR-7 Secure Software Development Lifecycle (SSDLC):** Automated SAST, secret scanning, dependency vulnerability audit (Snyk/Trivy), and OWASP Top 10 mitigation.

### 4.4 Usability & Accessibility
- **NFR-8 Interface:** Responsive desktop and tablet dashboard built with Tailwind CSS, supporting dark and light themes, adhering to WCAG 2.1 AA accessibility standards.

---

## 5. Scope Boundaries

| In-Scope for Product Lifecycle | Out-of-Scope (Strict Boundaries) |
|---|---|
| Native Telegram Bot integration (multi-bot). | Building our own proprietary mobile OS messaging client. |
| Google Places API / verified B2B lead discovery. | Unethical black-hat web scraping or scraping personal social media profiles. |
| Bi-directional Airtable & Google Sheets sync. | Custom ERP legacy on-premise connectors (SAP, Oracle) in Phase 1. |
| Multi-tenant SaaS with dynamic super admin billing. | Cryptocurrency payment gateways (prohibited for compliance). |
| Native CRM with pipelines and follow-ups. | Full-blown accounting or payroll suite (handled via webhooks to QuickBooks/Xero). |

---

## 6. Document Sign-Off
- **Principal Software Architect:** Approved (Phase 0 Review)
- **Technical Project Manager:** Approved (Phase 0 Review)
- **Product Owner (Cloud Current International Limited):** *Pending Explicit Approval*
