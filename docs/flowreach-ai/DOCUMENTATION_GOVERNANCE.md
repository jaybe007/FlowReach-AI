# FlowReach AI — Documentation Governance & Publication Standards

> **Document Reference:** `FR-DOC-S1-012` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Canonical Authoring & Truthfulness Policy](#1-canonical-authoring--truthfulness-policy)
2. [Document Reference Numbering & Versioning Standard](#2-document-reference-numbering--versioning-standard)
3. [Brand Identity & PDF Publication Design System](#3-brand-identity--pdf-publication-design-system)
4. [Procedural Guide Mandatory Structure](#4-procedural-guide-mandatory-structure)
5. [Public Customer vs. Restricted Internal Security Classification](#5-public-customer-vs-restricted-internal-security-classification)
6. [Online Help Centre Structure & Search Metadata Schema](#6-online-help-centre-structure--search-metadata-schema)
7. [Stage-Gate Quality Assurance Checklist](#7-stage-gate-quality-assurance-checklist)

---

## 1. Canonical Authoring & Truthfulness Policy

- **Single Source of Truth:** Clean GitHub-Flavored Markdown stored under `docs/flowreach-ai/` is the canonical authoring format for both PDF compilation and Online Help Centre publishing.
- **No Unverified Claims:** Every documented menu label, route URL, permission code, API path, database model, connector capability, and test count must trace directly to verified repository source files or observed test output.
- **Classification Integrity:** Status codes (`A`–`G` defined in [`VERIFIED_FEATURE_REGISTER.md`](./VERIFIED_FEATURE_REGISTER.md)) may only be promoted when runtime or deployment evidence proves end-to-end functionality.

---

## 2. Document Reference Numbering & Versioning Standard

Every publication carries a unique Document ID following `FR-DOC-<STAGE_OR_TRACK>-<SEQ>`:

| Track Prefix | Track Name | Example IDs |
| :--- | :--- | :--- |
| `FR-DOC-S1-` | Stage 1 Audit & Foundation Baseline | `FR-DOC-S1-001` .. `FR-DOC-S1-012` |
| `FR-DOC-MKT-` | Product, Marketing & Sales Demo Guides (`01-`) | `FR-DOC-MKT-001` .. `003` |
| `FR-DOC-USR-` | Customer Manuals & Onboarding (`02-`) | `FR-DOC-USR-001` .. `002` |
| `FR-DOC-ADM-` | Organisation & Platform Admin Manuals (`03-`) | `FR-DOC-ADM-001` .. `002` |
| `FR-DOC-AIW-` | AI & Workflow Automation Manuals (`04-`) | `FR-DOC-AIW-001` .. `002` |
| `FR-DOC-TEC-` | Technical, Implementation & API Docs (`05-`) | `FR-DOC-TEC-001` .. `003` |
| `FR-DOC-SUP-` | Training, Support & Troubleshooting (`06-`) | `FR-DOC-SUP-001` .. `003` |
| `FR-DOC-REL-` | Release Notes & Capability Register (`07-`) | `FR-DOC-REL-001` .. `002` |

**Versioning Policy:** Semantic versioning `MAJOR.MINOR.PATCH` (e.g., `1.0.0-stage1` during draft audit -> `1.0.0` upon Stage 8 verified sign-off). Unfinished documents must visibly retain `Draft` status in their header block and never be tagged `Final Edition`.

---

## 3. Brand Identity & PDF Publication Design System

All branded PDF builds (`09-pdf-publications/`) and Help Centre headers must preserve FlowReach AI's existing product identity without redesigning the logo:
- **Existing Brand Asset Reference:**
  - Vector Mark: [`apps/web/public/icons/icon-192.svg`](../../apps/web/public/icons/icon-192.svg) & [`icon-512.svg`](../../apps/web/public/icons/icon-512.svg) (rounded indigo-to-violet gradient mark `#4f46e5` -> `#7c3aed` containing the `#38bdf8` -> `#818cf8` hexagonal interconnected network node emblem).
  - Web Auth Brand Mark: Rounded `#4f46e5` badge with letter `F` alongside tagline *Discover. Connect. Automate. Grow.* and attribution *A Cloud Current Product* (`LoginPage.tsx`).
- **Standard PDF Publication Elements (for Stage 8 Compilation):**
  - **Cover Page:** Existing vector mark, Document Title, Subtitle/Tagline, Document Reference ID, Version, Publication Date, Classification badge, and *Cloud Current International Limited* ownership block.
  - **Front Matter:** Metadata table, Revision History table, and automated Table of Contents.
  - **Running Header:** `FlowReach AI — <Document Title> | <Document Reference ID>`
  - **Running Footer:** `© Cloud Current International Limited | Proprietary / Customer Confidential | Page X of Y | Version X.Y.Z`
  - **Screenshot Rules:** Only real browser/app captures archived in `08-screenshots-and-media/` (such as [`swagger-api-docs-local.png`](./08-screenshots-and-media/swagger-api-docs-local.png)) may be embedded; AI-generated UI mockups are strictly prohibited.

---

## 4. Procedural Guide Mandatory Structure

Every user or administrator task procedure written in Stages 2–7 must include all **8** required sections:
1. **Who Can Perform:** Target persona / system `RoleCode` (or custom role note).
2. **Required Permissions:** Exact `PermissionCode` value(s) from `rbac.constants.ts`.
3. **Prerequisites:** Required account state, plan/entitlement, env/gateway config, or prior records.
4. **Exact Navigation:** Real Web `Sidebar.tsx` section -> link label -> route path (or Mobile tab/screen).
5. **Step-by-Step Instructions:** Numbered UI actions referencing verified screen labels.
6. **Expected Result:** Observable UI state, DB record, email/webhook output, or HTTP confirmation.
7. **Possible Errors:** Known failure conditions (403 RBAC, missing gateway keys, offline DB, shadowed routes).
8. **Resolution Procedures:** Exact remediation actions for users or administrators.

---

## 5. Public Customer vs. Restricted Internal Security Classification

| Classification | Permitted Distribution | Prohibited Contents |
| :--- | :--- | :--- |
| **Public / Customer Edition** | Prospects, registered tenants, Customer Success, Partner teams (`01-`, `02-`, `04-`, `06-`, `10-`) | Internal VPC/IAM layouts, secret env var names requiring operator action, Platform Super Admin impersonation internals, unmasked Swagger `api/v1/api/v1` debugging traces, unpublished vulnerability/audit findings. |
| **Restricted — Organisation Admin** | `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN` (`03-` Tenant Admin Manual) | Cloud Current internal SaaS Admin Console procedures (`saas_admin:*`, `compliance_audit:*`), platform signing key rotation. |
| **Restricted — Cloud Current Internal** | Cloud Current Engineering, SecOps, Platform Super Admins (`03-` Platform Admin Manual, `05-`, `07-`, `KNOWN_LIMITATIONS.md`) | **Must still contain zero secrets:** never include passwords, API keys, JWT secrets, private PEM keys, DB credentials, or customer PII. |

---

## 6. Online Help Centre Structure & Search Metadata Schema

Planned for `10-online-help-centre/` (Stage 8), each Help Centre article will begin with machine-readable YAML frontmatter supporting category navigation, audience filtering, search indexing, and release-version pinning:

```yaml
---
doc_id: FR-DOC-HC-0001
title: "<Article Title>"
category: "getting-started | discovery-crm | channels | ai-workflows | billing-licensing | administration | troubleshooting"
audience: ["ORG_OWNER", "ORG_ADMIN", "FINANCE_ADMIN", "MANAGER", "SALES_REP", "STAFF"]
product_version: "2.22.0"
feature_status: "A | B | C"
last_verified: "2026-12-03"
keywords: ["keyword1", "keyword2"]
related_routes: ["/crm/leads"]
---
```

---

## 7. Stage-Gate Quality Assurance Checklist

Before any stage exits review:
- [ ] Zero broken internal Markdown links (`file` & `#heading` anchors verified).
- [ ] All Document Reference IDs unique in `MASTER_DOCUMENTATION_INDEX.md`.
- [ ] All tables properly formatted and readable in standard GFM renderers.
- [ ] Status classifications (`A`–`G`) match `VERIFIED_FEATURE_REGISTER.md`.
- [ ] Zero passwords, tokens, private keys, live connection strings, or PII committed.
- [ ] Zero fabricated marketing metrics, testimonials, certifications, or unimplemented features claimed as live.
- [ ] Existing `docs/*.md` files remain intact and un-duplicated.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
