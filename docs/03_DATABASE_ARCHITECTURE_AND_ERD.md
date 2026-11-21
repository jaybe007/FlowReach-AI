# FlowReachAI - Database Architecture, ERD & PostgreSQL Design

**Document Reference:** CC-DB-003  
**Project Owner:** Cloud Current International Limited  
**Version:** 1.0.0 (Phase 0 Baseline)  
**Database Engine:** PostgreSQL 16 Enterprise  
**Status:** Approved for Architectural Baseline  

---

## 1. Database Architectural Principles

1. **UUIDv7 Primary Keys:** All tables utilize 128-bit time-ordered UUIDv7 identifiers (`gen_random_uuid()` or sequential timestamp-prefixed UUIDs). This eliminates B-tree index fragmentation while providing distributed, unguessable primary keys.
2. **Strict Multi-Tenant Scoping:** Every business entity (except global system plans and global platform configs) contains an indexed, non-nullable `organisation_id UUID` foreign key.
3. **Auditability by Default:** All operational tables maintain `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, and `deleted_at TIMESTAMPTZ` for soft-deletion compliance.
4. **Hybrid Relational & JSONB Storage:** Structured business data (leads, users, billing, stages) is strictly typed and normalized; semi-structured metadata (custom field values, AI tool call payloads, raw webhook dumps) is stored in PostgreSQL `JSONB` columns indexed with GIN (Generalized Inverted Index) for lightning-fast sub-document querying.
5. **Data Retention & Partitioning:** High-volume operational logging tables (`ai_requests`, `telegram_messages`, `audit_logs`, `workflow_executions`) are range-partitioned by month to ensure sub-millisecond query performance and seamless zero-downtime data archival.

---

## 2. Complete Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANISATIONS ||--o{ USERS : "employs"
    ORGANISATIONS ||--o{ SUBSCRIPTIONS : "maintains"
    ORGANISATIONS ||--o{ TELEGRAM_BOTS : "owns"
    ORGANISATIONS ||--o{ LEADS : "collects"
    ORGANISATIONS ||--o{ WORKFLOWS : "configures"
    ORGANISATIONS ||--o{ INTEGRATIONS : "connects"
    ORGANISATIONS ||--o{ AUDIT_LOGS : "generates"
    ORGANISATIONS ||--o{ BUSINESS_SEARCHES : "executes"

    PLANS ||--o{ SUBSCRIPTIONS : "defines"
    SUBSCRIPTIONS ||--o{ PAYMENTS : "bills"

    ROLES ||--o{ ROLE_PERMISSIONS : "contains"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted_to"
    USERS ||--o{ USER_ROLES : "assigned"
    ROLES ||--o{ USER_ROLES : "held_by"

    TELEGRAM_BOTS ||--o{ TELEGRAM_CONVERSATIONS : "hosts"
    TELEGRAM_CONVERSATIONS ||--o{ TELEGRAM_MESSAGES : "contains"
    TELEGRAM_CONVERSATIONS ||--o{ AI_REQUESTS : "triggers"
    TELEGRAM_CONVERSATIONS ||--o{ LEADS : "identifies"

    LEADS ||--o{ LEAD_ACTIVITIES : "tracks"
    LEADS ||--o{ CRM_NOTES : "annotates"
    LEADS ||--o{ LEAD_ASSIGNMENTS : "routes_to"
    LEADS ||--o{ FOLLOW_UPS : "schedules"
    USERS ||--o{ LEAD_ASSIGNMENTS : "receives"
    USERS ||--o{ CRM_NOTES : "writes"

    BUSINESS_SEARCHES ||--o{ LEADS : "discovers"

    INTEGRATIONS ||--o{ AIRTABLE_CONNECTIONS : "specializes"
    AIRTABLE_CONNECTIONS ||--o{ FIELD_MAPPINGS : "configures"

    WORKFLOWS ||--o{ WORKFLOW_EXECUTIONS : "runs"
    WORKFLOW_EXECUTIONS ||--o{ NOTIFICATIONS : "dispatches"

    ORGANISATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar country_code
        varchar currency
        varchar status
        jsonb settings
        timestamptz created_at
    }

    USERS {
        uuid id PK
        uuid organisation_id FK
        varchar email UK
        varchar password_hash
        varchar first_name
        varchar last_name
        varchar phone
        boolean is_active
        boolean mfa_enabled
        timestamptz last_login_at
    }

    PLANS {
        uuid id PK
        varchar code UK
        varchar name
        numeric price_usd
        numeric price_ngn
        numeric price_gbp
        jsonb limits
        jsonb feature_flags
        boolean is_active
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid organisation_id FK
        uuid plan_id FK
        varchar status
        varchar billing_cycle
        timestamptz current_period_start
        timestamptz current_period_end
        varchar external_subscription_id
    }

    TELEGRAM_BOTS {
        uuid id PK
        uuid organisation_id FK
        bigint telegram_bot_id UK
        varchar bot_username
        text encrypted_token
        varchar webhook_secret
        boolean is_active
        varchar default_mode
    }

    TELEGRAM_CONVERSATIONS {
        uuid id PK
        uuid organisation_id FK
        uuid bot_id FK
        bigint telegram_chat_id
        varchar chat_type
        varchar customer_username
        varchar human_handoff_status
        uuid assigned_agent_id FK
    }

    LEADS {
        uuid id PK
        uuid organisation_id FK
        uuid search_id FK
        uuid conversation_id FK
        varchar business_name
        varchar contact_name
        varchar email
        varchar phone_e164
        varchar website
        varchar country
        varchar stage
        integer lead_score
        jsonb custom_fields
    }

    WORKFLOWS {
        uuid id PK
        uuid organisation_id FK
        varchar name
        varchar trigger_type
        jsonb trigger_config
        jsonb steps_definition
        boolean is_active
    }

    INTEGRATIONS {
        uuid id PK
        uuid organisation_id FK
        varchar provider
        text encrypted_credentials
        varchar status
        timestamptz last_synced_at
    }
```

