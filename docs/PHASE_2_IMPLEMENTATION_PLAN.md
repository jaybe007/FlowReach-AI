# FlowReach AI - Phase 2 Implementation Plan: Intelligent Business Discovery and Data Collection Engine

**Document Reference:** CC-PLAN-P2-002  
**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 2 – Business Discovery Engine  
**Author:** Principal Software Architect & Engineering Team  
**Date:** November 23, 2026  
**Status:** Approved for Implementation  

---

## 1. Executive Summary & Core Objectives

Phase 2 engineers the commercial heart of FlowReach AI's lead acquisition capabilities: the **Intelligent Business Discovery and Data Collection Engine**.

The engine enables paying business clients worldwide (Nigeria, UK, US, Australia, Canada, Europe, and global markets) to source, enrich, deduplicate, and qualify prospective B2B clients using:
- **Natural Language Search Interpretation**: Autonomous AI parsing (OpenAI GPT-4o-mini with structured outputs) extracting industry, geographic boundaries, radius, and contact requirements.
- **Hierarchical Location Engine**: Structured international search across countries, states/regions, cities, towns, coordinates, and radius boundaries without fabricating data.
- **20-Industry Classification System**: Dynamic multi-level industry taxonomy supporting parent-child categories and multi-category assignment.
- **Provider-Independent Architecture**: Extensible adapter interface (`IBusinessDataProvider`) decoupling the system from single-vendor lock-in. Adapters include **Google Places API (New)**, authorized commercial data feeds, and **OpenStreetMap / Overpass** for open geographic validation.
- **Safe Website & Contact Enrichment**: SSRF-protected, rate-limited HTTP validation for websites, MX domain validation, and public contact extraction.
- **Intelligent Deduplication Engine**: Multi-key matching (Google Place ID, E.164 phone, domain, business name fuzzy distance) with match confidence scoring (0–100) and link-vs-merge protection.
- **Quota & Cost Surveillance**: Strict per-tenant search budgets, daily/monthly limits, and provider API cost meters preventing budget overruns.
- **Lead Conversion Handover**: Pre-wires discovered businesses into `ProspectRecord` entities for seamless Phase 3 CRM integration.

---

## 2. Architectural Blueprint & Component Interaction

```mermaid
flowchart TD
    subgraph Client["Web Client (React Dashboard)"]
        UI_Search["Discovery Studio (Natural Search or Structured Form)"]
        UI_Dashboard["Discovery Analytics Dashboard"]
        UI_Profile["Business 360 Profile Viewer"]
    end

    subgraph API["NestJS Discovery Modules (apps/api)"]
        AI_Interpreter["Search Interpretation Agent (OpenAI GPT-4o-mini)"]
        Location_Engine["International Location & Geocoding Engine"]
        Category_Engine["Industry & Category Engine (20 Sectors)"]
        Dedup_Engine["Multi-Key Deduplication Engine"]
        Quota_Manager["Provider Quota & Cost Manager"]
        Enrich_Engine["SSRF-Protected Enrichment Engine"]
        Prospect_Bridge["Lead Conversion Foundation (Prospect Bridge)"]
    end

    subgraph QueueWorker["Background Jobs (BullMQ + Redis)"]
        Queue["BullMQ discovery.queue"]
        Worker["Discovery Execution Worker (apps/worker)"]
    end

    subgraph Adapters["Provider-Independent Adapter Layer"]
        Adapter_Google["Google Places API (New) Adapter"]
        Adapter_OSM["OpenStreetMap / Overpass Geodata Adapter"]
        Adapter_Mock["Simulated Enterprise Data Adapter (Testing)"]
    end

    subgraph Storage["Data Tier (PostgreSQL 16 Multi-Tenant)"]
        DB_Searches[(discovery_searches & search_jobs)]
        DB_Profiles[(business_profiles & provider_records)]
        DB_Saved[(saved_businesses & saved_searches)]
        DB_Usage[(provider_usage_records & allowances)]
        DB_Prospects[(prospect_records)]
    end

    %% Client to API
    UI_Search -->|Natural Language Prompt| AI_Interpreter
    AI_Interpreter -->|Structured Parameters| UI_Search
    UI_Search -->|Execute Search Request| Quota_Manager
    Quota_Manager -->|Check Org Quotas| Queue
    
    %% Queue to Worker
    Queue --> Worker
    Worker --> Adapters
    Adapters --> Dedup_Engine
    Dedup_Engine --> Enrich_Engine
    Enrich_Engine --> DB_Profiles
    Worker --> DB_Searches
    Worker --> DB_Usage

    %% Results to UI
    DB_Profiles --> UI_Search
    DB_Profiles --> UI_Profile
    DB_Usage --> UI_Dashboard
    UI_Profile -->|Convert to Lead| Prospect_Bridge
    Prospect_Bridge --> DB_Prospects
```

---

## 3. External API Requirements & Cost Modeling

