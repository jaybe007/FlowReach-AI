-- FLOWREACH AI — PHASE 21, STAGE 8 MIGRATION
-- Models 301–305: Distributed Execution Orchestration & Saga Enhancements

-- 301. ENTERPRISE WORKFLOW WORKERS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_workers" (
    "id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "pid" INTEGER NOT NULL,
    "roles" JSONB NOT NULL DEFAULT '["orchestrator", "executor"]'::jsonb,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "max_concurrency" INTEGER NOT NULL DEFAULT 10,
    "active_jobs_count" INTEGER NOT NULL DEFAULT 0,
    "poll_interval_ms" INTEGER NOT NULL DEFAULT 1000,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_heartbeat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "organisation_id" TEXT,

    CONSTRAINT "enterprise_workflow_workers_pkey" PRIMARY KEY ("id")
);

-- 302. ENTERPRISE WORKFLOW EXECUTION LEASES
CREATE TABLE IF NOT EXISTS "enterprise_workflow_execution_leases" (
    "id" TEXT NOT NULL,
    "lock_key" TEXT NOT NULL,
    "execution_id" TEXT,
    "worker_id" TEXT NOT NULL,
    "fencing_token" BIGINT NOT NULL DEFAULT 1,
    "token" TEXT NOT NULL,
    "lease_duration_ms" INTEGER NOT NULL DEFAULT 30000,
    "acquired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "renew_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "enterprise_workflow_execution_leases_pkey" PRIMARY KEY ("id")
);

-- 303. ENTERPRISE WORKFLOW OUTBOX EVENTS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_outbox_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "aggregate_type" TEXT NOT NULL,
    "aggregate_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 5,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduled_for" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_outbox_events_pkey" PRIMARY KEY ("id")
);

-- 304. ENTERPRISE WORKFLOW SAGA INSTANCES
CREATE TABLE IF NOT EXISTS "enterprise_workflow_saga_instances" (
    "id" TEXT NOT NULL,
    "saga_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "compensation_strategy" TEXT NOT NULL DEFAULT 'BACKWARD_SEQUENTIAL',
    "total_steps" INTEGER NOT NULL DEFAULT 0,
    "completed_steps_count" INTEGER NOT NULL DEFAULT 0,
    "compensated_steps_count" INTEGER NOT NULL DEFAULT 0,
    "failed_steps_count" INTEGER NOT NULL DEFAULT 0,
    "failure_reason" TEXT,
    "manual_intervention_note" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "compensation_started_at" TIMESTAMP(3),
    "compensation_completed_at" TIMESTAMP(3),
    "details" JSONB NOT NULL DEFAULT '{}'::jsonb,

    CONSTRAINT "enterprise_workflow_saga_instances_pkey" PRIMARY KEY ("id")
);

-- 305. ENTERPRISE WORKFLOW DEAD LETTERS
CREATE TABLE IF NOT EXISTS "enterprise_workflow_dead_letters" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "original_queue" TEXT NOT NULL,
    "job_id" TEXT,
    "job_payload" JSONB NOT NULL,
    "error_classification" TEXT NOT NULL DEFAULT 'UNHANDLED_EXCEPTION',
    "error_message" TEXT NOT NULL,
    "error_stack" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DEAD_LETTERED',
    "replayed_at" TIMESTAMP(3),
    "replayed_by_user_id" TEXT,
    "discarded_at" TIMESTAMP(3),
    "discarded_by_user_id" TEXT,
    "discard_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_dead_letters_pkey" PRIMARY KEY ("id")
);

-- Unique and Foreign Key Constraints
CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_workers_worker_id_key" ON "enterprise_workflow_workers"("worker_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_workers_status_last_heartbeat_at_idx" ON "enterprise_workflow_workers"("status", "last_heartbeat_at");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_workers_organisation_id_idx" ON "enterprise_workflow_workers"("organisation_id");

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_execution_leases_lock_key_key" ON "enterprise_workflow_execution_leases"("lock_key");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_execution_leases_expires_at_idx" ON "enterprise_workflow_execution_leases"("expires_at");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_execution_leases_execution_id_idx" ON "enterprise_workflow_execution_leases"("execution_id");

CREATE INDEX IF NOT EXISTS "enterprise_workflow_outbox_events_organisation_id_status_idx" ON "enterprise_workflow_outbox_events"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_outbox_events_status_scheduled_for_idx" ON "enterprise_workflow_outbox_events"("status", "scheduled_for");

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_saga_instances_saga_id_key" ON "enterprise_workflow_saga_instances"("saga_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_saga_instances_organisation_id_status_idx" ON "enterprise_workflow_saga_instances"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_saga_instances_execution_id_idx" ON "enterprise_workflow_saga_instances"("execution_id");

CREATE INDEX IF NOT EXISTS "enterprise_workflow_dead_letters_organisation_id_status_idx" ON "enterprise_workflow_dead_letters"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_dead_letters_original_queue_status_idx" ON "enterprise_workflow_dead_letters"("original_queue", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_dead_letters_execution_id_idx" ON "enterprise_workflow_dead_letters"("execution_id");

-- Foreign Keys
ALTER TABLE "enterprise_workflow_workers" ADD CONSTRAINT "enterprise_workflow_workers_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_execution_leases" ADD CONSTRAINT "enterprise_workflow_execution_leases_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enterprise_workflow_execution_leases" ADD CONSTRAINT "enterprise_workflow_execution_leases_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "enterprise_workflow_workers"("worker_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_outbox_events" ADD CONSTRAINT "enterprise_workflow_outbox_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_saga_instances" ADD CONSTRAINT "enterprise_workflow_saga_instances_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enterprise_workflow_saga_instances" ADD CONSTRAINT "enterprise_workflow_saga_instances_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enterprise_workflow_dead_letters" ADD CONSTRAINT "enterprise_workflow_dead_letters_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "enterprise_workflow_dead_letters" ADD CONSTRAINT "enterprise_workflow_dead_letters_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
