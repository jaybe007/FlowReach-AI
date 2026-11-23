# FLOWREACH AI – PHASE 4: IMPLEMENTATION PLAN
## TELEGRAM BOT INTEGRATION AND INTELLIGENT BUSINESS ASSISTANT

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 4 – Telegram Integration  
**Status:** Approved for Implementation  
**Document Reference:** `CC-PLAN-P4-001`  
**Date:** November 23, 2026  
**Environment:** Google Antigravity Monorepo  

---

## 1. EXECUTIVE VISION & ARCHITECTURAL MANDATES

Phase 4 bridges the FlowReach AI Enterprise Application Foundation (Phase 1), Business Discovery Engine (Phase 2), and Enterprise CRM (Phase 3) directly into Telegram's global ecosystem of 900M+ active users.

The objective is to allow authorized business owners, sales leaders, and account representatives to discover prospective companies, review AI-scored leads, progress sales pipelines, execute follow-ups, and receive live business notifications natively through Telegram.

### Core Architectural Principles:
1. **Single Source of Truth:** Telegram does NOT maintain a separate database of CRM leads, pipelines, or discovery records. Telegram operates as an intelligent conversational interface communicating directly with the existing FlowReach AI backend modules (`DiscoveryModule`, `CrmModule`, `OrganisationsModule`, `UsersModule`).
2. **Zero-Trust Multi-Tenant Partitioning:** Every Telegram update resolves to a stable numeric Telegram ID (`telegramUserId`), a verified linked FlowReach AI user (`userId`), and an active tenant organization context (`organisationId`). Tenant data never bleeds across sessions.
3. **Official Telegram Bot API Standards:** Uses official HTTPS webhooks with cryptographically verified secret tokens (`X-Telegram-Bot-Api-Secret-Token`), avoiding fragile long-polling in production.
4. **Resilient AI Reasoning:** Natural language requests are routed through OpenAI tool-calling pipelines against verified backend services, backed by deterministic rule templates to guarantee zero platform crashing if third-party AI APIs degrade.
5. **No Hallucinated Data:** The AI assistant strictly presents verified data from FlowReach AI's database. Sensitive actions (e.g. creating leads, modifying stages, running discovery searches) require explicit inline button confirmation.

---

## 2. HIGH-LEVEL SYSTEM ARCHITECTURE & DATA FLOW

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            TELEGRAM CLIENT / USER                            │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ HTTPS Webhook Update
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    TELEGRAM WEBHOOK GATEWAY (APPS/API)                       │
│  - Endpoint: POST /api/v1/telegram/webhook/:botId                            │
│  - Secret Token Validation: X-Telegram-Bot-Api-Secret-Token                  │
│  - Immediate HTTP 200 OK (<40ms)                                             │
│  - Duplicate Update Deduplication (telegram_update_logs)                     │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Enqueue Inbound Job
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      BULLMQ: 'telegram-inbound-queue'                        │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Job Processing
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   TELEGRAM UPDATE ENGINE (APPS/API & WORKER)                 │
│  1. Identity Resolver: Resolve Telegram numeric ID to FlowReach User        │
│  2. Tenant Context Resolver: Resolve active Organisation & RBAC roles        │
│  3. Router: Command (/cmd), Callback Query (Inline), or Natural Language     │
└──────────────┬───────────────────────┬───────────────────────┬───────────────┘
               │                       │                       │
      Command Routing         Callback Routing          AI Tool Calling
               ▼                       ▼                       ▼
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│  Telegram Commands   │ │  Interactive Router  │ │  OpenAI Assistant    │
│  /start, /dashboard  │ │  Pagination, Select  │ │  Tool Calling Engine │
│  /leads, /discover   │ │  Confirm / Cancel    │ │  Natural Language    │
│  /tasks, /switchorg  │ │  Switch Organisation │ │  Deterministic Fallbk│
└──────────────┬───────┘ └──────────┬───────────┘ └──────────┬───────────┘
               │                    │                        │
               └────────────────────┼────────────────────────┘
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       FLOWREACH AI CORE BACKEND SERVICES                     │
│  - DiscoveryService: Search international companies, categories, locations   │
│  - LeadsService: CRUD, stage moves, assignments, duplicate merges            │
│  - PipelinesService: Kanban stages, win probabilities, stage durations       │
│  - TasksService: Scheduled follow-ups, overdue alerts, completion toggles    │
│  - CrmAnalyticsService: Real-time revenue pipelines and rep leaderboards     │
│  - PrismaService: PostgreSQL 16 Multi-Tenant RLS Database                    │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                    │ Outbound Payload
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      BULLMQ: 'telegram-outbound-queue'                       │
│  - Rate Limiter: Max 30 msgs/sec global, max 1 msg/sec per user              │
│  - Retry Policy: Exponential backoff (2s, 4s, 8s, 16s)                       │
│  - Error Interceptor: Catches 403 (bot blocked) -> updates opt-out status    │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                    │ HTTPS POST (Telegram API)
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                            TELEGRAM CLIENT / USER                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. DATABASE DESIGN EXTENSIONS (PHASE 4 POSTGRESQL SCHEMA)

