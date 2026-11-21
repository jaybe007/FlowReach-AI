# FlowReachAI - Complete System Architecture & Engineering Blueprint

**Document Reference:** CC-ARCH-002  
**Project Owner:** Cloud Current International Limited  
**Version:** 1.0.0 (Phase 0 Baseline)  
**Status:** Approved for Architectural Baseline  

---

## 1. Architectural Philosophy: The Modular Monolith

FlowReachAI is engineered as an **Enterprise Modular Monolith** in **Node.js, TypeScript, and NestJS**, transitioning gracefully to microservices or specialized serverless workers when traffic scale justifies the distributed complexity.

### 1.1 Why a Modular Monolith?
1. **Strong Domain Boundaries without Distributed Chaos:** Independent modules (NestJS modules) with encapsulated services, controllers, and repositories prevent spaghetti coupling while avoiding distributed transaction failures, network latency, and premature deployment overhead.
2. **Atomic Consistency Where Needed:** Critical operations (e.g. lead assignment, billing ledger update, conversation state transaction) execute within single ACID PostgreSQL transactions.
3. **Decoupled Background Execution via BullMQ:** All compute-heavy, rate-limited, or I/O-intensive workloads (Telegram webhook ingestion, AI completions, Google Places searches, Airtable sync) are immediately offloaded to dedicated BullMQ Redis queues with worker processes that can be scaled horizontally and independently.
4. **Clean Event-Driven Architecture:** In-process domain events (via `@nestjs/event-emitter`) decouple module interactions without incurring message broker serialization costs for synchronous workflows.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Client Ecosystem"]
        TG_User["Telegram Users<br/>(Customers / Leads)"]
        Web_User["Web Workspace Users<br/>(Admins, Agents, SuperAdmin)"]
        Ext_Hook["External Webhooks<br/>(Airtable, Stripe, Paystack)"]
    end

    subgraph Edge["Edge & Security Layer (AWS)"]
        CF["CloudFront CDN / Route53 DNS"]
        WAF["AWS WAF (DDoS, Rate Limits, OWASP)"]
        ALB["Application Load Balancer (SSL Termination)"]
    end

    subgraph AppCluster["Application Tier (AWS ECS Fargate)"]
        subgraph WebApp["React Frontend SPA"]
            SPA["Vite + React + TypeScript<br/>Tailwind CSS + TanStack Query"]
        end

        subgraph CoreBackend["NestJS Core Application Server"]
            API_Gateway["API Gateway / Middleware<br/>(Auth, Tenant Resolver, Rate Limiter)"]
            
            subgraph Modules["Encapsulated Domain Modules"]
                M1["Telegram Bot Module"]
                M2["AI Intelligence Engine"]
                M3["Lead Discovery Module"]
                M4["CRM & Pipelines"]
                M5["Airtable Sync Module"]
                M6["Workflow Engine"]
                M7["Org & RBAC Module"]
                M8["Billing & Subscription"]
                M9["Analytics Engine"]
                M10["Integration Hub"]
                M11["Security & Audit"]
                M12["SuperAdmin Control"]
            end
        end

        subgraph Workers["BullMQ Worker Pool (Horizontal Scale)"]
            W_TG["Telegram Queue Worker"]
            W_AI["AI Inference Worker"]
            W_Lead["Lead Discovery Worker"]
            W_Air["Airtable Sync Worker"]
            W_Flow["Workflow Queue Worker"]
        end
    end

    subgraph DataStorage["Data & State Persistence Tier"]
        PG[(PostgreSQL 16 Multi-AZ<br/>RLS + JSONB + Timescale)]
        Redis[(Redis 7.2 Cluster<br/>Session Cache, Locks, BullMQ)]
        S3[(AWS S3 Secure Buckets<br/>Exports, Media, Backups)]
        KMS[(AWS KMS<br/>Envelope Encryption Keys)]
    end

    subgraph ExtIntegrations["External APIs & Services"]
        TG_API["Telegram Bot API"]
        OAI["OpenAI API (GPT-4o)"]
        GMP["Google Maps / Places API"]
        AT_API["Airtable REST API"]
        Stripe_API["Stripe Billing API"]
        PS_API["Paystack / Flutterwave"]
        Email_API["Amazon SES / SendGrid"]
    end

    %% Client routing
    TG_User -->|HTTPS Webhook| ALB
    Web_User -->|HTTPS UI Traffic| CF --> SPA
    Web_User -->|REST API / SSE| ALB
    Ext_Hook -->|Webhook Payloads| ALB

    %% Edge to Backend
    ALB --> WAF --> API_Gateway
    API_Gateway --> Modules

    %% Module to Workers
    M1 -.->|Dispatch Job| W_TG
    M2 -.->|Dispatch Job| W_AI
    M3 -.->|Dispatch Job| W_Lead
    M5 -.->|Dispatch Job| W_Air
    M6 -.->|Dispatch Job| W_Flow

    %% Backend to Data
    Modules --> PG
    Modules --> Redis
    Modules --> KMS
    Workers --> PG
    Workers --> Redis
    Workers --> S3

    %% Workers to External Services
    W_TG <-->|Bot API| TG_API
    W_AI <-->|LLM Inference| OAI
    W_Lead <-->|Places / Geocoding| GMP
    W_Air <-->|Table Sync| AT_API
    M8 <-->|Checkout / Invoices| Stripe_API
    M8 <-->|African Payments| PS_API
    W_Flow <-->|Transac. Emails| Email_API
