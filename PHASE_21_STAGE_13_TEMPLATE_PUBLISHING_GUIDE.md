# FLOWREACH AI — PHASE 21, STAGE 13
## TEMPLATE PUBLISHING, SANITIZATION & VERSIONING GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-PUB  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Overview & Publishing Philosophy

The FlowReach AI Marketplace empowers enterprise engineers and business automation architects to package validated, production-hardened workflows into reusable blueprints. Publishing a template allows an organization to:
1. Standardize operational pipelines across multiple business units.
2. Share validated automation workflows privately with external enterprise partners.
3. Contribute enterprise-grade automations to the global community marketplace under open or proprietary licenses.

To protect organizations from accidental data exposure, FlowReach AI enforces an **automated sanitization pipeline** before any graph snapshot is committed to the marketplace catalog.

---

### 2. Pre-Publishing Workflow Requirements

Before publishing a workflow, verify that it meets the following architectural baseline:
1. **Validated DAG Structure:** The workflow must compile cleanly through the Stage 3 DAG compiler without cycles or orphaned branches.
2. **Explicit Entry Trigger:** The workflow must contain exactly one designated entry trigger node (e.g., Webhook, Schedule, CRM Lead Event, Billing Webhook).
3. **Deterministic Error Handling:** Asynchronous action nodes should have retry policies or compensating rollback paths configured.
4. **Active Published Version:** The workflow must have at least one active, compiled version (`isPublished: true`).

---

### 3. Automated Credential & Data Sanitization

When a workflow is submitted for publishing, the `EnterpriseWorkflowMarketplacePublishingService` executes a multi-pass security scrubber:

```mermaid
flowchart LR
    A["Raw Workflow Graph (Nodes & Edges)"] --> B["Deep Clone & Decouple"]
    B --> C["Regex Matcher: Keys, Tokens, Passwords"]
    C --> D["Placeholder Injection: {{CONFIGURE_API_KEY}}"]
    D --> E["Webhook URL Sanitizer: {{CONFIGURE_ENDPOINT_URL}}"]
    E --> F["Tenant Identifier Stripper: {{ORGANISATION_ID}}"]
    F --> G["Declarative Integration Manifest Extraction"]
    G --> H["Sanitized Marketplace Blueprint"]
```

#### Sanitization Rules Matrix
| Sensitive Element | Pattern Detected | Replacement Placeholder |
| :--- | :--- | :--- |
| **API Keys** | `apiKey`, `api_key`, `key`, `sk_live_*` | `{{CONFIGURE_API_KEY}}` |
| **Bearer Tokens** | `Authorization: Bearer eyJhbGciOi...` | `Bearer {{CONFIGURE_API_KEY}}` |
| **Client Secrets** | `clientSecret`, `client_secret`, `secret` | `{{CONFIGURE_API_KEY}}` |
| **Webhooks / Endpoints** | `https://api.external.com/v1/webhook` | `{{CONFIGURE_ENDPOINT_URL}}` |
| **Tenant IDs** | `organisationId`, `tenant_id` | `{{ORGANISATION_ID}}` |

---

### 4. Step-by-Step Publishing Guide via Web Studio

#### Step 1: Open the Workflow in Web Studio
Navigate to the Workflow Studio (`apps/web`), select the target workflow from your catalog, and ensure all test simulations pass.

#### Step 2: Open the Marketplace Publishing Wizard
Click the **"Publish to Marketplace"** button in the top studio action bar. The wizard modal will appear.

#### Step 3: Fill in Catalog Metadata
1. **Template Name:** Clear, business-friendly title (e.g. *Salesforce & Stripe Revenue Realisation Pipeline*).
2. **Headline / Summary:** A one-sentence value proposition (under 500 characters).
3. **Full Description:** Detailed overview outlining the business process, prerequisites, and expected outcomes.
4. **Domain & Category:** Select the relevant department (`Finance`, `Sales`, `Customer Success`, `IT`) and functional category.
5. **Visibility Level:**
   - `ORGANISATION`: Visible strictly within your current tenant.
   - `RESTRICTED`: Shared selectively with designated partner organizations.
   - `PUBLIC`: Submitted to the public FlowReach AI Community Marketplace.
6. **License Type:** Select `MIT_REUSABLE`, `ATTRIBUTION_REQUIRED`, `INTERNAL_ENTERPRISE`, or `CUSTOM`.
7. **Keyword Tags:** Add 3–8 search tags (e.g., `stripe`, `salesforce`, `billing`, `saga`).

#### Step 4: Review Automated Sanitization Report
The publishing wizard displays an interactive diff showing all scrubbed keys and inserted placeholders. Confirm that no proprietary operational data remains.

#### Step 5: Submit for Moderation
Click **"Publish Blueprint"**.
- Public templates are placed into `SUBMITTED` status and queued for administrative moderation.
- Organization-internal templates are published immediately (`status: PUBLISHED`).

---

### 5. Semantic Versioning & Upgrades

Templates adhere to Semantic Versioning (`MAJOR.MINOR.PATCH`):
- **MAJOR (e.g., 2.0.0):** Breaking topology changes, required new integrations, or removed nodes.
- **MINOR (e.g., 1.1.0):** Additive capabilities, new optional branches, or performance optimizations.
- **PATCH (e.g., 1.0.1):** Configuration bug fixes or documentation improvements.

To publish a new version:
1. Update your workflow definition in Web Studio.
2. Call `POST /enterprise-workflows/marketplace/:templateId/versions` or use the Studio "Release New Version" modal.
3. Provide a clear changelog describing the modifications.
4. The marketplace automatically updates `activeVersion`, and all importing tenants receive non-intrusive update badges in their catalogs.
