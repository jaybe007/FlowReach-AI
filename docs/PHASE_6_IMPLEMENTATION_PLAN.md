# FLOWREACH AI – PHASE 6: IMPLEMENTATION PLAN
## INTELLIGENT MULTICHANNEL SALES ENGAGEMENT, OUTREACH AND CUSTOMER COMMUNICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 6 – Multichannel Sales Engagement, Outreach & Customer Communication  
**Status:** Approved for Implementation  
**Document Reference:** `CC-PLAN-P6-001`  
**Date:** November 23, 2026  
**Environment:** Google Antigravity Monorepo  

---

## 1. EXECUTIVE VISION & ARCHITECTURAL MANDATES

Following the completion and verification of the Enterprise Application Foundation (Phase 1), Business Discovery Engine (Phase 2), Enterprise CRM (Phase 3), Telegram Bot Integration (Phase 4), and Autonomous AI Agent & Workflow Orchestration Engine (Phase 5), **Phase 6** establishes FlowReach AI's **Intelligent Multichannel Sales Engagement and Customer Communication Engine**.

Phase 6 enables corporate sales teams, business development representatives, and marketing agencies to manage end-to-end prospect communication across **Email**, **WhatsApp Business**, and **Telegram** from a single, unified interface.

### Core Architectural Principles:
1. **Single Source of Truth:** All outreach activities, conversation histories, delivery events, and customer responses are synchronized directly with Phase 3 CRM leads (`Lead`, `LeadContact`, `CustomerInteraction`) and audited in PostgreSQL.
2. **Strict Human Supervision & Compliance:** In alignment with Phase 5 approval architecture, all cold outreach campaigns, bulk sequences, and initial external communications are classified as Category C actions requiring explicit human approval. Suppression lists, unsubscribe tokens, and opt-out preferences are strictly enforced across all channels.
3. **Official Provider Standards:** Uses official Meta WhatsApp Business Cloud API (v20+), secure SMTP/Nodemailer/Provider Email APIs, and Telegram Bot API. No unofficial scraping, headless browser automation, or platform term violations.
4. **Resilient Queue-Driven Delivery:** Scheduled campaign batches and automated follow-ups are dispatched asynchronously via BullMQ (`communication-outreach-queue`, `communication-inbound-queue`) with time-zone awareness, rate limiting, and exponential backoff.
5. **No Fabricated Engagement:** Communication analytics and delivery receipts are derived exclusively from verified provider webhooks and database records. Zero simulated open rates, click rates, or fabricated ROI.

---

## 2. SYSTEM TOPOLOGY & EXECUTION ARCHITECTURE

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    OUTREACH INGRESS & INTERFACE CHANNELS                     │
│  - Web Dashboard: Campaign Manager, Unified Inbox, AI Outreach Studio        │
│  - Inbound Webhooks: WhatsApp (Meta Cloud API), Telegram, Inbound Email      │
│  - Autonomous Triggers: Phase 5 Workflow DAGs & Scheduled Cron Jobs          │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                  UNIFIED COMMUNICATION GATEWAY (APPS/API)                    │
│  1. Channel Router: Email, WhatsApp Business, Telegram                       │
│  2. Identity & Contact Linker: Resolves Phone/Email/Telegram to CRM Lead     │
│  3. Compliance & Consent Gate: Checks Suppression Lists & Opt-Out Records    │
│  4. Human Approval Gate: Verifies Campaign/Message Authorization Status      │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    AI OUTREACH & PERSONALISATION ENGINE                      │
│  - Specialised AI Sales Outreach Agent: Analyses Lead 360 & ICP              │
│  - Tone & Style Selector: Formal, Professional, Conversational, Executive    │
│  - Response Classifier: Categorizes Inbound Messages (11 Intent Classes)    │
│  - AI Proposal & Follow-up Sequence Generator                                │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     BULLMQ COMMUNICATION QUEUES                              │
│  - 'communication-outreach-queue': Scheduled Sending, Time-zone Delays       │
│  - 'communication-inbound-queue': Webhook Ingestion, Reply Processing        │
│  - Rate Limiter: Provider Quota Protection (Per-Org Concurrency Limits)      │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       EXTERNAL CHANNEL ADAPTERS                              │
│  - Email Adapter: SMTP / Verified Provider with Unsubscribe Headers          │
│  - WhatsApp Adapter: Meta Cloud API v20+ with Template Approval Validation   │
│  - Telegram Adapter: Telegram Bot API with HTML Safe Message Delivery        │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 CRM SYNCHRONISATION & UNIFIED INBOX STORE                    │
│  - CustomerInteractions: Logs Every Touchpoint to CRM Lead Timeline          │
│  - Lead Engagement Fields: Updates lastContactedAt, lastResponseAt, Status   │
│  - Unified Inbox: Real-Time Multi-Channel Conversation Threads & Notes       │
│  - Analytics Engine: Computes Real Delivery, Reply & Conversion Ratios       │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. MULTICHANNEL ADAPTER SPECIFICATIONS