```

---

## 3. Request Lifecycle & Webhook Processing Pipeline

A critical architectural pattern in FlowReachAI is the **Asynchronous Ingestion Pipeline**. Synchronous webhook execution is strictly prohibited to prevent timeouts, webhook drops, and server choking during spikes.

### 3.1 Telegram Webhook Ingestion Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    participant TG as Telegram Bot API
    participant ALB as AWS Application Load Balancer
    participant GW as NestJS Webhook Controller
    participant Auth as Webhook Secret Guard
    participant RedisQueue as BullMQ (Queue: telegram-updates)
    participant Worker as Telegram Worker Process
    participant AI as AI Engine (OpenAI)
    participant CRM as CRM / Lead Repository
    participant DB as PostgreSQL Database

    TG->>ALB: POST /api/v1/webhooks/telegram/:botId
    Note over TG,ALB: Header: X-Telegram-Bot-Api-Secret-Token
    ALB->>GW: Forward Request
    GW->>Auth: Validate Secret Token against Cache (Redis)
    alt Secret Token Invalid
        Auth-->>GW: Unauthorized
        GW-->>TG: 401 Unauthorized (Drop packet)
    else Secret Token Valid
        Auth-->>GW: OK
        GW->>RedisQueue: Enqueue Job (Payload, BotId, OrgId, Timestamp)
        GW-->>TG: 200 OK (Fast ACK within 80ms)
    end

    Note over RedisQueue,Worker: Asynchronous BullMQ Processing
    RedisQueue->>Worker: Dequeue Job
    Worker->>DB: Load Bot State & Conversation Session
    Worker->>Worker: Check Human-Handoff Lock
    alt Conversation is in Human Mode
        Worker->>DB: Record Message as Unread in CRM Inbox
        Worker->>DB: Emit WebSocket Event to Dashboard UI
    else Conversation is in AI Autonomous Mode
        Worker->>AI: Build Context & Request Tool/Reply Execution
        AI-->>Worker: Function Call or Text Response
        Worker->>DB: Persist Lead Update / CRM Activity
        Worker->>TG: sendMessage (Response to Customer)
    end
```

---

## 4. Frontend Client Architecture (React & TypeScript)

The frontend is a modern, single-page enterprise web application architected for speed, responsiveness, and clean component isolation.

