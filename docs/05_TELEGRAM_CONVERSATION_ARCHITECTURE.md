# FlowReachAI - Telegram Conversation Architecture & Bot Engineering

**Document Reference:** CC-TG-005  
**Project Owner:** Cloud Current International Limited  
**API Specification:** Telegram Bot API 7.0+  
**Status:** Approved for Architectural Baseline  

---

## 1. Telegram Bot Lifecycle & Provisioning Pipeline

FlowReachAI allows each tenant organization to connect one or multiple custom Telegram bots. Organizations maintain their own brand identity on Telegram while leveraging FlowReachAI's AI intelligence and CRM backend.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Tenant Admin (Web UI)
    participant UI as React Frontend
    participant API as NestJS Telegram Module
    participant TG as Telegram Bot API (getMe)
    participant Sec as AWS KMS Encryption Service
    participant DB as PostgreSQL Database
    participant Hook as Telegram Bot API (setWebhook)

    Admin->>UI: Enter BotFather API Token
    UI->>API: POST /api/v1/telegram/bots { token }
    API->>TG: GET https://api.telegram.org/bot<TOKEN>/getMe
    alt Token Invalid
        TG-->>API: 401 Unauthorized
        API-->>UI: Error: "Invalid BotFather token. Please check and retry."
    else Token Valid
        TG-->>API: 200 OK { id, username, first_name, can_join_groups }
        API->>Sec: Encrypt Token with AES-256-GCM / KMS
        Sec-->>API: Return encrypted_token & IV
        API->>DB: Store Bot Record with Generated Webhook Secret
        API->>Hook: POST /setWebhook { url: "https://api.flowreach.ai/api/v1/webhooks/telegram/:botId", secret_token: webhook_secret, allowed_updates: ["message", "callback_query", "chat_member"] }
        Hook-->>API: 200 OK { ok: true, description: "Webhook was set" }
        API-->>UI: 201 Created { botId, username, status: "connected" }
    end
```

---

## 2. Conversational State Machine & Session Buffer

Every customer interaction on Telegram is tracked via an isolated state machine. Conversation states are held in high-speed Redis session keys (`TTL: 24 hours`) with asynchronous write-behind persistence to PostgreSQL.

### 2.1 State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> NEW_CONTACT : First Incoming Message / /start

    NEW_CONTACT --> AI_QUALIFYING : Welcome Message Sent
    
    state AI_QUALIFYING {
        [*] --> GATHER_INTENT
        GATHER_INTENT --> COLLECT_CONTACT_DETAILS : Service Interest Identified
        COLLECT_CONTACT_DETAILS --> SCHEDULE_APPOINTMENT : Phone / Email Provided
        COLLECT_CONTACT_DETAILS --> ANSWER_FAQ : General Inquiries
        ANSWER_FAQ --> GATHER_INTENT
    }

    AI_QUALIFYING --> HUMAN_HANDOFF_REQUESTED : Trigger Word / Low Confidence / Explicit Help Request
    
    HUMAN_HANDOFF_REQUESTED --> AGENT_ACTIVE : Live Agent Claims Conversation in Web UI
    HUMAN_HANDOFF_REQUESTED --> AI_QUALIFYING : No Agent Available / Timeout (Fallback AI)
    
    AGENT_ACTIVE --> CONVERSATION_CLOSED : Agent Resolves Issue & Releases
    CONVERSATION_CLOSED --> [*]
    
    AI_QUALIFYING --> LEAD_CONVERTED : Meeting Booked / Quote Requested
    LEAD_CONVERTED --> [*]
```

