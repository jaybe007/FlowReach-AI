-- ============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 2: COMMERCIAL CUSTOMER LIFECYCLE
-- Migration: Models 336, 337, 338
-- ============================================================================

-- 336. COMMERCIAL CUSTOMER PROFILES
CREATE TABLE IF NOT EXISTS "commercial_customer_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "company_legal_name" TEXT NOT NULL,
    "trading_name" TEXT,
    "business_registration_number" TEXT,
    "tax_identification_number" TEXT,
    "vat_number" TEXT,
    "billing_email" TEXT NOT NULL,
    "billing_contact_name" TEXT NOT NULL,
    "billing_contact_phone" TEXT,
    "billing_address_line1" TEXT NOT NULL,
    "billing_address_line2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT,
    "postal_code" TEXT,
    "country_code" TEXT NOT NULL DEFAULT 'NG',
    "preferred_currency" TEXT NOT NULL DEFAULT 'USD',
    "preferred_invoice_language" TEXT NOT NULL DEFAULT 'en',
    "business_category" TEXT,
    "customer_classification" TEXT NOT NULL DEFAULT 'standard',
    "lifecycle_status" TEXT NOT NULL DEFAULT 'ONBOARDING',
    "onboarding_stage" INTEGER NOT NULL DEFAULT 1,
    "onboarding_completed_at" TIMESTAMP(3),
    "verification_status" TEXT NOT NULL DEFAULT 'PENDING',
    "verification_token_hash" TEXT,
    "verification_token_expires_at" TIMESTAMP(3),
    "verified_at" TIMESTAMP(3),
    "verified_by_user_id" TEXT,
    "suspension_reason" TEXT,
    "suspended_at" TIMESTAMP(3),
    "reactivated_at" TIMESTAMP(3),
    "decommission_requested_at" TIMESTAMP(3),
    "decommissioned_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_customer_profiles_pkey" PRIMARY KEY ("id")
);

-- 337. CUSTOMER PRIVACY REQUESTS
CREATE TABLE IF NOT EXISTS "customer_privacy_requests" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "request_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "legal_hold" BOOLEAN NOT NULL DEFAULT false,
    "legal_hold_reason" TEXT,
    "retention_exemptions" JSONB NOT NULL DEFAULT '[]',
    "download_url" TEXT,
    "download_token_hash" TEXT,
    "download_expires_at" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "audit_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_privacy_requests_pkey" PRIMARY KEY ("id")
);

-- 338. CUSTOMER LIFECYCLE AUDITS
CREATE TABLE IF NOT EXISTS "customer_lifecycle_audits" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'user',
    "from_state" TEXT,
    "to_state" TEXT NOT NULL,
    "trigger_reason" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_lifecycle_audits_pkey" PRIMARY KEY ("id")
);

-- Create unique index on commercial_customer_profiles.organisation_id
CREATE UNIQUE INDEX IF NOT EXISTS "commercial_customer_profiles_organisation_id_key" ON "commercial_customer_profiles"("organisation_id");

-- Create indexes for commercial_customer_profiles
CREATE INDEX IF NOT EXISTS "commercial_customer_profiles_organisation_id_lifecycle_statu_idx" ON "commercial_customer_profiles"("organisation_id", "lifecycle_status");
CREATE INDEX IF NOT EXISTS "commercial_customer_profiles_verification_status_idx" ON "commercial_customer_profiles"("verification_status");
CREATE INDEX IF NOT EXISTS "commercial_customer_profiles_country_code_tax_identificatio_idx" ON "commercial_customer_profiles"("country_code", "tax_identification_number");

-- Create indexes for customer_privacy_requests
CREATE INDEX IF NOT EXISTS "customer_privacy_requests_organisation_id_request_type_statu_idx" ON "customer_privacy_requests"("organisation_id", "request_type", "status");
CREATE INDEX IF NOT EXISTS "customer_privacy_requests_download_expires_at_idx" ON "customer_privacy_requests"("download_expires_at");

-- Create indexes for customer_lifecycle_audits
CREATE INDEX IF NOT EXISTS "customer_lifecycle_audits_organisation_id_created_at_idx" ON "customer_lifecycle_audits"("organisation_id", "created_at");
CREATE INDEX IF NOT EXISTS "customer_lifecycle_audits_to_state_idx" ON "customer_lifecycle_audits"("to_state");

-- Add Foreign Keys with CASCADE on delete
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_customer_profiles_organisation_id_fkey'
    ) THEN
        ALTER TABLE "commercial_customer_profiles" ADD CONSTRAINT "commercial_customer_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'customer_privacy_requests_organisation_id_fkey'
    ) THEN
        ALTER TABLE "customer_privacy_requests" ADD CONSTRAINT "customer_privacy_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'customer_lifecycle_audits_organisation_id_fkey'
    ) THEN
        ALTER TABLE "customer_lifecycle_audits" ADD CONSTRAINT "customer_lifecycle_audits_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
