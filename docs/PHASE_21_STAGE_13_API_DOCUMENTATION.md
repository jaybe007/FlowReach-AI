# FLOWREACH AI — PHASE 21, STAGE 13
## ENTERPRISE WORKFLOW MARKETPLACE API DOCUMENTATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-API  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Overview & Dual Route Prefix Mounting

The Workflow Marketplace API provides RESTful endpoints mounted under dual base paths for maximum compatibility:
- Internal Route: `/enterprise-workflows/marketplace`
- Public Standard Route: `/api/v1/enterprise-workflows/marketplace`

All endpoints enforce JSON content negotiation, JWT authentication via standard FlowReach Auth Guards, and Zero-Trust Multi-Tenancy.

---

### 2. Marketplace Discovery Endpoints

#### 2.1 Search & Filter Marketplace Templates
- **Endpoint:** `GET /enterprise-workflows/marketplace`
- **Description:** Searches published templates applying department filters, category facets, sorting, and multi-tenant visibility checks.
- **Query Parameters:**
  - `query` (string, optional): Full-text search matching name, summary, description, and tags.
  - `department` (string, optional): Domain filter (`sales`, `finance`, `customer_success`, `it`).
  - `category` (string, optional): Specific category slug.
  - `industry` (string, optional): Industry specialization.
  - `tag` (string, optional): Filter by single tag name.
  - `sortBy` (string, optional): `POPULAR`, `RATING`, `RECENT`, `FEATURED`, `NAME` (Default: `POPULAR`).
  - `page` (number, optional, default: 1).
  - `limit` (number, optional, default: 20, max: 100).
  - `verifiedOnly` (boolean, optional).
