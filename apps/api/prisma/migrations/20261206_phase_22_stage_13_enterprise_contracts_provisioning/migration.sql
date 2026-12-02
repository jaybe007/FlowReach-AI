-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING
-- Additive Database Migration (Models 398 - 400)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "commercial_contracts" (
    "id" TEXT NOT NULL,
    "contract_number" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "contract_type" TEXT NOT NULL DEFAULT 'MSA',
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "purchase_order_number" TEXT,
    "effective_date" TIMESTAMP(3) NOT NULL,
    "termination_date" TIMESTAMP(3) NOT NULL,
    "auto_renew" BOOLEAN NOT NULL DEFAULT false,
    "renewal_notice_days" INTEGER NOT NULL DEFAULT 60,
    "payment_terms_days" INTEGER NOT NULL DEFAULT 30,
    "total_contract_value_minor_units" BIGINT NOT NULL,
    "total_contract_value_decimal" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "deployment_topology" TEXT NOT NULL DEFAULT 'CLOUD_DEDICATED',
    "sla_uptime_target" TEXT NOT NULL DEFAULT '99.95%',
    "seat_quota" INTEGER NOT NULL DEFAULT 50,
    "monthly_execution_quota" BIGINT NOT NULL DEFAULT 500000,
    "max_concurrency" INTEGER NOT NULL DEFAULT 25,
    "custom_terms_json" JSONB NOT NULL DEFAULT '{}',
    "pdf_document_url" TEXT,
    "signed_by_customer_name" TEXT,
    "signed_by_customer_email" TEXT,
    "signed_at" TIMESTAMP(3),
    "countersigned_by_user_id" TEXT,
    "countersigned_at" TIMESTAMP(3),
    "enterprise_licence_id" TEXT,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_provisioning_orders" (
    "id" TEXT NOT NULL,
    "order_code" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "deployment_topology" TEXT NOT NULL,
    "target_region" TEXT NOT NULL DEFAULT 'us-east-1',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "seat_quota_allocated" INTEGER NOT NULL,
    "monthly_execution_quota_allocated" BIGINT NOT NULL,
    "max_concurrency_allocated" INTEGER NOT NULL,
    "issued_licence_id" TEXT,
    "quota_provisioned" BOOLEAN NOT NULL DEFAULT false,
    "licence_provisioned" BOOLEAN NOT NULL DEFAULT false,
    "checklist_json" JSONB NOT NULL DEFAULT '[]',
    "executed_by_user_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_provisioning_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_milestone_schedules" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "milestone_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "due_date" TIMESTAMP(3) NOT NULL,
    "amount_minor_units" BIGINT NOT NULL,
    "amount_decimal" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "invoice_id" TEXT,
    "invoiced_at" TIMESTAMP(3),
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contract_milestone_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "commercial_contracts_contract_number_key" ON "commercial_contracts"("contract_number");

-- CreateIndex
CREATE INDEX "commercial_contracts_organisation_id_status_idx" ON "commercial_contracts"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "commercial_contracts_termination_date_status_idx" ON "commercial_contracts"("termination_date", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_provisioning_orders_order_code_key" ON "enterprise_provisioning_orders"("order_code");

-- CreateIndex
CREATE INDEX "enterprise_provisioning_orders_contract_id_status_idx" ON "enterprise_provisioning_orders"("contract_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_provisioning_orders_organisation_id_status_idx" ON "enterprise_provisioning_orders"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "contract_milestone_schedules_organisation_id_status_idx" ON "contract_milestone_schedules"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "contract_milestone_schedules_contract_id_milestone_number_key" ON "contract_milestone_schedules"("contract_id", "milestone_number");

-- AddForeignKey
ALTER TABLE "commercial_contracts" ADD CONSTRAINT "commercial_contracts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_provisioning_orders" ADD CONSTRAINT "enterprise_provisioning_orders_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "commercial_contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_provisioning_orders" ADD CONSTRAINT "enterprise_provisioning_orders_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_milestone_schedules" ADD CONSTRAINT "contract_milestone_schedules_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "commercial_contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_milestone_schedules" ADD CONSTRAINT "contract_milestone_schedules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