---

## 3. Detailed Table Specifications & Schema DDL

Below is the definitive PostgreSQL 16 schema specification with column types, constraints, foreign keys, and optimized indexing.

### 3.1 Organization & User Management

```sql
-- Extensions required
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ORGANISATIONS (Tenants)
CREATE TABLE organisations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    country_code VARCHAR(2) NOT NULL DEFAULT 'NG', -- NG, US, GB, AU, CA, etc.
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',    -- USD, NGN, GBP, AUD, CAD
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'delinquent', 'pending_verification')),
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_organisations_slug ON organisations(slug);
CREATE INDEX idx_organisations_status ON organisations(status) WHERE deleted_at IS NULL;

-- 2. USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30),
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    mfa_secret_encrypted TEXT,
    last_login_at TIMESTAMPTZ,
    last_login_ip INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_users_org_email UNIQUE (organisation_id, email)
);
CREATE INDEX idx_users_org_id ON users(organisation_id);
CREATE INDEX idx_users_email ON users(email);

-- 3. ROLES & PERMISSIONS (RBAC)
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID REFERENCES organisations(id) ON DELETE CASCADE, -- NULL for system default roles
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_roles_org_name UNIQUE (organisation_id, name)
);

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(100) NOT NULL UNIQUE, -- e.g., 'leads:read', 'leads:write', 'bots:manage'
    category VARCHAR(50) NOT NULL,     -- 'leads', 'bots', 'billing', 'workflows', 'admin'
    description TEXT NOT NULL
);

CREATE TABLE role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);
```

### 3.2 Subscriptions, Plans & Billing

