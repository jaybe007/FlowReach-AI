-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 7: TAX ENGINE & GLOBAL VAT/GST COMPLIANCE
-- Additive Database Migration
-- Owner: Cloud Current International Limited
-- ==============================================================================

-- 1. Extend saas_invoices
ALTER TABLE "saas_invoices"
  ADD COLUMN IF NOT EXISTS "tax_calculation_id" TEXT,
  ADD COLUMN IF NOT EXISTS "is_tax_inclusive" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "saas_invoices_tax_calculation_id_idx" ON "saas_invoices"("tax_calculation_id");

-- 2. Extend saas_invoice_items
ALTER TABLE "saas_invoice_items"
  ADD COLUMN IF NOT EXISTS "tax_category_id" TEXT,
  ADD COLUMN IF NOT EXISTS "tax_rate_decimal" DECIMAL(7, 4) NOT NULL DEFAULT 0.0,
  ADD COLUMN IF NOT EXISTS "tax_minor_units" BIGINT NOT NULL DEFAULT 0;

-- 3. Extend credit_notes
ALTER TABLE "credit_notes"
  ADD COLUMN IF NOT EXISTS "tax_minor_units" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "tax_calculation_id" TEXT;

CREATE INDEX IF NOT EXISTS "credit_notes_tax_calculation_id_idx" ON "credit_notes"("tax_calculation_id");

-- 4. Create tax_jurisdictions (Model 367)
CREATE TABLE IF NOT EXISTS "tax_jurisdictions" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'COUNTRY',
  "country_code" TEXT NOT NULL,
  "state_or_province" TEXT,
  "city" TEXT,
  "tax_authority_name" TEXT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "parent_id" TEXT,
  "is_compound_supported" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_jurisdictions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_jurisdictions_code_key" ON "tax_jurisdictions"("code");
CREATE INDEX IF NOT EXISTS "tax_jurisdictions_country_code_state_or_province_idx" ON "tax_jurisdictions"("country_code", "state_or_province");
CREATE INDEX IF NOT EXISTS "tax_jurisdictions_type_is_active_idx" ON "tax_jurisdictions"("type", "is_active");

-- 5. Create tax_categories (Model 368)
CREATE TABLE IF NOT EXISTS "tax_categories" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_categories_code_key" ON "tax_categories"("code");

-- 6. Create tax_rates (Model 369)
CREATE TABLE IF NOT EXISTS "tax_rates" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "jurisdiction_id" TEXT NOT NULL,
  "category_id" TEXT,
  "rate_percentage" DECIMAL(7, 4) NOT NULL,
  "rate_type" TEXT NOT NULL DEFAULT 'PERCENTAGE',
  "treatment" TEXT NOT NULL DEFAULT 'EXCLUSIVE',
  "is_compound" BOOLEAN NOT NULL DEFAULT false,
  "compound_priority" INTEGER NOT NULL DEFAULT 1,
  "effective_from" TIMESTAMP(3) NOT NULL,
  "effective_to" TIMESTAMP(3),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "version_number" INTEGER NOT NULL DEFAULT 1,
  "description" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_rates_code_key" ON "tax_rates"("code");
CREATE INDEX IF NOT EXISTS "tax_rates_jurisdiction_id_is_active_idx" ON "tax_rates"("jurisdiction_id", "is_active");
CREATE INDEX IF NOT EXISTS "tax_rates_effective_from_effective_to_idx" ON "tax_rates"("effective_from", "effective_to");