### 3.1 Email Channel Adapter
- **Provider Support:** Configurable SMTP infrastructure and authorized transactional email services.
- **Capabilities:**
  - Connects organization sender addresses and custom display names.
  - Generates CAN-SPAM / GDPR / NDPA compliant unsubscribe headers and one-click unsubscribe links.
  - Checks suppression lists (`communication_suppression_lists`) prior to sending.
  - Synchronizes outbound messages with `SalesMessageDraft` and CRM timeline.
  - Inbound reply detection via inbound parsing and thread matching.

### 3.2 WhatsApp Business Channel Adapter
- **Provider Support:** Official Meta WhatsApp Business Platform (Cloud API v20+).
- **Capabilities:**
  - Manages verified WhatsApp Business Account (WABA) IDs and Phone Number IDs.
  - Webhook verification using `hub.verify_token` and `hub.challenge`.
  - Inbound webhook payload signature verification (`X-Hub-Signature-256`).
  - Strict 24-hour customer service messaging window enforcement.
  - Template message delivery for outbound outreach outside the 24-hour window.
  - Tracking of message status events (`sent`, `delivered`, `read`, `failed`).
  - Automatic opt-out handling upon receipt of STOP / UNSUBSCRIBE keywords.

### 3.3 Telegram Channel Adapter
- **Provider Support:** Official Telegram Bot API (extends Phase 4/5 integration).
- **Capabilities:**
  - Delivers direct sales communications and follow-ups to linked customer Telegram IDs.
  - Receives incoming customer messages through existing webhook gateway.
  - Synchronizes message threads into the Unified Inbox with lead association.

---

## 4. AI SALES OUTREACH AGENT & PERSONALISATION ENGINE

A new specialized agent—**`sales_outreach_agent`**—is added to the Agent Registry:
- **Lead Profile Synthesis:** Evaluates company size, verified offerings, location, and AI qualification score (Phase 3).
- **Channel Recommendation:** Recommends the optimal communication channel based on verified contact information (e.g. Email for corporate executives, WhatsApp for mobile-first businesses, Telegram for tech/crypto prospects).
- **Personalised Copywriting:** Generates custom introductions and value propositions referencing verified business details without hallucinating facts.
- **Tone & Style Options:**
  - `formal`: Corporate, traditional, enterprise buyers.
  - `professional`: Clear, value-oriented, standard B2B.
  - `conversational`: Approachable, agile, startup-friendly.
  - `executive`: Concise, high-level, focused on ROI and bottom-line impact.
  - `consultative`: Problem-solving, advisory, diagnostic approach.

---

## 5. INTELLIGENT CAMPAIGN & FOLLOW-UP SEQUENCE ENGINE

### 5.1 Campaign Targeting & Scheduling
- Target by industry, country code, city, lead score threshold (e.g. >= 75), and CRM pipeline stage.
- Daily sending caps (e.g. max 50 emails/day, max 30 WhatsApp messages/day) to safeguard sender reputation.
- Time-zone aware delivery windows (e.g., send only between 09:00 and 17:00 recipient local time).
- Gated activation: Campaigns cannot be launched without explicit authorization in the Approval Inbox.

### 5.2 6-Step Automated Follow-up Sequences
1. **Step 1 (Day 0):** Tailored Introduction & Service Offering.
2. **Step 2 (Day 3):** Value Proposition & Pain Point Address.
3. **Step 3 (Day 7):** Case Study & Relevant Industry Example.
4. **Step 4 (Day 12):** Executive Consultation Invitation.
5. **Step 5 (Day 18):** Alternative Channel Pivot (e.g. Email -> WhatsApp/Telegram).
6. **Step 6 (Day 25):** Breakup / Final Follow-up Note.
- **Immediate Sequence Termination:** If a contact replies, opts out, unsubscribes, or books a meeting, all scheduled future steps are canceled automatically.