```sql
-- 4. PLANS (Managed by Cloud Current Super Administrator)
CREATE TABLE plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE, -- 'starter', 'pro', 'business', 'enterprise'
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price_usd NUMERIC(10, 2) NOT NULL,
    price_ngn NUMERIC(12, 2) NOT NULL,
    price_gbp NUMERIC(10, 2) NOT NULL,
    price_aud NUMERIC(10, 2) NOT NULL,
    price_cad NUMERIC(10, 2) NOT NULL,
    limits JSONB NOT NULL DEFAULT '{
        "max_users": 3,
        "max_bots": 1,
        "monthly_ai_tokens": 500000,
        "monthly_lead_searches": 200,
        "max_workflows": 5
    }'::jsonb,
    feature_flags JSONB NOT NULL DEFAULT '{
        "airtable_sync": true,
        "google_sheets_sync": true,
        "custom_ai_tools": false,
        "white_label": false,
        "dedicated_ip": false
    }'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. SUBSCRIPTIONS
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES plans(id),
    status VARCHAR(50) NOT NULL CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'paused')),
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    current_period_start TIMESTAMPTZ NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    payment_provider VARCHAR(50) NOT NULL DEFAULT 'stripe', -- 'stripe', 'paystack', 'flutterwave', 'manual_enterprise'
    external_subscription_id VARCHAR(255),
    external_customer_id VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_subscriptions_org ON subscriptions(organisation_id);

-- 6. PAYMENTS & INVOICES
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id),
    amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('succeeded', 'pending', 'failed', 'refunded')),
    provider VARCHAR(50) NOT NULL,
    transaction_reference VARCHAR(255) NOT NULL UNIQUE,
    invoice_pdf_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_payments_org ON payments(organisation_id);
```

### 3.3 Telegram Bot & Conversation Architecture

```sql
-- 7. TELEGRAM BOTS
CREATE TABLE telegram_bots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    telegram_bot_id BIGINT NOT NULL UNIQUE,
    bot_username VARCHAR(100) NOT NULL,
    first_name VARCHAR(255),
    encrypted_token TEXT NOT NULL,           -- AES-256-GCM encrypted BotFather token
    webhook_secret VARCHAR(100) NOT NULL,   -- Passed in X-Telegram-Bot-Api-Secret-Token
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    default_mode VARCHAR(50) NOT NULL DEFAULT 'ai_autonomous' CHECK (default_mode IN ('ai_autonomous', 'hybrid', 'human_only')),
    ai_system_prompt TEXT,
    welcome_message TEXT,
    fallback_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_telegram_bots_org ON telegram_bots(organisation_id);

-- 8. TELEGRAM CONVERSATIONS
CREATE TABLE telegram_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    telegram_chat_id BIGINT NOT NULL,
    chat_type VARCHAR(50) NOT NULL DEFAULT 'private', -- 'private', 'group', 'supergroup', 'channel'
    customer_username VARCHAR(100),
    customer_first_name VARCHAR(100),
    customer_last_name VARCHAR(100),
    customer_phone VARCHAR(50),
    human_handoff_status VARCHAR(50) NOT NULL DEFAULT 'bot' CHECK (human_handoff_status IN ('bot', 'pending_agent', 'agent_active', 'closed')),
    assigned_agent_id UUID REFERENCES users(id),
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unread_messages_count INTEGER NOT NULL DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_bot_chat_id UNIQUE (bot_id, telegram_chat_id)
);
CREATE INDEX idx_tg_conv_org ON telegram_conversations(organisation_id);
CREATE INDEX idx_tg_conv_handoff ON telegram_conversations(organisation_id, human_handoff_status);

-- 9. TELEGRAM MESSAGES (Partitioned Monthly)
CREATE TABLE telegram_messages (
    id UUID DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL,
    conversation_id UUID NOT NULL,
    telegram_message_id BIGINT NOT NULL,
    sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('customer', 'bot', 'agent', 'system')),
    sender_id VARCHAR(100), -- user id if agent, telegram_id if customer
    text_content TEXT,
    media_type VARCHAR(50), -- 'photo', 'document', 'voice', 'contact', 'location'
    media_url TEXT,
    raw_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_tg_messages_conv ON telegram_messages(conversation_id, created_at DESC);
```

### 3.4 AI Intelligence & Usage Metering

```sql
-- 10. AI REQUESTS & USAGE (Partitioned Monthly)
CREATE TABLE ai_requests (
    id UUID DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL,
    conversation_id UUID,
    model_used VARCHAR(100) NOT NULL, -- 'gpt-4o', 'gpt-4o-mini', etc.
    prompt_tokens INTEGER NOT NULL,
    completion_tokens INTEGER NOT NULL,
    total_tokens INTEGER NOT NULL,
    estimated_cost_usd NUMERIC(8, 6) NOT NULL,
    tool_calls_executed JSONB DEFAULT '[]'::jsonb,
    execution_time_ms INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'success',
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_ai_requests_org_period ON ai_requests(organisation_id, created_at);

-- 11. MONTHLY USAGE LEDGER
CREATE TABLE organisation_usage_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    billing_period_start TIMESTAMPTZ NOT NULL,
    billing_period_end TIMESTAMPTZ NOT NULL,
    ai_tokens_consumed BIGINT NOT NULL DEFAULT 0,
    lead_searches_performed INTEGER NOT NULL DEFAULT 0,
    messages_sent INTEGER NOT NULL DEFAULT 0,
    workflow_runs_executed INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_org_usage_period UNIQUE (organisation_id, billing_period_start)
);
CREATE INDEX idx_usage_ledger_org ON organisation_usage_ledger(organisation_id);
```

