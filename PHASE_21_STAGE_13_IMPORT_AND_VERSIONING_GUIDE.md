# FLOWREACH AI — PHASE 21, STAGE 13
## TEMPLATE IMPORTING, ISOLATION & UPSTREAM VERSIONING GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-IMP  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Executive Overview

Importing a workflow template transforms a curated, verified marketplace blueprint into an active, operational workflow within an organization's private workspace. The FlowReach AI Import Engine ensures complete **Tenant Isolation** and **Source Immutability**:
- The importing organization receives a clean, editable clone in `draft` status.
- All IDs, version identifiers, nodes, and edges are provisioned with fresh UUIDs.
- Secrets are never copied from the publisher; instead, administrators are guided to configure their own enterprise credentials.
- Upstream relationship tracking enables notifications whenever template authors publish security or feature updates.

---

### 2. The 1-Click Isolated Import Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Organization Admin
    participant Studio as Web / Mobile Studio
    participant API as Marketplace Import Service
    participant DB as Tenant Database Boundary
    participant Source as Marketplace Catalog (Model 324)

    Admin->>Studio: Clicks "1-Tap Import"
    Studio->>API: POST /enterprise-workflows/marketplace/:id/import
    API->>Source: Fetches immutable version snapshot
    API->>API: Validates visibility & share grants
    API->>API: Generates new UUIDs for Workflow, Version, Nodes, Edges
    API->>DB: Inserts local Workflow (status: 'draft')
    API->>DB: Inserts local Version, Nodes, Edges in Tenant schema
    API->>DB: Records Import Tracking Ledger (Model 330)
    API->>Source: Atomic increment totalImports & uniqueOrgs
    API-->>Studio: Returns generatedWorkflowId & placeholder list
    Studio-->>Admin: Displays Configuration Guide for {{CONFIGURE_API_KEY}}
```

---

### 3. Step-by-Step Importing Instructions

#### 3.1 Via Web Studio
1. Open **Workflow Studio** and click on the **Marketplace** tab (or shopping bag icon in the navigation bar).
2. Browse the curated catalog or search by keyword (e.g. `Stripe`, `Salesforce`, `SLA`).
3. Click **"Inspect Blueprint"** to review the architecture, read-only DAG canvas, verified creator badge, and community reviews.
4. Click **"⚡ 1-Click Import"**.
5. Optionally specify a custom name (e.g. *Production Deal Closer - EMEA*).
6. Confirm the import. The studio will provision the workflow and redirect you directly to the workflow canvas editor in `draft` mode.

#### 3.2 Via Mobile Application
1. In FlowReach Mobile, open the **Workflow Dashboard** and tap **"Marketplace"** in the Workflow Hub.
2. Filter by domain chip (`Sales`, `Finance`, `Customer Success`, `IT`) or search for templates.
3. Tap on any template card to view full specifications, ratings, and pipeline step sequences.
4. Tap **"⚡ 1-Tap Import"**. A confirmation alert will inform you that the blueprint is now available in your organization's workflow catalog.

---

### 4. Post-Import Configuration & Placeholder Resolution

Imported templates arrive in **Draft** status (`status: 'draft'`, `isPublished: false`) to prevent accidental execution before credentials are provided.

Nodes with sanitized placeholders must be configured:
1. **Locate Placeholders:** Open the canvas. Nodes requiring attention are flagged with a yellow configuration warning icon.
2. **Assign Connectors:** Click on each flagged action step (e.g. Stripe Charge or Salesforce Upsert).
3. **Select Connector / Key:** Replace `{{CONFIGURE_API_KEY}}` with an existing authenticated connector from your organization's Stage 6 Connector Hub, or enter an authorized API secret.
4. **Compile & Publish:** Once all placeholders are resolved, click **"Compile & Publish"** to enable automated execution by the Stage 5/8 runtime engine.

---

### 5. Upstream Version Tracking & Update Notification

Organizations are never forcibly upgraded when an upstream template author publishes a new release. FlowReach AI employs an asynchronous, non-intrusive update notification model:

#### 5.1 Checking for Updates
The Studio automatically queries:
`GET /enterprise-workflows/marketplace/updates/:workflowId`

When `activeVersion` in the marketplace exceeds `appliedVersion` in Model 330:
1. An **"Update Available (vX.X.X)"** banner appears in the workflow studio header.
2. Clicking **"Review Update"** displays a side-by-side visual diff showing added nodes, modified configurations, and the author's changelog.
3. Administrators can choose to:
   - **Keep Current:** Dismiss the notice and continue running the existing proven version.
   - **Branch Update:** Instantiate the new version as an isolated parallel draft workflow, allowing end-to-end simulation before retiring the older version.

---

### 6. Zero-Mutation Guarantee

At no point does an importing organization have write access to the source marketplace template:
- Importing creates new rows in `enterprise_workflows`, `enterprise_workflow_versions`, `enterprise_workflow_nodes`, and `enterprise_workflow_edges`.
- Foreign key relations link only to the importing tenant's `organisationId`.
- Even if the importing organization modifies, adds, or deletes steps, the source template in the marketplace remains 100% byte-for-byte identical.
