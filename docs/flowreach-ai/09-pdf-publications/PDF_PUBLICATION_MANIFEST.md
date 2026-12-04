# FlowReach AI — Branded PDF Publication Manifest & Build Guide

> **Document Reference:** `FR-DOC-PDF-001` | **Version:** `1.0.0-stage8` | **Status:** `Stage 8 Publication Kit Ready`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Canonical Source:** `docs/flowreach-ai/09-pdf-publications/PDF_PUBLICATION_MANIFEST.md`  
> **Print Stylesheet:** [`flowreach-print.css`](./flowreach-print.css)  
> **Last Updated:** 2026-12-04

---

## 1. Publication Branding & Cover Standards

All exported PDFs use Markdown inside `docs/flowreach-ai/` as the single source of truth and apply [`flowreach-print.css`](./flowreach-print.css) to enforce Cloud Current International Limited's visual design system without redesigning the existing FlowReach AI logo:
- **Brand Mark:** [`apps/web/public/icons/icon-512.svg`](../../../apps/web/public/icons/icon-512.svg) (rounded indigo-to-violet gradient `#4f46e5` -> `#7c3aed` with cyan/lavender hexagonal node emblem).
- **Running Header:** `FlowReach AI — Discover. Connect. Automate. Grow. | Cloud Current International Limited`
- **Running Footer:** `© Cloud Current International Limited | Page X of Y | Review / Release Edition`
- **Release Gate Rule:** Any document whose header contains `Draft` or `Review Edition` MUST carry a visible draft/review stamp and must not be distributed as a final certified edition until Cloud Current leadership signs off post-remediation.

---

## 2. Complete 18-Deliverable PDF Publication Catalog