### 4.1 Tech Stack Specification
- **Framework:** React 18 / 19 with TypeScript in strict mode.
- **Build Tool:** Vite with roll-up code splitting and SWC compilation.
- **State Management:**
  - *Server State:* `@tanstack/react-query` (v5) with automated caching, stale-while-revalidate, optimistic updates, and background refetching.
  - *Client/UI State:* `zustand` for lightweight modal states, sidebar toggles, and notification toast stores.
- **Styling & Design System:** Tailwind CSS with custom enterprise design tokens (`@shadcn/ui` style primitives built on Radix UI headless components).
- **Icons & Visuals:** Lucide React icons, Tremor / Recharts for data analytics visualizations.
- **Tables & Grids:** `@tanstack/react-table` for high-performance sortable, filterable lead grids supporting virtualized scrolling for 100,000+ rows.
- **Real-Time Layer:** Server-Sent Events (SSE) and native WebSockets for real-time lead updates, incoming chat notifications, and workflow execution feeds.

### 4.2 Frontend Module & Component Structure
```
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/             # Button, Input, Modal, Badge, Dropdown
│   │   ├── layout/             # Sidebar, TopNav, TenantSwitcher, CommandMenu
│   │   ├── data-display/       # DataTable, VirtualList, KPIStatsCard
│   │   └── feedback/           # Toast, SkeletonLoader, ConfirmDialog
│   ├── features/               # Domain-driven feature slicing
│   │   ├── auth/               # Login, Register, ForgotPassword, MFA
│   │   ├── bots/               # Bot Wizard, Token Validator, Bot Settings
│   │   ├── conversations/      # Live Chat Inbox, Transcript Viewer, Handoff
│   │   ├── discovery/          # Google Maps Search, Filter Drawer, Lead Scraper
│   │   ├── leads/              # Kanban Board, Lead Profile, Custom Fields
│   │   ├── airtable/           # Connection Wizard, Field Mapping Canvas
│   │   ├── workflows/          # Flow Builder, Trigger/Action nodes, Logs
│   │   ├── billing/            # Pricing Table, Invoices, Usage Meters
│   │   ├── analytics/          # Conversion Funnels, ROI Charts, Activity Heatmap
│   │   └── superadmin/         # Org Provisioning, Plan Editor, System Telemetry
│   ├── hooks/                  # useAuth, useTenant, usePermissions, useDebounce
│   ├── lib/                    # Axios/Fetch client, Token Storage, Utils
│   ├── routes/                 # ProtectedRoutes, AppRouter
│   └── stores/                 # AuthStore, TenantStore, UIStore
```

---

## 5. Backend NestJS Modular Structure

The backend encapsulates all enterprise modules within strict NestJS module boundaries:

```
backend/
├── src/
│   ├── app.module.ts                   # Root application module orchestrator
│   ├── main.ts                         # Bootstrap entry point (Pipes, Filters, Swagger)
│   ├── common/                         # Shared kernel across modules
│   │   ├── decorators/                 # @CurrentUser(), @CurrentTenant(), @Permissions()
│   │   ├── guards/                     # JwtAuthGuard, TenantGuard, RbacGuard, WebhookGuard
│   │   ├── interceptors/               # AuditLoggingInterceptor, TransformInterceptor
│   │   ├── filters/                    # GlobalExceptionFilter, HttpExceptionFilter
│   │   └── utils/                      # Encryption, Hash, Slug, String sanitization
│   ├── config/                         # Typed environment configuration (Nest ConfigService)
│   ├── database/                       # TypeORM / Prisma / Kysely config, Migrations, Seeds
│   ├── queue/                          # BullMQ configuration, Queue Factory, Dead Letter Queues
│   └── modules/
│       ├── auth/                       # Authentication, JWT, Refresh Tokens, MFA
│       ├── organisations/              # Tenants, Settings, Subscriptions, Members
│       ├── users/                      # Profiles, Passwords, RBAC Roles & Permissions
│       ├── telegram/                   # Bots, Webhooks, Message Dispatcher, Session State
│       ├── ai-engine/                  # LLM Service, Tool Execution Registry, Prompt Engine
│       ├── lead-discovery/             # Google Maps/Places API, Scraper, Deduplication
│       ├── crm/                        # Leads, Pipelines, Stages, Notes, Activities, Tasks
│       ├── airtable/                   # Airtable Client, Schema Introspection, Sync Engine
│       ├── workflows/                  # Trigger-Condition-Action Engine, Runner, Execution Log
│       ├── billing/                    # Stripe, Paystack, Plan Matrix, Usage Quotas
│       ├── analytics/                  # KPI Aggregators, Funnel Metrics, Report Generator
│       ├── integrations/               # Marketplace Hub, Google Sheets, SES, Webhooks
│       ├── security/                   # KMS Key Management, Audit Log Repository, DSAR Purge
│       └── super-admin/                # Platform Monitoring, Global Config, Plan Provisioner
```

