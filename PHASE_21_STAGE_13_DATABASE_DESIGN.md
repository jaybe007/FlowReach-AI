# FLOWREACH AI — PHASE 21, STAGE 13
## DATABASE DESIGN & DATA MODEL SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-DB  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Executive Summary

Stage 13 introduces 12 relational database models (Models 324 through 335) into the FlowReach AI schema (`apps/api/prisma/schema.prisma`). These models govern workflow marketplace template metadata, immutable version snapshots, taxonomic categorization and tags, granular cross-tenant sharing permissions, isolated import tracking, community reviews and reputation voting, abuse report queues, administrative moderation ledgers, and audit trails.

The database design adheres to:
1. **Strict Multi-Tenancy:** Author and import ownership are tracked explicitly via foreign keys to `organisations` (`organisationId`, `importingOrgId`, `sharedByOrgId`, `sharedWithOrgId`).
2. **Immutability of Versions:** Published version snapshots in Model 325 store complete JSON AST graphs and cannot be updated once published.
3. **Optimized Indexes:** Composite indexes with truncated, deterministic identifier names support high-throughput catalog queries under 50ms.
4. **Referential Integrity:** Cascading deletes prevent orphaned tags, reviews, shares, or versions when a template is permanently deleted.

---

### 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    EnterpriseWorkflow ||--o{ EnterpriseWorkflowMarketplaceTemplate : "source of"
    EnterpriseWorkflowMarketplaceTemplate ||--|{ EnterpriseWorkflowMarketplaceVersion : "has immutable"
    EnterpriseWorkflowMarketplaceCategory ||--o{ EnterpriseWorkflowMarketplaceTemplate : "categorizes"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceTemplateTag : "tagged with"
    EnterpriseWorkflowMarketplaceTag ||--o{ EnterpriseWorkflowMarketplaceTemplateTag : "categorizes"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceShare : "shared via"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceImport : "instantiated via"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceReview : "evaluated by"
    EnterpriseWorkflowMarketplaceReview ||--o{ EnterpriseWorkflowMarketplaceReviewVote : "voted by"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceReport : "flagged by"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceModeration : "moderated by"
    EnterpriseWorkflowMarketplaceTemplate ||--o{ EnterpriseWorkflowMarketplaceAudit : "audited by"
```

---

### 3. Detailed Data Models Specification (Models 324–335)

#### 3.1 Model 324: EnterpriseWorkflowMarketplaceTemplate (`enterprise_workflow_marketplace_templates`)
The primary entity for all published, shared, or community workflow blueprints.
- `id`: UUID (Primary Key).
- `organisationId`: UUID (Owner tenant). Foreign key to `organisations(id)` with `onDelete: Cascade`.
- `sourceWorkflowId`: UUID (Nullable). References originating workflow definition.
- `categoryId`: UUID (Nullable). Foreign key to Model 326.
- `templateKey`: VarChar(100) (Unique).
- `name`: VarChar(120).
- `slug`: VarChar(140) (Unique). Human-readable URL identifier.
- `summary`: VarChar(500). High-level value proposition.
- `description`: Text. Detailed technical specifications and instructions.
- `department`: VarChar(50). Functional domain (`sales`, `finance`, `customer_success`, `it`, `hr`, `operations`).
- `category`: VarChar(80). Granular functional categorization.
- `industry`: VarChar(80) (Default: `'CROSS_INDUSTRY'`).
- `visibility`: VarChar(30) (Default: `'PUBLIC'`). Enum: `PUBLIC`, `ORGANISATION`, `RESTRICTED`, `PRIVATE`.
- `status`: VarChar(30) (Default: `'SUBMITTED'`). Enum: `DRAFT`, `SUBMITTED`, `PUBLISHED`, `REJECTED`, `SUSPENDED`, `ARCHIVED`.
- `licenseType`: VarChar(50) (Default: `'MIT_REUSABLE'`).
- `activeVersion`: VarChar(20) (Default: `'1.0.0'`).
- `totalImports`: Int (Default: 0). Total successful import operations.
- `uniqueOrgsImported`: Int (Default: 0). Distinct tenant installations.
- `ratingAverage`: Float (Default: 0.0). Cached community rating (1.0 - 5.0).
- `ratingCount`: Int (Default: 0). Total rating submissions.
- `reviewCount`: Int (Default: 0). Total written reviews.
- `viewCount`: Int (Default: 0). Telemetry impressions counter.
- `isFeatured`: Boolean (Default: false). Editorial highlight flag.
- `isVerified`: Boolean (Default: false). Verified publisher certification.
- `requiredIntegrations`: JSONB (Default: `[]`). Array of connector slugs.
- `requiredCredentials`: JSONB (Default: `[]`). Expected credential configurations.
- `estimatedComplexity`: VarChar(30) (Default: `'MEDIUM'`).
- `iconUrl`, `bannerUrl`: VarChar(500) (Nullable).
- `publishedAt`, `createdAt`, `updatedAt`: Timestamps.

#### 3.2 Model 325: EnterpriseWorkflowMarketplaceVersion (`enterprise_workflow_marketplace_versions`)
Stores immutable version snapshots of workflow graphs.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `version`: VarChar(30). Semantic version string (e.g. `'1.2.0'`).
- `versionCode`: Int. Monotonically increasing sequence integer.
- `changelog`: Text (Nullable). Semantic release notes.
- `workflowGraphSnapshot`: JSONB. Scrubbed DAG definition containing nodes, edges, triggers, and ports.
- `nodeCount`: Int.
- `edgeCount`: Int.
- `triggerType`: VarChar(50).
- `requiredIntegrations`: JSONB.
- `publishedById`: UUID. User who authored the release.
- `createdAt`: Timestamp.
- **Constraints:** `@@unique([templateId, version])`, `@@unique([templateId, versionCode])`.

#### 3.3 Model 326: EnterpriseWorkflowMarketplaceCategory (`enterprise_workflow_marketplace_categories`)
Taxonomy catalog for marketplace organization.
- `id`: UUID (Primary Key).
- `name`: VarChar(80) (Unique).
- `slug`: VarChar(100) (Unique).
- `description`: Text (Nullable).
- `icon`: VarChar(50) (Nullable).
- `sortOrder`: Int (Default: 0).
- `isActive`: Boolean (Default: true).

#### 3.4 Model 327: EnterpriseWorkflowMarketplaceTag (`enterprise_workflow_marketplace_tags`)
Reusable searchable keyword tags.
- `id`: UUID (Primary Key).
- `name`: VarChar(50) (Unique).
- `slug`: VarChar(60) (Unique).
- `usageCount`: Int (Default: 1).

#### 3.5 Model 328: EnterpriseWorkflowMarketplaceTemplateTag (`enterprise_workflow_marketplace_template_tags`)
Join table for many-to-many relationship between templates and tags.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `tagId`: UUID. Foreign key to Model 327 (`onDelete: Cascade`).
- **Constraint:** `@@unique([templateId, tagId])`.

#### 3.6 Model 329: EnterpriseWorkflowMarketplaceShare (`enterprise_workflow_marketplace_shares`)
Granular access control policies for restricted B2B sharing.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `sharedByOrgId`: UUID.
- `sharedWithOrgId`: UUID (Nullable). Designated target tenant.
- `sharedWithUserId`: UUID (Nullable). Designated target user.
- `permissionLevel`: VarChar(30) (Default: `'IMPORT'`). Enum: `VIEW`, `IMPORT`, `MANAGE`.
- `expiresAt`: Timestamp (Nullable).
- `isRevoked`: Boolean (Default: false).
- `revokedAt`: Timestamp (Nullable).
- `revokedById`: UUID (Nullable).
- **Explicit Mapped Indexes:** `ew_mkt_share_tmpl_org_idx`, `ew_mkt_share_tmpl_user_idx`, `ew_mkt_share_org_revoked_idx`.

#### 3.7 Model 330: EnterpriseWorkflowMarketplaceImport (`enterprise_workflow_marketplace_imports`)
Tracks all template instantiations into local workspaces.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `importingOrgId`: UUID. Tenant receiving the import.
- `importingUserId`: UUID. User who executed the import.
- `generatedWorkflowId`: UUID. Local workflow created from template.
- `appliedVersion`: VarChar(30). Version instantiated.
- `status`: VarChar(30) (Default: `'COMPLETED'`).
- `createdAt`: Timestamp.

#### 3.8 Model 331: EnterpriseWorkflowMarketplaceReview (`enterprise_workflow_marketplace_reviews`)
Community evaluations, ratings, and feedback.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `organisationId`: UUID. Reviewer organization.
- `userId`: UUID. Reviewer user.
- `userName`: VarChar(100).
- `rating`: Int. Integer between 1 and 5.
- `title`: VarChar(200) (Nullable).
- `comment`: Text (Nullable).
- `isVerifiedImport`: Boolean (Default: false). True if reviewer tenant previously imported template.
- `helpfulCount`: Int (Default: 0).
- `moderationStatus`: VarChar(30) (Default: `'APPROVED'`).
- `createdAt`, `updatedAt`: Timestamps.
- **Constraint:** `@@unique([templateId, userId])` (Enforces 1 review per user).

#### 3.9 Model 332: EnterpriseWorkflowMarketplaceReviewVote (`enterprise_workflow_marketplace_review_votes`)
Tracks helpful votes on reviews without ballot duplication.
- `id`: UUID (Primary Key).
- `reviewId`: UUID. Foreign key to Model 331 (`onDelete: Cascade`).
- `userId`: UUID. Voter.
- `isHelpful`: Boolean (Default: true).
- `createdAt`: Timestamp.
- **Constraint:** `@@unique([reviewId, userId])`.

#### 3.10 Model 333: EnterpriseWorkflowMarketplaceReport (`enterprise_workflow_marketplace_reports`)
Abuse reports flagging suspicious or non-compliant templates.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `reportingOrgId`: UUID.
- `reportingUserId`: UUID.
- `reason`: VarChar(50). Enum: `MALICIOUS_LOGIC`, `CREDENTIAL_LEAK`, `SPAM`, `COPYRIGHT`, `BROKEN_LOGIC`, `OTHER`.
- `details`: Text.
- `status`: VarChar(30) (Default: `'PENDING'`). Enum: `PENDING`, `INVESTIGATING`, `RESOLVED`, `DISMISSED`.
- `resolvedById`: UUID (Nullable).
- `resolutionNotes`: Text (Nullable).
- `resolvedAt`, `createdAt`: Timestamps.

#### 3.11 Model 334: EnterpriseWorkflowMarketplaceModeration (`enterprise_workflow_marketplace_moderations`)
Immutable audit log of administrative decisions.
- `id`: UUID (Primary Key).
- `templateId`: UUID. Foreign key to Model 324 (`onDelete: Cascade`).
- `moderatorUserId`: UUID. Admin officer.
- `action`: VarChar(50). Enum: `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`, `SUSPENDED`, `RESTORED`.
- `previousStatus`: VarChar(30).
- `newStatus`: VarChar(30).
- `comments`: Text (Nullable).
- `validationScore`: Int (Default: 100).
- `securityCheckPassed`: Boolean (Default: true).
- `decidedAt`: Timestamp.

#### 3.12 Model 335: EnterpriseWorkflowMarketplaceAudit (`enterprise_workflow_marketplace_audits`)
Platform-wide telemetry ledger for security compliance.
- `id`: UUID (Primary Key).
- `organisationId`: UUID.
- `userId`: UUID.
- `templateId`: UUID (Nullable).
- `event`: VarChar(80). E.g. `TEMPLATE_PUBLISHED`, `TEMPLATE_IMPORTED`, `TEMPLATE_SHARED`, `TEMPLATE_SHARE_REVOKED`, `REVIEW_SUBMITTED`.
- `details`: JSONB.
- `ipAddress`: VarChar(45) (Nullable).
- `userAgent`: VarChar(300) (Nullable).
- `timestamp`: Timestamp (Default: `now()`).

---

### 4. Database Migration Artifacts

The additive database migration has been generated and validated:
- **Migration SQL File:** `apps/api/prisma/migrations/20261127_phase_21_stage_13_workflow_marketplace/migration.sql`
- **Prisma Client Generation:** Verified with Prisma v5.22.0. Clean TypeScript typings compiled across all modules.
