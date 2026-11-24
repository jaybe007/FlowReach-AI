# FlowReach AI — Phase 18: Global Multi-Tenant Architecture

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 18 — Global Multi-Tenant & White-Label SaaS  
**Document Reference:** `docs/PHASE_18_GLOBAL_MULTI_TENANT_ARCHITECTURE.md`  

---

## 1. Architectural Philosophy & Isolation Model

FlowReach AI is engineered under a strict **Zero-Leakage Multi-Tenant Isolation Model**. Operating as a globally distributed enterprise SaaS platform, it serves distinct customer profiles within isolated logical envelopes:

```mermaid
flowchart TD
    PlatformSuperAdmin["Platform Super Admin<br/>(Cloud Current International Limited)"] --> EnterpriseGroups
    PlatformSuperAdmin --> IndependentTenants
    PlatformSuperAdmin --> WhiteLabelTenants
    PlatformSuperAdmin --> ResellerNetworks

    subgraph EnterpriseGroups ["Enterprise Conglomerate Groups"]
        GroupA["Apex Holdings Global Group<br/>(EnterpriseGroup - Model 216)"]
        GroupA --> ParentA["Parent Corporate UK<br/>(Organisation - Model 1)"]
        ParentA --> SubNG["Nigerian Subsidiary<br/>(Hierarchy - Model 217)"]
        ParentA --> SubUS["US Subsidiary<br/>(Hierarchy - Model 217)"]
        SubNG --> LagosBranch["Lagos Branch<br/>(OrganisationUnit - Model 218)"]
        SubNG --> AbujaBranch["Abuja Branch<br/>(OrganisationUnit - Model 218)"]
    end

    subgraph WhiteLabelTenants ["White-Label SaaS Environments"]
        PartnerAgency["SalesPulse Agency Partner<br/>(WhiteLabelAccount - Model 220)"]
        PartnerAgency --> Client1["Client Org Alpha (Custom Domain)"]
        PartnerAgency --> Client2["Client Org Beta (Custom Domain)"]
    end

    subgraph ResellerNetworks ["Reseller Ecosystem"]
        ResellerA["West Africa Resellers<br/>(ResellerAccount - Model 224)"]
        ResellerA -.->|Attribution & Commission| SubscribedCustomer["Referred Enterprise Customer"]
    end
```

---

## 2. Multi-Tier Isolation Enforcement

### 2.1 Database Tenancy
- **Query Scoping:** Every single data model in FlowReach AI includes a mandatory `organisationId` (or `tenantId`) foreign key.
- **Hierarchical Governance:** When an enterprise holding company queries performance, `EnterpriseHierarchyService.verifyCrossTenantAccess()` validates whether the requesting user owns the `EnterpriseGroup` before allowing consolidated rollup views.
- **Child Record Isolation:** Subsidiary A cannot read or query Subsidiary B's leads, CRM deals, customer records, or financial transactions.

### 2.2 Redis Cache Namespacing
To avoid key collision or cache pollution between tenants:
- Standard tenant keys: `fr:{tenantId}:{module}:{key}`
- Conglomerate rollup keys: `fr:group:{enterpriseGroupId}:{module}:{key}`
- Global platform keys: `fr:platform:global:{key}`

### 2.3 BullMQ Background Worker Isolation
All background job payloads serialize the execution context:
```json
{
  "jobId": "job_9410",
  "tenantId": "org_ng_01",
  "enterpriseGroupId": "grp_apex_01",
  "userId": "user_admin_01",
  "action": "SYNC_CRM_CONTACTS"
}
```
Worker consumers re-verify tenant active status before executing tasks. If a tenant is suspended, background workers gracefully halt execution.

---

## 3. Hierarchical Directed Acyclic Graph (DAG) Structure

The organisation hierarchy is modeled in `OrganisationHierarchy` (Model 217):
- `enterpriseGroupId`: Conglomerate container identifier.
- `parentOrgId`: Immediate parent corporation.
- `childOrgId`: Subsidiary, affiliate, or regional branch office.
- `relationshipType`: `parent`, `subsidiary`, `affiliate`, `branch_office`, `franchise`.
- `ownershipPercentage`: Equity stake (e.g. 100.00% wholly owned, 51.00% majority).
- `dataSharingLevel`:
  - `isolated`: Zero cross-organisation data access.
  - `restricted`: Anonymised headcount and high-level pipeline counts.
  - `consolidated_reporting`: Full executive rollup visibility for group officers.

---

## 4. Multi-Organisation Session Context Switching

When a user belongs to multiple enterprise entities (e.g. Director of Nigerian and UK subsidiaries):
1. **JWT Active Context:** The JWT payload contains `activeOrgId` and `activeRole`.
2. **Context Switch Endpoint:** The user initiates `POST /api/v1/auth/switch-context` with `targetOrgId`.
3. **Permission Validation:** The server validates that the user holds an active `OrganisationMember` record for `targetOrgId` (or holds group-level ownership).
4. **Token Minting:** A refreshed session token is minted with `activeOrgId = targetOrgId`.
5. **Zero Data Bleed:** Subsequent API requests are strictly bounded to the new `activeOrgId`.
