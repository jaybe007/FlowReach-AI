# FlowReach AI — Documentation Roadmap (Stages 2–8)

> **Document Reference:** `FR-DOC-S1-011` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Programme Structure & Stage Gate Rule](#1-programme-structure--stage-gate-rule)
2. [Mapping of All 18 Target Programme Deliverables to Stages 2–8](#2-mapping-of-all-18-target-programme-deliverables-to-stages-28)
3. [Prerequisite Verification & Media Capture Gates](#3-prerequisite-verification--media-capture-gates)
4. [Stage Execution Plan & Dependencies](#4-stage-execution-plan--dependencies)

---

## 1. Programme Structure & Stage Gate Rule

**Stage 1 (Complete):** Repository audit, verification classification (`A`–`G`), reconciliation of historical Phases 20–22 evidence, RBAC/module/integration/mobile inventories, known limitations register, and publication design system (`docs/flowreach-ai/`).

**Stage Progression Gate:** Work on **Stages 2–8** does **not** begin automatically and requires explicit approval from Cloud Current International Limited / Programme Owner after reviewing the Stage 1 audit findings.

---

## 2. Mapping of All 18 Target Programme Deliverables to Stages 2–8

| Deliverable # | Deliverable Name | Target Folder | Planned Stage | Source Stage 1 Inputs |
| :---: | :--- | :--- | :---: | :--- |
| 1 | **Product and Marketing Guide** | `01-product-and-marketing/` | **Stage 2** | `PRODUCT_OVERVIEW.md`, `VERIFIED_FEATURE_REGISTER.md` |
| 2 | **Product Brochure** | `01-product-and-marketing/` | **Stage 2** | `PRODUCT_OVERVIEW.md`, `08-screenshots-and-media/` |
| 13 | **Sales Demonstration Guide** | `01-product-and-marketing/` | **Stage 2** | `CUSTOMER_JOURNEY_MAP.md`, seeded demo org walkthrough |
| 3 | **Comprehensive Customer User Manual** | `02-customer-guides/` | **Stage 3** | `MODULE_INVENTORY.md`, `CUSTOMER_JOURNEY_MAP.md`, `MOBILE_CAPABILITY_REGISTER.md` |
| 11 | **Customer Onboarding Guide** | `02-customer-guides/` | **Stage 3** | `CUSTOMER_JOURNEY_MAP.md` (Stages 1–12), legacy user guides |
| 4 | **Organisation Administrator Manual** | `03-administrator-guides/` | **Stage 4** | `USER_ROLE_AND_PERMISSION_MATRIX.md`, Billing/Licensing/Security flows |
| 5 | **Cloud Current Platform Administrator Manual** | `03-administrator-guides/` | **Stage 4** | `USER_ROLE_AND_PERMISSION_MATRIX.md` (`SUPER_ADMIN`), Maker-Checker, Ledger, Compliance Audit |
| 6 | **AI Assistant User Guide** | `04-ai-and-automation/` | **Stage 5** | `VERIFIED_FEATURE_REGISTER.md` (AI reality notes), Prompt Safety, Mode A/B/C & Autonomy 0–4 |
| 7 | **Enterprise Workflow Automation Manual** | `04-ai-and-automation/` | **Stage 5** | Phase 21 verified DAG Designer, AST Rules, Saga/Approvals, known adapter caveats |
| 8 | **Enterprise Implementation Guide** | `05-technical-documentation/` | **Stage 6** | `ARCHITECTURE_OVERVIEW.md`, VPS/Docker/Terraform deployment runbooks |
| 9 | **Technical Architecture Documentation** | `05-technical-documentation/` | **Stage 6** | `ARCHITECTURE_OVERVIEW.md`, `schema.prisma` (402 models), Security & Crypto specs |
| 10 | **API and Integration Documentation** | `05-technical-documentation/` | **Stage 6** | `INTEGRATION_INVENTORY.md`, Swagger OpenAPI export (`/api/docs`), Open API/OAuth/Webhooks |
| 12 | **Training Handbook** | `06-training-and-support/` | **Stage 7** | Role-based curricula (`ORG_OWNER`, `MANAGER`, `SALES_REP`, `FINANCE_ADMIN`) |
| 14 | **Customer Support Handbook** | `06-training-and-support/` | **Stage 7** | `EnterpriseSupportPage` / `CustomerSuccess`, SLA escalation, Maker-Checker impersonation procedures |
| 15 | **Troubleshooting and FAQ Guide** | `06-training-and-support/` | **Stage 7** | `KNOWN_LIMITATIONS.md`, Phase 11–14 troubleshooting runbooks |
| 16 | **Product Release Notes** | `07-release-and-feature-register/` | **Stage 7** | `VERIFIED_FEATURE_REGISTER.md`, Git release tag history (`v2.22.0`+), DB baseline Option C |
| 17 | **Verified Feature and Capability Register (Final Release Snapshot)** | `07-release-and-feature-register/` | **Stage 8** | Updated Status `A`–`G` audit post-remediation |
| 18 | **Online Help Centre & Branded PDFs** | `09-pdf-publications/`, `10-online-help-centre/` | **Stage 8** | `DOCUMENTATION_GOVERNANCE.md` publication & search schema |

---

## 3. Prerequisite Verification & Media Capture Gates

Before authoring final end-user procedures and generating customer PDFs in Stages 2–8, these operational prerequisites should be scheduled with Engineering:
1. **Live Seeded PostgreSQL 16 Instance (`DB-01`):** Run `npx prisma migrate deploy` + `npx prisma db seed` on a staging/local Postgres 16 + Redis instance so real UI flows (Dashboard, CRM Kanban, Workflow Studio, Billing PDFs, Admin Console) can be exercised end-to-end and **real screenshots** captured into `08-screenshots-and-media/`.
2. **Engineering Triage of `KNOWN_LIMITATIONS.md` High-Severity Items:** Confirm whether `/portal` routing, `/api/v1/api/v1` double prefixes, `workflow-ai.api.ts` auth headers, BullMQ worker bindings, and Web UI role filtering will be resolved prior to Stage 3–6 manual freezes, or explicitly documented as release caveats.
3. **Production Media Kit (`08-screenshots-and-media/`):** Capture authentic dark-mode & light-mode screenshots at 1440×900 (Web) and genuine iOS/Android Expo builds (if mobile dependencies are installed) — never use synthetic/mocked screenshots.

---

## 4. Stage Execution Plan & Dependencies

```mermaid
flowchart TD
  S1["Stage 1: Audit & Foundation (COMPLETE)"] --> Gate{"Approval + Optional Live DB Screenshot Setup"}
  Gate --> S2["Stage 2: Product, Brochure & Sales Demo Kit"]
  Gate --> S3["Stage 3: Customer User Manual & Onboarding Guide"]
  S3 --> S4["Stage 4: Org Admin & Platform Super-Admin Manuals"]
  S3 --> S5["Stage 5: AI Assistant & Enterprise Workflow Manuals"]
  S1 --> S6["Stage 6: Technical Architecture, Implementation & API/Integrations"]
  S4 & S5 & S6 --> S7["Stage 7: Training, Support, Troubleshooting & Release Notes"]
  S7 --> S8["Stage 8: Real Screenshot Pass, Branded PDF Export & Online Help Centre QA"]
```

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