To power Phase 4 without duplicating CRM data, the schema in `apps/api/prisma/schema.prisma` will be extended with 8 dedicated, normalized models:

### 3.1 New Models:
1. **`TelegramBot`:** BotFather configuration per platform or tenant organization.
   - Fields: `id`, `organisationId`, `botName`, `botUsername`, `encryptedToken`, `tokenIv`, `webhookUrl`, `webhookSecret`, `status` (`active`, `disabled`, `error`), `lastUpdateAt`, `lastError`, `createdAt`, `updatedAt`.
2. **`TelegramUserLink`:** Binds a stable numeric Telegram ID to a FlowReach AI `User`.
   - Fields: `id`, `telegramUserId` (BigInt/String), `telegramUsername`, `telegramFirstName`, `telegramLastName`, `userId`, `isVerified`, `linkedAt`, `lastInteractionAt`, `createdAt`, `updatedAt`.
3. **`TelegramLinkingToken`:** Short-lived cryptographically secure authentication tokens.
   - Fields: `id`, `token` (UUID/random hex), `userId`, `telegramUserId` (optional), `expiresAt` (5 mins), `isConsumed`, `consumedAt`, `createdAt`.
4. **`TelegramOrganisationContext`:** Tracks which tenant organization the Telegram user is currently operating.
   - Fields: `id`, `telegramUserId`, `userId`, `activeOrganisationId`, `lastSwitchedAt`, `createdAt`, `updatedAt`.
5. **`TelegramConversationState`:** Ephemeral multi-step conversational flow buffers.
   - Fields: `id`, `telegramUserId`, `organisationId`, `flowType` (`search_query`, `lead_creation`, `task_creation`, `switch_org`), `currentStep`, `statePayload` (JSON), `expiresAt`, `createdAt`, `updatedAt`.
6. **`TelegramUpdateLog`:** Webhook deduplication log guaranteeing idempotency.
   - Fields: `id`, `updateId` (BigInt), `botId`, `updateType`, `payload` (JSON), `status` (`processed`, `failed`, `ignored`), `errorMessage`, `processedAt`.
7. **`TelegramMessageLog`:** Inbound and outbound message audit log.
   - Fields: `id`, `botId`, `telegramUserId`, `direction` (`inbound`, `outbound`), `chatId`, `messageText`, `command`, `toolCalls` (JSON), `statusCode`, `createdAt`.
8. **`TelegramNotificationPreference`:** User notification delivery controls.
   - Fields: `id`, `userId`, `telegramUserId`, `organisationId`, `leadAssignments`, `taskReminders`, `pipelineChanges`, `discoveryCompletions`, `quietHoursEnabled`, `quietHoursStart`, `quietHoursEnd`, `createdAt`, `updatedAt`.

---

## 4. TELEGRAM ACCOUNT LINKING & AUTHENTICATION PIPELINE

To prevent unauthorized access to private organization CRM data:

