-- ============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL PRODUCT CATALOGUE,
-- MULTI-CURRENCY PRICING, ADD-ONS & ENTITLEMENTS ENGINE
-- Migration: Models 339, 340, 341, 342, 343, 344 & SaasPlan Extension
-- ============================================================================

-- 1. EXTEND SAAS_PLANS (Model 111)
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "product_id" TEXT;
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "effective_from" TIMESTAMP(3);
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "effective_to" TIMESTAMP(3);
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "is_custom" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "saas_plans" ADD COLUMN IF NOT EXISTS "market" TEXT;

CREATE INDEX IF NOT EXISTS "saas_plans_status_is_public_idx" ON "saas_plans"("status", "is_public");

-- 339. COMMERCIAL PRODUCTS
CREATE TABLE IF NOT EXISTS "commercial_products" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'platform',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_products_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "commercial_products_code_key" ON "commercial_products"("code");
CREATE INDEX IF NOT EXISTS "commercial_products_status_is_public_idx" ON "commercial_products"("status", "is_public");

-- 340. COMMERCIAL PRICES (Multi-Currency Price Book)
CREATE TABLE IF NOT EXISTS "commercial_prices" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT,
    "addon_id" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_decimal" DECIMAL(15, 2) NOT NULL DEFAULT 0.0,
    "display_formatted" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "market" TEXT NOT NULL DEFAULT 'GLOBAL',
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_prices_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "commercial_prices_plan_id_currency_billing_interval_status_idx" ON "commercial_prices"("plan_id", "currency", "billing_interval", "status");
CREATE INDEX IF NOT EXISTS "commercial_prices_addon_id_currency_billing_interval_status_idx" ON "commercial_prices"("addon_id", "currency", "billing_interval", "status");
CREATE INDEX IF NOT EXISTS "commercial_prices_currency_market_idx" ON "commercial_prices"("currency", "market");

-- 341. COMMERCIAL ADDONS
CREATE TABLE IF NOT EXISTS "commercial_addons" (
    "id" TEXT NOT NULL,
    "product_id" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'execution_capacity',
    "pricing_type" TEXT NOT NULL DEFAULT 'recurring',
    "unit_name" TEXT NOT NULL DEFAULT 'unit',
    "min_quantity" INTEGER NOT NULL DEFAULT 1,
    "max_quantity" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "entitlement_effects" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_addons_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "commercial_addons_code_key" ON "commercial_addons"("code");
CREATE INDEX IF NOT EXISTS "commercial_addons_category_status_idx" ON "commercial_addons"("category", "status");

-- 342. COMMERCIAL PLAN ADDON ELIGIBILITY
CREATE TABLE IF NOT EXISTS "commercial_plan_addons" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,
    "is_included_default" BOOLEAN NOT NULL DEFAULT false,
    "max_allowed" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_plan_addons_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "commercial_plan_addons_plan_id_addon_id_key" ON "commercial_plan_addons"("plan_id", "addon_id");
CREATE INDEX IF NOT EXISTS "commercial_plan_addons_plan_id_idx" ON "commercial_plan_addons"("plan_id");
CREATE INDEX IF NOT EXISTS "commercial_plan_addons_addon_id_idx" ON "commercial_plan_addons"("addon_id");

-- 343. COMMERCIAL FEATURES
CREATE TABLE IF NOT EXISTS "commercial_features" (
    "id" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'workflow',
    "value_type" TEXT NOT NULL DEFAULT 'boolean',
    "default_value" JSONB NOT NULL DEFAULT 'false',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "dependencies" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_features_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "commercial_features_feature_key_key" ON "commercial_features"("feature_key");
CREATE INDEX IF NOT EXISTS "commercial_features_category_status_idx" ON "commercial_features"("category", "status");

-- 344. COMMERCIAL PLAN VERSIONS
CREATE TABLE IF NOT EXISTS "commercial_plan_versions" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "change_reason" TEXT,
    "snapshot" JSONB NOT NULL,
    "published_by_user_id" TEXT,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),

    CONSTRAINT "commercial_plan_versions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "commercial_plan_versions_plan_id_version_key" ON "commercial_plan_versions"("plan_id", "version");
CREATE INDEX IF NOT EXISTS "commercial_plan_versions_plan_id_published_at_idx" ON "commercial_plan_versions"("plan_id", "published_at");

-- Add Foreign Keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'saas_plans_product_id_fkey'
    ) THEN
        ALTER TABLE "saas_plans" ADD CONSTRAINT "saas_plans_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "commercial_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_prices_plan_id_fkey'
    ) THEN
        ALTER TABLE "commercial_prices" ADD CONSTRAINT "commercial_prices_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_prices_addon_id_fkey'
    ) THEN
        ALTER TABLE "commercial_prices" ADD CONSTRAINT "commercial_prices_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_addons_product_id_fkey'
    ) THEN
        ALTER TABLE "commercial_addons" ADD CONSTRAINT "commercial_addons_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "commercial_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_plan_addons_plan_id_fkey'
    ) THEN
        ALTER TABLE "commercial_plan_addons" ADD CONSTRAINT "commercial_plan_addons_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_plan_addons_addon_id_fkey'
    ) THEN
        ALTER TABLE "commercial_plan_addons" ADD CONSTRAINT "commercial_plan_addons_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'commercial_plan_versions_plan_id_fkey'
    ) THEN
        ALTER TABLE "commercial_plan_versions" ADD CONSTRAINT "commercial_plan_versions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
