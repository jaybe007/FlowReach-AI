# FLOWREACH AI – PHASE 4: IMPLEMENTATION PLAN
## TELEGRAM BOT LIFECYCLE, WEBHOOK GATEWAY & OMNICHANNEL MESSAGING

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 4 – Telegram Bot Management & Conversational Automation  
**Status:** Planned – Ready for Authorisation  
**Date:** November 23, 2026  

---

## 1. EXECUTIVE VISION & PHASE 4 GOALS

Phase 4 bridges the FlowReach AI Phase 3 Enterprise CRM and Phase 2 Business Discovery Engine with Telegram's global messaging ecosystem.

The objective of Phase 4 is to provide multi-tenant Telegram Bot infrastructure enabling organizations to:
1. Connect their own Telegram Business Bots via BotFather tokens with zero infrastructure overhead.
2. Receive inbound customer enquiries via high-throughput secure Webhook Gateways.
3. Automatically capture new leads directly from Telegram conversations into the CRM.
4. Execute AI-assisted customer conversations, qualification question flows, and appointment scheduling.
5. Provide seamless human-in-the-loop takeover when high-value opportunities or complex customer queries emerge.

---

## 2. ARCHITECTURAL OVERVIEW

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TELEGRAM BOT API / USERS                        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS Inbound Webhook
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  FLOWREACH AI TELEGRAM WEBHOOK GATEWAY                 │
│  - Secret Token Verification (X-Telegram-Bot-Api-Secret-Token)         │
│  - Multi-Tenant Bot Token Routing                                      │
│  - High-Speed BullMQ Ingestion Queue ('telegram-inbound-queue')         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Background Job
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  APPS/WORKER: TELEGRAM PROCESSOR                       │
│  - Conversational Session Context (Redis TTL State Machine)            │
│  - Intent Interpretation & Dynamic Tool Selection                      │
│  - CRM Bidirectional Sync (Auto Lead Creation, Activity Timeline)      │
│  - AI Dialog Engine (GPT-4o-mini + Knowledge Retrieval)               │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Dispatch Outbound Message
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      TELEGRAM CLIENT / PROSPECT                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. CORE SUBMODULES TO IMPLEMENT IN PHASE 4

### 4.1 Telegram Bot Lifecycle Manager (`apps/api/src/modules/telegram`)
- **Bot Registration:** Store encrypted bot tokens (AES-256-GCM), bot username, webhook secret token.
- **Webhook Management:** Automated `setWebhook`, `deleteWebhook`, `getWebhookInfo` calls to Telegram API.
- **Status Monitoring:** Health ping, error rate tracking, and automated disable on token revocation.
- **Tenant Isolation:** Enforce 1-to-N bots per tenant organisation, completely partitioned.

### 4.2 High-Throughput Webhook Ingestion Engine
- Public endpoint: `POST /api/v1/telegram/webhook/:botId`
- Constant-time verification of `X-Telegram-Bot-Api-Secret-Token`.
- Immediate HTTP 200 acknowledgment (<50ms) to prevent Telegram retry storms.
- Offloads raw update payload to Redis BullMQ `telegram-inbound-queue`.

### 4.3 Redis-Backed Conversational State Machine
- Manages ongoing user dialogs with Redis TTL expiry (e.g. 24 hours of inactivity).
- Tracks conversation state: `idle`, `qualifying`, `awaiting_contact_info`, `booking_meeting`, `human_handover`.
- Supports inline keyboards, custom reply markups, and rich media payloads.

### 4.4 Automated CRM Lead Capture & Timeline Synchronization
- When an unknown Telegram user messages the bot:
  - Creates a new `Lead` in the CRM with source `telegram`.
  - Captures Telegram handle, first name, last name, and user ID.
  - Links all subsequent messages to `CustomerInteraction` timeline entries.
- If existing lead matches phone or email, merges conversation automatically into existing record.

### 4.5 Human-in-the-Loop Handover System
- Live notification to sales reps when user requests human agent or high-value intent is recognized.
- Pauses automated AI responses while agent is actively chatting.
- Agent can reply directly from the FlowReach AI Web Dashboard.

### 4.6 Frontend Telegram Bot Studio (`apps/web`)
- **Bot Management Dashboard:** Connect bot with token, view webhook health status, set welcome messages.
- **Live Inbox & Conversation Viewer:** Real-time chat interface for sales teams to view and participate in Telegram discussions.
- **Bot AI Persona Configuration:** Customize tone, company knowledge base, and automated qualification rules.

---

## 4. ESTIMATED TIMELINE & WORK PACKAGES

| Sprint | Focus Area | Deliverables |
|---|---|---|
| **Sprint 4.1** | Bot Lifecycle & Webhooks | Prisma models, AES-256 token encryption, Webhook controller, BullMQ queue |
| **Sprint 4.2** | Telegram API Client & State | Telegram API wrapper, Redis state machine, inline keyboard builders |
| **Sprint 4.3** | CRM Sync & AI Dialogue | Lead auto-creation, interaction logging, GPT-4o-mini dialogue generation |
| **Sprint 4.4** | Frontend Bot Studio & Live Chat | Bot setup wizard, live conversation interface, human takeover toggle |
| **Sprint 4.5** | End-to-End Verification & Audit | Mock Telegram webhook tests, multi-tenant isolation tests, documentation |

---

## 5. DEPENDENCIES & PREREQUISITES

- Phase 3 CRM models (`Lead`, `CustomerInteraction`, `PipelineStage`) are fully ready and tested.
- Redis BullMQ queue foundation (`@flowreach/worker`) is active and ready.
- Telegram Bot API compliance guidelines strictly adhered to (rate limits, privacy policies, GDPR compliance).
