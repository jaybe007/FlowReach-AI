-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE
-- Additive Database Migration (Models 389 - 391)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "maker_checker_approvals" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "organisation_id" TEXT,
    "action_type" TEXT NOT NULL,
    "target_entity_type" TEXT NOT NULL,
    "target_entity_id" TEXT NOT NULL,
    "amount_minor_units" BIGINT,
    "currency" TEXT,
    "payload_json" JSONB NOT NULL DEFAULT '{}',
    "justification" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "reviewed_at" TIMESTAMP(3),
    "executed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maker_checker_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_impersonation_sessions" (
    "id" TEXT NOT NULL,
    "session_code" TEXT NOT NULL,
    "admin_user_id" TEXT NOT NULL,
    "target_organisation_id" TEXT NOT NULL,
    "target_user_id" TEXT,
    "access_mode" TEXT NOT NULL DEFAULT 'READ_ONLY',
    "reason" TEXT NOT NULL,
    "ticket_reference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "ip_address" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "ended_at" TIMESTAMP(3),
    "ended_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_impersonation_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_admin_audit_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "actor_user_id" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GOVERNANCE',
    "action" TEXT NOT NULL,
    "target_entity_type" TEXT,
    "target_entity_id" TEXT,
    "ip_address" TEXT,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_admin_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "maker_checker_approvals_reference_code_key" ON "maker_checker_approvals"("reference_code");

-- CreateIndex
CREATE INDEX "maker_checker_approvals_action_type_status_idx" ON "maker_checker_approvals"("action_type", "status");

-- CreateIndex
CREATE INDEX "maker_checker_approvals_organisation_id_status_idx" ON "maker_checker_approvals"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "maker_checker_approvals_requested_by_user_id_status_idx" ON "maker_checker_approvals"("requested_by_user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "admin_impersonation_sessions_session_code_key" ON "admin_impersonation_sessions"("session_code");

-- CreateIndex
CREATE INDEX "admin_impersonation_sessions_target_organisation_id_status_idx" ON "admin_impersonation_sessions"("target_organisation_id", "status");

-- CreateIndex
CREATE INDEX "admin_impersonation_sessions_admin_user_id_status_idx" ON "admin_impersonation_sessions"("admin_user_id", "status");

-- CreateIndex
CREATE INDEX "admin_impersonation_sessions_expires_at_idx" ON "admin_impersonation_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "saas_admin_audit_events_category_created_at_idx" ON "saas_admin_audit_events"("category", "created_at");

-- CreateIndex
CREATE INDEX "saas_admin_audit_events_organisation_id_created_at_idx" ON "saas_admin_audit_events"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "saas_admin_audit_events_actor_user_id_created_at_idx" ON "saas_admin_audit_events"("actor_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "maker_checker_approvals" ADD CONSTRAINT "maker_checker_approvals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_impersonation_sessions" ADD CONSTRAINT "admin_impersonation_sessions_target_organisation_id_fkey" FOREIGN KEY ("target_organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_admin_audit_events" ADD CONSTRAINT "saas_admin_audit_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

