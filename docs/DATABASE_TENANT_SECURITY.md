# FLOWREACH AI — DATABASE TENANT SECURITY & ROW-LEVEL SECURITY SPECIFICATION
## Phase 20, Stage 5.14: PostgreSQL Schema, Relational Constraints & RLS Architecture

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Database:** PostgreSQL 15+  
**ORM:** Prisma ORM 5.14+  
**Date:** November 25, 2026

---

## 1. DATABASE SCHEMA & PRISMA MODEL AUDIT

The Phase 20 Enterprise Marketing platform introduces Models 256–275 into `schema.prisma`. Every tenant-scoped model is structurally bound to the `Organisation` table through relational foreign keys, cascade rules, and scoped indexes.

```mermaid
erDiagram
    ORGANISATION ||--o{ MARKETING_CAMPAIGN : "owns"
    ORGANISATION ||--o{ MARKETING_BRAND_PROFILE : "configures"
    ORGANISATION ||--o{ MARKETING_AUDIENCE_SEGMENT : "segments"
    ORGANISATION ||--o{ MARKETING_JOURNEY : "automates"
    ORGANISATION ||--o{ MARKETING_EXPERIMENT : "tests"
    ORGANISATION ||--o{ MARKETING_BUDGET_ALLOCATION : "funds"
    ORGANISATION ||--o{ MARKETING_COST_RECORD : "incurs"
    ORGANISATION ||--o{ MARKETING_ATTRIBUTION_EVENT : "tracks"
    ORGANISATION ||--o{ MARKETING_AI_RECOMMENDATION : "receives"
    MARKETING_CAMPAIGN ||--o{ MARKETING_CAMPAIGN_CHANNEL : "delivers via"
    MARKETING_CAMPAIGN ||--o{ MARKETING_CAMPAIGN_RECIPIENT : "targets"
    MARKETING_CAMPAIGN ||--o{ MARKETING_CAMPAIGN_APPROVAL : "governed by"
```

### 1.1. Model Integrity Verification

| Model # | Model Identifier | Tenant Column | Foreign Key Action | Scoped Indexes |
|---|---|---|---|---|
| 256 | `MarketingCampaign` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, status]`, `[organisationId, objective]` |
| 257 | `MarketingCampaignChannel` | references `campaignId` | `CASCADE` on Campaign | `[campaignId, channel]` |
| 258 | `MarketingCampaignRecipient` | `organisationId` + `campaignId` | `CASCADE` on Campaign | `[organisationId, status]`, `[campaignId, status]` |
| 259 | `MarketingCampaignEvent` | references `campaignId` | `CASCADE` on Campaign | `[campaignId, timestamp]`, `[providerMessageId]` |
| 260 | `MarketingCampaignApproval` | references `campaignId` | `CASCADE` on Campaign | `[campaignId, status]` |
| 261 | `MarketingBrandProfile` | `organisationId` | `CASCADE` on Org Delete | Unique constraint on `organisationId` |
| 262 | `MarketingAiStrategy` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, targetAudience]` |
| 263 | `MarketingGeneratedContent` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, channel]`, `[campaignId]` |
| 264 | `MarketingContentTemplate` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, channel]` |
| 265 | `MarketingAudienceSegment` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, segmentType]` |
| 266 | `MarketingAudienceRule` | references `segmentId` | `CASCADE` on Segment | `[segmentId]` |
| 267 | `MarketingPersonalisationRule`| `organisationId` | `CASCADE` on Org Delete | `[organisationId, channel]` |
| 268 | `MarketingConsentRecord` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, channel, identifier]` |
| 269 | `MarketingSuppressionRecord`| `organisationId` | `CASCADE` on Org Delete | `[organisationId, channel, identifier]` |
| 270 | `MarketingJourney` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, status]` |
| 271 | `MarketingJourneyNode` | references `journeyId` | `CASCADE` on Journey | `[journeyId, orderIndex]` |
| 272 | `MarketingJourneyExecution` | references `journeyId` | `CASCADE` on Journey | `[journeyId, status]`, `[leadId]` |
| 273 | `MarketingExperiment` | `organisationId` | `CASCADE` on Org Delete | `[organisationId, status]`, `[campaignId]` |
| 274 | `MarketingExperimentVariant` | references `experimentId` | `CASCADE` on Experiment| `[experimentId, variantKey]` |
| 275 | `MarketingExperimentResult` | references `experimentId` | `CASCADE` on Experiment| `[experimentId]` |

---

## 2. POSTGRESQL ROW-LEVEL SECURITY (RLS) ANALYSIS

### 2.1. Current Application-Level Architecture vs. Database RLS
In modern multi-tenant Node.js / NestJS applications utilizing Prisma ORM, application-level isolation (enforced via NestJS `TenantGuard` and service layer `where: { organisationId }`) represents the standard primary boundary. 

However, for enterprise government, banking, and defence clients who require database-level enforcement against raw SQL execution or compromised service logic, PostgreSQL Row-Level Security (RLS) provides a second defense boundary.

### 2.2. Connection Pooling & Tenant Bleed Risk
A critical vulnerability when implementing RLS with database connection poolers (e.g., PgBouncer, Prisma Client Pool) is **Session State Pollution**:
- If `SET app.current_tenant_id = 'org-ng-01'` is executed on a persistent connection, and that connection is returned to the pool without resetting, subsequent queries from another tenant sharing that connection might inherit the previous tenant's context!
- **Mandatory Safe Pattern:** RLS session variables MUST be set using `SET LOCAL` exclusively within an active SQL transaction:
  ```sql
  BEGIN;
  SET LOCAL app.current_tenant_id = 'org-ng-01';
  SELECT * FROM marketing_campaigns;
  COMMIT;
  ```
  `SET LOCAL` automatically clears the setting as soon as the transaction completes or rolls back.

### 2.3. Production PostgreSQL RLS Blueprint

To activate RLS policies on marketing tables:

```sql
-- 1. Enable Row-Level Security on tenant-owned table
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_audience_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_budget_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_cost_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_attribution_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_ai_recommendations ENABLE ROW LEVEL SECURITY;

