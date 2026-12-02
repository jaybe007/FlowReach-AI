-- ============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 4: ENTERPRISE SUBSCRIPTION LIFECYCLE
-- & PROVISIONING ENGINE
-- Migration: Models 345, 346, 347, 348, 349, 350 & SaasSubscription Extension
-- ============================================================================

-- 1. EXTEND SAAS_SUBSCRIPTIONS (Model 112)
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "plan_version_number" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "price_id" TEXT;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "suspension_reason" TEXT;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "suspended_at" TIMESTAMP(3);
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "reactivated_at" TIMESTAMP(3);
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "auto_renew" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "renewed_at" TIMESTAMP(3);
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "renewal_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "termination_reason" TEXT;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "terminated_at" TIMESTAMP(3);
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "is_grandfathered" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "provisioning_status" TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE "saas_subscriptions" ADD COLUMN IF NOT EXISTS "provisioned_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "saas_subscriptions_status_auto_renew_idx" ON "saas_subscriptions"("status", "auto_renew");

-- 345. SUBSCRIPTION CHANGE REQUESTS
CREATE TABLE IF NOT EXISTS "subscription_change_requests" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_type" TEXT NOT NULL,
    "current_plan_id" TEXT NOT NULL,
    "target_plan_id" TEXT NOT NULL,
    "target_plan_version" INTEGER NOT NULL DEFAULT 1,
    "current_price_id" TEXT,
    "target_price_id" TEXT,
    "target_billing_interval" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "effective_date" TIMESTAMP(3) NOT NULL,
    "is_immediate" BOOLEAN NOT NULL DEFAULT false,
    "prorated_amount" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "unused_credit" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "impact_assessment" JSONB NOT NULL DEFAULT '{}',
    "requested_by_user_id" TEXT,
    "applied_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_change_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "subscription_change_requests_subscription_id_status_idx" ON "subscription_change_requests"("subscription_id", "status");
CREATE INDEX IF NOT EXISTS "subscription_change_requests_organisation_id_status_idx" ON "subscription_change_requests"("organisation_id", "status");

-- 346. SUBSCRIPTION PROVISIONING RECORDS
CREATE TABLE IF NOT EXISTS "subscription_provisioning_records" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "applied_plan_id" TEXT NOT NULL,
    "applied_version" INTEGER NOT NULL,
    "applied_quotas" JSONB NOT NULL DEFAULT '{}',
    "applied_features" JSONB NOT NULL DEFAULT '[]',
    "applied_addon_effects" JSONB NOT NULL DEFAULT '{}',
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_provisioning_records_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "subscription_provisioning_records_idempotency_key_key" ON "subscription_provisioning_records"("idempotency_key");
CREATE INDEX IF NOT EXISTS "subscription_provisioning_records_subscription_id_status_idx" ON "subscription_provisioning_records"("subscription_id", "status");
CREATE INDEX IF NOT EXISTS "subscription_provisioning_records_organisation_id_status_idx" ON "subscription_provisioning_records"("organisation_id", "status");

-- 347. SUBSCRIPTION ADDON ASSIGNMENTS
CREATE TABLE IF NOT EXISTS "subscription_addon_assignments" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_to" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_addon_assignments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "subscription_addon_assignments_subscription_id_status_idx" ON "subscription_addon_assignments"("subscription_id", "status");
CREATE INDEX IF NOT EXISTS "subscription_addon_assignments_organisation_id_status_idx" ON "subscription_addon_assignments"("organisation_id", "status");

-- 348. SUBSCRIPTION RENEWAL SCHEDULES
CREATE TABLE IF NOT EXISTS "subscription_renewal_schedules" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "scheduled_renewal_date" TIMESTAMP(3) NOT NULL,
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "locked_price_amount" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "locked_price_currency" TEXT NOT NULL DEFAULT 'USD',
    "locked_plan_version" INTEGER NOT NULL DEFAULT 1,
    "auto_renew" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "reminder_sent_at" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_renewal_schedules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "subscription_renewal_schedules_subscription_id_status_idx" ON "subscription_renewal_schedules"("subscription_id", "status");
CREATE INDEX IF NOT EXISTS "subscription_renewal_schedules_scheduled_renewal_date_status_idx" ON "subscription_renewal_schedules"("scheduled_renewal_date", "status");

-- 349. SUBSCRIPTION CONTRACT SNAPSHOTS
CREATE TABLE IF NOT EXISTS "subscription_contract_snapshots" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "snapshot_type" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "plan_code" TEXT NOT NULL,
    "plan_name" TEXT NOT NULL,
    "plan_version" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "agreed_amount" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "agreed_amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "included_features" JSONB NOT NULL DEFAULT '[]',
    "included_quotas" JSONB NOT NULL DEFAULT '{}',
    "active_addons_snapshot" JSONB NOT NULL DEFAULT '[]',
    "contract_terms_hash" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "signed_by_user_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_contract_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "subscription_contract_snapshots_subscription_id_created_at_idx" ON "subscription_contract_snapshots"("subscription_id", "created_at");
CREATE INDEX IF NOT EXISTS "subscription_contract_snapshots_organisation_id_created_at_idx" ON "subscription_contract_snapshots"("organisation_id", "created_at");

-- 350. SUBSCRIPTION CANCELLATION REQUESTS
CREATE TABLE IF NOT EXISTS "subscription_cancellation_requests" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "cancellation_type" TEXT NOT NULL DEFAULT 'END_OF_PERIOD',
    "reason" TEXT NOT NULL,
    "customer_feedback" TEXT,
    "churn_category" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "effective_date" TIMESTAMP(3) NOT NULL,
    "reversed_at" TIMESTAMP(3),
    "reversed_by_user_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_cancellation_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "subscription_cancellation_requests_subscription_id_status_idx" ON "subscription_cancellation_requests"("subscription_id", "status");
CREATE INDEX IF NOT EXISTS "subscription_cancellation_requests_organisation_id_status_idx" ON "subscription_cancellation_requests"("organisation_id", "status");

-- Add Foreign Keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_change_requests_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_change_requests" ADD CONSTRAINT "subscription_change_requests_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_change_requests_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_change_requests" ADD CONSTRAINT "subscription_change_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_provisioning_records_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_provisioning_records" ADD CONSTRAINT "subscription_provisioning_records_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_provisioning_records_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_provisioning_records" ADD CONSTRAINT "subscription_provisioning_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_addon_assignments_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_addon_assignments_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_addon_assignments_addon_id_fkey'
    ) THEN
        ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_renewal_schedules_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_renewal_schedules" ADD CONSTRAINT "subscription_renewal_schedules_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_renewal_schedules_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_renewal_schedules" ADD CONSTRAINT "subscription_renewal_schedules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_contract_snapshots_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_contract_snapshots" ADD CONSTRAINT "subscription_contract_snapshots_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_contract_snapshots_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_contract_snapshots" ADD CONSTRAINT "subscription_contract_snapshots_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_cancellation_requests_subscription_id_fkey'
    ) THEN
        ALTER TABLE "subscription_cancellation_requests" ADD CONSTRAINT "subscription_cancellation_requests_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscription_cancellation_requests_organisation_id_fkey'
    ) THEN
        ALTER TABLE "subscription_cancellation_requests" ADD CONSTRAINT "subscription_cancellation_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