### 2.2 Redis Session Schema
- **Key Format:** `tg:sess:{organisationId}:{botId}:{chatId}`
- **TTL:** 86,400 seconds (24 Hours - refreshes on new incoming message)
- **JSON Structure:**
```json
{
  "conversationId": "6b7d2f9a-1123-45ef-8812-991cba09e142",
  "organisationId": "9a01f821-4821-4d33-bf91-a189b2100421",
  "chatId": 984128501,
  "chatType": "private",
  "currentState": "AI_QUALIFYING",
  "handoffStatus": "bot",
  "assignedAgentId": null,
  "leadId": "48b11c99-0012-4211-9a99-b18cfa100231",
  "collectedData": {
    "fullName": "Tunde Adeleke",
    "serviceNeeded": "Commercial Solar 50kVA",
    "email": "tunde@example.com",
    "phone": "+2348030000000"
  },
  "turnCount": 4,
  "lastInteractionAt": "2026-11-21T14:40:00.000Z"
}
```

---

## 3. Human Handoff (Live Chat Takeover) Architecture

When customer intent escalates (e.g. "I want to speak with a human", angry sentiment, or enterprise deal negotiation), FlowReachAI provides seamless, zero-latency operator takeover.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Telegram Customer
    participant Bot as Telegram Bot API
    participant Worker as BullMQ Consumer
    participant Engine as AI Engine
    participant WS as WebSocket Gateway
    actor Agent as Sales Agent (Web Dashboard)
    participant DB as PostgreSQL Database

    Customer->>Bot: "Can I speak to someone on your team right now?"
    Bot->>Worker: Webhook Event
    Worker->>Engine: Evaluate Message Intent
    Engine-->>Worker: Intent = "REQUEST_HUMAN_OPERATOR", Confidence = 0.98
    
    Worker->>DB: Update human_handoff_status = 'pending_agent'
    Worker->>WS: Broadcast New Escalation to Tenant Agents
    WS-->>Agent: Sound / Visual Push Notification on Dashboard
    Worker->>Bot: sendMessage: "I've flagged this for our senior specialists. An agent is joining the chat shortly..."

    Note over Agent,WS: Agent clicks "Claim Conversation" in Web UI
    Agent->>WS: Emit 'conversation.claim' { conversationId }
    WS->>DB: Set human_handoff_status = 'agent_active', assigned_agent_id = agent.id
    
    Note over Customer,Agent: Direct Bidirectional Human Chat
    Agent->>WS: Send message: "Hello Tunde, my name is Sarah from FlowReach. How can I help you today?"
    WS->>Bot: sendMessage(chatId, text)
    Bot-->>Customer: Display Sarah's message in Telegram
```

### 3.1 Safety Mechanisms in Handoff
1. **AI Silence Enforcement:** While `human_handoff_status = 'agent_active'`, all incoming customer messages are saved to the database and streamed to the agent dashboard, but the AI completion engine is completely muted.
2. **Inactivity Release Timer:** If no agent sends a message within 15 minutes of escalation, an automated notification is sent to the customer apologizing for the delay, and the conversation is either routed to an off-hours email form or returned to AI mode based on tenant configuration.

---

## 4. Telegram Rate-Limiting & High-Volume Outbound Broadcasts

Telegram strictly enforces rate limits. Violating these results in `429 Too Many Requests` and temporary bot bans (`retry_after` seconds).

### 4.1 Telegram Official Limits
- **Global API Limit:** Max 30 messages per second across all chats for a single bot.
- **Direct 1-on-1 Chat Limit:** Max 1 message per second per recipient.
- **Group Chat Limit:** Max 20 messages per minute per group.

### 4.2 BullMQ Rate-Limited Outbound Worker Implementation
All outbound messages (both automated replies and marketing broadcasts) are queued through BullMQ with a Redis Token Bucket rate limiter:

```typescript
// BullMQ Outbound Queue Definition
export const TelegramOutboundQueue = new Queue('telegram.outbound', {
  connection: redisConnection,
  limiter: {
    max: 28, // Conservatively capped below Telegram's 30/sec threshold
    duration: 1000,
  },
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: true,
  },
});
```

### 4.3 Handling Blocked Bots & Opt-Outs
- If a customer blocks the bot or deletes the chat, Telegram returns `403 Forbidden: bot was blocked by the user`.
- The worker catches this exception immediately, marks the conversation as `closed`, flags the customer lead record as `opted_out = true`, and emits an audit event.
- No further outbound messages or broadcast campaigns will ever be queued for that Telegram user.
