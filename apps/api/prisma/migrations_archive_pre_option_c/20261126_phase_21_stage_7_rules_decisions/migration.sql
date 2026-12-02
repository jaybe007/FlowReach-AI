-- Phase 21 Stage 7: Advanced AST Rules, Decision Tables & Business Rule Management System
-- Product: FlowReach AI
-- Owner: Cloud Current International Limited

-- CreateTable: enterprise_workflow_rules (Model 296)
CREATE TABLE IF NOT EXISTS "enterprise_workflow_rules" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "rule_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "priority" INTEGER NOT NULL DEFAULT 100,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "workflow_id" TEXT,
    "node_key" TEXT,
    "is_reusable" BOOLEAN NOT NULL DEFAULT true,
    "rule_group" TEXT,
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable: enterprise_workflow_rule_versions (Model 297)
CREATE TABLE IF NOT EXISTS "enterprise_workflow_rule_versions" (
    "id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "expression" TEXT NOT NULL,
    "ast" JSONB NOT NULL DEFAULT '{}',
    "action_config" JSONB NOT NULL DEFAULT '{}',
    "condition_type" TEXT NOT NULL DEFAULT 'EXPRESSION',
    "decision_tree" JSONB,
    "change_log" TEXT,
    "published_at" TIMESTAMP(3),
    "published_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_rule_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: enterprise_workflow_decision_tables (Model 298)
CREATE TABLE IF NOT EXISTS "enterprise_workflow_decision_tables" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "table_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "hit_policy" TEXT NOT NULL DEFAULT 'FIRST',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "workflow_id" TEXT,
    "node_key" TEXT,
    "is_reusable" BOOLEAN NOT NULL DEFAULT true,
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_decision_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable: enterprise_workflow_decision_table_versions (Model 299)
CREATE TABLE IF NOT EXISTS "enterprise_workflow_decision_table_versions" (
    "id" TEXT NOT NULL,
    "table_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "hit_policy" TEXT NOT NULL DEFAULT 'FIRST',
    "input_columns" JSONB NOT NULL DEFAULT '[]',
    "output_columns" JSONB NOT NULL DEFAULT '[]',
    "rules" JSONB NOT NULL DEFAULT '[]',
    "default_output" JSONB NOT NULL DEFAULT '{}',
    "change_log" TEXT,
    "published_at" TIMESTAMP(3),
    "published_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_decision_table_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable: enterprise_workflow_rule_test_scenarios (Model 300)
CREATE TABLE IF NOT EXISTS "enterprise_workflow_rule_test_scenarios" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "target_version" INTEGER,
    "input_context" JSONB NOT NULL DEFAULT '{}',
    "expected_outcome" JSONB NOT NULL DEFAULT '{}',
    "last_run_at" TIMESTAMP(3),
    "last_result" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_rule_test_scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndexes
CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_rules_organisation_id_rule_key_key" ON "enterprise_workflow_rules"("organisation_id", "rule_key");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_rules_organisation_id_category_idx" ON "enterprise_workflow_rules"("organisation_id", "category");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_rules_organisation_id_status_idx" ON "enterprise_workflow_rules"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_rules_workflow_id_idx" ON "enterprise_workflow_rules"("workflow_id");

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_rule_versions_rule_id_version_key" ON "enterprise_workflow_rule_versions"("rule_id", "version");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_rule_versions_rule_id_status_idx" ON "enterprise_workflow_rule_versions"("rule_id", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_decision_tables_organisation_id_table_key_key" ON "enterprise_workflow_decision_tables"("organisation_id", "table_key");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_decision_tables_organisation_id_status_idx" ON "enterprise_workflow_decision_tables"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_decision_tables_workflow_id_idx" ON "enterprise_workflow_decision_tables"("workflow_id");

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_decision_table_versions_table_id_version_key" ON "enterprise_workflow_decision_table_versions"("table_id", "version");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_decision_table_versions_table_id_status_idx" ON "enterprise_workflow_decision_table_versions"("table_id", "status");

CREATE INDEX IF NOT EXISTS "enterprise_workflow_rule_test_scenarios_organisation_id_target_type_idx" ON "enterprise_workflow_rule_test_scenarios"("organisation_id", "target_type");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_rule_test_scenarios_target_id_idx" ON "enterprise_workflow_rule_test_scenarios"("target_id");

-- Foreign Keys
ALTER TABLE "enterprise_workflow_rules" ADD CONSTRAINT "enterprise_workflow_rules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enterprise_workflow_rules" ADD CONSTRAINT "enterprise_workflow_rules_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_rule_versions" ADD CONSTRAINT "enterprise_workflow_rule_versions_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "enterprise_workflow_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_decision_tables" ADD CONSTRAINT "enterprise_workflow_decision_tables_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enterprise_workflow_decision_tables" ADD CONSTRAINT "enterprise_workflow_decision_tables_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_decision_table_versions" ADD CONSTRAINT "enterprise_workflow_decision_table_versions_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "enterprise_workflow_decision_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_rule_test_scenarios" ADD CONSTRAINT "enterprise_workflow_rule_test_scenarios_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
