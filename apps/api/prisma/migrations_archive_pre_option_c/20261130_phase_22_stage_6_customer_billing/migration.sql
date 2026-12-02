-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING & INVOICE GENERATION MIGRATION
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================

-- 1. Extend saas_invoices with minor units, snapshots, and event metadata
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "subtotal_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "discount_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "tax_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "total_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "amount_paid_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "balance_due_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "immutable_snapshot" JSONB;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "snapshot_hash" TEXT;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "source_event_type" TEXT;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "source_event_id" TEXT;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "issued_at" TIMESTAMP(3);
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "voided_at" TIMESTAMP(3);
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "pdf_document_url" TEXT;
ALTER TABLE "saas_invoices" ADD COLUMN IF NOT EXISTS "pdf_generated_at" TIMESTAMP(3);

-- 2. Extend saas_invoice_items with minor units and metadata
ALTER TABLE "saas_invoice_items" ADD COLUMN IF NOT EXISTS "unit_price_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoice_items" ADD COLUMN IF NOT EXISTS "amount_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoice_items" ADD COLUMN IF NOT EXISTS "discount_minor_units" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "saas_invoice_items" ADD COLUMN IF NOT EXISTS "metadata" JSONB NOT NULL DEFAULT '{}';

-- 3. Model 359: billing_profiles
CREATE TABLE IF NOT EXISTS "billing_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "legal_name" TEXT,
    "display_name" TEXT,
    "billing_email" TEXT NOT NULL,
    "billing_phone" TEXT,
    "address_line1" TEXT,
    "address_line2" TEXT,
    "city" TEXT,
    "state_or_region" TEXT,
    "postal_code" TEXT,
    "country" TEXT NOT NULL DEFAULT 'US',
    "tax_id" TEXT,
    "tax_type" TEXT,
    "purchase_order_ref" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_profiles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "billing_profiles_organisation_id_key" UNIQUE ("organisation_id"),
    CONSTRAINT "billing_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- 4. Model 360: billing_contacts
CREATE TABLE IF NOT EXISTS "billing_contacts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "role_or_title" TEXT,
    "notification_types" TEXT[] DEFAULT ARRAY['invoice', 'receipt', 'payment_failed']::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_contacts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "billing_contacts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "billing_contacts_organisation_id_is_primary_idx" ON "billing_contacts"("organisation_id", "is_primary");

-- 5. Model 361: invoice_sequences
CREATE TABLE IF NOT EXISTS "invoice_sequences" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "prefix" TEXT NOT NULL DEFAULT 'INV',
    "year" INTEGER NOT NULL,
    "current_number" INTEGER NOT NULL DEFAULT 0,
    "padding" INTEGER NOT NULL DEFAULT 6,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_sequences_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "invoice_sequences_organisation_id_prefix_year_key" ON "invoice_sequences"("organisation_id", "prefix", "year");

-- 6. Model 362: invoice_payment_allocations
CREATE TABLE IF NOT EXISTS "invoice_payment_allocations" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "allocated_amount_decimal" DECIMAL(15, 2) NOT NULL,
    "allocated_amount_minor_units" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "allocation_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "allocation_source" TEXT NOT NULL DEFAULT 'AUTOMATIC_WEBHOOK',
    "status" TEXT NOT NULL DEFAULT 'ALLOCATED',
    "notes" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_payment_allocations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "invoice_payment_allocations_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "invoice_payment_allocations_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "invoice_payment_allocations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "invoice_payment_allocations_invoice_id_status_idx" ON "invoice_payment_allocations"("invoice_id", "status");
CREATE INDEX IF NOT EXISTS "invoice_payment_allocations_transaction_id_idx" ON "invoice_payment_allocations"("transaction_id");
CREATE INDEX IF NOT EXISTS "invoice_payment_allocations_organisation_id_idx" ON "invoice_payment_allocations"("organisation_id");

-- 7. Model 363: credit_notes
CREATE TABLE IF NOT EXISTS "credit_notes" (
    "id" TEXT NOT NULL,
    "credit_note_number" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "refund_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "reason" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "subtotal_minor_units" BIGINT NOT NULL DEFAULT 0,
    "total_minor_units" BIGINT NOT NULL DEFAULT 0,
    "total_amount_decimal" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "issued_by_user_id" TEXT,
    "issued_at" TIMESTAMP(3),
    "voided_at" TIMESTAMP(3),
    "immutable_snapshot" JSONB,
    "snapshot_hash" TEXT,
    "pdf_document_url" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_notes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "credit_notes_credit_note_number_key" UNIQUE ("credit_note_number"),
    CONSTRAINT "credit_notes_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "credit_notes_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "credit_notes_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "payment_refunds"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "credit_notes_organisation_id_status_idx" ON "credit_notes"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "credit_notes_invoice_id_idx" ON "credit_notes"("invoice_id");

-- 8. Model 364: credit_note_line_items
CREATE TABLE IF NOT EXISTS "credit_note_line_items" (
    "id" TEXT NOT NULL,
    "credit_note_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(10, 2) NOT NULL DEFAULT 1.0,
    "unit_price_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_decimal" DECIMAL(15, 2) NOT NULL,
    "original_invoice_item_id" TEXT,

    CONSTRAINT "credit_note_line_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "credit_note_line_items_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "credit_note_line_items_credit_note_id_idx" ON "credit_note_line_items"("credit_note_id");

-- 9. Model 365: billing_documents
CREATE TABLE IF NOT EXISTS "billing_documents" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "document_type" TEXT NOT NULL,
    "invoice_id" TEXT,
    "credit_note_id" TEXT,
    "filename" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL DEFAULT 'application/pdf',
    "storage_path" TEXT NOT NULL,
    "content_hash" TEXT NOT NULL,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "last_downloaded_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_documents_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "billing_documents_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "billing_documents_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "billing_documents_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "billing_documents_organisation_id_document_type_idx" ON "billing_documents"("organisation_id", "document_type");
CREATE INDEX IF NOT EXISTS "billing_documents_invoice_id_idx" ON "billing_documents"("invoice_id");
CREATE INDEX IF NOT EXISTS "billing_documents_credit_note_id_idx" ON "billing_documents"("credit_note_id");

-- 10. Model 366: billing_audit_events
CREATE TABLE IF NOT EXISTS "billing_audit_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "credit_note_id" TEXT,
    "action" TEXT NOT NULL,
    "actor_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'USER',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "previous_state" JSONB,
    "new_state" JSONB,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_audit_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "billing_audit_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "billing_audit_events_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "billing_audit_events_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "billing_audit_events_organisation_id_action_idx" ON "billing_audit_events"("organisation_id", "action");
CREATE INDEX IF NOT EXISTS "billing_audit_events_invoice_id_idx" ON "billing_audit_events"("invoice_id");
CREATE INDEX IF NOT EXISTS "billing_audit_events_credit_note_id_idx" ON "billing_audit_events"("credit_note_id");
CREATE INDEX IF NOT EXISTS "billing_audit_events_created_at_idx" ON "billing_audit_events"("created_at");