| # | Doc ID | Target PDF Filename | Canonical Markdown Source | Distribution Classification |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `FR-DOC-MKT-001` | `FlowReach-AI-Product-and-Marketing-Guide.pdf` | [`../01-product-and-marketing/PRODUCT_AND_MARKETING_GUIDE.md`](../01-product-and-marketing/PRODUCT_AND_MARKETING_GUIDE.md) | Public / Pre-Sales |
| 2 | `FR-DOC-MKT-002` | `FlowReach-AI-Product-Brochure.pdf` | [`../01-product-and-marketing/PRODUCT_BROCHURE.md`](../01-product-and-marketing/PRODUCT_BROCHURE.md) | Public / Executive Handout |
| 3 | `FR-DOC-USR-001` | `FlowReach-AI-Customer-User-Manual.pdf` | [`../02-customer-guides/CUSTOMER_USER_MANUAL.md`](../02-customer-guides/CUSTOMER_USER_MANUAL.md) | Customer Confidential |
| 4 | `FR-DOC-ADM-001` | `FlowReach-AI-Organisation-Administrator-Manual.pdf` | [`../03-administrator-guides/ORGANISATION_ADMINISTRATOR_MANUAL.md`](../03-administrator-guides/ORGANISATION_ADMINISTRATOR_MANUAL.md) | Restricted — Org Admins |
| 5 | `FR-DOC-ADM-002` | `FlowReach-AI-Platform-Administrator-Manual.pdf` | [`../03-administrator-guides/PLATFORM_ADMINISTRATOR_MANUAL.md`](../03-administrator-guides/PLATFORM_ADMINISTRATOR_MANUAL.md) | Restricted — Cloud Current Internal |
| 6 | `FR-DOC-AIW-001` | `FlowReach-AI-AI-Assistant-User-Guide.pdf` | [`../04-ai-and-automation/AI_ASSISTANT_USER_GUIDE.md`](../04-ai-and-automation/AI_ASSISTANT_USER_GUIDE.md) | Customer Confidential |
| 7 | `FR-DOC-AIW-002` | `FlowReach-AI-Enterprise-Workflow-Automation-Manual.pdf` | [`../04-ai-and-automation/ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md`](../04-ai-and-automation/ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md) | Customer / Org Admin |
| 8 | `FR-DOC-TEC-001` | `FlowReach-AI-Enterprise-Implementation-Guide.pdf` | [`../05-technical-documentation/ENTERPRISE_IMPLEMENTATION_GUIDE.md`](../05-technical-documentation/ENTERPRISE_IMPLEMENTATION_GUIDE.md) | Restricted — Cloud Current / Ops |
| 9 | `FR-DOC-TEC-002` | `FlowReach-AI-Technical-Architecture-Documentation.pdf` | [`../05-technical-documentation/TECHNICAL_ARCHITECTURE_DOCUMENTATION.md`](../05-technical-documentation/TECHNICAL_ARCHITECTURE_DOCUMENTATION.md) | Restricted — Cloud Current Internal |
| 10 | `FR-DOC-TEC-003` | `FlowReach-AI-API-and-Integration-Documentation.pdf` | [`../05-technical-documentation/API_AND_INTEGRATION_DOCUMENTATION.md`](../05-technical-documentation/API_AND_INTEGRATION_DOCUMENTATION.md) | Partner / Customer Engineering |
| 11 | `FR-DOC-USR-002` | `FlowReach-AI-Customer-Onboarding-Guide.pdf` | [`../02-customer-guides/CUSTOMER_ONBOARDING_GUIDE.md`](../02-customer-guides/CUSTOMER_ONBOARDING_GUIDE.md) | Customer Confidential |
| 12 | `FR-DOC-SUP-001` | `FlowReach-AI-Training-Handbook.pdf` | [`../06-training-and-support/TRAINING_HANDBOOK.md`](../06-training-and-support/TRAINING_HANDBOOK.md) | Customer / Trainer |
| 13 | `FR-DOC-MKT-003` | `FlowReach-AI-Sales-Demonstration-Guide.pdf` | [`../01-product-and-marketing/SALES_DEMONSTRATION_GUIDE.md`](../01-product-and-marketing/SALES_DEMONSTRATION_GUIDE.md) | Restricted — Pre-Sales Internal |
| 14 | `FR-DOC-SUP-002` | `FlowReach-AI-Customer-Support-Handbook.pdf` | [`../06-training-and-support/CUSTOMER_SUPPORT_HANDBOOK.md`](../06-training-and-support/CUSTOMER_SUPPORT_HANDBOOK.md) | Restricted — Support Ops |
| 15 | `FR-DOC-SUP-003` | `FlowReach-AI-Troubleshooting-and-FAQ-Guide.pdf` | [`../06-training-and-support/TROUBLESHOOTING_AND_FAQ_GUIDE.md`](../06-training-and-support/TROUBLESHOOTING_AND_FAQ_GUIDE.md) | Public / Customer |
| 16 | `FR-DOC-REL-001` | `FlowReach-AI-Product-Release-Notes.pdf` | [`../07-release-and-feature-register/PRODUCT_RELEASE_NOTES.md`](../07-release-and-feature-register/PRODUCT_RELEASE_NOTES.md) | All Stakeholders |
| 17 | `FR-DOC-REL-002` | `FlowReach-AI-Verified-Feature-Register.pdf` | [`../07-release-and-feature-register/VERIFIED_FEATURE_REGISTER_RELEASE.md`](../07-release-and-feature-register/VERIFIED_FEATURE_REGISTER_RELEASE.md) | Restricted — QA & Governance |
| 18 | `FR-DOC-HC-0000` | *(Web Help Centre Bundle — JSON + Markdown)* | [`../10-online-help-centre/HELP_CENTRE_INDEX.md`](../10-online-help-centre/HELP_CENTRE_INDEX.md) | Customer / Public Portal |

---

## 3. Compiling Branded PDFs (Pandoc + WeasyPrint or Chromium)

To render any Markdown document in the catalog to a paginated branded PDF from the repository root (preserving embedded screenshots and Mermaid diagrams):

```bash
# Option A: Pandoc + WeasyPrint (Linux / WSL 2)
pandoc docs/flowreach-ai/01-product-and-marketing/PRODUCT_BROCHURE.md \
  --standalone \
  --toc --toc-depth=2 \
  --css=docs/flowreach-ai/09-pdf-publications/flowreach-print.css \
  --resource-path=docs/flowreach-ai/01-product-and-marketing:docs/flowreach-ai/08-screenshots-and-media \
  --pdf-engine=weasyprint \
  -o docs/flowreach-ai/09-pdf-publications/FlowReach-AI-Product-Brochure.pdf
```

*(Option B: Convert Markdown to HTML with `marked`/`pandoc` + `mermaid-cli` for diagrams, link `flowreach-print.css`, and print via headless Chromium `--print-to-pdf`.)*

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