| Provider / API | Purpose | Pricing Structure | Architectural Mitigation & Cost Control |
|---|---|---|---|
| **OpenAI GPT-4o-mini** | Natural language search query parsing & parameter extraction | \$0.15 / 1M input tokens, \$0.60 / 1M output tokens | Fixed structured JSON schema, strict token budget (< 200 tokens per parse), average cost: **\$0.00008 per search**. |
| **Google Places API (New)** | Primary business search & place details | Text Search: \$17–\$25 per 1,000 queries; Place Details (Essentials): \$17 / 1,000 | Strict field masking (`displayName`, `formattedAddress`, `location`, `internationalPhoneNumber`, `websiteUri`, `rating`, `userRatingCount`), caching search responses in Redis for 24 hours. |
| **OpenStreetMap / Overpass** | Open commercial geocoding & boundary resolution | Zero API cost (Open Database License) | Used for geocoding country, region, and city bounds; rate-limited to 1 req/sec per worker. |
| **DNS MX Verification** | Business domain email capability verification | Zero API cost (Direct OS UDP/DNS lookups) | In-process DNS resolution with 5s timeout. |

---

## 4. Legal Compliance, Privacy & Provider Restrictions

1. **No Black-Hat Scraping:** Prohibits scraping consumer social media (Facebook, Instagram, LinkedIn personal profiles) or Google Maps web pages. All discovery operates strictly through official, authorized APIs.
2. **Provider Attribution Compliance:** Google Places terms require displaying Google attribution on Place Details where applicable. The frontend profile view renders provider attribution tags.
3. **Caching & Data Retention Policies:**
   - Google Places API allows caching place IDs indefinitely, and caching place attributes for up to 30 days for operational efficiency.
   - FlowReach AI stores a `dataCollectionTimestamp` on all business records and schedules automated cache invalidation after 30 days.
4. **Nigeria Data Protection Act (NDPA 2023) & GDPR Compliance:**
   - Only publicly listed commercial business contact information (B2B) is indexed.
   - All public contact channels (phone, email) are categorized as `business_public_channel`.
   - Global suppression registry cross-checks ensure opt-outs and DNC businesses are never re-imported.

---

## 5. PostgreSQL Database Schema Extensions (Prisma ORM)

The database schema is extended with 12 new entities supporting the discovery engine:

1. **`BusinessCategory`**: 20 top-level industries plus nested subcategories with parent-child relations.
2. **`Country`**: ISO-3166-1 alpha-2 country registry (Nigeria, UK, US, Australia, Canada, etc.) with coordinates and region metadata.
3. **`GeographicLocation`**: Cities, states, and coordinates linked to countries.
4. **`DiscoveryProvider`**: Registry of authorized data providers (Google Places, OpenStreetMap, Enterprise Feeds).
5. **`ProviderConfiguration`**: Encrypted API keys, rate limits, daily/monthly quotas, and provider status.
6. **`DiscoverySearch`**: Historical search queries executed by users, capturing natural query, structured parameters, provider used, results found, and status.
7. **`DiscoverySearchJob`**: Asynchronous BullMQ job records tracking status (`queued`, `processing`, `completed`, `failed`), progress percentage, and error logs.
8. **`BusinessProfile`**: The centralized business record containing normalized name, address, E.164 phone, website, coordinates, rating, verification status, and tenant isolation.
9. **`BusinessProviderRecord`**: Multi-source provenance storing raw provider references, provider source name, and attribution.
10. **`BusinessEnrichmentRecord`**: Enrichment audit trail storing DNS MX health, domain status, and extracted public contacts.
11. **`SavedBusiness`**: Tenant bookmarking of discovered businesses with assigned sales rep, notes, and qualification tags.
12. **`ProspectRecord`**: Handover bridge entity converting a discovered business into a pre-CRM lead prospect for Phase 3.
13. **`ProviderUsageRecord`**: Granular per-request billing and quota ledger tracking tokens, API calls, and costs per organization.

---

## 6. Implementation Milestones & Work Breakdown

- **Milestone 2.1**: Database schema extension (Prisma models, migrations, and seeds for 20 industries and countries).
- **Milestone 2.2**: Business Category & Location engines (Hierarchy, search filtering, geographic boundaries).
- **Milestone 2.3**: Provider-independent adapter interface and Google Places / OpenStreetMap adapters.
- **Milestone 2.4**: AI Natural Language Search Interpreter service (OpenAI structured parsing, prompt injection defense).
- **Milestone 2.5**: BullMQ search execution engine & background discovery processor.
- **Milestone 2.6**: SSRF-protected website enrichment & contact validation service.
- **Milestone 2.7**: Multi-key business deduplication & scoring engine.
- **Milestone 2.8**: Lead conversion foundation (`ProspectRecord` bridge for Phase 3).
- **Milestone 2.9**: Provider quota, rate-limit, and cost management module.
- **Milestone 2.10**: Frontend Discovery Studio, Search Dashboard, Business 360 Profile Drawer, and Saved Searches.
- **Milestone 2.11**: Automated test suites (Unit, integration, mock provider, tenant isolation, E2E).
- **Milestone 2.12**: Verification, build checks, user documentation, and Phase 2 completion report.