```mermaid
sequenceDiagram
    autonumber
    actor TG as Telegram User
    participant Bot as FlowReach Telegram Bot
    participant API as NestJS Telegram Module
    participant Web as FlowReach Web Dashboard
    actor User as Authenticated FlowReach User

    TG->>Bot: /start
    Bot->>API: Resolve telegramUserId
    API-->>Bot: User not linked
    Bot-->>TG: "Welcome to FlowReach AI! Please link your account." + [Link Account Button]
    
    TG->>Web: Clicks Link (opens /settings/profile?tg_action=link)
    User->>Web: Confirms Telegram Account Link in Dashboard
    Web->>API: POST /api/v1/telegram/auth/generate-token
    API-->>Web: Returns token (valid 5 minutes)
    Web-->>User: Displays one-click Telegram deep link: tg://resolve?domain=FlowReachAIBot&start=auth_<TOKEN>
    
    User->>Bot: Clicks deep link -> /start auth_<TOKEN>
    Bot->>API: POST /api/v1/telegram/auth/confirm-link { token, telegramUserId, firstName, username }
    API->>API: Verify token, match User, create TelegramUserLink
    API->>API: Set default active organisation context
    API-->>Bot: Linking Confirmed { user: "Amara Okeke", org: "Cloud Current Ltd" }
    Bot-->>TG: "Account successfully linked to Amara Okeke (Cloud Current Ltd). Use /dashboard or /help to begin."
```

### Security Safeguards:
- Cryptographic high-entropy tokens (SHA-256).
- 5-minute strict expiration window.
- Single-use consumption (preventing replay attacks).
- Re-linking, unlinking (`/unlink`), and dashboard revocation.

---

## 5. ORGANISATION SWITCHING & MULTI-TENANT CONTEXT

- Users belonging to multiple FlowReach AI organizations can view and switch their active operating organization at any time via `/switchorg` or `/organisation`.
- The bot displays an interactive **Inline Keyboard** listing the user's verified organizations.
- Clicking an organization button:
  1. Validates the user's active membership in `OrganisationMember`.
  2. Updates `TelegramOrganisationContext`.
  3. Emits an audit log entry.
  4. Confirms the switch: *"Active context switched to Acme Global Ltd. All commands and searches now apply to this organization."*
- All subsequent command and AI queries are scoped strictly to the updated `organisationId`.

---

## 6. TELEGRAM COMMAND SYSTEM SPECIFICATION

| Command | Permission Required | Description & Operational Behavior |
|---|---|---|
| **/start** | Public / Linked | Introduces bot, displays linking wizard if unlinked, or displays active dashboard if linked. |
| **/help** | Public / Linked | Contextual help menu listing all available commands based on user permissions. |
| **/dashboard** | `LEADS_READ` | Live summary: total active leads, pipeline deal value, overdue tasks, recent discovery searches. |
| **/discover** | `DISCOVERY_EXECUTE` | Interactive conversational wizard to initiate international business searches. |
| **/leads** | `LEADS_READ` | Displays recent 5 leads with AI scores, deal value, stage badges, and pagination buttons. |
| **/lead `<id>`** | `LEADS_READ` | Retrieves 360-degree lead dossier: contact details, deal stage, AI qualification score, and next steps. |
| **/search `<term>`** | `LEADS_READ` | Searches CRM leads by company name, contact person, email, or telephone. |
| **/pipeline** | `LEADS_READ` | Renders visual stage breakdown, win probabilities, and total stage valuations. |
| **/tasks** | `TASKS_MANAGE` | Lists assigned pending and in-progress tasks with one-click completion buttons. |
| **/followups** | `TASKS_MANAGE` | Lists upcoming scheduled follow-ups and overdue alerts. |
| **/notifications**| `LEADS_READ` | Displays recent unread business alerts and assignments. |
| **/organisation** | Public (Linked) | Displays active organization name, user role, and connected bot status. |
| **/switchorg** | Public (Linked) | Renders inline keyboard allowing user to switch operating organization. |
| **/profile** | Public (Linked) | Displays linked FlowReach AI user details and verification timestamp. |
| **/settings** | Public (Linked) | Allows user to toggle notification preferences and quiet hours. |
| **/unlink** | Public (Linked) | Revokes link between Telegram account and FlowReach AI user with confirmation. |

