# FLOWREACH AI — PHASE 20: STAGE 2 COMPLETION REPORT
## DATABASE ARCHITECTURE, PRISMA SCHEMA & SHARED MARKETING TYPES

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 20 — Enterprise Marketing Automation Platform  
**Stage:** 2 — Architecture and Database Schema  
**Date:** November 2026  
**Status:** Completed, Verified & Awaiting Stage 3 Approval  

---

## 1. Executive Summary

In accordance with Master Development Prompt 020 and the Stage 2 Execution Prompt, the database architecture and shared types for Phase 20 have been fully implemented and verified. 

FlowReach AI's database schema now extends through **275 models**, introducing Models 256 to 275 to govern the full enterprise marketing campaign lifecycle, multichannel delivery, AI content generation, brand voice guidelines, dynamic audience segmentation, marketing journey automation, A/B experimentation, multi-touch attribution, budget management, and AI optimization recommendations.

All models adhere to strict multi-tenant isolation, referential integrity, non-destructive deletion constraints, and high-performance indexing for delivery and attribution telemetry.

---

## 2. Implemented Models (Models 256–275)

| Model # | Model Identifier | Table Mapping | Core Purpose |
| :---: | :--- | :--- | :--- |
| **256** | `MarketingCampaign` | `marketing_campaigns` | Central marketing campaign record with objectives, schedule, budget, status, and approval tracking. |
| **257** | `MarketingCampaignChannel` | `marketing_campaign_channels` | Channel-specific delivery configurations (Email, WhatsApp, Telegram, SMS, Social). |
| **258** | `MarketingCampaignRecipient` | `marketing_campaign_recipients` | Recipient enrollment with delivery audit, provider message IDs, and unique idempotency keys. |
| **259** | `MarketingCampaignEvent` | `marketing_campaign_events` | Immutable audit trail of campaign lifecycle changes (created, approved, scheduled, launched, etc.). |
| **260** | `MarketingCampaignApproval` | `marketing_campaign_approvals` | Multi-tier approval governance workflow with reviewer comments and decision timestamps. |
| **261** | `MarketingBrandProfile` | `marketing_brand_profiles` | Tenant brand voice rules, tone preferences, vocabulary guidelines, prohibited words, and slogans. |
| **262** | `MarketingGeneratedContent` | `marketing_generated_contents` | AI-generated copy repository with variations, channel targets, confidence scores, and review status. |
| **263** | `MarketingContentTemplate` | `marketing_content_templates` | Reusable HTML/text marketing templates with dynamic tokens and safe fallback maps. |
| **264** | `MarketingAudienceSegment` | `marketing_audience_segments` | Audience segment definition (static vs dynamic) with size, eligibility, and suppression telemetry. |
| **265** | `MarketingAudienceRule` | `marketing_audience_rules` | Multi-factor attribute conditions (location, industry, lifecycle, spend, RFM score). |
| **266** | `MarketingJourney` | `marketing_journeys` | Marketing customer journey state machine (New Lead Welcome, Retention, Product Launch). |
| **267** | `MarketingJourneyNode` | `marketing_journey_nodes` | Step nodes in journey (Trigger, Delay, Action, Condition, Branch, Exit, Goal). |
| **268** | `MarketingJourneyExecution` | `marketing_journey_executions` | Recipient instance execution through journey steps with resume timestamps and history logs. |
| **269** | `MarketingExperiment` | `marketing_experiments` | A/B and multivariate experimentation definition (Subject line, Content, Send-time, CTAs). |
| **270** | `MarketingExperimentVariant` | `marketing_experiment_variants` | Variant split allocations (A, B, C) and delivery/observation counters. |
| **271** | `MarketingExperimentResult` | `marketing_experiment_results` | Statistical significance calculations (open rate, CTR, conversion rate, p-value, winner). |
| **272** | `MarketingAttributionEvent` | `marketing_attribution_events` | Multi-touch attribution touchpoint connecting campaigns to CRM deals (`SalesOpportunity`) and revenue. |
| **273** | `MarketingBudgetAllocation` | `marketing_budget_allocations` | Annual, monthly, campaign-level, and channel-level budget ceilings with threshold alerts. |
| **274** | `MarketingCostRecord` | `marketing_cost_records` | Audited actual vs estimated marketing expenditures journal. |
| **275** | `MarketingAiRecommendation` | `marketing_ai_recommendations` | Explainable AI marketing strategy and performance optimization advice with confidence scores. |