---

## 6. Background Queue & Worker Topology (BullMQ + Redis)

To guarantee that no customer inquiry is dropped and external rate limits (Telegram 30/s, Airtable 5/s, Google Places quotas) are never violated, background workers are partitioned into 6 distinct BullMQ queues:

| Queue Name | Concurrency | Rate Limit | Purpose & Retry Policy |
|---|---|---|---|
| `telegram.inbound` | 50 workers | None (Fast) | Ingestion of raw updates, state resolution, routing. 3 retries, exponential backoff. |
| `telegram.outbound`| 10 workers | 30/sec max | Sending Telegram messages, notifications, broadcasts. Strict rate-limiting per chat (1/sec). |
| `ai.inference`     | 20 workers | Dynamic | OpenAI API execution, context building, function calling. 4 retries with jitter. |
| `lead.discovery`   | 5 workers  | 10/sec max | Google Places queries, business detail enrichment, scoring. 3 retries. |
| `airtable.sync`    | 2 workers  | 5/sec max  | Strict per-base throttling for Airtable API. Automatic queue pause on 429 backoff. |
| `workflow.exec`    | 25 workers | None       | Step-by-step trigger/action evaluation and third-party webhook dispatches. |

---

## 7. Data Storage & Multi-Tier Caching Strategy

```mermaid
flowchart LR
    subgraph Reads["Read Request Path"]
        Req[Client Request] --> L1{L1: In-Memory / Process Cache}
        L1 -- Hit --> Res1[Return Response]
        L1 -- Miss --> L2{L2: Redis Distributed Cache}
        L2 -- Hit --> Res2[Populate L1 & Return]
        L2 -- Miss --> L3[(L3: PostgreSQL Primary / Read Replica)]
        L3 --> Res3[Populate L2 & Return]
    end
```

- **L1 (Node.js Process Cache):** Extremely short-lived (5-15 seconds) cache for hot configuration items, tenant status, and bot verification tokens.
- **L2 (Redis 7.2 Cluster):**
  - Webhook secret token verification (`TTL: 1 hour`).
  - Active conversation session buffers (`TTL: 24 hours`).
  - Tenant feature flags & subscription quotas (`TTL: 15 minutes`).
  - Idempotency keys for payment webhooks & Stripe events (`TTL: 72 hours`).
- **L3 (PostgreSQL 16):** Permanent ACID record of truth with connection pooling managed via PgBouncer.

---

## 8. Scalability & High Availability Matrix

- **Stateless API Tier:** Application instances do not store local session files or local state. Containers scale horizontally behind the AWS Application Load Balancer based on CPU (>70%) and Queue Depth metrics.
- **Database Scalability:**
  - Primary Read-Write node with Amazon Aurora PostgreSQL Multi-AZ automatic failover (< 30 seconds).
  - Dedicated Read Replica for read-heavy CRM table queries, analytics generation, and bulk exports.
- **Fault Isolation:** If the Airtable or OpenAI API experiences outages or degradations, BullMQ circuit breakers pause the respective worker queues and queue jobs safely in Redis without impacting Telegram webhook reception or web dashboard responsiveness.
