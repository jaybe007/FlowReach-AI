# FLOWREACH AI — PHASE 19 ARCHITECTURE
## ENTERPRISE CUSTOMER SUPPORT & AI HELPDESK ECOSYSTEM ARCHITECTURE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Architecture Style:** Modular Monolith with Asynchronous Workers  
**Target Environment:** AWS (EKS / ECS, RDS PostgreSQL, ElastiCache Redis)  

---

## 1. High-Level Architectural Diagram

```
                     ┌───────────────────────────────────────────────┐
                     │          Omnichannel Customer Inlets          │
                     │  (Livechat, Portal, Email, WhatsApp, Telegram)│
                     └──────────────────────┬────────────────────────┘
                                            │
                                            ▼
                     ┌───────────────────────────────────────────────┐
                     │      Omnichannel Identity & Ingestion Hub     │
                     │     (SupportChannelIdentity & Conversations)  │
                     └──────────────────────┬────────────────────────┘
                                            │
                       ┌────────────────────┴────────────────────┐
                       ▼                                         ▼
        ┌─────────────────────────────┐           ┌─────────────────────────────┐
        │   AI Classification & NLP   │           │   Customer Support Ticket   │
        │    (AiSupportHelpdesk)      │           │     (TicketManagement)      │
        └──────────────┬──────────────┘           └──────────────┬──────────────┘
                       │                                         │
                       ▼                                         ▼
        ┌─────────────────────────────┐           ┌─────────────────────────────┐
        │   Knowledge Base Grounding  │           │   Intelligent Assignment    │
        │    (Semantic Retrieval)     │           │   (Workload & Skill Match)  │
        └──────────────┬──────────────┘           └──────────────┬──────────────┘
                       │                                         │
                       ▼                                         ▼
        ┌─────────────────────────────┐           ┌─────────────────────────────┐
        │  Autonomy Governance Engine │           │     SLA Monitoring Engine   │
        │  (Mode A / Mode B / Mode C) │           │    (Business Hours/Holidays)│
        └─────────────────────────────┘           └─────────────────────────────┘
```

---

## 2. Core Architectural Pillars

### 2.1 Unified Customer 360 Single Source of Truth
Phase 19 strictly preserves `CustomerAccount` (Model 89) and `CustomerContact` (Model 90) as the primary entities. Omnichannel interactions across Live Chat, Telegram, and WhatsApp are linked via `SupportChannelIdentity` to eliminate duplicated customer profiles.

### 2.2 Three-Tier AI Autonomy Governance
To safeguard enterprise data and prevent unauthorized automated commitments, tenant helpdesks operate under one of three configurable autonomy modes:

1. **Mode A (Assistance Only):**
   - The AI assistant acts as a co-pilot.
   - It drafts replies and extracts sentiment/intent, but an agent must review and click "Send".
2. **Mode B (Supervised Automation - Default):**
   - AI autonomously responds **only** to tickets categorized in low-risk whitelisted categories where confidence $\ge 0.85$.
   - Any negative sentiment, complex technical issue, or confidence below threshold drops into the human agent review queue.
3. **Mode C (Controlled Autonomy):**
   - Routine queries across standard categories are answered immediately.
   - Guardrails immediately halt AI operations if forbidden keywords (refunds, ownership changes) are detected.

### 2.3 Emergency AI Shutoff Circuit Breaker
If an anomaly or prompt injection attack is detected, an administrator or on-call engineer can immediately flip `emergencyShutoff: true`. This immediately reverts all tenant operations to 100% human-assisted workflows across all channels.

### 2.4 SLA Engine with Business Hours & Holiday Pauses
SLA calculations do not treat elapsed time as linear wall-clock time. The engine checks `SupportBusinessHours` (e.g. 09:00 - 17:00 in tenant timezone) and `SupportHolidayCalendar` (e.g. public holidays). Non-working hours and holidays pause the SLA deadline clock.