- **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": "tmpl_982734",
      "templateKey": "salesforce-stripe-revenue",
      "name": "Salesforce & Stripe Revenue Realisation Pipeline",
      "slug": "salesforce-stripe-revenue-pipeline",
      "summary": "Automated deal-closing saga with multi-currency reconciliation",
      "department": "finance",
      "category": "Finance & Revenue",
      "activeVersion": "1.2.0",
      "ratingAverage": 4.9,
      "ratingCount": 38,
      "totalImports": 1240,
      "isFeatured": true,
      "isVerified": true,
      "requiredIntegrations": ["salesforce", "stripe", "netsuite"],
      "tags": ["finance", "billing", "revenue", "saga"]
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "totalPages": 1
}
```

#### 2.2 Get Featured Templates
- **Endpoint:** `GET /enterprise-workflows/marketplace/featured`
- **Description:** Returns curated, highly rated, and verified community templates for studio carousel display.
- **Query Parameters:** `limit` (number, default: 6).

#### 2.3 Get Template Details by ID or Slug
- **Endpoint:** `GET /enterprise-workflows/marketplace/:templateIdOrSlug`
- **Description:** Fetches comprehensive template metadata, active version snapshot, author organization attribution, and required integration tokens.
- **Path Parameters:** `templateIdOrSlug` (UUID or unique slug string).
- **Security Check:** Evaluates visibility permissions (PUBLIC, ORG, or RESTRICTED share grant). Returns `403 Forbidden` if tenant lacks access.

#### 2.4 Get Read-Only Graph Preview
- **Endpoint:** `GET /enterprise-workflows/marketplace/:templateIdOrSlug/graph-preview`
- **Description:** Returns sanitized visual flowchart nodes and edges for rendering read-only canvas representations before importing.

---

### 3. Publishing & Versioning Endpoints

#### 3.1 Publish Workflow as Marketplace Template
- **Endpoint:** `POST /enterprise-workflows/marketplace/publish`
- **Description:** Validates workflow ownership, performs automated credential sanitization, generates placeholders, registers tags, and places template into `SUBMITTED` status pending moderation.
- **Request Body (`PublishMarketplaceTemplateDto`):**
```json
{
  "sourceWorkflowId": "wf_101",
  "name": "Enterprise Revenue Pipeline",
  "summary": "Automated deal-closing saga with multi-currency reconciliation",
  "description": "Comprehensive multi-step financial workflow.",
  "department": "finance",
  "category": "Finance & Revenue",
  "visibility": "PUBLIC",
  "licenseType": "MIT_REUSABLE",
  "tags": ["finance", "stripe", "saga"]
}
```
- **Response `201 Created`:**
```json
{
  "template": {
    "id": "tmpl_101",
    "name": "Enterprise Revenue Pipeline",
    "status": "SUBMITTED",
    "activeVersion": "1.0.0"
  },
  "sanitization": {
    "isValid": true,
    "scrubbedSecretsCount": 4,
    "placeholdersInserted": ["{{CONFIGURE_API_KEY}}", "{{CONFIGURE_ENDPOINT_URL}}"],
    "detectedIntegrations": ["stripe", "salesforce"]
  }
}
```

#### 3.2 Publish New Immutable Semantic Version
- **Endpoint:** `POST /enterprise-workflows/marketplace/:templateId/versions`
- **Description:** Creates a new immutable version snapshot for an existing template owned by the caller's organization.
- **Request Body (`PublishNewVersionDto`):**
```json
{
  "version": "1.1.0",
  "changelog": "Added compensating rollback step for invoice rejection.",
  "releaseNotes": "Enhanced error handling on Stripe webhooks."
}
```

#### 3.3 List Versions for a Template
- **Endpoint:** `GET /enterprise-workflows/marketplace/:templateId/versions`

---

### 4. Import & Version Tracking Endpoints

#### 4.1 Import Template into Workspace
- **Endpoint:** `POST /enterprise-workflows/marketplace/:templateId/import`
- **Description:** Performs an isolated transactional cloning of the template into the caller's tenant boundary with fresh UUIDs and `draft` status.
- **Request Body (`ImportMarketplaceTemplateDto`):**
```json
{
  "customName": "Custom Invoice Pipeline",
  "version": "1.2.0"
}
```
- **Response `201 Created`:**
```json
{
  "importId": "imp_987",
  "templateId": "tmpl_101",
  "templateName": "Enterprise Revenue Pipeline",
  "generatedWorkflowId": "wf_new_uuid_876",
  "appliedVersion": "1.2.0",
  "requiredIntegrations": ["stripe", "salesforce"],
  "placeholdersToConfigure": ["{{CONFIGURE_API_KEY}}"],
  "createdAt": "2026-11-27T09:40:00.000Z"
}
```

#### 4.2 Check for Upstream Updates
- **Endpoint:** `GET /enterprise-workflows/marketplace/updates/:workflowId`
- **Description:** Compares the local workflow's imported version against the template's current activeVersion.
- **Response `200 OK`:**
```json
{
  "isImported": true,
  "importId": "imp_987",
  "templateId": "tmpl_101",
  "templateName": "Enterprise Revenue Pipeline",
  "currentAppliedVersion": "1.0.0",
  "latestAvailableVersion": "1.2.0",
  "hasUpdate": true,
  "latestReleaseNotes": "Added compensating rollback."
}
```

---

### 5. Sharing & Governance Endpoints

#### 5.1 Share Template with Organization or User
- **Endpoint:** `POST /enterprise-workflows/marketplace/:templateId/shares`
- **Request Body (`ShareMarketplaceTemplateDto`):**
```json
{
  "targetOrgId": "org_partner_corp",
  "permissionLevel": "IMPORT",
  "expiresAt": "2027-01-01T00:00:00.000Z"
}
```

#### 5.2 Revoke Share Immediately
- **Endpoint:** `DELETE /enterprise-workflows/marketplace/:templateId/shares/:shareId`
- **Response `200 OK`:** `{ "success": true, "shareId": "share_982" }`

---

### 6. Reviews & Reputation Endpoints

#### 6.1 Submit or Update Review
- **Endpoint:** `POST /enterprise-workflows/marketplace/:templateId/reviews`
- **Request Body (`SubmitMarketplaceReviewDto`):**
```json
{
  "rating": 5,
  "title": "Flawless enterprise pipeline",
  "comment": "Completely automated our revenue realization with zero leakage."
}
```

#### 6.2 Vote Review Helpful
- **Endpoint:** `POST /enterprise-workflows/marketplace/reviews/:reviewId/vote`
- **Request Body:** `{ "isHelpful": true }`

#### 6.3 Submit Abuse Report
- **Endpoint:** `POST /enterprise-workflows/marketplace/:templateId/report`
- **Request Body (`ReportMarketplaceTemplateDto`):**
```json
{
  "reason": "MALICIOUS_LOGIC",
  "details": "Attempts to send outbound requests to unapproved domains."
}
```

---

### 7. Administrative Moderation Endpoints

#### 7.1 Get Moderation Queue
- **Endpoint:** `GET /enterprise-workflows/marketplace/admin/queue`
- **Query Parameters:** `status` (Default: `SUBMITTED`).

#### 7.2 Apply Moderation Decision
- **Endpoint:** `POST /enterprise-workflows/marketplace/admin/:templateId/decision`
- **Request Body (`ModerationDecisionDto`):**
```json
{
  "action": "APPROVED",
  "comments": "Static DAG analysis verified. Ready for public marketplace distribution."
}
```

#### 7.3 Get Platform Telemetry & KPI Analytics
- **Endpoint:** `GET /enterprise-workflows/marketplace/admin/telemetry`
- **Response `200 OK`:**
```json
{
  "totalTemplates": 42,
  "publishedTemplates": 35,
  "pendingModeration": 4,
  "suspendedTemplates": 1,
  "totalImports": 8420,
  "totalReviews": 312,
  "avgPlatformRating": 4.82,
  "openAbuseReports": 0
}
```