-- 7. Create tax_rate_versions (Model 370)
CREATE TABLE IF NOT EXISTS "tax_rate_versions" (
  "id" TEXT NOT NULL,
  "tax_rate_id" TEXT NOT NULL,
  "jurisdiction_id" TEXT NOT NULL,
  "category_id" TEXT,
  "version_number" INTEGER NOT NULL,
  "rate_percentage" DECIMAL(7, 4) NOT NULL,
  "treatment" TEXT NOT NULL DEFAULT 'EXCLUSIVE',
  "effective_from" TIMESTAMP(3) NOT NULL,
  "effective_to" TIMESTAMP(3),
  "change_reason" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_rate_versions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_rate_versions_tax_rate_id_version_number_key" ON "tax_rate_versions"("tax_rate_id", "version_number");
CREATE INDEX IF NOT EXISTS "tax_rate_versions_effective_from_effective_to_idx" ON "tax_rate_versions"("effective_from", "effective_to");

-- 8. Create tax_rules (Model 371)
CREATE TABLE IF NOT EXISTS "tax_rules" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "jurisdiction_id" TEXT NOT NULL,
  "seller_country_code" TEXT NOT NULL DEFAULT 'NG',
  "customer_type" TEXT NOT NULL DEFAULT 'BUSINESS_B2B',
  "is_digital_service" BOOLEAN NOT NULL DEFAULT true,
  "is_b2b_reverse_charge_eligible" BOOLEAN NOT NULL DEFAULT false,
  "tax_rate_id" TEXT NOT NULL,
  "priority" INTEGER NOT NULL DEFAULT 100,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "conditions" JSONB NOT NULL DEFAULT '{}',
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_rules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_rules_jurisdiction_id_customer_type_is_active_idx" ON "tax_rules"("jurisdiction_id", "customer_type", "is_active");

-- 9. Create tax_registrations (Model 372)
CREATE TABLE IF NOT EXISTS "tax_registrations" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT NOT NULL,
  "billing_profile_id" TEXT,
  "tax_id_number" TEXT NOT NULL,
  "tax_type" TEXT NOT NULL DEFAULT 'VAT',
  "country_code" TEXT NOT NULL,
  "jurisdiction_code" TEXT,
  "legal_entity_name" TEXT NOT NULL,
  "registered_address" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "verification_provider" TEXT,
  "verified_at" TIMESTAMP(3),
  "verification_evidence" JSONB NOT NULL DEFAULT '{}',
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_registrations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_registrations_organisation_id_country_code_idx" ON "tax_registrations"("organisation_id", "country_code");
CREATE INDEX IF NOT EXISTS "tax_registrations_tax_id_number_status_idx" ON "tax_registrations"("tax_id_number", "status");

-- 10. Create tax_exemptions (Model 373)
CREATE TABLE IF NOT EXISTS "tax_exemptions" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT NOT NULL,
  "billing_profile_id" TEXT,
  "jurisdiction_id" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "exemption_percentage" DECIMAL(5, 2) NOT NULL DEFAULT 100.0,
  "certificate_number" TEXT,
  "issuing_authority" TEXT,
  "valid_from" TIMESTAMP(3) NOT NULL,
  "valid_to" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "approved_by_user_id" TEXT,
  "approved_at" TIMESTAMP(3),
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_exemptions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_exemptions_organisation_id_jurisdiction_id_status_idx" ON "tax_exemptions"("organisation_id", "jurisdiction_id", "status");

-- 11. Create tax_exemption_certificates (Model 374)
CREATE TABLE IF NOT EXISTS "tax_exemption_certificates" (
  "id" TEXT NOT NULL,
  "tax_exemption_id" TEXT NOT NULL,
  "certificate_number" TEXT NOT NULL,
  "document_url" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "mime_type" TEXT NOT NULL DEFAULT 'application/pdf',
  "content_hash" TEXT NOT NULL,
  "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_exemption_certificates_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_exemption_certificates_tax_exemption_id_idx" ON "tax_exemption_certificates"("tax_exemption_id");

-- 12. Create tax_calculations (Model 375)
CREATE TABLE IF NOT EXISTS "tax_calculations" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT NOT NULL,
  "jurisdiction_id" TEXT,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "subtotal_minor_units" BIGINT NOT NULL,
  "discount_minor_units" BIGINT NOT NULL DEFAULT 0,
  "taxable_base_minor_units" BIGINT NOT NULL,
  "tax_minor_units" BIGINT NOT NULL,
  "total_minor_units" BIGINT NOT NULL,
  "subtotal_decimal" DECIMAL(15, 2) NOT NULL,
  "tax_decimal" DECIMAL(15, 2) NOT NULL,
  "total_decimal" DECIMAL(15, 2) NOT NULL,
  "is_tax_inclusive" BOOLEAN NOT NULL DEFAULT false,
  "is_reverse_charge" BOOLEAN NOT NULL DEFAULT false,
  "is_exempt" BOOLEAN NOT NULL DEFAULT false,
  "exemption_reason" TEXT,
  "source_type" TEXT NOT NULL DEFAULT 'MANUAL_INVOICE',
  "source_id" TEXT,
  "calculation_snapshot" JSONB NOT NULL,
  "snapshot_hash" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_calculations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_calculations_organisation_id_created_at_idx" ON "tax_calculations"("organisation_id", "created_at");
CREATE INDEX IF NOT EXISTS "tax_calculations_source_type_source_id_idx" ON "tax_calculations"("source_type", "source_id");

-- 13. Create tax_calculation_lines (Model 376)
CREATE TABLE IF NOT EXISTS "tax_calculation_lines" (
  "id" TEXT NOT NULL,
  "tax_calculation_id" TEXT NOT NULL,
  "invoice_item_id" TEXT,
  "tax_category_id" TEXT,
  "tax_rate_id" TEXT,
  "tax_rate_code" TEXT,
  "tax_rate_percentage" DECIMAL(7, 4) NOT NULL,
  "taxable_base_minor_units" BIGINT NOT NULL,
  "tax_minor_units" BIGINT NOT NULL,
  "taxable_base_decimal" DECIMAL(15, 2) NOT NULL,
  "tax_decimal" DECIMAL(15, 2) NOT NULL,
  "is_compound" BOOLEAN NOT NULL DEFAULT false,
  "compound_order" INTEGER NOT NULL DEFAULT 1,
  "is_exempt" BOOLEAN NOT NULL DEFAULT false,
  "is_reverse_charge" BOOLEAN NOT NULL DEFAULT false,
  "metadata" JSONB NOT NULL DEFAULT '{}',

  CONSTRAINT "tax_calculation_lines_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_calculation_lines_tax_calculation_id_idx" ON "tax_calculation_lines"("tax_calculation_id");

-- 14. Create tax_transactions (Model 377)
CREATE TABLE IF NOT EXISTS "tax_transactions" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT NOT NULL,
  "tax_calculation_id" TEXT NOT NULL,
  "invoice_id" TEXT,
  "credit_note_id" TEXT,
  "filing_period_id" TEXT,
  "transaction_type" TEXT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "taxable_amount_minor" BIGINT NOT NULL,
  "tax_amount_minor" BIGINT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'INVOICED',
  "jurisdiction_code" TEXT NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_transactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_transactions_organisation_id_status_idx" ON "tax_transactions"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "tax_transactions_jurisdiction_code_created_at_idx" ON "tax_transactions"("jurisdiction_code", "created_at");
CREATE INDEX IF NOT EXISTS "tax_transactions_filing_period_id_idx" ON "tax_transactions"("filing_period_id");

-- 15. Create tax_filing_periods (Model 378)
CREATE TABLE IF NOT EXISTS "tax_filing_periods" (
  "id" TEXT NOT NULL,
  "country_code" TEXT NOT NULL,
  "period_key" TEXT NOT NULL,
  "start_date" TIMESTAMP(3) NOT NULL,
  "end_date" TIMESTAMP(3) NOT NULL,
  "due_date" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "filed_at" TIMESTAMP(3),
  "filed_by_user_id" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_filing_periods_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_filing_periods_country_code_period_key_key" ON "tax_filing_periods"("country_code", "period_key");

-- 16. Create tax_reports (Model 379)
CREATE TABLE IF NOT EXISTS "tax_reports" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT,
  "jurisdiction_id" TEXT NOT NULL,
  "filing_period_id" TEXT,
  "period_label" TEXT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "total_gross_minor_units" BIGINT NOT NULL DEFAULT 0,
  "total_exempt_minor_units" BIGINT NOT NULL DEFAULT 0,
  "taxable_net_minor_units" BIGINT NOT NULL DEFAULT 0,
  "tax_invoiced_minor_units" BIGINT NOT NULL DEFAULT 0,
  "tax_collected_minor_units" BIGINT NOT NULL DEFAULT 0,
  "tax_refunded_minor_units" BIGINT NOT NULL DEFAULT 0,
  "net_liability_minor_units" BIGINT NOT NULL DEFAULT 0,
  "breakdown_json" JSONB NOT NULL DEFAULT '{}',
  "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_reports_jurisdiction_id_period_label_idx" ON "tax_reports"("jurisdiction_id", "period_label");

-- 17. Create tax_provider_configurations (Model 380)
CREATE TABLE IF NOT EXISTS "tax_provider_configurations" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "is_live_mode" BOOLEAN NOT NULL DEFAULT false,
  "encrypted_credentials" TEXT NOT NULL,
  "credential_iv" TEXT NOT NULL,
  "settings" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_provider_configurations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "tax_provider_configurations_provider_key" ON "tax_provider_configurations"("provider");

-- 18. Create tax_audit_events (Model 381)
CREATE TABLE IF NOT EXISTS "tax_audit_events" (
  "id" TEXT NOT NULL,
  "organisation_id" TEXT,
  "action" TEXT NOT NULL,
  "actor_id" TEXT,
  "actor_type" TEXT NOT NULL DEFAULT 'SYSTEM',
  "ip_address" TEXT,
  "user_agent" TEXT,
  "previous_state" JSONB,
  "new_state" JSONB,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_audit_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "tax_audit_events_action_created_at_idx" ON "tax_audit_events"("action", "created_at");
CREATE INDEX IF NOT EXISTS "tax_audit_events_organisation_id_idx" ON "tax_audit_events"("organisation_id");

-- Foreign key constraints
ALTER TABLE "tax_jurisdictions" ADD CONSTRAINT "tax_jurisdictions_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "tax_jurisdictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tax_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_rate_versions" ADD CONSTRAINT "tax_rate_versions_tax_rate_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_rate_versions" ADD CONSTRAINT "tax_rate_versions_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_rate_versions" ADD CONSTRAINT "tax_rate_versions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "tax_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_rules" ADD CONSTRAINT "tax_rules_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_rules" ADD CONSTRAINT "tax_rules_tax_rate_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_registrations" ADD CONSTRAINT "tax_registrations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_registrations" ADD CONSTRAINT "tax_registrations_billing_profile_id_fkey" FOREIGN KEY ("billing_profile_id") REFERENCES "billing_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_exemptions" ADD CONSTRAINT "tax_exemptions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_exemptions" ADD CONSTRAINT "tax_exemptions_billing_profile_id_fkey" FOREIGN KEY ("billing_profile_id") REFERENCES "billing_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_exemptions" ADD CONSTRAINT "tax_exemptions_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_exemption_certificates" ADD CONSTRAINT "tax_exemption_certificates_tax_exemption_id_fkey" FOREIGN KEY ("tax_exemption_id") REFERENCES "tax_exemptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_calculations" ADD CONSTRAINT "tax_calculations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_calculations" ADD CONSTRAINT "tax_calculations_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_calculation_lines" ADD CONSTRAINT "tax_calculation_lines_tax_calculation_id_fkey" FOREIGN KEY ("tax_calculation_id") REFERENCES "tax_calculations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_calculation_lines" ADD CONSTRAINT "tax_calculation_lines_invoice_item_id_fkey" FOREIGN KEY ("invoice_item_id") REFERENCES "saas_invoice_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_calculation_lines" ADD CONSTRAINT "tax_calculation_lines_tax_category_id_fkey" FOREIGN KEY ("tax_category_id") REFERENCES "tax_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_calculation_lines" ADD CONSTRAINT "tax_calculation_lines_tax_rate_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_transactions" ADD CONSTRAINT "tax_transactions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_transactions" ADD CONSTRAINT "tax_transactions_tax_calculation_id_fkey" FOREIGN KEY ("tax_calculation_id") REFERENCES "tax_calculations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_transactions" ADD CONSTRAINT "tax_transactions_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_transactions" ADD CONSTRAINT "tax_transactions_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_transactions" ADD CONSTRAINT "tax_transactions_filing_period_id_fkey" FOREIGN KEY ("filing_period_id") REFERENCES "tax_filing_periods"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_reports" ADD CONSTRAINT "tax_reports_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_reports" ADD CONSTRAINT "tax_reports_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "tax_jurisdictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tax_reports" ADD CONSTRAINT "tax_reports_filing_period_id_fkey" FOREIGN KEY ("filing_period_id") REFERENCES "tax_filing_periods"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tax_audit_events" ADD CONSTRAINT "tax_audit_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saas_invoices" ADD CONSTRAINT "saas_invoices_tax_calculation_id_fkey" FOREIGN KEY ("tax_calculation_id") REFERENCES "tax_calculations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_tax_calculation_id_fkey" FOREIGN KEY ("tax_calculation_id") REFERENCES "tax_calculations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