### 3.5 Lead Discovery & CRM Core

```sql
-- 12. BUSINESS SEARCHES
CREATE TABLE business_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    query_keyword VARCHAR(255) NOT NULL,
    location_query VARCHAR(255) NOT NULL,
    country_code VARCHAR(2) NOT NULL,
    radius_meters INTEGER NOT NULL DEFAULT 5000,
    total_results_found INTEGER NOT NULL DEFAULT 0,
    leads_imported_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'processing' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
CREATE INDEX idx_business_searches_org ON business_searches(organisation_id);

-- 13. LEADS (Central Enterprise Entity)
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    search_id UUID REFERENCES business_searches(id) ON DELETE SET NULL,
    conversation_id UUID REFERENCES telegram_conversations(id) ON DELETE SET NULL,
    business_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255),
    email VARCHAR(255),
    phone_raw VARCHAR(100),
    phone_e164 VARCHAR(50),
    website VARCHAR(255),
    formatted_address TEXT,
    city VARCHAR(100),
    state_province VARCHAR(100),
    country_code VARCHAR(2) NOT NULL,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    google_place_id VARCHAR(255),
    rating NUMERIC(3, 2),
    reviews_count INTEGER,
    lead_score INTEGER NOT NULL DEFAULT 50 CHECK (lead_score BETWEEN 0 AND 100),
    stage VARCHAR(50) NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'do_not_contact')),
    source VARCHAR(50) NOT NULL DEFAULT 'discovery' CHECK (source IN ('discovery', 'telegram', 'manual', 'airtable_import', 'api')),
    custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_suppressed BOOLEAN NOT NULL DEFAULT FALSE, -- GDPR / NDPA suppression
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_leads_org_stage ON leads(organisation_id, stage) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_org_phone ON leads(organisation_id, phone_e164);
CREATE INDEX idx_leads_org_email ON leads(organisation_id, email);
CREATE INDEX idx_leads_org_place_id ON leads(organisation_id, google_place_id);
CREATE INDEX idx_leads_custom_fields_gin ON leads USING GIN (custom_fields);

-- 14. LEAD ACTIVITIES
CREATE TABLE lead_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    activity_type VARCHAR(50) NOT NULL, -- 'stage_change', 'telegram_sent', 'note_added', 'email_sent', 'call_logged'
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_lead_activities_lead ON lead_activities(lead_id, created_at DESC);

-- 15. CRM NOTES
CREATE TABLE crm_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_crm_notes_lead ON crm_notes(lead_id);

-- 16. LEAD ASSIGNMENTS
CREATE TABLE lead_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    assigned_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reassigned', 'completed'))
);
CREATE INDEX idx_lead_assignments_user ON lead_assignments(assigned_user_id, status);

-- 17. FOLLOW-UPS
CREATE TABLE follow_ups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    assigned_to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    reminder_channel VARCHAR(50) NOT NULL DEFAULT 'web' CHECK (reminder_channel IN ('web', 'telegram', 'email', 'all')),
    note TEXT,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_follow_ups_due ON follow_ups(assigned_to_user_id, scheduled_at) WHERE is_completed = FALSE;
```

### 3.6 Integrations & Airtable Engine

