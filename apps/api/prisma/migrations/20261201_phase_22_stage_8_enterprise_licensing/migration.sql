-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING & ACTIVATION ENGINE
-- Additive Database Migration (Models 382 - 386)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "licence_signing_keys" (
    "id" TEXT NOT NULL,
    "key_id" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL DEFAULT 'ED25519',
    "public_key_pem" TEXT NOT NULL,
    "encrypted_private_key" TEXT NOT NULL,
    "private_key_iv" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "activated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rotated_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "revocation_reason" TEXT,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "licence_signing_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_licences" (
    "id" TEXT NOT NULL,
    "licence_key" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "signing_key_record_id" TEXT NOT NULL,
    "signing_key_id" TEXT NOT NULL,
    "licence_type" TEXT NOT NULL DEFAULT 'CLOUD_DEDICATED',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "contract_reference" TEXT,
    "customer_legal_name" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "expiry_date" TIMESTAMP(3) NOT NULL,
    "grace_period_days" INTEGER NOT NULL DEFAULT 14,
    "max_seats" INTEGER NOT NULL DEFAULT 25,
    "max_deployments" INTEGER NOT NULL DEFAULT 3,
    "max_monthly_executions" BIGINT NOT NULL DEFAULT 100000,
    "max_concurrency" INTEGER NOT NULL DEFAULT 10,
    "authorized_environments" TEXT[] DEFAULT ARRAY['production', 'staging']::TEXT[],
    "is_offline_verification_allowed" BOOLEAN NOT NULL DEFAULT false,
    "signed_payload_json" JSONB NOT NULL,
    "payload_hash" TEXT NOT NULL,
    "digital_signature" TEXT NOT NULL,
    "issued_by_user_id" TEXT,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "suspended_at" TIMESTAMP(3),
    "suspension_reason" TEXT,
    "revoked_at" TIMESTAMP(3),
    "revocation_reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_licences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "licence_deployments" (
    "id" TEXT NOT NULL,
    "licence_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "deployment_name" TEXT NOT NULL,
    "node_fingerprint" TEXT NOT NULL,
    "environment_type" TEXT NOT NULL DEFAULT 'production',
    "hostname" TEXT,
    "ip_address" TEXT,
    "app_version" TEXT,
    "active_seats_reported" INTEGER NOT NULL DEFAULT 0,
    "monthly_executions_reported" BIGINT NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "activated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deactivated_at" TIMESTAMP(3),
    "last_heartbeat_at" TIMESTAMP(3),
    "heartbeat_payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "licence_deployments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "licence_entitlements" (
    "id" TEXT NOT NULL,
    "licence_id" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "quota_limit" BIGINT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "licence_entitlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "licence_audit_logs" (
    "id" TEXT NOT NULL,
    "licence_id" TEXT,
    "organisation_id" TEXT,
    "action" TEXT NOT NULL,
    "actor_type" TEXT NOT NULL DEFAULT 'SYSTEM',
    "actor_id" TEXT,
    "ip_address" TEXT,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "licence_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "licence_signing_keys_key_id_key" ON "licence_signing_keys"("key_id");

-- CreateIndex
CREATE INDEX "licence_signing_keys_status_is_primary_idx" ON "licence_signing_keys"("status", "is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_licences_licence_key_key" ON "enterprise_licences"("licence_key");

-- CreateIndex
CREATE INDEX "enterprise_licences_organisation_id_status_idx" ON "enterprise_licences"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_licences_expiry_date_status_idx" ON "enterprise_licences"("expiry_date", "status");

-- CreateIndex
CREATE INDEX "enterprise_licences_signing_key_record_id_idx" ON "enterprise_licences"("signing_key_record_id");

-- CreateIndex
CREATE INDEX "licence_deployments_organisation_id_status_idx" ON "licence_deployments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "licence_deployments_last_heartbeat_at_idx" ON "licence_deployments"("last_heartbeat_at");

-- CreateIndex
CREATE UNIQUE INDEX "licence_deployments_licence_id_node_fingerprint_key" ON "licence_deployments"("licence_id", "node_fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "licence_entitlements_licence_id_feature_key_key" ON "licence_entitlements"("licence_id", "feature_key");

-- CreateIndex
CREATE INDEX "licence_audit_logs_licence_id_created_at_idx" ON "licence_audit_logs"("licence_id", "created_at");

-- CreateIndex
CREATE INDEX "licence_audit_logs_organisation_id_created_at_idx" ON "licence_audit_logs"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "licence_audit_logs_action_created_at_idx" ON "licence_audit_logs"("action", "created_at");

-- AddForeignKey
ALTER TABLE "enterprise_licences" ADD CONSTRAINT "enterprise_licences_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_licences" ADD CONSTRAINT "enterprise_licences_signing_key_record_id_fkey" FOREIGN KEY ("signing_key_record_id") REFERENCES "licence_signing_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licence_deployments" ADD CONSTRAINT "licence_deployments_licence_id_fkey" FOREIGN KEY ("licence_id") REFERENCES "enterprise_licences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licence_deployments" ADD CONSTRAINT "licence_deployments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licence_entitlements" ADD CONSTRAINT "licence_entitlements_licence_id_fkey" FOREIGN KEY ("licence_id") REFERENCES "enterprise_licences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licence_audit_logs" ADD CONSTRAINT "licence_audit_logs_licence_id_fkey" FOREIGN KEY ("licence_id") REFERENCES "enterprise_licences"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "licence_audit_logs" ADD CONSTRAINT "licence_audit_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

