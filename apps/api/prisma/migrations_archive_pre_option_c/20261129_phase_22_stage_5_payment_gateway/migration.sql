-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 5: ENTERPRISE PAYMENT ENGINE MIGRATION
-- Owner: Cloud Current International Limited
-- Models 351–358: PaymentTransaction, PaymentGatewayConfiguration,
-- PaymentWebhookEvent, PaymentRefund, PaymentFulfillment,
-- PaymentReconciliationBatch, PaymentReconciliationException, PaymentProviderAccount
-- ==============================================================================

-- 1. Create Payment Transactions (Model 351)
CREATE TABLE IF NOT EXISTS "payment_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transaction_reference" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "subscription_id" TEXT,
    "plan_id" TEXT,
    "product_code" TEXT,
    "provider" TEXT NOT NULL,
    "provider_transaction_id" TEXT,
    "provider_reference" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "amount_decimal" DECIMAL(15, 2) NOT NULL,
    "amount_minor_units" BIGINT NOT NULL,
    "payment_purpose" TEXT NOT NULL DEFAULT 'INITIAL_SUBSCRIPTION',
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "customer_email" TEXT NOT NULL,
    "customer_phone" TEXT,
    "customer_name" TEXT,
    "payment_method_type" TEXT,
    "payment_channel" TEXT,
    "authorization_url" TEXT,
    "access_code" TEXT,
    "client_secret" TEXT,
    "paid_at" TIMESTAMP(3),
    "verified_at" TIMESTAMP(3),
    "verification_method" TEXT,
    "verification_evidence" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "failure_reason" TEXT,
    "gateway_response" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_transactions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_transactions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "payment_transactions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_transaction_reference_key" ON "payment_transactions"("transaction_reference");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_transactions_idempotency_key_key" ON "payment_transactions"("idempotency_key");
CREATE INDEX IF NOT EXISTS "payment_transactions_organisation_id_status_idx" ON "payment_transactions"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "payment_transactions_provider_status_idx" ON "payment_transactions"("provider", "status");
CREATE INDEX IF NOT EXISTS "payment_transactions_transaction_reference_status_idx" ON "payment_transactions"("transaction_reference", "status");
CREATE INDEX IF NOT EXISTS "payment_transactions_created_at_idx" ON "payment_transactions"("created_at");

-- 2. Create Payment Gateway Configurations (Model 352)
CREATE TABLE IF NOT EXISTS "payment_gateway_configurations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_live_mode" BOOLEAN NOT NULL DEFAULT false,
    "encrypted_credentials" TEXT NOT NULL,
    "credential_iv" TEXT NOT NULL,
    "credential_auth_tag" TEXT NOT NULL,
    "supported_currencies" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "supported_countries" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "default_market" TEXT NOT NULL DEFAULT 'GLOBAL',
    "priority" INTEGER NOT NULL DEFAULT 1,
    "min_transaction_minor_units" BIGINT NOT NULL DEFAULT 100,
    "max_transaction_minor_units" BIGINT NOT NULL DEFAULT 1000000000,
    "webhook_url" TEXT,
    "webhook_secret_encrypted" TEXT,
    "webhook_iv" TEXT,
    "webhook_auth_tag" TEXT,
    "health_status" TEXT NOT NULL DEFAULT 'HEALTHY',
    "last_health_check_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_gateway_configurations_provider_key" ON "payment_gateway_configurations"("provider");
CREATE INDEX IF NOT EXISTS "payment_gateway_configurations_is_enabled_is_live_mode_idx" ON "payment_gateway_configurations"("is_enabled", "is_live_mode");

-- 3. Create Payment Webhook Events (Model 353)
CREATE TABLE IF NOT EXISTS "payment_webhook_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "event_timestamp" TIMESTAMP(3),
    "signature" TEXT NOT NULL,
    "signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "transaction_reference" TEXT,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "processed_at" TIMESTAMP(3),
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_webhook_events_provider_event_id_key" ON "payment_webhook_events"("provider", "event_id");
CREATE INDEX IF NOT EXISTS "payment_webhook_events_provider_status_idx" ON "payment_webhook_events"("provider", "status");
CREATE INDEX IF NOT EXISTS "payment_webhook_events_transaction_reference_idx" ON "payment_webhook_events"("transaction_reference");

