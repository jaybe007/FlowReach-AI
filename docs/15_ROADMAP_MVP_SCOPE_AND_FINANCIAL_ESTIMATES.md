# FlowReachAI - Development Roadmap, MVP Scope & Financial Projections

**Document Reference:** CC-ROADMAP-015  
**Project Owner:** Cloud Current International Limited  
**Planning Horizon:** 2026 - 2027  
**Status:** Approved for Architectural Baseline  

---

## 1. Phased Development Roadmap

To ensure commercial agility, risk mitigation, and rapid market feedback, FlowReachAI is structured into **four distinct execution phases**:

```mermaid
gantt
    title FlowReachAI Enterprise Engineering Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 0
    Enterprise Architecture & PRD (Current) :done, p0, 2026-11-01, 2026-11-21
    section Phase 1 (MVP)
    Foundation, Multi-Tenant, Auth, DB      :active, p1_1, 2026-11-24, 2026-12-15
    Telegram Bot Module & AI Ingestion      :p1_2, 2026-12-16, 2027-01-10
    Lead Discovery & Google Places API      :p1_3, 2027-01-11, 2027-01-28
    CRM Pipelines & Airtable Outbound Sync  :p1_4, 2027-01-29, 2027-02-15
    Billing (Stripe/Paystack) & MVP Launch  :p1_5, 2027-02-16, 2027-03-01
    section Phase 2 (Growth)
    Workflow Engine & Human Handoff Live    :p2_1, 2027-03-02, 2027-04-15
    Bi-Directional Airtable & WhatsApp API  :p2_2, 2027-04-16, 2027-05-30
    section Phase 3 (Enterprise)
    Advanced Analytics, Custom AI Tools, SSO:p3_1, 2027-06-01, 2027-07-30
    section Phase 4 (Scale)
    White-Label Capabilities & Custom CNAME :p4_1, 2027-08-01, 2027-09-30
```

---

## 2. Recommended MVP Scope (Phase 1 Boundary)

The **Phase 1 Minimum Viable Product (MVP)** is laser-focused on generating immediate commercial revenue and proving customer ROI:

### 2.1 In-Scope for Phase 1 MVP
1. **Core Multi-Tenant Foundation:** Tenant registration, user auth (JWT, Argon2id), default roles (`Owner`, `Admin`, `Agent`).
2. **Telegram Bot Integration:** Connect BotFather token, automatic webhook configuration, direct 1-on-1 customer interaction.
3. **AI Qualification Engine:** OpenAI GPT-4o-mini integration, structured tool execution (`update_lead_qualification`), conversational context buffer.
4. **Business Discovery:** Query Google Places API by keyword and city/radius, E.164 phone normalization, contact enrichment, and duplicate prevention.
5. **CRM Core:** Kanban and table views, customizable pipeline stages, Lead 360 view, notes, and manual lead creation.
6. **Airtable Outbound Sync:** Connect PAT, map columns, auto-sync new qualified leads from FlowReachAI into Airtable.
7. **Commercial Billing:** Dynamic pricing matrix, Stripe integration (USD, GBP, AUD, CAD) and Paystack integration (NGN), automated usage ledger.
8. **Super Administrator Center (v1):** View tenant roster, adjust quotas, modify subscription plans.

### 2.2 Deferred to Phase 2 & Beyond
- Visual drag-and-drop workflow DAG builder (Phase 2).
- Real-time Human Handoff live chat takeover (Phase 2).
- Inbound webhook-based Airtable delta sync (Phase 2).
- WhatsApp Business Cloud API connector (Phase 2).
- White-label custom domains and custom branding (Phase 4).

---

## 3. Operational Infrastructure & API Cost Estimates

The cost model is evaluated across three commercial adoption stages:
1. **Stage 1 (MVP Launch):** 1 – 50 paying tenant organizations.
2. **Stage 2 (Growth):** 50 – 500 paying tenant organizations.
3. **Stage 3 (Scale):** 500 – 2,500+ paying tenant organizations.

### 3.1 Estimated Monthly Cost Breakdown (USD)

| Cost Category | Component Details | Stage 1: MVP (50 Tenants) | Stage 2: Growth (500 Tenants) | Stage 3: Scale (2,500 Tenants) |
|---|---|:---:|:---:|:---:|
| **AWS Compute** | ECS Fargate (API & Workers) | \$120 | \$450 | \$1,800 |
| **AWS Database** | Aurora PostgreSQL 16 Multi-AZ | \$150 | \$480 | \$1,650 |
| **AWS Caching** | ElastiCache Redis Cluster | \$60 | \$180 | \$550 |
| **AWS Networking** | ALB, NAT Gateways, Route53, WAF | \$75 | \$190 | \$600 |
| **AWS Storage & CDN**| S3, CloudFront, KMS | \$25 | \$85 | \$350 |
| **OpenAI API** | GPT-4o-mini (Avg. \$0.15/1M tokens) | \$90 | \$850 | \$4,200 |
| **Google Places API**| Discovery Searches (Text Search) | \$150 | \$1,200 | \$5,500 |
| **Email Gateway** | Amazon SES (\$0.10 per 1k emails) | \$10 | \$50 | \$250 |
| **Domain & Tooling** | Sentry, GitHub, Datadog/CloudWatch | \$50 | \$150 | \$450 |
| **TOTAL MONTHLY OPEX**| | **\$730 / mo** | **\$3,835 / mo** | **\$15,350 / mo** |

---

## 4. Commercial Unit Economics & Margin Analysis

To validate commercial viability for Cloud Current International Limited, unit economics are modeled against typical pricing tiers:

### 4.1 Plan Price Structure (Illustrative Reference)
- **Starter:** \$49 / month (NGN 75,000 / mo)
- **Professional:** \$149 / month (NGN 225,000 / mo)
- **Business:** \$299 / month (NGN 450,000 / mo)
- **Enterprise:** \$799+ / month (Custom quote)

### 4.2 Gross Margin Analysis at Scale

```
Stage 2 (Growth: 500 Active Tenants @ Blended Average of $160/mo):
- Gross Monthly Recurring Revenue (MRR): $80,000 / month
- Total Direct Infrastructure & API COGS:  $3,835 / month
- Payment Processing Fees (Stripe/Paystack ~2.8%): $2,240 / month
- NET GROSS PROFIT: $73,925 / month
- GROSS MARGIN: 92.4%
```

> **Strategic Takeaway:** By adopting `gpt-4o-mini` with prompt caching and selective field masking on the Google Places API (New), FlowReachAI achieves exceptional unit economics with a **gross margin exceeding 90%**, providing Cloud Current International Limited with substantial capital to invest in global customer acquisition and sales expansion.