---

## 6. AI REPLY MANAGEMENT & UNIFIED INBOX

### 6.1 Inbound Response Classification (11 Classes):
1. `interested`: Prospect expresses interest; prompts rep to book a meeting.
2. `not_interested`: Prospect declines; marks lead as cold/closed.
3. `requesting_more_info`: Prospect asks questions; AI drafts tailored response.
4. `requesting_quotation`: Prospect asks for pricing; generates proposal draft.
5. `requesting_meeting`: Prospect suggests call times; triggers calendar invite task.
6. `negotiating`: Prospect discusses terms; alerts senior sales manager.
7. `follow_up_required`: Neutral check-in; schedules reminder task.
8. `out_of_office`: Automated vacation reply; delays next sequence step by 7 days.
9. `complaint`: Negative sentiment; escalates to account executive.
10. `unsubscribe`: Opt-out request; adds to suppression list immediately.
11. `unknown`: Unclassified message; routes to Unified Inbox for review.

### 6.2 Unified Inbox Workspace
- Single omnichannel thread viewing Email, WhatsApp, and Telegram messages.
- Real-time conversation statuses: `new`, `open`, `pending`, `waiting_customer`, `waiting_team`, `resolved`, `archived`.
- AI Suggested Response generator with 1-click edit and approval routing.
- Lead context sidebar showing deal value, pipeline stage, and quick task creation.

---

## 7. DATABASE DESIGN EXTENSIONS (PHASE 6 MODELS)

12 dedicated models added to `apps/api/prisma/schema.prisma` (73 total models):
1. `CommunicationChannelAccount`: Sender credentials (SMTP, WABA, Telegram Bot), verification status, daily limits.
2. `CommunicationCampaign`: Campaign definitions, objectives, target segments, schedules, and approval status.
3. `CommunicationCampaignLead`: Lead participation in campaigns, current sequence step, and delivery state.
4. `CommunicationCampaignStep`: Individual sequence steps, channel, delay days, and message templates.
5. `CommunicationConversation`: Unified omnichannel conversation threads linked to CRM leads.
6. `CommunicationMessage`: Inbound and outbound messages across all channels with delivery receipts.
7. `CommunicationMessageEvent`: Webhook event logs (`sent`, `delivered`, `read`, `bounced`, `complained`).
8. `CommunicationTemplate`: Multi-channel message templates with variable tokens (`{{firstName}}`, `{{companyName}}`).
9. `CommunicationSuppression`: Global and per-organization do-not-contact / unsubscribe registry.
10. `CommunicationConsent`: Audit trail of contact opt-in timestamps, channels, and sources.
11. `CommunicationWebhookEvent`: Raw webhook ingress log guaranteeing idempotency.
12. `CommunicationAnalytics`: Pre-aggregated daily campaign delivery and engagement metrics.

---

## 8. STEP-BY-STEP IMPLEMENTATION ROADMAP

1. **Step 1:** Extend `apps/api/prisma/schema.prisma` with Phase 6 models and run `prisma generate`.
2. **Step 2:** Define shared contracts and constants in `packages/shared/src/types/communication.types.ts` and `constants/communication.constants.ts`.
3. **Step 3:** Implement Unified Communication Gateway and channel adapters (Email, WhatsApp, Telegram) in `apps/api/src/modules/communication`.
4. **Step 4:** Implement AI Sales Outreach Agent, Personalisation Engine, and Reply Classification Service.
5. **Step 5:** Implement Campaign Manager, Follow-up Sequence Engine, and Compliance/Suppression Service.
6. **Step 6:** Implement background queue processors in `apps/worker` for asynchronous outreach delivery and webhook routing.
7. **Step 7:** Build Frontend Web Workspace pages (`/inbox`, `/campaigns`, `/campaigns/builder/:id`, `/communication/channels`, `/communication/analytics`).
8. **Step 8:** Execute comprehensive unit, integration, and security tests.
9. **Step 9:** Verify full monorepo build and generate Phase 6 deliverables.
10. **Step 10:** Stop and await user approval before proceeding to Phase 7.
