-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 9: UNIFIED CUSTOMER SELF-SERVICE PORTAL
-- Additive Database Migration (Models 387 - 388)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "customer_payment_methods" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "method_type" TEXT NOT NULL DEFAULT 'CARD',
    "provider_customer_id" TEXT,
    "provider_method_token" TEXT NOT NULL,
    "label" TEXT,
    "brand" TEXT,
    "last4" TEXT,
    "expiry_month" INTEGER,
    "expiry_year" INTEGER,
    "bank_name" TEXT,
    "account_holder_name" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "verified_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_payment_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_commercial_tickets" (
    "id" TEXT NOT NULL,
    "ticket_number" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "submitted_by_user_id" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'BILLING_ENQUIRY',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sla_tier" TEXT NOT NULL DEFAULT 'STANDARD',
    "sla_response_hours" INTEGER NOT NULL DEFAULT 24,
    "sla_due_at" TIMESTAMP(3) NOT NULL,
    "resolved_at" TIMESTAMP(3),
    "resolution_notes" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_commercial_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_payment_methods_organisation_id_status_is_default_idx" ON "customer_payment_methods"("organisation_id", "status", "is_default");

-- CreateIndex
CREATE UNIQUE INDEX "customer_payment_methods_organisation_id_provider_provider__key" ON "customer_payment_methods"("organisation_id", "provider", "provider_method_token");

-- CreateIndex
CREATE UNIQUE INDEX "customer_commercial_tickets_ticket_number_key" ON "customer_commercial_tickets"("ticket_number");

-- CreateIndex
CREATE INDEX "customer_commercial_tickets_organisation_id_status_idx" ON "customer_commercial_tickets"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "customer_commercial_tickets_sla_due_at_status_idx" ON "customer_commercial_tickets"("sla_due_at", "status");

-- AddForeignKey
ALTER TABLE "customer_payment_methods" ADD CONSTRAINT "customer_payment_methods_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_commercial_tickets" ADD CONSTRAINT "customer_commercial_tickets_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

