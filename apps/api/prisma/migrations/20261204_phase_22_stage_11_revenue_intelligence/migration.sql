-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING
-- Additive Database Migration (Models 392 - 394)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "revenue_daily_snapshots" (
    "id" TEXT NOT NULL,
    "snapshot_date" DATE NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "total_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "total_arr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "new_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "expansion_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "contraction_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "churned_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "reactivation_mrr_minor_units" BIGINT NOT NULL DEFAULT 0,
    "collected_revenue_minor_units" BIGINT NOT NULL DEFAULT 0,
    "refunded_minor_units" BIGINT NOT NULL DEFAULT 0,
    "tax_collected_minor_units" BIGINT NOT NULL DEFAULT 0,
    "operating_cost_minor_units" BIGINT NOT NULL DEFAULT 0,
    "active_subscriptions_count" INTEGER NOT NULL DEFAULT 0,
    "trialing_subscriptions_count" INTEGER NOT NULL DEFAULT 0,
    "new_subscriptions_count" INTEGER NOT NULL DEFAULT 0,
    "churned_subscriptions_count" INTEGER NOT NULL DEFAULT 0,
    "active_enterprise_licences_count" INTEGER NOT NULL DEFAULT 0,
    "arpa_minor_units" BIGINT NOT NULL DEFAULT 0,
    "nrr_percent" DECIMAL(7,2) NOT NULL DEFAULT 100.00,
    "grr_percent" DECIMAL(7,2) NOT NULL DEFAULT 100.00,
    "gross_margin_percent" DECIMAL(7,2) NOT NULL DEFAULT 100.00,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "revenue_daily_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_ledger_entries" (
    "id" TEXT NOT NULL,
    "journal_batch_id" TEXT NOT NULL,
    "entry_number" TEXT NOT NULL,
    "organisation_id" TEXT,
    "invoice_id" TEXT,
    "entry_type" TEXT NOT NULL,
    "account_code" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "amount_minor_units" BIGINT NOT NULL,
    "amount_decimal" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fiscal_period" TEXT NOT NULL,
    "posted_by_user_id" TEXT,
    "is_reconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciled_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_report_exports" (
    "id" TEXT NOT NULL,
    "report_code" TEXT NOT NULL,
    "report_type" TEXT NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'JSON',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "row_count" INTEGER NOT NULL DEFAULT 0,
    "checksum_sha256" TEXT NOT NULL,
    "generated_by_user_id" TEXT NOT NULL,
    "summary_json" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_report_exports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "revenue_daily_snapshots_currency_snapshot_date_idx" ON "revenue_daily_snapshots"("currency", "snapshot_date");

-- CreateIndex
CREATE UNIQUE INDEX "revenue_daily_snapshots_snapshot_date_currency_key" ON "revenue_daily_snapshots"("snapshot_date", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "financial_ledger_entries_entry_number_key" ON "financial_ledger_entries"("entry_number");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_journal_batch_id_idx" ON "financial_ledger_entries"("journal_batch_id");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_organisation_id_recorded_at_idx" ON "financial_ledger_entries"("organisation_id", "recorded_at");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_reference_type_reference_id_idx" ON "financial_ledger_entries"("reference_type", "reference_id");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_account_code_fiscal_period_idx" ON "financial_ledger_entries"("account_code", "fiscal_period");

-- CreateIndex
CREATE INDEX "financial_ledger_entries_fiscal_period_currency_idx" ON "financial_ledger_entries"("fiscal_period", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "financial_report_exports_report_code_key" ON "financial_report_exports"("report_code");

-- CreateIndex
CREATE INDEX "financial_report_exports_report_type_created_at_idx" ON "financial_report_exports"("report_type", "created_at");

-- CreateIndex
CREATE INDEX "financial_report_exports_generated_by_user_id_created_at_idx" ON "financial_report_exports"("generated_by_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "financial_ledger_entries" ADD CONSTRAINT "financial_ledger_entries_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_ledger_entries" ADD CONSTRAINT "financial_ledger_entries_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

