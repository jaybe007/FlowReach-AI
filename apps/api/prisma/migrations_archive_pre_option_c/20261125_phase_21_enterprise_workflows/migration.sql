-- CreateTable
CREATE TABLE "enterprise_workflows" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "department" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "active_version" INTEGER NOT NULL DEFAULT 1,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "locked_by_user_id" TEXT,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "sla_policy_id" TEXT,
    "legacy_workflow_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_versions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "definition_hash" TEXT NOT NULL,
    "change_summary" TEXT,
    "canvas_viewport" JSONB NOT NULL DEFAULT '{"x":0,"y":0,"zoom":1}',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "published_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_nodes" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "position_x" DOUBLE PRECISION NOT NULL,
    "position_y" DOUBLE PRECISION NOT NULL,
    "domain_adapter" TEXT,
    "action_name" TEXT,
    "config" JSONB NOT NULL DEFAULT '{}',
    "input_schema" JSONB NOT NULL DEFAULT '{}',
    "output_schema" JSONB NOT NULL DEFAULT '{}',
    "retry_policy" JSONB NOT NULL DEFAULT '{"maxAttempts":3,"backoff":"exponential"}',
    "timeout_seconds" INTEGER NOT NULL DEFAULT 300,
    "is_compensation" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "enterprise_workflow_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_edges" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "edge_key" TEXT NOT NULL,
    "source_node_key" TEXT NOT NULL,
    "target_node_key" TEXT NOT NULL,
    "source_port" TEXT NOT NULL DEFAULT 'default',
    "target_port" TEXT NOT NULL DEFAULT 'default',
    "condition_expression" TEXT,
    "label" TEXT,

    CONSTRAINT "enterprise_workflow_edges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_triggers" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "event_name" TEXT,
    "filter_expression" TEXT,
    "webhook_token" TEXT,
    "webhook_secret" TEXT,
    "debounce_window_ms" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_triggers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_schedules" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "cron_expression" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "start_time" TIMESTAMP(3),
    "end_time" TIMESTAMP(3),
    "next_run_at" TIMESTAMP(3),
    "last_run_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_variables" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "variable_key" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "default_value" TEXT,
    "is_encrypted" BOOLEAN NOT NULL DEFAULT false,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,

    CONSTRAINT "enterprise_workflow_variables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_executions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "correlation_id" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "trigger_type" TEXT NOT NULL,
    "trigger_payload" JSONB NOT NULL DEFAULT '{}',
    "context_data" JSONB NOT NULL DEFAULT '{}',
    "current_node_keys" JSONB NOT NULL DEFAULT '[]',
    "legacy_execution_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "error_stack" TEXT,
    "failed_node_key" TEXT,
    "is_compensated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_step_executions" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "input_data" JSONB NOT NULL DEFAULT '{}',
    "output_data" JSONB,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "enterprise_workflow_step_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_execution_logs" (
    "id" TEXT NOT NULL,
    "step_execution_id" TEXT NOT NULL,
    "log_level" TEXT NOT NULL DEFAULT 'info',
    "message" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_execution_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_requests" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "approval_title" TEXT NOT NULL,
    "approval_description" TEXT,
    "required_role" TEXT NOT NULL,
    "approval_type" TEXT NOT NULL DEFAULT 'single',
    "minimum_approvals" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "proposed_changes" JSONB NOT NULL DEFAULT '{}',
    "context_snapshot" JSONB NOT NULL DEFAULT '{}',
    "legacy_approval_id" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_decisions" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "approver_user_id" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "comments" TEXT,
    "signature_hash" TEXT NOT NULL,
    "delegated_to_user_id" TEXT,
    "decided_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_templates" (
    "id" TEXT NOT NULL,
    "template_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "definition_snapshot" JSONB NOT NULL,
    "is_system_template" BOOLEAN NOT NULL DEFAULT true,
    "organisation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_connectors" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "connector_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "base_url" TEXT,
    "auth_type" TEXT NOT NULL DEFAULT 'none',
    "encrypted_credentials" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "integration_account_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_connectors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_sla_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_duration_minutes" INTEGER NOT NULL,
    "warning_threshold_pct" INTEGER NOT NULL DEFAULT 80,
    "escalation_action" TEXT NOT NULL DEFAULT 'notify_manager',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_sla_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_sla_violations" (
    "id" TEXT NOT NULL,
    "sla_policy_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "actual_duration_ms" INTEGER NOT NULL,
    "target_duration_ms" INTEGER NOT NULL,
    "breached_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action_taken" TEXT,

    CONSTRAINT "enterprise_workflow_sla_violations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_insights" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "insight_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "suggested_action" JSONB NOT NULL DEFAULT '{}',
    "is_applied" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_compensation_actions" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "compensation_handler" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'registered',
    "is_compensatable" BOOLEAN NOT NULL DEFAULT true,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "failure_reason" TEXT,
    "executed_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_compensation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_quotas" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "monthly_execution_limit" INTEGER NOT NULL DEFAULT 10000,
    "executions_this_month" INTEGER NOT NULL DEFAULT 0,
    "max_concurrent_runs" INTEGER NOT NULL DEFAULT 25,
    "ai_tokens_budget_monthly" INTEGER NOT NULL DEFAULT 1000000,
    "ai_tokens_used_monthly" INTEGER NOT NULL DEFAULT 0,
    "period_start" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "period_end" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_quotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_audit_logs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "execution_id" TEXT,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'user',
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "enterprise_workflows_organisation_id_status_idx" ON "enterprise_workflows"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflows_organisation_id_department_idx" ON "enterprise_workflows"("organisation_id", "department");

-- CreateIndex
CREATE INDEX "enterprise_workflows_created_by_id_idx" ON "enterprise_workflows"("created_by_id");

-- CreateIndex
CREATE INDEX "enterprise_workflows_legacy_workflow_id_idx" ON "enterprise_workflows"("legacy_workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_versions_organisation_id_is_published_idx" ON "enterprise_workflow_versions"("organisation_id", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_versions_workflow_id_version_key" ON "enterprise_workflow_versions"("workflow_id", "version");

-- CreateIndex
CREATE INDEX "enterprise_workflow_nodes_version_id_node_type_idx" ON "enterprise_workflow_nodes"("version_id", "node_type");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_nodes_version_id_node_key_key" ON "enterprise_workflow_nodes"("version_id", "node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_edges_version_id_source_node_key_idx" ON "enterprise_workflow_edges"("version_id", "source_node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_edges_version_id_target_node_key_idx" ON "enterprise_workflow_edges"("version_id", "target_node_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_edges_version_id_edge_key_key" ON "enterprise_workflow_edges"("version_id", "edge_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_triggers_webhook_token_key" ON "enterprise_workflow_triggers"("webhook_token");

-- CreateIndex
CREATE INDEX "enterprise_workflow_triggers_organisation_id_event_name_idx" ON "enterprise_workflow_triggers"("organisation_id", "event_name");

-- CreateIndex
CREATE INDEX "enterprise_workflow_triggers_webhook_token_idx" ON "enterprise_workflow_triggers"("webhook_token");

-- CreateIndex
CREATE INDEX "enterprise_workflow_schedules_organisation_id_is_active_nex_idx" ON "enterprise_workflow_schedules"("organisation_id", "is_active", "next_run_at");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_variables_workflow_id_variable_key_key" ON "enterprise_workflow_variables"("workflow_id", "variable_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_executions_idempotency_key_key" ON "enterprise_workflow_executions"("idempotency_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_organisation_id_status_idx" ON "enterprise_workflow_executions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_workflow_id_status_idx" ON "enterprise_workflow_executions"("workflow_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_correlation_id_idx" ON "enterprise_workflow_executions"("correlation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_started_at_idx" ON "enterprise_workflow_executions"("started_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_legacy_execution_id_idx" ON "enterprise_workflow_executions"("legacy_execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_step_executions_execution_id_node_key_idx" ON "enterprise_workflow_step_executions"("execution_id", "node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_step_executions_status_idx" ON "enterprise_workflow_step_executions"("status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_execution_logs_step_execution_id_timest_idx" ON "enterprise_workflow_execution_logs"("step_execution_id", "timestamp");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_organisation_id_statu_idx" ON "enterprise_workflow_approval_requests"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_execution_id_idx" ON "enterprise_workflow_approval_requests"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_legacy_approval_id_idx" ON "enterprise_workflow_approval_requests"("legacy_approval_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_decisions_request_id_idx" ON "enterprise_workflow_approval_decisions"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_decisions_approver_user_id_idx" ON "enterprise_workflow_approval_decisions"("approver_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_templates_template_key_key" ON "enterprise_workflow_templates"("template_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_templates_department_category_idx" ON "enterprise_workflow_templates"("department", "category");

-- CreateIndex
CREATE INDEX "enterprise_workflow_connectors_organisation_id_connector_ty_idx" ON "enterprise_workflow_connectors"("organisation_id", "connector_type");

-- CreateIndex
CREATE INDEX "enterprise_workflow_connectors_integration_account_id_idx" ON "enterprise_workflow_connectors"("integration_account_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_policies_organisation_id_idx" ON "enterprise_workflow_sla_policies"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_violations_organisation_id_breached_idx" ON "enterprise_workflow_sla_violations"("organisation_id", "breached_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_violations_execution_id_idx" ON "enterprise_workflow_sla_violations"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_insights_organisation_id_insight_typ_idx" ON "enterprise_workflow_ai_insights"("organisation_id", "insight_type");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_insights_workflow_id_idx" ON "enterprise_workflow_ai_insights"("workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_compensation_actions_execution_id_statu_idx" ON "enterprise_workflow_compensation_actions"("execution_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_quotas_organisation_id_key" ON "enterprise_workflow_quotas"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_organisation_id_timestamp_idx" ON "enterprise_workflow_audit_logs"("organisation_id", "timestamp");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_workflow_id_idx" ON "enterprise_workflow_audit_logs"("workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_execution_id_idx" ON "enterprise_workflow_audit_logs"("execution_id");

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_sla_policy_id_fkey" FOREIGN KEY ("sla_policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_legacy_workflow_id_fkey" FOREIGN KEY ("legacy_workflow_id") REFERENCES "automation_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_versions" ADD CONSTRAINT "enterprise_workflow_versions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_nodes" ADD CONSTRAINT "enterprise_workflow_nodes_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_edges" ADD CONSTRAINT "enterprise_workflow_edges_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_triggers" ADD CONSTRAINT "enterprise_workflow_triggers_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_schedules" ADD CONSTRAINT "enterprise_workflow_schedules_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_variables" ADD CONSTRAINT "enterprise_workflow_variables_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_legacy_execution_id_fkey" FOREIGN KEY ("legacy_execution_id") REFERENCES "automation_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_step_executions" ADD CONSTRAINT "enterprise_workflow_step_executions_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_execution_logs" ADD CONSTRAINT "enterprise_workflow_execution_logs_step_execution_id_fkey" FOREIGN KEY ("step_execution_id") REFERENCES "enterprise_workflow_step_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_legacy_approval_id_fkey" FOREIGN KEY ("legacy_approval_id") REFERENCES "automation_approvals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_decisions" ADD CONSTRAINT "enterprise_workflow_approval_decisions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_decisions" ADD CONSTRAINT "enterprise_workflow_approval_decisions_approver_user_id_fkey" FOREIGN KEY ("approver_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_connectors" ADD CONSTRAINT "enterprise_workflow_connectors_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_connectors" ADD CONSTRAINT "enterprise_workflow_connectors_integration_account_id_fkey" FOREIGN KEY ("integration_account_id") REFERENCES "enterprise_integration_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_policies" ADD CONSTRAINT "enterprise_workflow_sla_policies_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_violations" ADD CONSTRAINT "enterprise_workflow_sla_violations_sla_policy_id_fkey" FOREIGN KEY ("sla_policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_violations" ADD CONSTRAINT "enterprise_workflow_sla_violations_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_insights" ADD CONSTRAINT "enterprise_workflow_ai_insights_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_compensation_actions" ADD CONSTRAINT "enterprise_workflow_compensation_actions_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_quotas" ADD CONSTRAINT "enterprise_workflow_quotas_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
