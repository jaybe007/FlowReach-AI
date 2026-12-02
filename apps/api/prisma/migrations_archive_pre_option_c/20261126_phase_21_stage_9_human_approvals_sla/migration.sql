-- FLOWREACH AI — PHASE 21, STAGE 9 MIGRATION
-- Models 306–314 & Enhancements: Human Approvals, Interactive Steps & SLA Escalation Runtime

-- 1. ALTER EXISTING APPROVAL REQUESTS (Model 286 Enhancement)
ALTER TABLE IF EXISTS "enterprise_workflow_approval_requests"
    ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'normal',
    ADD COLUMN IF NOT EXISTS "requesting_user_id" TEXT,
    ADD COLUMN IF NOT EXISTS "policy_id" TEXT,
    ADD COLUMN IF NOT EXISTS "form_id" TEXT,
    ADD COLUMN IF NOT EXISTS "chain_level" INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS "max_chain_levels" INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS "resolved_at" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "resolution_details" JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. ALTER EXISTING APPROVAL DECISIONS (Model 287 Enhancement)
ALTER TABLE IF EXISTS "enterprise_workflow_approval_decisions"
    ADD COLUMN IF NOT EXISTS "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. MODEL 306: ENTERPRISE WORKFLOW APPROVAL ASSIGNMENTS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_assignments" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "assigned_type" TEXT NOT NULL,
    "assigned_to_id" TEXT NOT NULL,
    "assigned_user_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_approval_assignments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_assignments_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_assignments_request_idx" ON "enterprise_workflow_approval_assignments"("request_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_assignments_assigned_user_idx" ON "enterprise_workflow_approval_assignments"("assigned_user_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_assignments_org_status_idx" ON "enterprise_workflow_approval_assignments"("organisation_id", "status");

-- 4. MODEL 307: ENTERPRISE WORKFLOW APPROVAL POLICIES
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "outcome_rule" TEXT NOT NULL DEFAULT 'ALL_APPROVE',
    "minimum_approval_count" INTEGER NOT NULL DEFAULT 1,
    "majority_threshold_pct" INTEGER NOT NULL DEFAULT 50,
    "allow_self_approval" BOOLEAN NOT NULL DEFAULT false,
    "allow_delegation" BOOLEAN NOT NULL DEFAULT true,
    "fallback_approver_role" TEXT,
    "fallback_approver_user_id" TEXT,
    "config" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_policies_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_policies_organisation_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_policies_org_active_idx" ON "enterprise_workflow_approval_policies"("organisation_id", "is_active");

-- 5. MODEL 308: ENTERPRISE WORKFLOW APPROVAL DELEGATIONS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_delegations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "delegator_user_id" TEXT NOT NULL,
    "delegatee_user_id" TEXT,
    "delegatee_role" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'ALL',
    "workflow_id" TEXT,
    "max_amount" DECIMAL(15, 2),
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_delegations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_delegations_organisation_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_delegations_org_delegator_active_idx" ON "enterprise_workflow_approval_delegations"("organisation_id", "delegator_user_id", "is_active");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_delegations_delegatee_user_idx" ON "enterprise_workflow_approval_delegations"("delegatee_user_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_delegations_dates_idx" ON "enterprise_workflow_approval_delegations"("start_date", "end_date");

-- 6. MODEL 309: ENTERPRISE WORKFLOW APPROVAL FORMS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_forms" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "schema" JSONB NOT NULL,
    "ui_schema" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_forms_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_forms_organisation_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_forms_org_active_idx" ON "enterprise_workflow_approval_forms"("organisation_id", "is_active");

-- 7. MODEL 310: ENTERPRISE WORKFLOW APPROVAL FORM RESPONSES
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_form_responses" (
    "id" TEXT NOT NULL,
    "form_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "submitted_by_user_id" TEXT NOT NULL,
    "response_data" JSONB NOT NULL,
    "attachments" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_form_responses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_form_responses_form_fkey" FOREIGN KEY ("form_id") REFERENCES "enterprise_workflow_approval_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_approval_form_responses_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_form_responses_request_idx" ON "enterprise_workflow_approval_form_responses"("request_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_form_responses_user_idx" ON "enterprise_workflow_approval_form_responses"("submitted_by_user_id");

-- 8. MODEL 311: ENTERPRISE WORKFLOW SLA INSTANCES
CREATE TABLE IF NOT EXISTS "enterprise_workflow_sla_instances" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "request_id" TEXT,
    "policy_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "deadline_at" TIMESTAMP(3) NOT NULL,
    "warning_at" TIMESTAMP(3),
    "target_duration_minutes" INTEGER NOT NULL,
    "business_calendar" TEXT NOT NULL DEFAULT 'DEFAULT',
    "time_zone" TEXT NOT NULL DEFAULT 'UTC',
    "paused_at" TIMESTAMP(3),
    "total_paused_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "breached_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_sla_instances_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_sla_instances_organisation_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_sla_instances_execution_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_sla_instances_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_sla_instances_policy_fkey" FOREIGN KEY ("policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_sla_instances_org_status_idx" ON "enterprise_workflow_sla_instances"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_sla_instances_deadline_idx" ON "enterprise_workflow_sla_instances"("deadline_at");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_sla_instances_request_idx" ON "enterprise_workflow_sla_instances"("request_id");

-- 9. MODEL 312: ENTERPRISE WORKFLOW ESCALATIONS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_escalations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "sla_instance_id" TEXT,
    "escalation_level" INTEGER NOT NULL DEFAULT 1,
    "escalation_action" TEXT NOT NULL,
    "triggered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "target_user_id" TEXT,
    "target_role" TEXT,
    "status" TEXT NOT NULL DEFAULT 'TRIGGERED',
    "notes" TEXT,

    CONSTRAINT "enterprise_workflow_escalations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_escalations_organisation_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_escalations_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_escalations_sla_instance_fkey" FOREIGN KEY ("sla_instance_id") REFERENCES "enterprise_workflow_sla_instances"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_escalations_request_level_idx" ON "enterprise_workflow_escalations"("request_id", "escalation_level");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_escalations_org_status_idx" ON "enterprise_workflow_escalations"("organisation_id", "status");

-- 10. MODEL 313: ENTERPRISE WORKFLOW APPROVAL TOKENS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_tokens" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "used_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_approval_tokens_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_tokens_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_approval_tokens_token_hash_key" ON "enterprise_workflow_approval_tokens"("token_hash");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_tokens_request_idx" ON "enterprise_workflow_approval_tokens"("request_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_tokens_expires_idx" ON "enterprise_workflow_approval_tokens"("expires_at");

-- 11. MODEL 314: ENTERPRISE WORKFLOW APPROVAL AUDITS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_approval_audits" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'USER',
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_audits_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_approval_audits_request_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_audits_request_idx" ON "enterprise_workflow_approval_audits"("request_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_approval_audits_org_created_idx" ON "enterprise_workflow_approval_audits"("organisation_id", "created_at");