```sql
-- 18. INTEGRATIONS (Platform Connectors)
CREATE TABLE integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL CHECK (provider IN ('airtable', 'google_sheets', 'whatsapp', 'amazon_ses', 'custom_webhook')),
    name VARCHAR(100) NOT NULL,
    encrypted_credentials TEXT NOT NULL, -- AES-256-GCM encrypted PAT / OAuth tokens
    status VARCHAR(50) NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'disconnected', 'token_expired', 'rate_limited')),
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_org_provider UNIQUE (organisation_id, provider)
);
CREATE INDEX idx_integrations_org ON integrations(organisation_id);

-- 19. AIRTABLE CONNECTIONS
CREATE TABLE airtable_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    base_id VARCHAR(100) NOT NULL,
    base_name VARCHAR(255) NOT NULL,
    table_id VARCHAR(100) NOT NULL,
    table_name VARCHAR(255) NOT NULL,
    sync_direction VARCHAR(20) NOT NULL DEFAULT 'bi_directional' CHECK (sync_direction IN ('outbound_only', 'inbound_only', 'bi_directional')),
    conflict_resolution VARCHAR(30) NOT NULL DEFAULT 'latest_wins' CHECK (conflict_resolution IN ('flowreach_wins', 'airtable_wins', 'latest_wins')),
    webhook_id VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. FIELD MAPPINGS
CREATE TABLE field_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    airtable_connection_id UUID NOT NULL REFERENCES airtable_connections(id) ON DELETE CASCADE,
    flowreach_field VARCHAR(100) NOT NULL, -- 'business_name', 'email', 'phone_e164', 'stage', etc.
    airtable_field_id VARCHAR(100) NOT NULL,
    airtable_field_name VARCHAR(100) NOT NULL,
    airtable_field_type VARCHAR(50) NOT NULL,
    is_primary_key BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 3.7 Workflow Automation & Execution

```sql
-- 21. WORKFLOWS
CREATE TABLE workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    trigger_type VARCHAR(100) NOT NULL, -- 'lead.created', 'lead.stage_changed', 'telegram.message_received', 'inactivity.timeout'
    trigger_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
    steps_definition JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    execution_count BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_workflows_org_trigger ON workflows(organisation_id, trigger_type) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 22. WORKFLOW EXECUTIONS (Partitioned Monthly)
CREATE TABLE workflow_executions (
    id UUID DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL,
    workflow_id UUID NOT NULL,
    trigger_event_id VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'retrying')),
    input_payload JSONB NOT NULL,
    step_results JSONB NOT NULL DEFAULT '[]'::jsonb,
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_workflow_exec_org ON workflow_executions(organisation_id, workflow_id, created_at DESC);
```

### 3.8 Security, Auditing & System Config

```sql
-- 23. AUDIT LOGS (Partitioned Monthly)
CREATE TABLE audit_logs (
    id UUID DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL,
    actor_user_id UUID,
    actor_ip INET,
    user_agent TEXT,
    action VARCHAR(100) NOT NULL, -- 'user.login', 'lead.export', 'plan.update', 'key.revoke'
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(100),
    diff JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_audit_logs_org_created ON audit_logs(organisation_id, created_at DESC);

-- 24. NOTIFICATIONS
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    recipient_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'urgent')),
    action_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_user_id, is_read, created_at DESC);

-- 25. SYSTEM CONFIGURATIONS (Global Cloud Current Platform Settings)
CREATE TABLE system_configurations (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    is_secret BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES users(id)
);
```

---

## 4. PostgreSQL Row-Level Security (RLS) Strategy

In addition to NestJS application-level ORM tenant guards, FlowReachAI implements PostgreSQL Row-Level Security (RLS) as a defense-in-depth security boundary:

```sql
-- Enable RLS on core tables
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE telegram_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;

-- Create Tenant Application User Context Function
CREATE OR REPLACE FUNCTION current_app_tenant_id() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_tenant_id', true), '')::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

-- RLS Policy Example on Leads Table
CREATE POLICY tenant_isolation_leads_policy ON leads
    FOR ALL
    TO authenticated_app_user
    USING (organisation_id = current_app_tenant_id())
    WITH CHECK (organisation_id = current_app_tenant_id());
```

---

## 5. Partition Maintenance & Archival Automation

Monthly partitioned tables (`telegram_messages`, `ai_requests`, `workflow_executions`, `audit_logs`) maintain a rolling 12-month partition set created automatically via `pg_partman` or an automated PostgreSQL maintenance cron job. Partitions older than 180 days are compressed into read-only columnar formats or exported to parquet files in AWS S3 Glacier for long-term audit compliance.