---

## 3. Database Relationship & Integrity Architecture

### 3.1 Referential Integrity
- **Tenant Scoping:** All tenant-owned records reference `Organisation` with `onDelete: Cascade` or are scoped to campaigns that cascade with the tenant.
- **Ownership:** `MarketingCampaign.ownerUserId` references `User` with `onDelete: Restrict` to ensure campaign ownership cannot be orphaned.
- **Canonical Customer References:** `MarketingCampaignRecipient`, `MarketingJourneyExecution`, and `MarketingAttributionEvent` link directly to canonical `Lead` (Model 27) and `CustomerAccount` (Model 89) records with `onDelete: Cascade` or `onDelete: SetNull`. Zero duplicate customer databases are created.
- **Attribution to Deals:** `MarketingAttributionEvent.opportunityId` references `SalesOpportunity` (Model 74) with `onDelete: SetNull` ensuring historical revenue attribution is preserved even if opportunities are archived.
- **Safe Cascade Hierarchy:**
  ```
  Organisation
    └── MarketingCampaign
          ├── MarketingCampaignChannel
          ├── MarketingCampaignRecipient
          ├── MarketingCampaignEvent
          ├── MarketingCampaignApproval
          ├── MarketingExperiment
          │     ├── MarketingExperimentVariant
          │     └── MarketingExperimentResult
          └── MarketingAttributionEvent
  ```

### 3.2 High-Volume Indexing
High-throughput delivery and query paths are optimized with composite indexes:
- `marketing_campaigns`: `@@index([organisationId, status])`, `@@index([organisationId, objective])`, `@@index([scheduledAt])`
- `marketing_campaign_recipients`: `@@index([campaignId, status])`, `@@index([organisationId, recipientIdentifier])`, `@@index([providerMessageId])`
- `marketing_attribution_events`: `@@index([organisationId, attributionModel])`, `@@index([campaignId])`, `@@index([opportunityId])`
- `marketing_journey_executions`: `@@index([journeyId, status])`, `@@index([resumeAt])`

---

## 4. Shared Package Extensions (`@flowreach/shared`)

### 4.1 Marketing Constants (`marketing.constants.ts`)
- `CAMPAIGN_OBJECTIVE`: `lead_generation`, `brand_awareness`, `product_promotion`, `customer_acquisition`, `customer_retention`, `product_launch`, `event_promotion`, `customer_reactivation`, `upselling`, `cross_selling`, `website_traffic`, `sales_conversion`.
- `MARKETING_CAMPAIGN_STATUS`: `draft`, `awaiting_approval`, `approved`, `scheduled`, `running`, `paused`, `completed`, `cancelled`, `failed`.
- `MARKETING_CHANNEL`: `email`, `whatsapp`, `telegram`, `sms`, `social_linkedin`, `social_facebook`, `social_instagram`.
- `MARKETING_APPROVAL_STATUS`: `not_required`, `pending`, `approved`, `rejected`, `changes_requested`.
- `MARKETING_RECIPIENT_STATUS`: `enrolled`, `dispatched`, `delivered`, `opened`, `clicked`, `converted`, `bounced`, `failed`, `suppressed`, `unsubscribed`.
- `MARKETING_JOURNEY_STATUS`: `draft`, `active`, `paused`, `completed`, `archived`.
- `MARKETING_EXPERIMENT_STATUS`: `draft`, `running`, `concluded`, `winner_applied`.
- `MARKETING_CONTENT_TYPE`: 12 distinct content types (Emails, Social, SMS, Ads, Blogs).
- `MARKETING_CONTENT_TONE`: 6 distinct tones (Professional, Friendly, Persuasive, Informative, Formal Corporate, Conversational).
- `MARKETING_ATTRIBUTION_MODEL`: `first_touch`, `last_touch`, `linear`, `position_based`, `time_decay`.
- `MARKETING_RECOMMENDATION_TYPE`: 7 explainable AI recommendation categories.
- `DEFAULT_SPAM_RESTRICTED_WORDS`: Industry-standard spam and fraud filter list.