---

## 7. NATURAL-LANGUAGE AI BUSINESS ASSISTANT (TOOL CALLING)

The bot integrates OpenAI GPT-4o-mini with strongly typed function-calling tools that execute real backend operations:

### Registered Tools:
1. **`search_crm_leads`:** Finds leads by industry, location, stage, score, or keyword.
2. **`get_pipeline_summary`:** Fetches live revenue, won/lost opportunities, and stage distribution.
3. **`get_assigned_tasks`:** Retrieves pending and overdue tasks for the current user.
4. **`initiate_business_discovery`:** Prepares and validates a business discovery search with confirmation.
5. **`summarize_lead_opportunity`:** Generates an executive briefing for a specific lead.
6. **`draft_sales_outreach`:** Generates personalized sales copy across 5 communication tones.
7. **`add_lead_note`:** Appends interaction note to lead timeline with confirmation.
8. **`complete_task`:** Marks an assigned sales task as completed with confirmation.

### Heuristic Fallback & Safety:
- If OpenAI API key is unavailable or fails, regex and keyword intent matchers execute core operations directly.
- The platform never crashes on AI failures.

---

## 8. INTERACTIVE UX & NOTIFICATION ENGINE

- **Inline Keyboards:** Used for pagination (`[<< Prev] [Page 1/4] [Next >>]`), stage moves, confirmation dialogs, and organization switching.
- **MarkdownV2 / HTML Escaping:** All dynamic business names, addresses, and user inputs are strictly escaped to prevent Telegram parsing errors.
- **Proactive Alerts:** Delivers notifications for:
  - New lead assignments
  - High-priority lead discoveries
  - Overdue tasks
  - Completed discovery search jobs
- **Quiet Hours:** Respects user-defined quiet hour intervals.

---

## 9. BACKGROUND QUEUES & RATE LIMITING

- **Inbound Webhook Queue (`telegram.inbound`):** Instant acknowledgment of Telegram webhooks (<40ms), isolating long-running AI or discovery executions from Telegram webhook timeouts.
- **Outbound Queue (`telegram.outbound`):** BullMQ token bucket rate limiter capped at 28 msgs/sec globally and 1 msg/sec per user.
- **Error Handling:** 403 Forbidden (bot blocked) triggers automatic user notification opt-out and flags conversation as closed.

---

## 10. FRONTEND TELEGRAM DASHBOARD & ANALYTICS (`apps/web`)

1. **Telegram Settings Page (`/settings/telegram`):**
   - Account linking status card (Link/Unlink).
   - Bot status indicator (Active, Webhook Healthy).
   - Notification preferences (Toggles for Leads, Tasks, Discovery, Quiet Hours).
2. **Telegram Admin Management (`/admin/telegram`):**
   - Webhook configuration & registration manager.
   - Message volume, update throughput, and error metrics.
   - Active linked user audit roster.

---

## 11. QUALITY GATES & VERIFICATION PLAN

1. **Unit & Integration Tests (`apps/api`):**
   - Webhook signature validation.
   - Account linking & token expiry tests.
   - Multi-tenant isolation & organization switching tests.
   - Command router tests.
   - Natural language tool calling tests.
   - Outbound message rate limiting & error handling tests.
2. **Monorepo Build Verification:** Clean TypeScript compilation across `@flowreach/shared`, `@flowreach/api`, `@flowreach/web`, and `@flowreach/worker`.

---

## 12. ESTIMATED SPRINT BREAKDOWN

- **Sprint 4.1:** Database schema extension, Prisma generation, shared contracts & encryption service.
- **Sprint 4.2:** Telegram module core, Webhook controller, BotFather client & BullMQ queues.
- **Sprint 4.3:** Account linking, organization switching & command router.
- **Sprint 4.4:** Natural language AI assistant, tool calling engine & Discovery/CRM integration.
- **Sprint 4.5:** Interactive inline UX, notification engine & background worker processor.
- **Sprint 4.6:** Frontend Telegram dashboard, analytics & account linking UI.
- **Sprint 4.7:** Automated test suite, monorepo build, documentation & audit reports.
