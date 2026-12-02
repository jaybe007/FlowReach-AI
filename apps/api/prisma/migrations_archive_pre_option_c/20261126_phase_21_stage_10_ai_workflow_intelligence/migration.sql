-- ==============================================================================
-- FLOWREACH AI — PHASE 21, STAGE 10 MIGRATION
-- Enterprise AI Workflow Intelligence, Synthesis & Natural-Language Orchestration
-- Models 315–323: Sessions, Requirements, Clarifications, Synthesis,
--                 Optimizations, Simulations, Explanations, Repairs & Usage
-- ==============================================================================

-- 315. Enterprise Workflow AI Sessions
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_sessions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "title" TEXT NOT NULL DEFAULT 'New AI Workflow Session',
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "initial_prompt" TEXT NOT NULL,
    "refined_prompt" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'openai',
    "model" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "context_metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_sessions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_sessions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_sessions_organisation_id_status_idx" ON "enterprise_workflow_ai_sessions"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_sessions_user_id_idx" ON "enterprise_workflow_ai_sessions"("user_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_sessions_workflow_id_idx" ON "enterprise_workflow_ai_sessions"("workflow_id");

-- 316. Enterprise Workflow AI Requirements
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_requirements" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "business_objective" TEXT NOT NULL,
    "trigger_definition" JSONB NOT NULL,
    "actions_definition" JSONB NOT NULL DEFAULT '[]',
    "conditions_definition" JSONB NOT NULL DEFAULT '[]',
    "delays_definition" JSONB NOT NULL DEFAULT '[]',
    "approvals_definition" JSONB NOT NULL DEFAULT '[]',
    "escalations_definition" JSONB NOT NULL DEFAULT '[]',
    "integrations_needed" JSONB NOT NULL DEFAULT '[]',
    "completion_condition" TEXT,
    "failure_condition" TEXT,
    "is_complete" BOOLEAN NOT NULL DEFAULT false,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "raw_interpretation" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_requirements_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_requirements_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_requirements_session_id_idx" ON "enterprise_workflow_ai_requirements"("session_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_requirements_organisation_id_idx" ON "enterprise_workflow_ai_requirements"("organisation_id");

-- 317. Enterprise Workflow AI Clarifications
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_clarifications" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "question_key" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "options" JSONB NOT NULL DEFAULT '[]',
    "allows_custom_input" BOOLEAN NOT NULL DEFAULT true,
    "selected_answer" TEXT,
    "is_answered" BOOLEAN NOT NULL DEFAULT false,
    "answered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_clarifications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_clarifications_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_clarifications_session_id_is_answered_idx" ON "enterprise_workflow_ai_clarifications"("session_id", "is_answered");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_clarifications_organisation_id_idx" ON "enterprise_workflow_ai_clarifications"("organisation_id");

-- 318. Enterprise Workflow AI Syntheses
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_syntheses" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "synthesis_version" INTEGER NOT NULL DEFAULT 1,
    "workflow_name" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'general',
    "category" TEXT NOT NULL DEFAULT 'general',
    "nodes" JSONB NOT NULL,
    "edges" JSONB NOT NULL,
    "viewport" JSONB NOT NULL DEFAULT '{"x":0,"y":0,"zoom":1}',
    "definition_hash" TEXT NOT NULL,
    "is_valid" BOOLEAN NOT NULL DEFAULT false,
    "validation_errors" JSONB NOT NULL DEFAULT '[]',
    "validation_warnings" JSONB NOT NULL DEFAULT '[]',
    "rationale" TEXT,
    "applied_to_draft_id" TEXT,
    "is_applied" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_syntheses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_syntheses_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_syntheses_session_id_idx" ON "enterprise_workflow_ai_syntheses"("session_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_syntheses_organisation_id_idx" ON "enterprise_workflow_ai_syntheses"("organisation_id");

-- 319. Enterprise Workflow AI Optimizations
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_optimizations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "optimization_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "affected_node_keys" JSONB NOT NULL DEFAULT '[]',
    "current_config" JSONB NOT NULL DEFAULT '{}',
    "proposed_config" JSONB NOT NULL DEFAULT '{}',
    "reason" TEXT NOT NULL,
    "expected_benefit" TEXT NOT NULL,
    "potential_risk" TEXT,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.9,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewed_by_user_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_optimizations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_optimizations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_optimizations_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_optimizations_org_wf_status_idx" ON "enterprise_workflow_ai_optimizations"("organisation_id", "workflow_id", "status");

-- 320. Enterprise Workflow AI Simulation Reports
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_simulation_reports" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "session_id" TEXT,
    "scenario_name" TEXT NOT NULL DEFAULT 'Default Scenario',
    "input_payload" JSONB NOT NULL DEFAULT '{}',
    "simulated_path" JSONB NOT NULL DEFAULT '[]',
    "estimated_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "identified_bottlenecks" JSONB NOT NULL DEFAULT '[]',
    "sla_breach_risk_pct" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "branch_evaluation_trace" JSONB NOT NULL DEFAULT '[]',
    "compensation_simulated" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_simulation_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_simulation_reports_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_simulation_reports_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_simulation_reports_org_wf_idx" ON "enterprise_workflow_ai_simulation_reports"("organisation_id", "workflow_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_simulation_reports_session_id_idx" ON "enterprise_workflow_ai_simulation_reports"("session_id");

-- 321. Enterprise Workflow AI Explanations
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_explanations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "execution_id" TEXT,
    "user_id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "explanation_type" TEXT NOT NULL DEFAULT 'general',
    "answer_text" TEXT NOT NULL,
    "referenced_node_keys" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_explanations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_explanations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_explanations_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_explanations_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_explanations_org_wf_idx" ON "enterprise_workflow_ai_explanations"("organisation_id", "workflow_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_explanations_execution_id_idx" ON "enterprise_workflow_ai_explanations"("execution_id");

-- 322. Enterprise Workflow AI Repair Proposals
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_repair_proposals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "failed_node_key" TEXT NOT NULL,
    "error_category" TEXT NOT NULL,
    "root_cause_analysis" TEXT NOT NULL,
    "suggested_correction" TEXT NOT NULL,
    "patch_config" JSONB NOT NULL,
    "requires_approval" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'PROPOSED',
    "reviewed_by_user_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "applied_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_repair_proposals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_repair_proposals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_repair_proposals_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_ai_repair_proposals_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_repair_proposals_org_exec_idx" ON "enterprise_workflow_ai_repair_proposals"("organisation_id", "execution_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_repair_proposals_wf_status_idx" ON "enterprise_workflow_ai_repair_proposals"("workflow_id", "status");

-- 323. Enterprise Workflow AI Usage Records
CREATE TABLE IF NOT EXISTS "enterprise_workflow_ai_usage_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "session_id" TEXT,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "prompt_tokens" INTEGER NOT NULL,
    "completion_tokens" INTEGER NOT NULL,
    "total_tokens" INTEGER NOT NULL,
    "estimated_cost_usd" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "status_code" INTEGER NOT NULL DEFAULT 200,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_usage_records_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_ai_usage_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_usage_records_org_feature_idx" ON "enterprise_workflow_ai_usage_records"("organisation_id", "feature");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_ai_usage_records_org_created_idx" ON "enterprise_workflow_ai_usage_records"("organisation_id", "created_at");
