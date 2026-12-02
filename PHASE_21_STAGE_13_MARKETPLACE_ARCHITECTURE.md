# FLOWREACH AI — PHASE 21, STAGE 13
## ENTERPRISE WORKFLOW MARKETPLACE ARCHITECTURE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-ARCH  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Executive Summary & Architectural Mission

Stage 13 introduces an enterprise-grade Marketplace, Sharing & Community Templates system into FlowReach AI. The architecture establishes a decentralized, multi-tenant workflow ecosystem where organizations can publish reusable workflow blueprints, share them under strict zero-trust access controls (organization-internal, restricted B2B sharing, or public ecosystem), and import verified community templates into their workspaces with 1-click isolated instantiation.

Central to this architecture is the **Zero-Trust Multi-Tenancy Guarantee**:
- Hardcoded secrets, API tokens, passwords, and private endpoint URLs are automatically scrubbed and replaced with deterministic configuration tokens (`{{CONFIGURE_API_KEY}}`, `{{CONFIGURE_ENDPOINT_URL}}`, `{{ORGANISATION_ID}}`).
- Importing a template provisions completely new, cryptographically unique UUIDs for all workflows, versions, nodes, and edges inside the importing organization's boundary.
- Source templates remain strictly immutable and isolated from imported drafts.
- Version tracking diffs allow organizations to receive non-breaking notifications when upstream template authors publish security patches or feature enhancements.

---

### 2. High-Level System Architecture

```mermaid
flowchart TD
    subgraph AuthorOrg["Authoring Organization Tenant Boundary"]
        WF["Enterprise Workflow Definition"] --> Compiler["AST & DAG Compiler"]
        Compiler --> Sanitize["Automated Sanitization Engine\n(Scrub Secrets & Tokens)"]
        Sanitize --> Submit["Publishing Service\n(Draft / Submitted)"]
    end

    subgraph MarketplaceCore["Marketplace Platform & Governance Core"]
        Submit --> ModQueue["Moderation Queue\n(Static Analysis & Admin Review)"]
        ModQueue --> Catalog["Marketplace Template Catalog\n(Models 324-328)"]
        Catalog --> Discovery["Discovery & Search Engine\n(Full-Text & Department Filters)"]
        Catalog --> Governance["Sharing & Access Control\n(PUBLIC / ORG / RESTRICTED)"]
        Catalog --> Reviews["Reviews & Reputation Engine\n(Verified Import Badging)"]
    end

    subgraph ImportingOrg["Importing Organization Tenant Boundary"]
        Discovery --> StudioUI["Web Studio & Mobile UI\n(Inspect Blueprint & DAG)"]
        StudioUI --> ImportSvc["Isolated Import Service"]
        Governance --> ImportSvc
        ImportSvc --> NewDraft["New Local Draft Workflow\n(New UUIDs in Tenant Schema)"]
        NewDraft --> PlaceholderGuide["Interactive Secret Configurator\n({{CONFIGURE_API_KEY}})"]
        NewDraft --> Exec["Distributed Workflow Execution Engine\n(Stages 5, 8, 9)"]
    end
```

---

### 3. Core Architectural Subsystems

#### 3.1 Template Publishing & Automated Sanitization Engine
The `EnterpriseWorkflowMarketplacePublishingService` is responsible for transforming a working workflow into a reusable marketplace blueprint.
- **Deep Graph Cloning:** Decouples the blueprint from live operational execution records.
- **Heuristic Pattern Scanning:** Evaluates node keys and configuration values against strict regex matrices (`/api[_-]?key|secret|token|password|bearer|private[_-]?key/i`, `/sk_live_|eyJhbGciOi/i`).
- **Placeholder Insertion:** Injects `{{CONFIGURE_API_KEY}}` placeholders into sensitive fields, stripping all customer credentials while maintaining pipeline schema structure.
- **Integration Detection:** Inspects domain adapters and service endpoints, compiling a declarative `requiredIntegrations` manifest (e.g., Stripe, Salesforce, Slack, SendGrid).
- **DAG Integrity Validation:** Ensures the graph adheres to acyclic topology, valid ports, and designated entry triggers.

#### 3.2 Discovery, Search & Multi-Tenant Visibility Governance
The `EnterpriseWorkflowMarketplaceDiscoveryService` enforces zero-leakage visibility rules across all search queries and detail fetches.
- **Public Templates:** Accessible to all authenticated platform tenants once approved by administrative moderators (`visibility: PUBLIC, status: PUBLISHED`).
- **Organization-Internal Blueprints:** Visible strictly to users belonging to the authoring organization (`visibility: ORGANISATION, organisationId: callerOrgId`).
- **Restricted B2B Sharing:** Accessible only to explicitly designated organization IDs or user IDs granted an active, non-revoked share grant (`visibility: RESTRICTED`).
- **Search & Sort Engine:** Supports full-text search, department facets (Sales, Finance, Customer Success, IT), category filters, and sorting by Popularity, Rating, Recent, and Featured status.

#### 3.3 Transactional Isolated Import Engine
The `EnterpriseWorkflowMarketplaceImportService` instantiates templates into the caller's organization.
- **Zero Source Mutation:** The parent template and its historical versions are completely immutable during import.
- **UUID Regeneration:** All workflow entities, version nodes, and edges are assigned brand new cryptographically random UUIDs (`randomUUID()`).
- **State Initialization:** Imported workflows are placed into `draft` status (`status: 'draft'`, `isPublished: false`), allowing administrators to configure necessary credentials before activating triggers.
- **Import Tracking Ledger:** Records the source template ID, version code, and importing organization/user IDs in Model 330, powering verified import badges and update notifications.

#### 3.4 Community Reputation, Reviews & Abuse Moderation
The `EnterpriseWorkflowMarketplaceReviewService` and `EnterpriseWorkflowMarketplaceModerationService` manage community trust.
- **Verified Import Badging:** Automatically checks Model 330; if the reviewing organization has instantiated the workflow, a verified import badge is affixed to the review.
- **One-Review Enforcement:** Composite database constraint `[templateId, userId]` prevents ballot-box stuffing.
- **Helpful Voting:** Idempotent vote tracking prevents double voting.
- **Abuse Reporting:** Users can flag templates for malicious logic, security vulnerabilities, copyright infringement, or spam.
- **Moderator Operations:** Administrators can approve, reject, request changes, suspend, or restore templates with full audit logging in Model 335.

---

### 4. Zero-Trust Security Guarantees

| Security Pillar | Architectural Implementation | Verification Guarantee |
| :--- | :--- | :--- |
| **Multi-Tenant Isolation** | Database queries scoped by `organisationId` with explicit visibility joins. | Cross-tenant access attempts return 404/403. |
| **Zero Secret Leakage** | Automated sanitization replaces keys with `{{CONFIGURE_API_KEY}}`. | Zero operational tokens present in serialized versions. |
| **Source Immutability** | Imports clone graphs into caller tenant with new UUIDs. | Source templates remain unaltered across all imports. |
| **IDOR Protection** | Publishing, versioning, and sharing verify author ownership. | Unauthorized modification attempts rejected with 403 Forbidden. |
| **SSRF Prevention** | Imported endpoints require explicit domain whitelisting. | Enforced by Stage 6 SSRF defense proxy. |

---

### 5. Architectural Compliance Verification

The architecture has been implemented across the backend (`apps/api`), frontend Web Studio (`apps/web`), mobile application (`apps/mobile`), and shared library (`@flowreach/shared`), with 100% test pass rates across all 19 automated integration test scenarios in `tests/integration/enterprise-workflow-marketplace.spec.ts`.