### 4.2 Marketing Types (`marketing.types.ts`)
- Complete TypeScript interfaces for all 20 models, DTOs, audience preview results, experiment calculations, and overview KPI metrics.
- Exported cleanly in `packages/shared/src/index.ts`.

---

## 5. Verification & Test Results

| Verification Step | Command | Result | Notes |
| :--- | :--- | :---: | :--- |
| **Prisma Schema Validation** | `npx prisma validate --schema=apps/api/prisma/schema.prisma` | **PASS (Code 0)** | "The schema at apps\api\prisma\schema.prisma is valid 🚀" |
| **Prisma Client Generation** | `npm run prisma:generate --workspace=@flowreach/api` | **PASS (Code 0)** | Generated Prisma Client v5.22.0 with Models 256–275 |
| **Shared Package Build** | `npm run build:shared` | **PASS (Code 0)** | `@flowreach/shared` compiled with zero TypeScript errors |
| **Backend API Build** | `npm run build --workspace=@flowreach/api` | **PASS (Code 0)** | `nest build` completed cleanly with zero errors |
| **Regression Unit Tests** | `npm test -- apps/api/src/modules/support` | **PASS (Code 0)** | 9 test suites, 34 / 34 unit tests passed (100% pass rate) |
| **DDL SQL Generation** | `npx prisma migrate diff` | **PASS (Code 0)** | Valid, non-destructive PostgreSQL DDL generated |

---

## 6. Migration Safety & DDL Statement Review

The schema changes are 100% non-destructive and backward-compatible:
1. No existing tables are modified or dropped.
2. No existing columns are renamed or dropped.
3. Added relations on existing models (`Organisation`, `User`, `Lead`, `CustomerAccount`, `SalesOpportunity`) are optional virtual relation arrays in Prisma and do not alter existing table structures.
4. All foreign key constraints use `ON DELETE CASCADE` only on child marketing sub-entities, and `ON DELETE SET NULL` on historical attribution and execution records.
5. In accordance with the repository's AWS production deployment model, migrations are staged for deployment via `prisma db push` / `prisma migrate deploy` on target RDS environments.

---

## 7. Files Modified & Created

- `apps/api/prisma/schema.prisma`: Added Models 256–275 and inverse relations (+481 lines).
- `packages/shared/src/constants/marketing.constants.ts`: Created Phase 20 marketing constants (+160 lines).
- `packages/shared/src/types/marketing.types.ts`: Created Phase 20 marketing interfaces & DTOs (+320 lines).
- `packages/shared/src/index.ts`: Exported marketing types and constants (+2 lines).
- `docs/PHASE_20_GAP_ANALYSIS.md`: Stage 1 repository audit and gap analysis (+165 lines).
- `PHASE_20_STAGE_2_REPORT.md` & `docs/PHASE_20_STAGE_2_REPORT.md`: This completion report.

---

## 8. Stop Condition Enforced

> [!IMPORTANT]
> **Stage 2 of Phase 20 is complete, validated, and verified.**  
> Execution is halted at this stage. No work on Stage 3 (Campaign Lifecycle Management Services) will begin without explicit written approval from Cloud Current International Limited.
