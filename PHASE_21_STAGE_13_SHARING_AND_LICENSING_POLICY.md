# FLOWREACH AI — PHASE 21, STAGE 13
## SHARING GOVERNANCE, ACCESS CONTROL & LICENSING POLICY

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 13 of 14 — Enterprise Workflow Marketplace, Sharing & Community Templates  
**Document Code:** CC-FR-P21-S13-SHAR  
**Status:** APPROVED FOR PRODUCTION  
**Date:** 27 November 2026  

---

### 1. Executive Summary & Policy Objectives

FlowReach AI provides a multi-tier sharing framework designed to support both open community collaboration and strictly governed enterprise B2B partnerships. Organizations maintain absolute sovereignty over their intellectual property, deciding exactly who can inspect, import, or manage their workflow blueprints, for how long, and under what legal licensing terms.

---

### 2. Multi-Tenant Visibility Scopes

Every marketplace template is assigned a primary visibility scope governing its discoverability:

```mermaid
graph TD
    Scope["Template Visibility Scope"]
    Scope --> Public["PUBLIC\n• Global Platform Catalog\n• Accessible to all Tenants\n• Requires Admin Moderation Approval"]
    Scope --> Org["ORGANISATION\n• Enterprise Internal\n• Shared across all Teams & Depts\n• Immediate Publishing"]
    Scope --> Restricted["RESTRICTED\n• Selective B2B Sharing\n• Explicit Grants to Target Orgs/Users\n• Enforces Expiration Dates"]
    Scope --> Private["PRIVATE\n• Author-Only Sandbox\n• Concealed from all Search & APIs\n• Non-distributable"]
```

| Scope | Discoverability | Intended Audience | Moderation Required |
| :--- | :--- | :--- | :--- |
| `PUBLIC` | Global marketplace search | All platform organizations & community users | Yes (Admin review queue) |
| `ORGANISATION` | Internal org catalog | Employees & teams in the authoring tenant | No (Automatic) |
| `RESTRICTED` | Designated target grants | Explicit partner organizations or specific vendors | No (Direct grant) |
| `PRIVATE` | Author tenant only | Authoring workspace sandbox | No (Draft) |

---

### 3. Granular Permission Levels

When sharing a template via `RESTRICTED` mode, the author defines explicit capability boundaries in Model 329 (`EnterpriseWorkflowMarketplaceShare`):

1. **`VIEW` (Read-Only Inspection):**
   - Allows the recipient to view catalog metadata, documentation, and the read-only DAG flowchart preview.
   - Prohibits instantiation or cloning into the recipient's workspace.
   - Useful for legal, compliance, or architecture reviews before commercial licensing.
2. **`IMPORT` (Standard Execution License):**
   - Allows the recipient to inspect and clone the blueprint into their private organization as a draft workflow.
   - All sensitive tokens are scrubbed with placeholders.
   - Recipient cannot publish modifications back to the original template.
3. **`MANAGE` (Co-Authoring & Maintenance):**
   - Grants trusted enterprise partners the ability to submit new minor/patch versions (`1.1.0`) to the template version history.
   - Primary ownership and revenue allocation remain with the originating tenant.

---

### 4. Time-Bound Expiration & Immediate Revocation

Security policies require dynamic access management:
- **Time-to-Live (TTL):** Authors can set an optional `expiresAt` ISO timestamp on any share grant. Queries automatically filter out expired records (`expiresAt > now()`).
- **Immediate Revocation:** Template owners can revoke access instantly via:
  `DELETE /enterprise-workflows/marketplace/:templateId/shares/:shareId`
  - Sets `isRevoked: true` and logs `revokedAt` and `revokedById` in Model 329.
  - Takes effect immediately across all API gateways and web sockets.
  - *Note on Existing Imports:* Workflows previously imported into a partner's private workspace remain in their local tenant schema; however, the partner loses access to upstream version updates, release notes, and future versions.

---

### 5. Intellectual Property & Licensing Framework

Every template published to the FlowReach AI Marketplace must specify an explicit legal license:

#### 5.1 `MIT_REUSABLE` (Default Open License)
- **Permissions:** Permissive commercial and non-commercial reuse, modification, and execution.
- **Conditions:** Includes standard MIT disclaimer of warranty and liability.
- **Ideal For:** Community utilities, standard integrations, open-source adapters, and general sales/marketing automation patterns.

#### 5.2 `ATTRIBUTION_REQUIRED`
- **Permissions:** Commercial reuse and modification allowed.
- **Conditions:** The importing organization must preserve the original author's name, organization, and template slug in their workflow metadata.
- **Ideal For:** Verified consultants, solution providers, and system integrators publishing turnkey automation packages.

#### 5.3 `INTERNAL_ENTERPRISE`
- **Permissions:** Restricted strictly to internal business units within the authoring corporate entity.
- **Conditions:** Cannot be distributed publicly or shared with unauthorized third parties.
- **Ideal For:** Proprietary algorithmic decision trees, compliance workflows, and confidential payroll/revenue logic.

#### 5.4 `CUSTOM`
- **Permissions:** Governed by bespoke Master Services Agreements (MSA) or software licensing agreements between the author and importing organizations.
- **Ideal For:** Commercial enterprise software vendors distributing proprietary orchestrators with external billing models.