-- 4. Create Payment Refunds (Model 354)
CREATE TABLE IF NOT EXISTS "payment_refunds" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "refund_reference" TEXT NOT NULL,
    "provider_refund_id" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "refund_amount_decimal" DECIMAL(15, 2) NOT NULL,
    "refund_amount_minor_units" BIGINT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "is_partial" BOOLEAN NOT NULL DEFAULT false,
    "approved_by_user_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "provider_response" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_refunds_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_refunds_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_refunds_refund_reference_key" ON "payment_refunds"("refund_reference");
CREATE INDEX IF NOT EXISTS "payment_refunds_transaction_id_status_idx" ON "payment_refunds"("transaction_id", "status");
CREATE INDEX IF NOT EXISTS "payment_refunds_organisation_id_status_idx" ON "payment_refunds"("organisation_id", "status");

-- 5. Create Payment Fulfillments (Model 355)
CREATE TABLE IF NOT EXISTS "payment_fulfillments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "fulfillment_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "provisioning_record_id" TEXT,
    "fulfilled_at" TIMESTAMP(3),
    "fulfillment_payload" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_fulfillments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_fulfillments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_fulfillments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_fulfillments_transaction_id_key" ON "payment_fulfillments"("transaction_id");
CREATE INDEX IF NOT EXISTS "payment_fulfillments_organisation_id_status_idx" ON "payment_fulfillments"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "payment_fulfillments_fulfillment_type_status_idx" ON "payment_fulfillments"("fulfillment_type", "status");

-- 6. Create Payment Reconciliation Batches (Model 356)
CREATE TABLE IF NOT EXISTS "payment_reconciliation_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batch_number" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "total_checked" INTEGER NOT NULL DEFAULT 0,
    "total_matched" INTEGER NOT NULL DEFAULT 0,
    "total_exceptions" INTEGER NOT NULL DEFAULT 0,
    "total_amount_processed_minor_units" BIGINT NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'PROCESSING',
    "executed_by_user_id" TEXT,
    "summary" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_reconciliation_batches_batch_number_key" ON "payment_reconciliation_batches"("batch_number");
CREATE INDEX IF NOT EXISTS "payment_reconciliation_batches_provider_status_idx" ON "payment_reconciliation_batches"("provider", "status");
CREATE INDEX IF NOT EXISTS "payment_reconciliation_batches_created_at_idx" ON "payment_reconciliation_batches"("created_at");

-- 7. Create Payment Reconciliation Exceptions (Model 357)
CREATE TABLE IF NOT EXISTS "payment_reconciliation_exceptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batch_id" TEXT NOT NULL,
    "transaction_id" TEXT,
    "provider" TEXT NOT NULL,
    "provider_reference" TEXT,
    "internal_reference" TEXT,
    "exception_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "expected_amount_minor_units" BIGINT,
    "actual_amount_minor_units" BIGINT,
    "expected_status" TEXT,
    "actual_status" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "resolution_status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolution_notes" TEXT,
    "resolved_by_user_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_reconciliation_exceptions_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "payment_reconciliation_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "payment_reconciliation_exceptions_batch_id_resolution_status_idx" ON "payment_reconciliation_exceptions"("batch_id", "resolution_status");
CREATE INDEX IF NOT EXISTS "payment_reconciliation_exceptions_exception_type_severity_idx" ON "payment_reconciliation_exceptions"("exception_type", "severity");

-- 8. Create Payment Provider Accounts (Model 358)
CREATE TABLE IF NOT EXISTS "payment_provider_accounts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "settlement_currency" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "payment_provider_accounts_provider_merchant_id_key" ON "payment_provider_accounts"("provider", "merchant_id");
CREATE INDEX IF NOT EXISTS "payment_provider_accounts_country_status_idx" ON "payment_provider_accounts"("country", "status");