-- 2. Create Isolation Policies (Read & Write)
CREATE POLICY tenant_isolation_campaigns ON marketing_campaigns
  AS RESTRICTIVE
  FOR ALL
  TO flowreach_app_user
  USING (
    organisation_id = NULLIF(current_setting('app.current_tenant_id', true), '')
    OR current_setting('app.is_super_admin', true) = 'true'
  )
  WITH CHECK (
    organisation_id = NULLIF(current_setting('app.current_tenant_id', true), '')
    OR current_setting('app.is_super_admin', true) = 'true'
  );

-- 3. Enforce RLS for table owners (Prevents bypassing via superuser roles)
ALTER TABLE marketing_campaigns FORCE ROW LEVEL SECURITY;
```

### 2.4. Prisma RLS Extension Implementation Pattern
Prisma client extensions can automatically wrap every query inside a transaction with `SET LOCAL`:

```typescript
// prisma-rls.extension.ts
export const rlsExtension = (tenantId: string, isSuperAdmin: boolean = false) => {
  return Prisma.defineExtension((client) => {
    return client.$extends({
      query: {
        $allModels: {
          async $allOperations({ args, query }) {
            const [, result] = await client.$transaction([
              client.$executeRawUnsafe(
                `SET LOCAL app.current_tenant_id = '${tenantId}'; SET LOCAL app.is_super_admin = '${isSuperAdmin}';`
              ),
              query(args),
            ]);
            return result;
          },
        },
      },
    });
  });
};
```

---

## 3. RELATIONAL DELETION & MODIFICATION SAFETY

1. **Cascade Isolation:** Deleting an organisation cascades deletions only to its own child entities (`marketing_campaigns`, `marketing_brand_profiles`, etc.). It is physically impossible for a cascade to delete records belonging to another `organisation_id`.
2. **Preventing Cross-Tenant Ownership Reassignment:**
   - In all `update` DTOs (`UpdateMarketingCampaignDto`, `UpdateBrandProfileDto`, etc.), `organisationId` is not an editable field.
   - The service layer never maps or accepts `organisationId` in `update` payloads, preventing any malicious reassignment of assets across tenants.
