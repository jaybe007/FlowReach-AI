# FlowReach AI — Master Documentation Index

> **Document Reference:** `FR-DOC-S1-001` | **Version:** `2.0.0-stage8` | **Status:** `Stages 1–8 Complete — Review & Publication Ready`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Classification:** Proprietary — Master Documentation Programme Index  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Programme Overview & Status](#2-programme-overview--status)
3. [Stage 1 Foundation Documents](#3-stage-1-foundation-documents)
4. [Documentation Directory Structure (Stages 2–8)](#4-documentation-directory-structure-stages-28)
5. [Legacy & Phase Engineering Documentation Inventory (`docs/` and Root)](#5-legacy--phase-engineering-documentation-inventory-docs-and-root)
6. [Programme Completion Gate Notice](#6-programme-completion-gate-notice)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-S1-001` |
| Publication Track | Master Programme Index |
| Intended Audience | Product Leadership, Engineering, QA, Technical Writers, Security, Commercial Operations |
| Canonical Source | Markdown (`docs/flowreach-ai/MASTER_DOCUMENTATION_INDEX.md`) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage1` | 2026-12-03 | Principal Documentation Audit | Initial Stage 1 baseline indexing all verified repository modules, roles, journeys, reconciliations, and directory structure. |
| `1.1.0-stage2` | 2026-12-04 | Product Marketing & Pre-Sales Audit | Added Stage 2 Product & Marketing deliverables (`FR-DOC-MKT-001`..`003`) and 4 authentic live PostgreSQL 16 web UI screenshots. |
| `1.2.0-stage3` | 2026-12-04 | Customer Docs & Onboarding Audit | Added Stage 3 Customer Guides (`FR-DOC-USR-001`..`002`) and 3 live captures (`web-discovery-studio.png`, `web-billing-portal.png`, `web-self-service-portal.png`). |
| `1.3.0-stage4` | 2026-12-04 | Admin & Security Docs Audit | Added Stage 4 Administrator Manuals (`FR-DOC-ADM-001`..`002`) and 3 live captures (`web-roles-permissions.png`, `web-security-center.png`, `web-admin-console.png`). |
| `1.4.0-stage5` | 2026-12-04 | AI & Workflow Docs Audit | Added Stage 5 AI & Automation Manuals (`FR-DOC-AIW-001`..`002`) and 2 live captures (`web-ai-command-centre.png`, `web-workflow-designer.png`). |
| `1.5.0-stage6` | 2026-12-04 | Technical & API Docs Audit | Added Stage 6 Technical, Implementation & API Guides (`FR-DOC-TEC-001`..`003`) and 2 live captures (`web-integrations-hub.png`, `web-devops-operations.png`). |
| `1.6.0-stage7` | 2026-12-04 | Training, Support & Release Audit | Added Stage 7 Training, Support, Troubleshooting & Release Notes (`FR-DOC-SUP-001`..`003`, `FR-DOC-REL-001`). |
| `2.0.0-stage8` | 2026-12-04 | Master Programme Sign-Off Audit | Completed Stage 8: Signed Release Feature Register (`FR-DOC-REL-002`), Branded PDF Manifest & CSS (`FR-DOC-PDF-001`), Online Help Centre (`FR-DOC-HC-0000`..`0007`) + `search-index.json`. |

---

## 2. Programme Overview & Status

The **FlowReach AI Master Documentation Programme** is an 8-stage initiative commissioned by **Cloud Current International Limited** to deliver 18 cohesive customer, administrator, technical, commercial, training, support, and online help publications.

**Stage 1 Scope (Current Deliverable):**  
Read-only audit of the live repository, database schema, backend services, frontend SPA, React Native mobile workspace, integrations, security controls, infrastructure manifests, and historical phase reports, producing the 12 foundational baseline documents below without modifying application source code.

---

## 3. Stage 1 Foundation Documents

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-S1-001` | [MASTER_DOCUMENTATION_INDEX.md](./MASTER_DOCUMENTATION_INDEX.md) | Master Documentation Index | Internal / All Teams |
| `FR-DOC-S1-002` | [PRODUCT_OVERVIEW.md](./PRODUCT_OVERVIEW.md) | Authoritative Product Overview & Four-Pillar Narrative | Marketing, Sales & Customers (Public-Safe Draft) |
| `FR-DOC-S1-003` | [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) | Technical Architecture, Security & Deployment Overview | Internal Engineering & Security + Public Architecture Summary |
| `FR-DOC-S1-004` | [VERIFIED_FEATURE_REGISTER.md](./VERIFIED_FEATURE_REGISTER.md) | Verified Feature & Capability Register (A–G Classification & Phase Reconciliation) | Internal QA, Product & Audit |
| `FR-DOC-S1-005` | [MODULE_INVENTORY.md](./MODULE_INVENTORY.md) | Complete Module, Route, Navigation, API & Model Inventory | Internal Product, Engineering & Docs |
| `FR-DOC-S1-006` | [USER_ROLE_AND_PERMISSION_MATRIX.md](./USER_ROLE_AND_PERMISSION_MATRIX.md) | RBAC Roles, Permissions, Guards & Gap Matrix | Administrators, Security & Engineering |
| `FR-DOC-S1-007` | [CUSTOMER_JOURNEY_MAP.md](./CUSTOMER_JOURNEY_MAP.md) | End-to-End 17-Stage Customer Journey Map & Prerequisites | Product, Onboarding, CS & Support |
| `FR-DOC-S1-008` | [INTEGRATION_INVENTORY.md](./INTEGRATION_INVENTORY.md) | Third-Party Connectors, Channels, Payments & Tax Adapter Audit | Solution Architects & Engineering |
| `FR-DOC-S1-009` | [MOBILE_CAPABILITY_REGISTER.md](./MOBILE_CAPABILITY_REGISTER.md) | React Native (`apps/mobile`) & PWA Capability Register | Mobile Engineering & Product |
| `FR-DOC-S1-010` | [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) | Verified Technical, Functional, Infra & Readiness Limitations Register | Engineering, Support & Release Governance |
| `FR-DOC-S1-011` | [DOCUMENTATION_ROADMAP.md](./DOCUMENTATION_ROADMAP.md) | Stages 2–8 Publication Roadmap & Deliverable Plan | Documentation Team & Leadership |
| `FR-DOC-S1-012` | [DOCUMENTATION_GOVERNANCE.md](./DOCUMENTATION_GOVERNANCE.md) | Writing Standards, PDF Design System, Search Metadata & Governance | Documentation Maintainers |

### Stage 2 Completed Publications (`01-product-and-marketing/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-MKT-001` | [PRODUCT_AND_MARKETING_GUIDE.md](./01-product-and-marketing/PRODUCT_AND_MARKETING_GUIDE.md) | Product and Marketing Guide | Marketing, Pre-Sales & Executive Buyers |
| `FR-DOC-MKT-002` | [PRODUCT_BROCHURE.md](./01-product-and-marketing/PRODUCT_BROCHURE.md) | Executive Product Brochure | Public-Safe Executive Handout Draft |
| `FR-DOC-MKT-003` | [SALES_DEMONSTRATION_GUIDE.md](./01-product-and-marketing/SALES_DEMONSTRATION_GUIDE.md) | Sales Demonstration Guide | Solutions Architects & Pre-Sales (Internal) |

### Stage 3 Completed Publications (`02-customer-guides/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-USR-001` | [CUSTOMER_USER_MANUAL.md](./02-customer-guides/CUSTOMER_USER_MANUAL.md) | Comprehensive Customer User Manual | Workspace Users (`ORG_OWNER`..`STAFF`) |
| `FR-DOC-USR-002` | [CUSTOMER_ONBOARDING_GUIDE.md](./02-customer-guides/CUSTOMER_ONBOARDING_GUIDE.md) | Customer Onboarding Guide (Day 1 to Day 30) | New Customer Teams & Implementation Leads |

### Stage 4 Completed Publications (`03-administrator-guides/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-ADM-001` | [ORGANISATION_ADMINISTRATOR_MANUAL.md](./03-administrator-guides/ORGANISATION_ADMINISTRATOR_MANUAL.md) | Organisation Administrator Manual | Restricted — Tenant Admins (`ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`) |
| `FR-DOC-ADM-002` | [PLATFORM_ADMINISTRATOR_MANUAL.md](./03-administrator-guides/PLATFORM_ADMINISTRATOR_MANUAL.md) | Cloud Current Platform Administrator Manual | Restricted — Cloud Current Internal (`SUPER_ADMIN`) |

### Stage 5 Completed Publications (`04-ai-and-automation/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-AIW-001` | [AI_ASSISTANT_USER_GUIDE.md](./04-ai-and-automation/AI_ASSISTANT_USER_GUIDE.md) | AI Assistant User Guide | Business Users, Sales/Support & AI Governance |
| `FR-DOC-AIW-002` | [ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md](./04-ai-and-automation/ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md) | Enterprise Workflow Automation Manual | Admins, Workflow Designers, Approvers & Architects |

### Stage 6 Completed Publications (`05-technical-documentation/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-TEC-001` | [ENTERPRISE_IMPLEMENTATION_GUIDE.md](./05-technical-documentation/ENTERPRISE_IMPLEMENTATION_GUIDE.md) | Enterprise Implementation Guide | Restricted — DevOps & Deployment Engineers |
| `FR-DOC-TEC-002` | [TECHNICAL_ARCHITECTURE_DOCUMENTATION.md](./05-technical-documentation/TECHNICAL_ARCHITECTURE_DOCUMENTATION.md) | Technical Architecture Documentation | Restricted — Engineering, Architecture & Security |
| `FR-DOC-TEC-003` | [API_AND_INTEGRATION_DOCUMENTATION.md](./05-technical-documentation/API_AND_INTEGRATION_DOCUMENTATION.md) | API and Integration Documentation | Integration Developers & Partner Engineers |

### Stage 7 Completed Publications (`06-training-and-support/` & `07-release-and-feature-register/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-SUP-001` | [TRAINING_HANDBOOK.md](./06-training-and-support/TRAINING_HANDBOOK.md) | Role-Based Training Handbook | Trainers, Org Admins, End-Users & Ops |
| `FR-DOC-SUP-002` | [CUSTOMER_SUPPORT_HANDBOOK.md](./06-training-and-support/CUSTOMER_SUPPORT_HANDBOOK.md) | Customer Support Handbook | Support Agents, CS & Escalation Teams |
| `FR-DOC-SUP-003` | [TROUBLESHOOTING_AND_FAQ_GUIDE.md](./06-training-and-support/TROUBLESHOOTING_AND_FAQ_GUIDE.md) | Troubleshooting and FAQ Guide | Customers, Admins, Support & Operators |
| `FR-DOC-REL-001` | [PRODUCT_RELEASE_NOTES.md](./07-release-and-feature-register/PRODUCT_RELEASE_NOTES.md) | Product Release Notes (`v2.22.0`) | All Stakeholders & Release Governance |

### Stage 8 Completed Publications (`07-`, `09-pdf-publications/` & `10-online-help-centre/`)

| Ref ID | File | Title | Audience / Classification |
| :--- | :--- | :--- | :--- |
| `FR-DOC-REL-002` | [VERIFIED_FEATURE_REGISTER_RELEASE.md](./07-release-and-feature-register/VERIFIED_FEATURE_REGISTER_RELEASE.md) | Verified Feature & Capability Register (Stage 8 Snapshot) | QA, Product & Release Governance |
| `FR-DOC-PDF-001` | [PDF_PUBLICATION_MANIFEST.md](./09-pdf-publications/PDF_PUBLICATION_MANIFEST.md) | Branded PDF Publication Manifest & Print Stylesheet (`flowreach-print.css`) | Publication & Marketing Ops |
| `FR-DOC-HC-0000` | [HELP_CENTRE_INDEX.md](./10-online-help-centre/HELP_CENTRE_INDEX.md) | Online Help Centre Portal (`7` YAML Articles + `search-index.json`) | Public / Customer Portal |

---

## 4. Documentation Directory Structure (Stages 2–8)

Each numbered directory under `docs/flowreach-ai/` is pre-provisioned with an index `README.md` mapping Stage 1 baseline sources to future Stages 2–8 deliverables:

| Folder | Target Programme Deliverables | Index |
| :--- | :--- | :--- |
| `01-product-and-marketing/` | Product & Marketing Guide, Product Brochure, Sales Demonstration Guide | [README.md](./01-product-and-marketing/README.md) |
| `02-customer-guides/` | Customer User Manual, Customer Onboarding Guide | [README.md](./02-customer-guides/README.md) |
| `03-administrator-guides/` | Organisation Administrator Manual, Cloud Current Platform Administrator Manual | [README.md](./03-administrator-guides/README.md) |
| `04-ai-and-automation/` | AI Assistant User Guide, Enterprise Workflow Automation Manual | [README.md](./04-ai-and-automation/README.md) |
| `05-technical-documentation/` | Enterprise Implementation Guide, Technical Architecture Docs, API & Integration Docs | [README.md](./05-technical-documentation/README.md) |
| `06-training-and-support/` | Training Handbook, Customer Support Handbook, Troubleshooting & FAQ Guide | [README.md](./06-training-and-support/README.md) |
| `07-release-and-feature-register/` | Product Release Notes, Verified Feature & Capability Register Exports | [README.md](./07-release-and-feature-register/README.md) |
| `08-screenshots-and-media/` | Real Application Screenshots & Existing Brand Vector Assets | [README.md](./08-screenshots-and-media/README.md) |
| `09-pdf-publications/` | Publication-Ready Branded PDF Build Targets & Cover Templates | [README.md](./09-pdf-publications/README.md) |
| `10-online-help-centre/` | Searchable Online Help Centre Information Architecture & Versioned Articles | [README.md](./10-online-help-centre/README.md) |

---

## 5. Legacy & Phase Engineering Documentation Inventory (`docs/` and Root)

Before creating Stage 1 files, all pre-existing Markdown artifacts were audited to preserve existing records and avoid duplication. A total of **`406` `.md` files** exist directly inside the flat [`docs/`](../) directory (many Phase 20–22 reports are also mirrored at repository root and referenced from [`README.md`](../../README.md)):

| Series / Category | File Count in `docs/` | Description |
| :--- | ---: | :--- |
| `00_`–`25_` Executive & Oversight Series | 26 | Initial PRD, Architecture, ERD, Modules, Multi-Tenancy, UI/UX, AWS IaC, QA, and Phase 1–9 Forensic Audits (`00_EXECUTIVE_SUMMARY.md` .. `25_PHASE_9_OVERSIGHT_AND_SECURITY_AUDIT.md`) |
| Core User Guides (non-phase-prefixed) | 7 | `DISCOVERY_USER_GUIDE.md`, `CRM_USER_GUIDE.md`, `TELEGRAM_USER_GUIDE.md`, `AI_AGENT_AND_WORKFLOW_USER_GUIDE.md`, `MULTICHANNEL_COMMUNICATION_USER_GUIDE.md`, `SALES_DEAL_MANAGEMENT_USER_GUIDE.md`, `CUSTOMER_SUCCESS_USER_GUIDE.md` |
| Standalone Security & Dev Guides | 5 | `LOCAL_DEVELOPMENT_GUIDE.md`, `DATABASE_TENANT_SECURITY.md`, `MULTI_TENANT_SECURITY_ARCHITECTURE.md`, `ORGANISATION_SWITCHING_SECURITY.md`, `TENANT_ISOLATION_TEST_REPORT.md` |
| `PHASE_0` through `PHASE_8` Plans & Completion Reports | 17 | `PHASE_0_COMPLETION_REPORT.md` plus paired plan + completion reports for Phases 1–8 |
| `PHASE_9` Series (BI & Analytics) | 6 | Plans, implementation report, KPI dictionary, AI analyst security, forecasting methodology |
| `PHASE_10`–`PHASE_19` Deep Suites | 161 | Detailed architecture, API, security, deployment, user, and test reports across Phases 10–19 (`15`, `17`, `15`, `19`, `17`, `15`, `16`, `17`, `20`, `10` files respectively) |
| `PHASE_20` Series (Enterprise Marketing) | 16 | Stage 2–5 reports, E2E test report, readiness scorecard, known limitations, security/perf reports |
| `PHASE_21` Series (Enterprise Workflows) | 140 | Stage 1–14 engineering/test/user/API reports, BRMS, Saga, Approvals, AI studio, Marketplace, Certification |
| `PHASE_22` Series (SaaS Commercialisation) | 28 | Stages 1–16 reports including 5.1/5.1.2/7.10/7.11/7.11A/7.11B/7.11C/7.11D migration & security remediation reports |
| **Total Pre-Existing `docs/*.md` Files** | **406** | Preserved intact; never deleted or overwritten |

---

## 6. Programme Completion Gate Notice

All Stage 1 documents are marked **`Draft — Stage 1 Foundation Baseline`** and **must not be published as final customer editions** until Stages 2–8 authoring, live database/production deployment verification (Status `B` -> `A` promotions), and final QA editorial sign-off are completed. See [`DOCUMENTATION_GOVERNANCE.md`](./DOCUMENTATION_GOVERNANCE.md).

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
