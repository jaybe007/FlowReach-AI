-- ==============================================================================
-- FLOWREACH AI — PHASE 21, STAGE 13 MIGRATION
-- Enterprise Workflow Marketplace, Sharing & Community Templates
-- Models 324–335: Marketplace Templates, Versions, Categories, Tags,
--                 TemplateTags, Shares, Imports, Reviews, ReviewVotes,
--                 Reports, Moderation & Audit Ledgers
-- ==============================================================================

-- 324. Enterprise Workflow Marketplace Templates
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_templates" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "source_workflow_id" TEXT,
    "template_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "description" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "industry" TEXT NOT NULL DEFAULT 'general',
    "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "license_type" TEXT NOT NULL DEFAULT 'MIT_REUSABLE',
    "author_name" TEXT NOT NULL,
    "author_email" TEXT,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_community" BOOLEAN NOT NULL DEFAULT true,
    "active_version" TEXT NOT NULL DEFAULT '1.0.0',
    "total_imports" INTEGER NOT NULL DEFAULT 0,
    "unique_orgs_imported" INTEGER NOT NULL DEFAULT 0,
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "rating_average" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "required_integrations" JSONB NOT NULL DEFAULT '[]',
    "required_permissions" JSONB NOT NULL DEFAULT '[]',
    "estimated_complexity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "icon_url" TEXT,
    "banner_url" TEXT,
    "created_by_id" TEXT NOT NULL,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_templates_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_templates_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_template_key_key" ON "enterprise_workflow_marketplace_templates"("template_key");
CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_slug_key" ON "enterprise_workflow_marketplace_templates"("slug");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_organisation_id_status_idx" ON "enterprise_workflow_marketplace_templates"("organisation_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_visibility_status_idx" ON "enterprise_workflow_marketplace_templates"("visibility", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_department_category_idx" ON "enterprise_workflow_marketplace_templates"("department", "category");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_industry_idx" ON "enterprise_workflow_marketplace_templates"("industry");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_templates_rating_average_total_imports_idx" ON "enterprise_workflow_marketplace_templates"("rating_average", "total_imports");

-- 325. Enterprise Workflow Marketplace Versions
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_versions" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "version_code" INTEGER NOT NULL DEFAULT 1,
    "changelog" TEXT,
    "release_notes" TEXT,
    "workflow_graph_snapshot" JSONB NOT NULL,
    "node_count" INTEGER NOT NULL DEFAULT 0,
    "trigger_type" TEXT NOT NULL DEFAULT 'webhook',
    "is_deprecated" BOOLEAN NOT NULL DEFAULT false,
    "deprecation_reason" TEXT,
    "published_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_versions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_versions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_versions_template_id_version_key" ON "enterprise_workflow_marketplace_versions"("template_id", "version");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_versions_template_id_version_code_idx" ON "enterprise_workflow_marketplace_versions"("template_id", "version_code");

-- 326. Enterprise Workflow Marketplace Categories
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_categories_slug_key" ON "enterprise_workflow_marketplace_categories"("slug");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_categories_slug_is_active_idx" ON "enterprise_workflow_marketplace_categories"("slug", "is_active");

-- 327. Enterprise Workflow Marketplace Tags
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_tags" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_tags_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_tags_name_key" ON "enterprise_workflow_marketplace_tags"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_tags_slug_key" ON "enterprise_workflow_marketplace_tags"("slug");

-- 328. Enterprise Workflow Marketplace Template Tags
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_template_tags" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_template_tags_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_template_tags_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_marketplace_template_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "enterprise_workflow_marketplace_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_template_tags_template_id_tag_id_key" ON "enterprise_workflow_marketplace_template_tags"("template_id", "tag_id");

-- 329. Enterprise Workflow Marketplace Shares
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_shares" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "shared_by_org_id" TEXT NOT NULL,
    "shared_with_org_id" TEXT,
    "shared_with_user_id" TEXT,
    "permission_level" TEXT NOT NULL DEFAULT 'IMPORT',
    "expires_at" TIMESTAMP(3),
    "is_revoked" BOOLEAN NOT NULL DEFAULT false,
    "revoked_at" TIMESTAMP(3),
    "revoked_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_shares_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_shares_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "ew_mkt_share_tmpl_org_idx" ON "enterprise_workflow_marketplace_shares"("template_id", "shared_with_org_id");
CREATE INDEX IF NOT EXISTS "ew_mkt_share_tmpl_user_idx" ON "enterprise_workflow_marketplace_shares"("template_id", "shared_with_user_id");
CREATE INDEX IF NOT EXISTS "ew_mkt_share_org_revoked_idx" ON "enterprise_workflow_marketplace_shares"("shared_with_org_id", "is_revoked");

-- 330. Enterprise Workflow Marketplace Imports
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_imports" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "importing_org_id" TEXT NOT NULL,
    "imported_by_user_id" TEXT NOT NULL,
    "generated_workflow_id" TEXT NOT NULL,
    "applied_version" TEXT NOT NULL,
    "has_customizations" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_imports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_imports_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "enterprise_workflow_marketplace_imports_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_marketplace_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_imports_importing_org_id_template_id_idx" ON "enterprise_workflow_marketplace_imports"("importing_org_id", "template_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_imports_generated_workflow_id_idx" ON "enterprise_workflow_marketplace_imports"("generated_workflow_id");

-- 331. Enterprise Workflow Marketplace Reviews
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_reviews" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "user_name" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" VARCHAR(200),
    "comment" TEXT,
    "is_verified_import" BOOLEAN NOT NULL DEFAULT false,
    "helpful_count" INTEGER NOT NULL DEFAULT 0,
    "is_moderated" BOOLEAN NOT NULL DEFAULT false,
    "moderation_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_reviews_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_reviews_template_id_user_id_key" ON "enterprise_workflow_marketplace_reviews"("template_id", "user_id");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_reviews_template_id_moderation_status_idx" ON "enterprise_workflow_marketplace_reviews"("template_id", "moderation_status");

-- 332. Enterprise Workflow Marketplace Review Votes
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_review_votes" (
    "id" TEXT NOT NULL,
    "review_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_helpful" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_review_votes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_review_votes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "enterprise_workflow_marketplace_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_review_votes_review_id_user_id_key" ON "enterprise_workflow_marketplace_review_votes"("review_id", "user_id");

-- 333. Enterprise Workflow Marketplace Reports
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_reports" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "reporting_org_id" TEXT NOT NULL,
    "reporting_user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "resolved_at" TIMESTAMP(3),
    "resolved_by_id" TEXT,
    "resolution_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_reports_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_reports_template_id_status_idx" ON "enterprise_workflow_marketplace_reports"("template_id", "status");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_reports_status_created_at_idx" ON "enterprise_workflow_marketplace_reports"("status", "created_at");

-- 334. Enterprise Workflow Marketplace Moderation
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_moderations" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "moderator_user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "previous_status" TEXT NOT NULL,
    "new_status" TEXT NOT NULL,
    "comments" TEXT,
    "validation_score" INTEGER NOT NULL DEFAULT 100,
    "security_check_passed" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_moderations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "enterprise_workflow_marketplace_moderations_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_moderations_template_id_created_at_idx" ON "enterprise_workflow_marketplace_moderations"("template_id", "created_at");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_moderations_moderator_user_id_action_idx" ON "enterprise_workflow_marketplace_moderations"("moderator_user_id", "action");

-- 335. Enterprise Workflow Marketplace Audit
CREATE TABLE IF NOT EXISTS "enterprise_workflow_marketplace_audits" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "template_id" TEXT,
    "event" TEXT NOT NULL,
    "details" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_audits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_audits_organisation_id_event_idx" ON "enterprise_workflow_marketplace_audits"("organisation_id", "event");
CREATE INDEX IF NOT EXISTS "enterprise_workflow_marketplace_audits_template_id_created_at_idx" ON "enterprise_workflow_marketplace_audits"("template_id", "created_at");
