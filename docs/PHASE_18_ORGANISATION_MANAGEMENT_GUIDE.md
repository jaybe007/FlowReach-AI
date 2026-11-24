# FlowReach AI — Phase 18: Enterprise Organisation Management Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Enterprise Multi-Tenant Management  
**Document Reference:** `docs/PHASE_18_ORGANISATION_MANAGEMENT_GUIDE.md`  

---

## 1. Overview

Enterprise customer organisations operate across multiple jurisdictions with complex corporate structures. Phase 18 introduces an **Enterprise Organisation Management System** that allows authorised administrators to model parent companies, international subsidiaries, regional branch offices, and functional departments with fine-grained management controls.

---

## 2. Organisation Hierarchy Lifecycle

```
[Create Enterprise Group]
          │
          ├──> [Register Parent Holding Company]
          │             │
          │             ├──> [Link Nigerian Subsidiary] ──> [Create Lagos Branch & Sales Dept]
          │             │
          │             └──> [Link UK Subsidiary] ─────────> [Create London Branch & CS Dept]
          │
          └──> [Configure Consolidated Reporting & Data Sharing Policies]
```

---

## 3. Operational Workflows & Endpoints

### 3.1 Creating an Enterprise Group
Enterprise groups represent conglomerate holdings (e.g. Apex Holdings Global Group).
- **API Endpoint:** `POST /api/v1/global-saas/enterprise-groups`
- **Payload:**
```json
{
  "name": "Apex Holdings Global Group",
  "slug": "apex-holdings",
  "ownerUserId": "usr_9921",
  "parentOrgId": "org_uk_corp",
  "planTier": "ENTERPRISE_GROUP",
  "metadata": { "sector": "Diversified Conglomerate", "headquarters": "London, UK" }
}
```

### 3.2 Linking a Subsidiary
- **API Endpoint:** `POST /api/v1/global-saas/enterprise-groups/:id/subsidiaries`
- **Payload:**
```json
{
  "parentOrgId": "org_uk_corp",
  "childOrgId": "org_ng_subsidiary",
  "relationshipType": "subsidiary",
  "ownershipPercentage": 100.0,
  "dataSharingLevel": "consolidated_reporting"
}
```

### 3.3 Creating Departments and Branches (`OrganisationUnit`)
Every tenant organisation can create internal structural units.
- **Unit Types:** `department`, `branch`, `division`, `business_unit`, `franchise`.
- **API Endpoint:** `POST /api/v1/global-saas/organisations/:orgId/units`
- **Payload:**
```json
{
  "unitType": "branch",
  "name": "Lagos Marina Branch",
  "code": "BRANCH-LOS-01",
  "countryCode": "NG",
  "city": "Lagos",
  "address": "12 Marina Commercial Boulevard",
  "managerUserId": "usr_tunde_01"
}
```

---

## 4. Administrative Role Delegation

1. **Enterprise Group Administrator:** Global oversight across all subsidiaries; can view consolidated group revenue and cross-entity CRM performance.
2. **Subsidiary Director:** Manages a single legal entity (e.g. FlowReach Nigeria Ltd) and its branches.
3. **Branch / Unit Manager:** Scoped to branch leads, CRM pipelines, and local employee assignments.
4. **Audited Actions:** All transfers of administrative ownership, status suspensions, and hierarchy updates generate tamper-evident records in `GlobalAuditRecord`.
