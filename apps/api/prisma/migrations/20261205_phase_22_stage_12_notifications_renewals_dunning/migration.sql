-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 12: NOTIFICATIONS, RENEWALS & DUNNING
-- Additive Database Migration (Models 395 - 397)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "dunning_policies" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "grace_period_days" INTEGER NOT NULL DEFAULT 14,
    "max_retry_attempts" INTEGER NOT NULL DEFAULT 4,
    "retry_schedule_days" INTEGER[] DEFAULT ARRAY[1, 3, 7, 14]::INTEGER[],
    "auto_suspend_on_exhaustion" BOOLEAN NOT NULL DEFAULT true,
    "auto_cancel_after_suspend_days" INTEGER,
    "notify_channels" TEXT[] DEFAULT ARRAY['EMAIL', 'IN_APP']::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dunning_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dunning_execution_records" (
    "id" TEXT NOT NULL,
    "dunning_code" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "policy_id" TEXT,
    "dunning_step" INTEGER NOT NULL DEFAULT 1,
    "max_steps" INTEGER NOT NULL DEFAULT 4,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "amount_due_minor_units" BIGINT NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "grace_ends_at" TIMESTAMP(3) NOT NULL,
    "scheduled_retry_at" TIMESTAMP(3) NOT NULL,
    "last_attempted_at" TIMESTAMP(3),
    "last_failure_code" TEXT,
    "last_failure_message" TEXT,
    "email_sent_at" TIMESTAMP(3),
    "pause_reason" TEXT,
    "paused_until" TIMESTAMP(3),
    "recovered_at" TIMESTAMP(3),
    "exhausted_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dunning_execution_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_notification_logs" (
    "id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "invoice_id" TEXT,
    "dunning_record_id" TEXT,
    "event_type" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'EMAIL',
    "recipient_email" TEXT,
    "subject" TEXT NOT NULL,
    "body_preview" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "provider_message_id" TEXT,
    "error_message" TEXT,
    "sent_at" TIMESTAMP(3),
    "read_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_notification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dunning_policies_code_key" ON "dunning_policies"("code");

-- CreateIndex
CREATE INDEX "dunning_policies_is_active_is_default_idx" ON "dunning_policies"("is_active", "is_default");

-- CreateIndex
CREATE UNIQUE INDEX "dunning_execution_records_dunning_code_key" ON "dunning_execution_records"("dunning_code");

-- CreateIndex
CREATE INDEX "dunning_execution_records_subscription_id_status_idx" ON "dunning_execution_records"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "dunning_execution_records_organisation_id_status_idx" ON "dunning_execution_records"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "dunning_execution_records_status_scheduled_retry_at_idx" ON "dunning_execution_records"("status", "scheduled_retry_at");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_notification_logs_idempotency_key_key" ON "commercial_notification_logs"("idempotency_key");

-- CreateIndex
CREATE INDEX "commercial_notification_logs_organisation_id_created_at_idx" ON "commercial_notification_logs"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "commercial_notification_logs_event_type_status_idx" ON "commercial_notification_logs"("event_type", "status");

-- CreateIndex
CREATE INDEX "commercial_notification_logs_subscription_id_event_type_idx" ON "commercial_notification_logs"("subscription_id", "event_type");

-- AddForeignKey
ALTER TABLE "dunning_execution_records" ADD CONSTRAINT "dunning_execution_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dunning_execution_records" ADD CONSTRAINT "dunning_execution_records_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dunning_execution_records" ADD CONSTRAINT "dunning_execution_records_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dunning_execution_records" ADD CONSTRAINT "dunning_execution_records_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "dunning_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_notification_logs" ADD CONSTRAINT "commercial_notification_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

