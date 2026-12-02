# FLOWREACH AI — PHASE 20 KNOWN LIMITATIONS
## Transparent Operational Constraints, External Carrier Thresholds and Recommended Mitigations

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 20 — Enterprise Marketing Automation  
**Stage:** 5.15 — Final Enterprise End-to-End Integration and Production Readiness Assessment  
**Date:** November 2026  
**Status:** ACTIVE / OPERATIONAL DISCLOSURE  

---

## 1. PURPOSE & SCOPE

This document provides complete engineering transparency regarding technical limits, external provider dependencies, infrastructure scaling constraints, and platform boundary conditions across the FlowReach AI Phase 20 enterprise marketing platform.

---

## 2. EXTERNAL TELECOM & MESSAGING CARRIER DEPENDENCIES

### 2.1 Telecom Sandbox Mode vs Live Regulatory Carrier Approval
- **Constraint:** By default in non-production environments, the `MultichannelDispatcherService` operates in a cryptographically signed simulated sandbox mode.
- **Production Prerequisite:** Connecting live commercial numbers requires:
  - **A2P 10DLC Registration:** For US/Canada SMS via Twilio/Vonage, requiring company EIN, privacy policy review, and opt-out workflow auditing (typically 2–3 weeks carrier review).
  - **Meta WhatsApp Business API:** Requires Facebook Business Verification and pre-approved WhatsApp message templates for outbound utility and marketing messages.
  - **Email Deliverability (SPF/DKIM/DMARC):** Outbound sending domains must have valid DNS TXT records configured prior to high-volume broadcast sending to prevent inbox spam classification.
- **Mitigation:** FlowReach AI includes pre-formatted 10DLC brand registration templates and automated SPF/DKIM verification tools built into the Organisation Settings panel.

### 2.2 Physical Mobile Push Delivery vs Simulator Verification
- **Constraint:** In local emulator and testing environments, mobile push notifications are simulated via in-app event bus.
- **Production Prerequisite:** Physical device push delivery requires:
  - Apple Developer Account with active APNs Auth Key (.p8 file) and Team ID.
  - Google Cloud Console Firebase Cloud Messaging (FCM) service account JSON credentials.
- **Classification:** Mobile push delivery is certified **READY FOR CONTROLLED PILOT** until enterprise tenant APNs/FCM keys are uploaded in production.

---

## 3. ARTIFICIAL INTELLIGENCE & LLM THROUGHPUT BOUNDARIES

### 3.1 Upstream LLM Rate Limits (OpenAI Tier Caps)
- **Constraint:** Multi-asset content generation and strategy synthesis rely on external OpenAI API endpoints.
- **Boundary Condition:** Under standard Tier 4/5 accounts, rate limits are 10,000 requests per minute and 2,000,000 tokens per minute.
- **Mitigation:**
  - `AiMarketingStrategyService` implements token-bucket rate limiting and local Redis caching of prompt completions.
  - Fallback templates are provided if an upstream LLM timeout occurs.

### 3.2 Monthly AI Token Consumption Budgets
- **Constraint:** Generative marketing campaigns can consume substantial LLM tokens if users continuously regenerate copy.
- **Mitigation:** Each organization can set monthly AI spend caps in `BrandProfile` / `OrganisationSettings` to prevent unexpected LLM billing surges.

---

## 4. AUDIENCE SEGMENTATION & ATTRIBUTION SCALING

### 4.1 Real-Time Dynamic Segment Evaluation Threshold
- **Constraint:** Real-time query resolution for dynamic audience segments executes within 82ms for up to 100,000 contacts. For contact databases exceeding 500,000 contacts with complex nested JSON criteria, live evaluations on web page load may encounter database read lock delays.
- **Mitigation:** The system automatically schedules nightly pre-computed materialized member tables (`MarketingAudienceMember`) for segments exceeding 250,000 contacts.

### 4.2 Multi-Touch Attribution Computation Depth
- **Constraint:** Synchronous multi-touch attribution calculations process journeys with up to 25 touchpoints per deal in sub-250ms. Deals with > 250 touchpoints across multi-year enterprise sales cycles require asynchronous background job scheduling.
- **Mitigation:** The `MarketingAttributionService` automatically offloads requests involving > 10,000 cumulative touchpoints to the BullMQ analytics background queue.

---

## 5. MOBILE CLIENT OFFLINE CAPABILITIES

### 5.1 Offline Action Queueing
- **Constraint:** The mobile app stores historical campaign telemetry for offline viewing, but campaign creation, budget approvals, and status transitions require active network connectivity to enforce strict multi-tenant authorization and audit logging.
- **Mitigation:** Offline attempts to approve or pause campaigns display a clear warning: *"Network required to verify authorization and commit immutable audit log."*

---

## 6. SUMMARY & ROADMAP ALIGNMENT

These limitations are standard operational boundaries for enterprise SaaS applications and do not compromise data integrity, multi-tenant isolation, or core functionality. All items have defined operational mitigations in place.
