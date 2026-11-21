# FlowReachAI - Business Discovery & Lead Processing Pipeline

**Document Reference:** CC-LEAD-007  
**Project Owner:** Cloud Current International Limited  
**Data Sources:** Google Places API (New), Geocoding API, Authorized B2B Providers  
**Status:** Approved for Architectural Baseline  

---

## 1. High-Level Lead Processing Flow

The Lead Discovery engine allows users to query businesses globally by category, keyword, and geographic boundary. The raw data is enriched, validated, deduplicated, scored, and imported into the tenant's CRM.

```mermaid
flowchart TD
    UserQuery[Tenant Initiates Search Query<br/>Keyword + City/Radius] --> BullMQJob[Enqueue Discovery Job in BullMQ]
    
    subgraph DiscoveryPipeline["Asynchronous Discovery & Enrichment Pipeline"]
        BullMQJob --> PlacesAPI[Google Places API (New) / Text Search]
        PlacesAPI --> PlaceDetails[Fetch Place Details<br/>Website, Phone, Rating, Address]
        
        PlaceDetails --> Normalizer[Data Normalization & Clean<br/>E.164 Phone Format via libphonenumber]
        
        Normalizer --> Enricher[Contact Enrichment<br/>Social Links, Domain Health, MX Records]
        
        Enricher --> DedupCheck{Deduplication Engine<br/>Tenant ID + Phone/PlaceID/Domain}
        
        DedupCheck -- Duplicate Exists --> UpdateExisting[Merge / Flag Existing Lead]
        DedupCheck -- New Lead --> Scorer[Algorithmic Lead Scoring 0-100]
        
        Scorer --> SuppressCheck{Suppression / DNC Check<br/>NDPA / GDPR DNC List}
        
        SuppressCheck -- In DNC List --> FlagSuppressed[Save Lead as Suppressed]
        SuppressCheck -- Clean --> SaveLead[Persist to PostgreSQL Leads Table]
    end

    SaveLead --> SSEStream[Stream Progress to Web Dashboard via SSE]
    SaveLead --> WorkflowTrigger{Trigger Automation Workflows?<br/>e.g. Lead Created}
    WorkflowTrigger -- Yes --> EnqueueWorkflow[Dispatch to Workflow Engine]
```

---

## 2. Google Places API (New) Integration Design

FlowReachAI integrates with the official **Google Places API (New)**, using field masks (`X-Goog-FieldMask`) to strictly control API costs and request only necessary attributes.

### 2.1 Optimized Field Masking
Instead of requesting full enterprise place records (which cost \$25-\$30 per 1,000 queries), FlowReachAI requests only essential commercial fields:
```
places.id,places.displayName,places.formattedAddress,places.location,
places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,
places.rating,places.userRatingCount,places.businessStatus
```

### 2.2 Pagination & Coordinate Grid Subdivision
Google Places limits search results to a maximum of 60 places per text/nearby query (3 pages of 20 results). To enable large radius searches without losing density:
1. **Grid Splitting Algorithm:** If a search radius > 10km is requested, the system computes a tessellated hexagonal or 4-quadrant coordinate grid.
2. **Parallel Sub-Jobs:** Each quadrant is queued as a lightweight BullMQ child job with geocoded lat/long centers.
3. **Budget Guardrail:** The user specifies a `maxResults` cap (e.g., 50, 100, 250) tied to their tenant monthly lead search quota.

---

## 3. Data Normalization & Enrichment Protocol

Raw business data from the web is frequently noisy or malformed. Every record undergoes strict pipeline normalization:

### 3.1 Phone Normalization (E.164 Format)
- Powered by Google's `libphonenumber-js`.
- Raw inputs (e.g., `0803 123 4567` in Nigeria, `(020) 7946 0912` in the UK, `(415) 555-2671` in the US) are parsed against the target country code.
- Stored as normalized E.164 (e.g., `+2348031234567`, `+442079460912`, `+14155552671`).
- Invalid numbers are flagged with `phone_is_valid = false`.

### 3.2 Domain & Email Enrichment
- Websites are sanitized: protocols (`http/https`) and tracking parameters are stripped to derive a normalized root domain (e.g. `acmesolar.com`).
- DNS lookup checks for valid MX (Mail Exchange) records to confirm the domain is capable of receiving commercial correspondence.

---

## 4. Multi-Key Deduplication Engine

To protect tenants from paying for duplicate leads or contacting the same business multiple times:

```sql
-- Deduplication check algorithm executed before record insertion
SELECT id, business_name, stage 
FROM leads 
WHERE organisation_id = :organisationId
  AND (
       google_place_id = :googlePlaceId 
       OR (phone_e164 IS NOT NULL AND phone_e164 = :phoneE164)
       OR (email IS NOT NULL AND LOWER(email) = LOWER(:email))
       OR (website IS NOT NULL AND LOWER(website) = LOWER(:website))
  )
LIMIT 1;
```

1. **If Match Found:**
   - The record is marked as `duplicate_skipped` in the search results overview.
   - The user can optionally select "Merge & Update Existing Records".
2. **If No Match:**
   - A new lead entity is minted with UUIDv7.

---

## 5. Algorithmic Lead Scoring Engine (0 - 100)

Every discovered lead is evaluated against an objective qualification algorithm to assist sales teams in prioritizing high-value prospects:

| Scoring Dimension | Condition | Points Weight |
|---|---|---|
| **Contact Reachability** | Valid E.164 phone number present | +25 pts |
| **Digital Presence** | Active website with valid DNS | +20 pts |
| **Social Proof (Reviews)** | > 20 Google reviews | +15 pts |
| **High Customer Rating** | Rating $\ge$ 4.2 stars | +15 pts |
| **Operational Status** | `businessStatus == 'OPERATIONAL'` | +15 pts |
| **Email Available** | Verified domain MX record / email found | +10 pts |
| **Deduction** | Permanently or temporarily closed | -50 pts |

*Score Categories:*
- **High Intent / Prime:** 80 - 100 (Instant automated outreach candidate)
- **Qualified:** 60 - 79 (Standard sales pipeline)
- **Cold / Unverified:** < 60 (Requires manual human verification)

---

## 6. Privacy & Legal Compliance Framework

1. **Public B2B Data Exemption:** FlowReachAI collects only publicly published commercial business directories and enterprise contact points (B2B).
2. **Nigeria Data Protection Act (NDPA 2023):** Ensures processing adheres to lawful business interests, data minimization, and immediate suppression upon notice.
3. **Global Do-Not-Contact (DNC) Registry:** FlowReachAI maintains a tenant-level and global suppression table. If any business requests not to be contacted via Telegram, phone, or email, their identifiers are permanently blocked from discovery re-import.
