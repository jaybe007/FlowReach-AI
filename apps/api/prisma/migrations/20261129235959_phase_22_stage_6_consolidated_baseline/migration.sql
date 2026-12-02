-- ==============================================================================
-- FLOWREACH AI — OPTION C CONSOLIDATED BASELINE MIGRATION (PHASES 1 - 22 STAGE 6)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- Models: 1 - 366 (Pre-Stage 7 Baseline)
-- Purpose: Resolves MIG-02 (incomplete Phase 1-20 history & Stage 5 / 5.1.2 order)
--          for clean fresh-install PostgreSQL 15/16 deployments, while preserving
--          20261130_phase_22_stage_7_tax_compliance as the pending Stage 7 step.
-- Generated cleanly in pure UTF-8 (no BOM) via `prisma migrate diff`.
-- ==============================================================================
-- CreateEnum
CREATE TYPE "OrganisationStatus" AS ENUM ('active', 'suspended', 'delinquent', 'pending_verification');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('active', 'invited', 'suspended');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('pending', 'accepted', 'expired', 'canceled');

-- CreateTable
CREATE TABLE "organisations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "country_code" TEXT NOT NULL DEFAULT 'NG',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" "OrganisationStatus" NOT NULL DEFAULT 'active',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "organisations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "phone" TEXT,
    "avatar_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_super_admin" BOOLEAN NOT NULL DEFAULT false,
    "is_email_verified" BOOLEAN NOT NULL DEFAULT false,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "mfa_secret" TEXT,
    "mfa_recovery_codes" JSONB,
    "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "password_changed_at" TIMESTAMP(3),
    "last_login_at" TIMESTAMP(3),
    "last_login_ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisation_members" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "MemberStatus" NOT NULL DEFAULT 'active',
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organisation_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "is_system_role" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "is_revoked" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verification_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisation_invitations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "invited_by_id" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'pending',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organisation_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resource_id" TEXT,
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_categories" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "parent_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "phone_prefix" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geographic_locations" (
    "id" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'city',
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "parent_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "geographic_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_searches" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "query_text" TEXT NOT NULL,
    "natural_query" TEXT,
    "provider_code" TEXT NOT NULL DEFAULT 'google_places',
    "country_code" TEXT,
    "city_or_region" TEXT,
    "category_code" TEXT,
    "radius_meters" INTEGER NOT NULL DEFAULT 5000,
    "filters" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'queued',
    "total_found" INTEGER NOT NULL DEFAULT 0,
    "imported_count" INTEGER NOT NULL DEFAULT 0,
    "cost_usd" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "execution_time_ms" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "discovery_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_search_jobs" (
    "id" TEXT NOT NULL,
    "search_id" TEXT NOT NULL,
    "bullmq_job_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "progress_percent" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discovery_search_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legal_name" TEXT,
    "normalized_name" TEXT NOT NULL,
    "description" TEXT,
    "primary_category_code" TEXT,
    "website" TEXT,
    "normalized_domain" TEXT,
    "phone_raw" TEXT,
    "phone_e164" TEXT,
    "public_email" TEXT,
    "formatted_address" TEXT,
    "street_address" TEXT,
    "city" TEXT,
    "state_or_region" TEXT,
    "postal_code" TEXT,
    "country_code" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "rating" DOUBLE PRECISION,
    "review_count" INTEGER,
    "operating_status" TEXT NOT NULL DEFAULT 'OPERATIONAL',
    "business_size" TEXT,
    "opening_hours" JSONB NOT NULL DEFAULT '{}',
    "social_links" JSONB NOT NULL DEFAULT '{}',
    "verification_status" TEXT NOT NULL DEFAULT 'provider_confirmed',
    "is_enriched" BOOLEAN NOT NULL DEFAULT false,
    "confidence_score" INTEGER NOT NULL DEFAULT 80,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_search_results" (
    "id" TEXT NOT NULL,
    "search_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "relevance_rank" INTEGER NOT NULL DEFAULT 0,
    "is_new_discovery" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_search_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_provider_records" (
    "id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "provider_code" TEXT NOT NULL,
    "provider_reference" TEXT NOT NULL,
    "raw_payload" JSONB NOT NULL DEFAULT '{}',
    "attribution" JSONB NOT NULL DEFAULT '{}',
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_provider_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_enrichment_records" (
    "id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "domain_checked" TEXT,
    "domain_status" TEXT NOT NULL DEFAULT 'unknown',
    "has_mx_records" BOOLEAN NOT NULL DEFAULT false,
    "mx_hostnames" JSONB NOT NULL DEFAULT '[]',
    "extracted_emails" JSONB NOT NULL DEFAULT '[]',
    "extracted_phones" JSONB NOT NULL DEFAULT '[]',
    "contact_page_url" TEXT,
    "ssrf_passed" BOOLEAN NOT NULL DEFAULT true,
    "enriched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_enrichment_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_businesses" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "assigned_user_id" TEXT,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "relevance_status" TEXT NOT NULL DEFAULT 'relevant',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saved_businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prospect_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "converted_by_user_id" TEXT NOT NULL,
    "assigned_user_id" TEXT,
    "lead_stage" TEXT NOT NULL DEFAULT 'new',
    "lead_score" INTEGER NOT NULL DEFAULT 50,
    "custom_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prospect_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_usage_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider_code" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "request_count" INTEGER NOT NULL DEFAULT 1,
    "success_count" INTEGER NOT NULL DEFAULT 1,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "estimated_cost_usd" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "billed_period" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provider_usage_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_pipelines" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_pipelines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pipeline_stages" (
    "id" TEXT NOT NULL,
    "pipeline_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "color" TEXT NOT NULL DEFAULT '#3b82f6',
    "win_probability" INTEGER NOT NULL DEFAULT 10,
    "is_won" BOOLEAN NOT NULL DEFAULT false,
    "is_lost" BOOLEAN NOT NULL DEFAULT false,
    "requirements" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pipeline_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "business_profile_id" TEXT,
    "pipeline_id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "contact_name" TEXT,
    "business_email" TEXT,
    "business_phone" TEXT,
    "website" TEXT,
    "industry" TEXT,
    "category_code" TEXT,
    "country_code" TEXT NOT NULL DEFAULT 'NG',
    "state_or_region" TEXT,
    "city" TEXT,
    "physical_address" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "status" TEXT NOT NULL DEFAULT 'open',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "lead_score" INTEGER NOT NULL DEFAULT 50,
    "score_classification" TEXT NOT NULL DEFAULT 'moderate',
    "score_reasoning" TEXT,
    "estimated_value" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "assigned_user_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "expected_close_date" TIMESTAMP(3),
    "last_interaction_at" TIMESTAMP(3),
    "next_follow_up_at" TIMESTAMP(3),
    "notes" TEXT,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "custom_fields" JSONB NOT NULL DEFAULT '{}',
    "is_suppressed" BOOLEAN NOT NULL DEFAULT false,
    "suppression_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_contacts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "job_title" TEXT,
    "department" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "preferred_channel" TEXT NOT NULL DEFAULT 'email',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "consent_status" TEXT NOT NULL DEFAULT 'implied',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_stage_history" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "from_stage_id" TEXT,
    "to_stage_id" TEXT NOT NULL,
    "changed_by_id" TEXT NOT NULL,
    "reason" TEXT,
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_stage_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ideal_customer_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT true,
    "target_industries" JSONB NOT NULL DEFAULT '[]',
    "target_countries" JSONB NOT NULL DEFAULT '[]',
    "target_locations" JSONB NOT NULL DEFAULT '[]',
    "business_sizes" JSONB NOT NULL DEFAULT '[]',
    "min_revenue" DOUBLE PRECISION,
    "max_revenue" DOUBLE PRECISION,
    "require_website" BOOLEAN NOT NULL DEFAULT false,
    "require_phone" BOOLEAN NOT NULL DEFAULT false,
    "excluded_industries" JSONB NOT NULL DEFAULT '[]',
    "excluded_locations" JSONB NOT NULL DEFAULT '[]',
    "scoring_weights" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ideal_customer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_qualification_assessments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "icp_id" TEXT,
    "overall_score" INTEGER NOT NULL DEFAULT 50,
    "score_classification" TEXT NOT NULL DEFAULT 'moderate',
    "fit_score" INTEGER NOT NULL DEFAULT 50,
    "engagement_score" INTEGER NOT NULL DEFAULT 50,
    "readiness_score" INTEGER NOT NULL DEFAULT 50,
    "reasoning_summary" TEXT NOT NULL,
    "supporting_evidence" JSONB NOT NULL DEFAULT '[]',
    "suggested_questions" JSONB NOT NULL DEFAULT '[]',
    "recommended_next_action" TEXT,
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "evaluated_by_id" TEXT,

    CONSTRAINT "lead_qualification_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_tasks" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "assigned_user_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "task_type" TEXT NOT NULL DEFAULT 'follow_up',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "due_date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_interactions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "contact_id" TEXT,
    "user_id" TEXT,
    "interaction_type" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "outcome" TEXT,
    "next_action" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_interactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_message_drafts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "contact_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "message_type" TEXT NOT NULL,
    "tone" TEXT NOT NULL DEFAULT 'professional',
    "subject" TEXT NOT NULL,
    "body_html" TEXT NOT NULL,
    "body_text" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_message_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_duplicate_matches" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "primary_lead_id" TEXT NOT NULL,
    "duplicate_lead_id" TEXT NOT NULL,
    "match_score" INTEGER NOT NULL DEFAULT 80,
    "match_reasons" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'pending_review',
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_duplicate_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_documents" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "uploaded_by_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_key" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL,
    "document_type" TEXT NOT NULL DEFAULT 'supporting',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crm_notifications" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crm_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_bots" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "bot_name" TEXT NOT NULL,
    "bot_username" TEXT NOT NULL,
    "encrypted_token" TEXT NOT NULL,
    "token_iv" TEXT NOT NULL,
    "webhook_url" TEXT,
    "webhook_secret" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "last_update_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_bots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_user_links" (
    "id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "telegram_username" TEXT,
    "telegram_first_name" TEXT,
    "telegram_last_name" TEXT,
    "user_id" TEXT NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT true,
    "linked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_interaction_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_user_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_linking_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "telegram_user_id" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_consumed" BOOLEAN NOT NULL DEFAULT false,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_linking_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_organisation_contexts" (
    "id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "active_organisation_id" TEXT NOT NULL,
    "last_switched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_organisation_contexts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_conversation_states" (
    "id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "flow_type" TEXT NOT NULL,
    "current_step" TEXT NOT NULL,
    "state_payload" JSONB NOT NULL DEFAULT '{}',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_conversation_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_update_logs" (
    "id" TEXT NOT NULL,
    "update_id" BIGINT NOT NULL,
    "bot_id" TEXT NOT NULL,
    "update_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'processed',
    "error_message" TEXT,
    "processed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_update_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_message_logs" (
    "id" TEXT NOT NULL,
    "bot_id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "chat_id" TEXT NOT NULL,
    "message_text" TEXT,
    "command" TEXT,
    "tool_calls" JSONB,
    "status_code" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_message_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_notification_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "telegram_user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_assignments" BOOLEAN NOT NULL DEFAULT true,
    "task_reminders" BOOLEAN NOT NULL DEFAULT true,
    "pipeline_changes" BOOLEAN NOT NULL DEFAULT true,
    "discovery_completions" BOOLEAN NOT NULL DEFAULT true,
    "quiet_hours_enabled" BOOLEAN NOT NULL DEFAULT false,
    "quiet_hours_start" TEXT DEFAULT '22:00',
    "quiet_hours_end" TEXT DEFAULT '07:00',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agents" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "supported_tasks" JSONB NOT NULL DEFAULT '[]',
    "system_prompt" TEXT NOT NULL,
    "model_config" JSONB NOT NULL DEFAULT '{"model": "gpt-4o-mini", "temperature": 0.2, "maxTokens": 2000}',
    "token_limit_per_run" INTEGER NOT NULL DEFAULT 4000,
    "execution_timeout_ms" INTEGER NOT NULL DEFAULT 60000,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_agents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_tools" (
    "id" TEXT NOT NULL,
    "agent_id" TEXT NOT NULL,
    "tool_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "input_schema" JSONB NOT NULL,
    "output_schema" JSONB NOT NULL,
    "required_permission" TEXT NOT NULL,
    "risk_category" TEXT NOT NULL,
    "timeout_ms" INTEGER NOT NULL DEFAULT 30000,
    "rate_limit_per_minute" INTEGER NOT NULL DEFAULT 60,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_agent_tools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_executions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "agent_id" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "plan" JSONB,
    "result_summary" TEXT,
    "result_payload" JSONB,
    "total_tokens" INTEGER NOT NULL DEFAULT 0,
    "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
    "completion_tokens" INTEGER NOT NULL DEFAULT 0,
    "estimated_cost_usd" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_agent_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_tasks" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "task_index" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "tool_name" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "dependencies" JSONB NOT NULL DEFAULT '[]',
    "input_payload" JSONB NOT NULL DEFAULT '{}',
    "output_payload" JSONB,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_agent_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_task_steps" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "task_id" TEXT,
    "step_index" INTEGER NOT NULL,
    "action_type" TEXT NOT NULL,
    "tool_name" TEXT,
    "input_data" JSONB,
    "output_data" JSONB,
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_agent_task_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_conversations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT,
    "channel" TEXT NOT NULL DEFAULT 'web',
    "channel_session_id" TEXT,
    "active_agent_key" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_conversation_messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tool_calls" JSONB,
    "tool_call_id" TEXT,
    "name" TEXT,
    "tokens" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_conversation_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_context_memories" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "memory_key" TEXT NOT NULL,
    "memory_type" TEXT NOT NULL DEFAULT 'ephemeral',
    "memory_value" JSONB NOT NULL,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_context_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_model_configurations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "model_key" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'openai',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "cost_per_prompt_token_usd" DECIMAL(10,8) NOT NULL DEFAULT 0.00000015,
    "cost_per_completion_token_usd" DECIMAL(10,8) NOT NULL DEFAULT 0.00000060,
    "max_context_tokens" INTEGER NOT NULL DEFAULT 128000,
    "max_output_tokens" INTEGER NOT NULL DEFAULT 4096,
    "temperature" DOUBLE PRECISION NOT NULL DEFAULT 0.2,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_usage_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "agent_key" TEXT,
    "model_used" TEXT NOT NULL,
    "request_type" TEXT NOT NULL,
    "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
    "completion_tokens" INTEGER NOT NULL DEFAULT 0,
    "total_tokens" INTEGER NOT NULL DEFAULT 0,
    "estimated_cost_usd" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "execution_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'success',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_usage_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_workflows" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "trigger_type" TEXT NOT NULL,
    "trigger_config" JSONB NOT NULL DEFAULT '{}',
    "steps_definition" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "automation_workflows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_workflow_versions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "definition_snapshot" JSONB NOT NULL,
    "published_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "automation_workflow_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_executions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "trigger_payload" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "automation_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_execution_steps" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "step_key" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "input_payload" JSONB NOT NULL DEFAULT '{}',
    "output_payload" JSONB,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "automation_execution_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_approvals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "requested_by_id" TEXT,
    "assigned_approver_role" TEXT NOT NULL DEFAULT 'admin',
    "action_type" TEXT NOT NULL,
    "risk_category" TEXT NOT NULL DEFAULT 'category_c_high_impact',
    "target_entity" TEXT NOT NULL,
    "target_entity_id" TEXT,
    "proposed_payload" JSONB NOT NULL,
    "agent_execution_id" TEXT,
    "workflow_execution_id" TEXT,
    "step_key" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewed_by_id" TEXT,
    "review_notes" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "automation_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "automation_templates" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "trigger_config" JSONB NOT NULL,
    "steps_definition" JSONB NOT NULL,
    "is_recommended" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "automation_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_channel_accounts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "sender_identifier" TEXT NOT NULL,
    "credentials_encrypted" TEXT NOT NULL,
    "credentials_iv" TEXT NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "daily_sending_limit" INTEGER NOT NULL DEFAULT 100,
    "sent_today_count" INTEGER NOT NULL DEFAULT 0,
    "last_sent_reset_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_channel_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_campaigns" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" TEXT NOT NULL,
    "target_criteria" JSONB NOT NULL DEFAULT '{}',
    "channels" JSONB NOT NULL DEFAULT '["email"]',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "daily_sending_limit" INTEGER NOT NULL DEFAULT 50,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "sending_window_start" TEXT NOT NULL DEFAULT '09:00',
    "sending_window_end" TEXT NOT NULL DEFAULT '17:00',
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "approval_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_campaign_steps" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "step_number" INTEGER NOT NULL,
    "channel" TEXT NOT NULL,
    "delay_days" INTEGER NOT NULL DEFAULT 0,
    "subject_template" TEXT,
    "body_template" TEXT NOT NULL,
    "tone" TEXT NOT NULL DEFAULT 'professional',
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_campaign_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_campaign_leads" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "contact_id" TEXT,
    "current_step_number" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'enrolled',
    "last_sent_at" TIMESTAMP(3),
    "next_scheduled_at" TIMESTAMP(3),
    "enrolled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_campaign_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_conversations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "contact_id" TEXT,
    "primary_channel" TEXT NOT NULL,
    "channel_session_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigned_user_id" TEXT,
    "last_message_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_message_preview" TEXT,
    "last_reply_classification" TEXT,
    "unread_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "channel" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "sender_identifier" TEXT NOT NULL,
    "recipient_identifier" TEXT NOT NULL,
    "subject" TEXT,
    "content_text" TEXT NOT NULL,
    "content_html" TEXT,
    "media_urls" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'sent',
    "provider_message_id" TEXT,
    "campaign_id" TEXT,
    "campaign_step_number" INTEGER,
    "reply_classification" TEXT,
    "error_message" TEXT,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "delivered_at" TIMESTAMP(3),
    "read_at" TIMESTAMP(3),

    CONSTRAINT "communication_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_message_events" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "raw_payload" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_message_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_templates" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "variable_tokens" JSONB NOT NULL DEFAULT '[]',
    "is_approved_for_whatsapp" BOOLEAN NOT NULL DEFAULT false,
    "whatsapp_template_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_suppressions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_suppressions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_consents" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "identifier" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "opt_in_status" TEXT NOT NULL DEFAULT 'opted_in',
    "consent_source" TEXT NOT NULL,
    "consented_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_webhook_events" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "event_id" TEXT,
    "payload" JSONB NOT NULL,
    "is_processed" BOOLEAN NOT NULL DEFAULT false,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_analytics" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT,
    "date" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "attempted_count" INTEGER NOT NULL DEFAULT 0,
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "delivered_count" INTEGER NOT NULL DEFAULT 0,
    "read_count" INTEGER NOT NULL DEFAULT 0,
    "reply_count" INTEGER NOT NULL DEFAULT 0,
    "positive_reply_count" INTEGER NOT NULL DEFAULT 0,
    "bounce_count" INTEGER NOT NULL DEFAULT 0,
    "unsubscribe_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_opportunities" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "pipeline_id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "estimated_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "win_probability" INTEGER NOT NULL DEFAULT 10,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigned_user_id" TEXT,
    "expected_close_date" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),
    "loss_reason" TEXT,
    "loss_competitor" TEXT,
    "loss_feedback" TEXT,
    "opportunity_score" INTEGER NOT NULL DEFAULT 50,
    "score_confidence" INTEGER NOT NULL DEFAULT 70,
    "requirements" JSONB NOT NULL DEFAULT '[]',
    "budget" DECIMAL(15,2),
    "competitors" JSONB NOT NULL DEFAULT '[]',
    "next_action" TEXT,
    "next_follow_up_date" TIMESTAMP(3),
    "onboarding_status" TEXT NOT NULL DEFAULT 'not_started',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_opportunity_history" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "from_stage_id" TEXT,
    "to_stage_id" TEXT NOT NULL,
    "changed_by_id" TEXT NOT NULL,
    "reason" TEXT,
    "notes" TEXT,
    "deal_value" DECIMAL(15,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_opportunity_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_products_services" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "unit_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "tax_rate" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "billing_frequency" TEXT NOT NULL DEFAULT 'one_off',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_products_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_opportunity_products" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "product_id" TEXT,
    "name" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1.0,
    "unit_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "total_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,

    CONSTRAINT "sales_opportunity_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_proposal_templates" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" TEXT NOT NULL,
    "default_sections" JSONB NOT NULL DEFAULT '[]',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_proposal_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_proposals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "template_id" TEXT,
    "proposal_number" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "total_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "executive_summary" TEXT,
    "scope_of_work" TEXT,
    "deliverables" JSONB NOT NULL DEFAULT '[]',
    "timeline" TEXT,
    "terms_and_conditions" TEXT,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "created_by_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "sent_at" TIMESTAMP(3),
    "accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_quotations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "proposal_id" TEXT,
    "quotation_number" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "subtotal" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "discount_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "tax_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "grand_total" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "valid_until" TIMESTAMP(3),
    "payment_terms" TEXT NOT NULL DEFAULT '30_days_net',
    "delivery_terms" TEXT,
    "notes" TEXT,
    "created_by_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_quotations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_quotation_items" (
    "id" TEXT NOT NULL,
    "quotation_id" TEXT NOT NULL,
    "product_id" TEXT,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1.0,
    "unit_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "tax_rate" DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    "line_total" DECIMAL(15,2) NOT NULL DEFAULT 0.0,

    CONSTRAINT "sales_quotation_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_discount_requests" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "quotation_id" TEXT NOT NULL,
    "original_price" DECIMAL(15,2) NOT NULL,
    "proposed_price" DECIMAL(15,2) NOT NULL,
    "discount_percent" DECIMAL(5,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "requested_by_id" TEXT NOT NULL,
    "approved_by_id" TEXT,
    "decision_notes" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_discount_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_negotiations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "customer_objections" JSONB NOT NULL DEFAULT '[]',
    "talking_points" JSONB NOT NULL DEFAULT '[]',
    "next_action_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_negotiations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_contracts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "proposal_id" TEXT,
    "contract_number" TEXT NOT NULL,
    "contract_type" TEXT NOT NULL DEFAULT 'service_agreement',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "contract_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "renewal_date" TIMESTAMP(3),
    "payment_terms" TEXT NOT NULL DEFAULT '30_days_net',
    "sign_provider" TEXT NOT NULL DEFAULT 'flowreach_internal',
    "signed_at" TIMESTAMP(3),
    "responsible_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_onboarding_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "contract_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending_handover',
    "assigned_account_manager_id" TEXT,
    "deal_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "deliverables" JSONB NOT NULL DEFAULT '[]',
    "payment_milestones" JSONB NOT NULL DEFAULT '[]',
    "special_requirements" TEXT,
    "kickoff_date" TIMESTAMP(3),
    "target_completion_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_onboarding_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_targets" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "period_date" TEXT NOT NULL,
    "target_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "target_deals" INTEGER NOT NULL DEFAULT 0,
    "achieved_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "achieved_deals" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_forecast_snapshots" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "pipeline_id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "unweighted_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "weighted_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "contracted_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "won_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "lost_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "confidence_score" INTEGER NOT NULL DEFAULT 75,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "snapshot_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_forecast_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_accounts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "customer_number" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "industry" TEXT,
    "website" TEXT,
    "country_code" TEXT NOT NULL DEFAULT 'NG',
    "city" TEXT,
    "customer_status" TEXT NOT NULL DEFAULT 'active',
    "classification" TEXT NOT NULL DEFAULT 'standard',
    "health_score" INTEGER NOT NULL DEFAULT 85,
    "health_classification" TEXT NOT NULL DEFAULT 'healthy',
    "assigned_account_manager_id" TEXT,
    "assigned_csm_id" TEXT,
    "contract_renewal_date" TIMESTAMP(3),
    "mrr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "arr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "portal_enabled" BOOLEAN NOT NULL DEFAULT true,
    "portal_access_code" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_contacts" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "job_title" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "portal_role" TEXT NOT NULL DEFAULT 'viewer',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_success_assignments" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "customer_success_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_onboarding_templates" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "stages" JSONB NOT NULL DEFAULT '[]',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_onboarding_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_onboarding_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "template_id" TEXT,
    "opportunity_id" TEXT,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "current_stage_index" INTEGER NOT NULL DEFAULT 1,
    "progress_percent" INTEGER NOT NULL DEFAULT 0,
    "target_completion_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "blockers" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_onboarding_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_onboarding_tasks" (
    "id" TEXT NOT NULL,
    "onboarding_record_id" TEXT NOT NULL,
    "stage_index" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "is_milestone" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "due_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "assigned_user_id" TEXT,

    CONSTRAINT "customer_onboarding_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_health_history" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "health_score" INTEGER NOT NULL,
    "health_classification" TEXT NOT NULL,
    "factors" JSONB NOT NULL DEFAULT '{}',
    "reason" TEXT,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_health_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_support_tickets" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "contact_id" TEXT,
    "ticket_number" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'technical_support',
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'new',
    "channel" TEXT NOT NULL DEFAULT 'web',
    "assigned_agent_id" TEXT,
    "sla_hours" INTEGER NOT NULL DEFAULT 24,
    "sla_due_at" TIMESTAMP(3),
    "is_sla_breached" BOOLEAN NOT NULL DEFAULT false,
    "resolved_at" TIMESTAMP(3),
    "resolution_notes" TEXT,
    "ai_classification" JSONB,
    "ai_suggested_response" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_support_comments" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "user_id" TEXT,
    "author_type" TEXT NOT NULL DEFAULT 'agent',
    "author_name" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_support_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_knowledge_articles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "is_customer_visible" BOOLEAN NOT NULL DEFAULT true,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "version_number" INTEGER NOT NULL DEFAULT 1,
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "author_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_knowledge_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_surveys" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "surveyType" TEXT NOT NULL,
    "questions" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_surveys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_feedback_responses" (
    "id" TEXT NOT NULL,
    "survey_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "contact_email" TEXT,
    "score" INTEGER NOT NULL,
    "feedback_text" TEXT,
    "sentiment" TEXT,
    "ai_analysis" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_feedback_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_retention_assessments" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "churn_risk_score" INTEGER NOT NULL,
    "risk_classification" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 75,
    "riskFactors" JSONB NOT NULL DEFAULT '[]',
    "recommendedInterventions" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'active',
    "assessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_retention_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_renewals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "renewal_date" TIMESTAMP(3) NOT NULL,
    "renewal_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "renewal_status" TEXT NOT NULL DEFAULT 'upcoming',
    "reminders_sent" JSONB NOT NULL DEFAULT '[]',
    "assigned_user_id" TEXT,
    "renewal_opportunity_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_renewals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_expansion_opportunities" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "expansionType" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "estimated_value" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "rationale" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 75,
    "status" TEXT NOT NULL DEFAULT 'identified',
    "converted_opportunity_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_expansion_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_portal_sessions" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "contact_email" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_portal_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "event_category" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "user_id" TEXT,
    "properties" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_metric_definitions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "metric_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "formula_type" TEXT NOT NULL,
    "numerator" TEXT,
    "denominator" TEXT,
    "unit" TEXT NOT NULL DEFAULT 'count',
    "owner_role" TEXT,
    "target_value" DECIMAL(15,2),
    "warning_threshold" DECIMAL(15,2),
    "critical_threshold" DECIMAL(15,2),
    "freshness_interval_minutes" INTEGER NOT NULL DEFAULT 60,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_metric_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_snapshots" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "period_type" TEXT NOT NULL,
    "period_date" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "metrics" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "freshness_timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_report_definitions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "dimensions" JSONB NOT NULL DEFAULT '[]',
    "metrics" JSONB NOT NULL DEFAULT '[]',
    "filters" JSONB NOT NULL DEFAULT '{}',
    "chart_type" TEXT NOT NULL DEFAULT 'bar',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_report_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_report_schedules" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "report_definition_id" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "recipients" JSONB NOT NULL DEFAULT '[]',
    "format" TEXT NOT NULL DEFAULT 'csv',
    "last_sent_at" TIMESTAMP(3),
    "next_run_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "delivery_history" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_report_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_ai_question_logs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "detected_intent" TEXT NOT NULL,
    "resolved_metrics" JSONB NOT NULL DEFAULT '[]',
    "applied_filters" JSONB NOT NULL DEFAULT '{}',
    "generated_summary" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL DEFAULT 85,
    "data_freshness" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "latency_ms" INTEGER NOT NULL DEFAULT 0,
    "is_safe" BOOLEAN NOT NULL DEFAULT true,
    "flagged_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_ai_question_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_data_quality_logs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "check_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'healthy',
    "issues_count" INTEGER NOT NULL DEFAULT 0,
    "details" JSONB NOT NULL DEFAULT '{}',
    "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_data_quality_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_plans" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'standard',
    "pricing_model" TEXT NOT NULL DEFAULT 'tiered',
    "monthly_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "quarterly_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "annual_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "trial_duration_days" INTEGER NOT NULL DEFAULT 14,
    "grace_period_days" INTEGER NOT NULL DEFAULT 3,
    "features" JSONB NOT NULL DEFAULT '[]',
    "limits" JSONB NOT NULL DEFAULT '{}',
    "support_level" TEXT NOT NULL DEFAULT 'standard',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "product_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "version" INTEGER NOT NULL DEFAULT 1,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "is_custom" BOOLEAN NOT NULL DEFAULT false,
    "market" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_subscriptions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'trial',
    "billing_cycle" TEXT NOT NULL DEFAULT 'monthly',
    "current_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "start_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "current_period_start" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "current_period_end" TIMESTAMP(3) NOT NULL,
    "trial_start_date" TIMESTAMP(3),
    "trial_end_date" TIMESTAMP(3),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "cancelled_at" TIMESTAMP(3),
    "cancellation_reason" TEXT,
    "payment_provider" TEXT,
    "payment_method_token" TEXT,
    "last_payment_status" TEXT,
    "last_payment_date" TIMESTAMP(3),
    "plan_version_number" INTEGER NOT NULL DEFAULT 1,
    "price_id" TEXT,
    "suspension_reason" TEXT,
    "suspended_at" TIMESTAMP(3),
    "reactivated_at" TIMESTAMP(3),
    "auto_renew" BOOLEAN NOT NULL DEFAULT true,
    "renewed_at" TIMESTAMP(3),
    "renewal_count" INTEGER NOT NULL DEFAULT 0,
    "termination_reason" TEXT,
    "terminated_at" TIMESTAMP(3),
    "is_grandfathered" BOOLEAN NOT NULL DEFAULT false,
    "provisioning_status" TEXT NOT NULL DEFAULT 'PENDING',
    "provisioned_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_subscription_history" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "from_plan_id" TEXT,
    "to_plan_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "previous_status" TEXT,
    "new_status" TEXT NOT NULL,
    "prorated_amount" DECIMAL(15,2),
    "reason" TEXT,
    "performed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_subscription_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_entitlements" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "feature_key" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_override" BOOLEAN NOT NULL DEFAULT false,
    "override_reason" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_entitlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_usage_ledger" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "category" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "quantity" DECIMAL(15,4) NOT NULL DEFAULT 1.0,
    "unit" TEXT NOT NULL DEFAULT 'count',
    "idempotency_key" TEXT,
    "source_event_id" TEXT,
    "billing_period" TEXT NOT NULL,
    "is_billable" BOOLEAN NOT NULL DEFAULT true,
    "unit_cost_usd" DECIMAL(10,6) NOT NULL DEFAULT 0.0,
    "total_cost_usd" DECIMAL(10,6) NOT NULL DEFAULT 0.0,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_usage_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_usage_summaries" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "billing_period" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "consumed_quantity" DECIMAL(15,4) NOT NULL DEFAULT 0.0,
    "included_allowance" DECIMAL(15,4) NOT NULL DEFAULT 0.0,
    "overage_quantity" DECIMAL(15,4) NOT NULL DEFAULT 0.0,
    "overage_rate" DECIMAL(10,4) NOT NULL DEFAULT 0.0,
    "overage_charge" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "is_threshold_alert_sent" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_usage_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_invoices" (
    "id" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "type" TEXT NOT NULL DEFAULT 'subscription',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "subtotal" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "discount_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "tax_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "total_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "paid_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "billing_period_start" TIMESTAMP(3),
    "billing_period_end" TIMESTAMP(3),
    "due_date" TIMESTAMP(3) NOT NULL,
    "paid_at" TIMESTAMP(3),
    "payment_provider" TEXT,
    "payment_reference" TEXT,
    "billing_address" JSONB NOT NULL DEFAULT '{}',
    "notes" TEXT,
    "subtotal_minor_units" BIGINT NOT NULL DEFAULT 0,
    "discount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "tax_minor_units" BIGINT NOT NULL DEFAULT 0,
    "total_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_paid_minor_units" BIGINT NOT NULL DEFAULT 0,
    "balance_due_minor_units" BIGINT NOT NULL DEFAULT 0,
    "immutable_snapshot" JSONB,
    "snapshot_hash" TEXT,
    "source_event_type" TEXT,
    "source_event_id" TEXT,
    "issued_at" TIMESTAMP(3),
    "voided_at" TIMESTAMP(3),
    "pdf_document_url" TEXT,
    "pdf_generated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_invoice_items" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1.0,
    "unit_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "itemType" TEXT NOT NULL DEFAULT 'plan',
    "unit_price_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "discount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "metadata" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "saas_invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_payments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "subscription_id" TEXT,
    "provider" TEXT NOT NULL,
    "provider_reference" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "payment_method" TEXT,
    "payment_channel" TEXT,
    "customer_email" TEXT NOT NULL,
    "gateway_response" JSONB NOT NULL DEFAULT '{}',
    "error_message" TEXT,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_payment_webhook_events" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_processed" BOOLEAN NOT NULL DEFAULT false,
    "processed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_payment_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_coupons" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "discount_type" TEXT NOT NULL,
    "discount_value" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "duration" TEXT NOT NULL DEFAULT 'once',
    "duration_in_months" INTEGER,
    "max_redemptions" INTEGER,
    "times_redeemed" INTEGER NOT NULL DEFAULT 0,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_until" TIMESTAMP(3),
    "applicable_plans" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_coupon_redemptions" (
    "id" TEXT NOT NULL,
    "coupon_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "discount_amount" DECIMAL(15,2) NOT NULL,
    "redeemed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_coupon_redemptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_tax_configurations" (
    "id" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "state_or_province" TEXT,
    "tax_name" TEXT NOT NULL,
    "tax_rate" DECIMAL(5,2) NOT NULL,
    "is_inclusive" BOOLEAN NOT NULL DEFAULT false,
    "tax_registration_number" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_tax_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saas_operating_costs" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "cost_category" TEXT NOT NULL,
    "measured_cost" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "estimated_cost" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_operating_costs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "user_id" TEXT,
    "event_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'info',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "resource" TEXT,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_alerts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'open',
    "source" TEXT NOT NULL DEFAULT 'system',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "resolved_at" TIMESTAMP(3),
    "resolved_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_incidents" (
    "id" TEXT NOT NULL,
    "reference_number" TEXT NOT NULL,
    "organisation_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'detection',
    "assigned_investigator_id" TEXT,
    "containment_notes" TEXT,
    "resolution_notes" TEXT,
    "closed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_incidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_incident_actions" (
    "id" TEXT NOT NULL,
    "incident_id" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "performed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_incident_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_policies" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "status" TEXT NOT NULL DEFAULT 'published',
    "content" TEXT NOT NULL,
    "owner" TEXT NOT NULL DEFAULT 'Chief Information Security Officer',
    "effective_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_compliance_controls" (
    "id" TEXT NOT NULL,
    "framework" TEXT NOT NULL,
    "control_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'implemented',
    "owner" TEXT NOT NULL DEFAULT 'Security Operations',
    "evidence_notes" TEXT,
    "last_reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "next_review_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_compliance_controls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_vendor_records" (
    "id" TEXT NOT NULL,
    "vendor_name" TEXT NOT NULL,
    "service_category" TEXT NOT NULL,
    "risk_level" TEXT NOT NULL DEFAULT 'medium',
    "data_class_involved" TEXT NOT NULL,
    "hosting_location" TEXT NOT NULL DEFAULT 'US',
    "dpa_status" TEXT NOT NULL DEFAULT 'executed',
    "status" TEXT NOT NULL DEFAULT 'approved',
    "last_assessment_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "next_review_date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_vendor_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_data_subject_requests" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "request_type" TEXT NOT NULL,
    "requester_email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "regulation" TEXT NOT NULL DEFAULT 'GDPR_NDPA',
    "details" JSONB NOT NULL DEFAULT '{}',
    "rejection_reason" TEXT,
    "due_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_data_subject_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_ai_model_registry" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "version" TEXT,
    "intended_purpose" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'approved',
    "is_fine_tuned" BOOLEAN NOT NULL DEFAULT false,
    "max_context_tokens" INTEGER NOT NULL DEFAULT 128000,
    "prompt_injection_defense_level" TEXT NOT NULL DEFAULT 'strict',
    "cost_per_1k_input_usd" DECIMAL(10,6) NOT NULL DEFAULT 0.005,
    "cost_per_1k_output_usd" DECIMAL(10,6) NOT NULL DEFAULT 0.015,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_ai_model_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_ai_tool_permissions" (
    "id" TEXT NOT NULL,
    "agent_role" TEXT NOT NULL,
    "tool_name" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "requires_approval" BOOLEAN NOT NULL DEFAULT false,
    "max_executions_per_hour" INTEGER NOT NULL DEFAULT 100,
    "sensitive_resource" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_ai_tool_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_providers" (
    "id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "auth_type" TEXT NOT NULL,
    "is_official" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "logo_url" TEXT,
    "website_url" TEXT,
    "documentation_url" TEXT,
    "oauth_config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_apps" (
    "id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "app_key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "short_description" TEXT NOT NULL,
    "full_description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "status" TEXT NOT NULL DEFAULT 'published',
    "features" JSONB NOT NULL DEFAULT '[]',
    "supported_scopes" JSONB NOT NULL DEFAULT '[]',
    "required_permissions" JSONB NOT NULL DEFAULT '[]',
    "setup_guide" TEXT,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "icon_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_apps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_installations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "app_id" TEXT NOT NULL,
    "installed_by_user_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "granted_scopes" JSONB NOT NULL DEFAULT '[]',
    "installed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uninstalled_at" TIMESTAMP(3),
    "last_sync_at" TIMESTAMP(3),

    CONSTRAINT "integration_installations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_connections" (
    "id" TEXT NOT NULL,
    "installation_id" TEXT NOT NULL,
    "auth_type" TEXT NOT NULL,
    "encrypted_credentials" TEXT NOT NULL,
    "token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "external_account_id" TEXT,
    "external_account_name" TEXT,
    "health_status" TEXT NOT NULL DEFAULT 'healthy',
    "last_health_check_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_field_mappings" (
    "id" TEXT NOT NULL,
    "installation_id" TEXT NOT NULL,
    "source_entity" TEXT NOT NULL,
    "target_entity" TEXT NOT NULL,
    "direction" TEXT NOT NULL DEFAULT 'bidirectional',
    "conflict_policy" TEXT NOT NULL DEFAULT 'most_recent_wins',
    "mapping_rules" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_field_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_sync_jobs" (
    "id" TEXT NOT NULL,
    "installation_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "sync_type" TEXT NOT NULL DEFAULT 'incremental',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "records_processed" INTEGER NOT NULL DEFAULT 0,
    "records_success" INTEGER NOT NULL DEFAULT 0,
    "records_failed" INTEGER NOT NULL DEFAULT 0,
    "cursor" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_sync_logs" (
    "id" TEXT NOT NULL,
    "sync_job_id" TEXT NOT NULL,
    "source_record_id" TEXT,
    "target_record_id" TEXT,
    "action" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'success',
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_webhook_endpoints" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "target_url" TEXT NOT NULL,
    "secret_hash" TEXT NOT NULL,
    "secret_prefix" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "consecutive_failures" INTEGER NOT NULL DEFAULT 0,
    "rate_limit_per_second" INTEGER NOT NULL DEFAULT 10,
    "api_version" TEXT NOT NULL DEFAULT 'v1',
    "filter_metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_webhook_endpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_webhook_subscriptions" (
    "id" TEXT NOT NULL,
    "endpoint_id" TEXT NOT NULL,
    "event_topic" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_webhook_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_webhook_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "event_topic" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "source_module" TEXT NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_webhook_deliveries" (
    "id" TEXT NOT NULL,
    "endpoint_id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "http_status" INTEGER,
    "response_duration_ms" INTEGER,
    "response_body" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "next_retry_at" TIMESTAMP(3),
    "error_message" TEXT,
    "dispatched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_webhook_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_api_keys" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "created_by_id" TEXT,
    "name" TEXT NOT NULL,
    "key_prefix" TEXT NOT NULL,
    "key_hash" TEXT NOT NULL,
    "scopes" JSONB NOT NULL DEFAULT '[]',
    "rate_limit_per_minute" INTEGER NOT NULL DEFAULT 120,
    "expires_at" TIMESTAMP(3),
    "last_used_at" TIMESTAMP(3),
    "last_used_ip" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_oauth_clients" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "created_by_id" TEXT,
    "client_name" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "client_secret_hash" TEXT NOT NULL,
    "client_secret_prefix" TEXT NOT NULL,
    "redirect_uris" JSONB NOT NULL DEFAULT '[]',
    "allowed_scopes" JSONB NOT NULL DEFAULT '[]',
    "grant_types" JSONB NOT NULL DEFAULT '[]',
    "client_type" TEXT NOT NULL DEFAULT 'confidential',
    "is_approved" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_oauth_clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_oauth_tokens" (
    "id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "access_token_hash" TEXT NOT NULL,
    "refresh_token_hash" TEXT,
    "scopes" JSONB NOT NULL DEFAULT '[]',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "refresh_expires_at" TIMESTAMP(3),
    "is_revoked" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_oauth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_api_usage" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "api_key_id" TEXT,
    "oauth_client_id" TEXT,
    "endpoint" TEXT NOT NULL,
    "http_method" TEXT NOT NULL,
    "status_code" INTEGER NOT NULL,
    "latency_ms" INTEGER NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_api_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_event_outbox" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "event_topic" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "integration_event_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deployment_environments" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'aws',
    "region" TEXT NOT NULL DEFAULT 'us-east-1',
    "cluster_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deployment_environments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deployment_releases" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "commit_sha" TEXT NOT NULL,
    "release_notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "approved_by" TEXT,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deployment_releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deployment_records" (
    "id" TEXT NOT NULL,
    "environment_id" TEXT NOT NULL,
    "release_id" TEXT NOT NULL,
    "deployed_by" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "rollback_from_id" TEXT,
    "logs" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "deployment_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deployment_health_checks" (
    "id" TEXT NOT NULL,
    "deployment_record_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "status_code" INTEGER NOT NULL,
    "response_time_ms" INTEGER NOT NULL,
    "is_healthy" BOOLEAN NOT NULL,
    "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deployment_health_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "infrastructure_resources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "service_type" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "region" TEXT NOT NULL DEFAULT 'us-east-1',
    "estimated_monthly_cost_usd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "utilization_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "last_checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "infrastructure_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_health_checks" (
    "id" TEXT NOT NULL,
    "overall_status" TEXT NOT NULL,
    "api_latency_ms" INTEGER NOT NULL,
    "db_latency_ms" INTEGER NOT NULL,
    "redis_latency_ms" INTEGER NOT NULL,
    "queue_backlog" INTEGER NOT NULL DEFAULT 0,
    "memory_used_mb" INTEGER NOT NULL,
    "cpu_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "error_rate_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "snapshot_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_health_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operational_alerts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'triggered',
    "acknowledged_by" TEXT,
    "acknowledged_at" TIMESTAMP(3),
    "resolved_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operational_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_rules" (
    "id" TEXT NOT NULL,
    "metric_name" TEXT NOT NULL,
    "threshold" DOUBLE PRECISION NOT NULL,
    "condition" TEXT NOT NULL DEFAULT 'greater_than',
    "duration_seconds" INTEGER NOT NULL DEFAULT 300,
    "severity" TEXT NOT NULL DEFAULT 'high',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alert_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incident_records" (
    "id" TEXT NOT NULL,
    "incident_number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'sev2_major',
    "status" TEXT NOT NULL DEFAULT 'detected',
    "commander" TEXT,
    "affected_services" JSONB NOT NULL,
    "root_cause" TEXT,
    "resolution" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "postmortem_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incident_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backup_records" (
    "id" TEXT NOT NULL,
    "backup_type" TEXT NOT NULL,
    "target_service" TEXT NOT NULL,
    "storage_location" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'success',
    "rpo_minutes" INTEGER NOT NULL DEFAULT 15,
    "rto_minutes" INTEGER NOT NULL DEFAULT 60,
    "is_restore_tested" BOOLEAN NOT NULL DEFAULT false,
    "restore_tested_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_devices" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "model" TEXT,
    "os_version" TEXT,
    "app_version" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_active_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_device_sessions" (
    "id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "is_revoked" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "last_used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_device_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_push_tokens" (
    "id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'expo',
    "is_valid" BOOLEAN NOT NULL DEFAULT true,
    "registered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_push_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_notification_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "push_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
    "quiet_hours_start" TEXT,
    "quiet_hours_end" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "deep_link" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_notification_deliveries" (
    "id" TEXT NOT NULL,
    "notification_id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "response_code" TEXT,
    "error" TEXT,
    "attempt_count" INTEGER NOT NULL DEFAULT 1,
    "delivered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_offline_drafts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "client_draft_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'create',
    "draft_payload" JSONB NOT NULL,
    "sync_status" TEXT NOT NULL DEFAULT 'pending',
    "conflict_reason" TEXT,
    "client_created_at" TIMESTAMP(3) NOT NULL,
    "synced_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_offline_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_sync_jobs" (
    "id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "sync_type" TEXT NOT NULL DEFAULT 'incremental',
    "records_count" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "error_details" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "mobile_sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_app_versions" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "build_number" INTEGER NOT NULL,
    "min_supported_version" TEXT NOT NULL,
    "is_mandatory_update" BOOLEAN NOT NULL DEFAULT false,
    "store_url" TEXT,
    "release_notes" TEXT,
    "released_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_app_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_device_audit_logs" (
    "id" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_device_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_intelligence_jobs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "job_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "config" JSONB NOT NULL DEFAULT '{}',
    "result_summary" JSONB,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "error_details" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_intelligence_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_business_insights" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metrics" JSONB NOT NULL DEFAULT '{}',
    "trend_direction" TEXT NOT NULL DEFAULT 'neutral',
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "supporting_evidence" JSONB NOT NULL DEFAULT '[]',
    "is_actionable" BOOLEAN NOT NULL DEFAULT true,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_business_insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "business_area" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problem_statement" TEXT NOT NULL,
    "recommended_action" TEXT NOT NULL,
    "expected_benefit" TEXT NOT NULL,
    "estimated_cost" DECIMAL(15,2),
    "risk_level" TEXT NOT NULL DEFAULT 'low',
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.80,
    "approval_required" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "approved_by_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "executed_at" TIMESTAMP(3),
    "actual_outcome" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendation_evidences" (
    "id" TEXT NOT NULL,
    "recommendation_id" TEXT NOT NULL,
    "evidence_type" TEXT NOT NULL,
    "source_entity_id" TEXT,
    "metric_name" TEXT NOT NULL,
    "metric_value" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_recommendation_evidences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_prediction_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "target_entity_type" TEXT NOT NULL,
    "target_entity_id" TEXT NOT NULL,
    "prediction_type" TEXT NOT NULL,
    "predicted_value" TEXT NOT NULL,
    "probability_score" DOUBLE PRECISION NOT NULL,
    "confidence_interval_lower" DOUBLE PRECISION,
    "confidence_interval_upper" DOUBLE PRECISION,
    "contributing_factors" JSONB NOT NULL DEFAULT '[]',
    "data_quality_score" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "model_version" TEXT NOT NULL DEFAULT 'v1.0',
    "actual_outcome_value" TEXT,
    "outcome_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_prediction_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_forecast_runs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "forecast_type" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "conservative_value" DECIMAL(15,2) NOT NULL,
    "expected_value" DECIMAL(15,2) NOT NULL,
    "optimistic_value" DECIMAL(15,2) NOT NULL,
    "confidence_level" DOUBLE PRECISION NOT NULL DEFAULT 0.90,
    "model_method" TEXT NOT NULL DEFAULT 'ensemble_holt_winters_gbm',
    "historical_accuracy_score" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_forecast_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_forecast_results" (
    "id" TEXT NOT NULL,
    "forecast_run_id" TEXT NOT NULL,
    "dimension_type" TEXT NOT NULL,
    "dimension_key" TEXT NOT NULL,
    "projected_revenue" DECIMAL(15,2) NOT NULL,
    "projected_deals_count" INTEGER NOT NULL DEFAULT 0,
    "shortfall_risk_score" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_forecast_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_enterprise_model_registry" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'openai',
    "model_identifier" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "task_category" TEXT NOT NULL,
    "cost_per_input_token" DECIMAL(10,8) NOT NULL DEFAULT 0.0,
    "cost_per_output_token" DECIMAL(10,8) NOT NULL DEFAULT 0.0,
    "max_context_window" INTEGER NOT NULL DEFAULT 128000,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_enterprise_model_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_model_versions" (
    "id" TEXT NOT NULL,
    "registry_id" TEXT NOT NULL,
    "version_tag" TEXT NOT NULL,
    "prompt_template_text" TEXT NOT NULL,
    "hyperparameters" JSONB NOT NULL DEFAULT '{}',
    "evaluation_score" DOUBLE PRECISION,
    "is_production_active" BOOLEAN NOT NULL DEFAULT false,
    "released_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_model_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_model_evaluations" (
    "id" TEXT NOT NULL,
    "registry_id" TEXT NOT NULL,
    "evaluation_dataset_name" TEXT NOT NULL,
    "metric_accuracy" DOUBLE PRECISION,
    "metric_precision" DOUBLE PRECISION,
    "metric_recall" DOUBLE PRECISION,
    "metric_f1" DOUBLE PRECISION,
    "metric_mape" DOUBLE PRECISION,
    "latency_ms_average" INTEGER NOT NULL DEFAULT 0,
    "evaluationStatus" TEXT NOT NULL DEFAULT 'passed',
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_model_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_experiments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "experiment_type" TEXT NOT NULL,
    "control_config" JSONB NOT NULL,
    "test_config" JSONB NOT NULL,
    "traffic_split_percentage" INTEGER NOT NULL DEFAULT 50,
    "primary_metric_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "statistical_significance" DOUBLE PRECISION,
    "winner_variant" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_experiments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_feedback_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "feedback_source" TEXT NOT NULL,
    "target_entity_type" TEXT NOT NULL,
    "target_entity_id" TEXT NOT NULL,
    "original_ai_output" TEXT NOT NULL,
    "human_feedback_text" TEXT,
    "revised_output" TEXT,
    "sentiment_score" DOUBLE PRECISION,
    "is_eligible_for_training" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_feedback_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_performance_metrics" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "agent_code" TEXT NOT NULL,
    "evaluation_window_start" TIMESTAMP(3) NOT NULL,
    "evaluation_window_end" TIMESTAMP(3) NOT NULL,
    "tasks_attempted_count" INTEGER NOT NULL DEFAULT 0,
    "tasks_completed_count" INTEGER NOT NULL DEFAULT 0,
    "success_rate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "average_latency_ms" INTEGER NOT NULL DEFAULT 0,
    "total_tokens_consumed" BIGINT NOT NULL DEFAULT 0,
    "total_cost_usd" DECIMAL(12,6) NOT NULL DEFAULT 0.0,
    "human_approval_rate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "recommendation_acceptance_rate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_agent_performance_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_autonomy_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "agent_code" TEXT NOT NULL,
    "autonomy_level" INTEGER NOT NULL DEFAULT 1,
    "allowed_autonomous_actions" JSONB NOT NULL DEFAULT '[]',
    "spending_limit_per_day_usd" DECIMAL(10,2) NOT NULL DEFAULT 50.0,
    "current_day_spent_usd" DECIMAL(10,2) NOT NULL DEFAULT 0.0,
    "requires_human_override_for" JSONB NOT NULL DEFAULT '["send_sensitive_email", "approve_discount", "delete_record", "modify_billing"]',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_autonomy_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_autonomous_actions" (
    "id" TEXT NOT NULL,
    "policy_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "agent_code" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "target_entity_type" TEXT,
    "target_entity_id" TEXT,
    "autonomy_level_used" INTEGER NOT NULL,
    "action_payload" JSONB NOT NULL,
    "executionStatus" TEXT NOT NULL DEFAULT 'executed',
    "held_reason" TEXT,
    "human_approver_id" TEXT,
    "executed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_autonomous_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_anomaly_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'warning',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "baseline_value" DOUBLE PRECISION NOT NULL,
    "anomaly_value" DOUBLE PRECISION NOT NULL,
    "deviation_percentage" DOUBLE PRECISION NOT NULL,
    "diagnostic_suggestions" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'detected',
    "detected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_anomaly_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_lifecycle_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "lead_id" TEXT,
    "from_stage" TEXT,
    "to_stage" TEXT NOT NULL,
    "trigger_reason" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "actor_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_lifecycle_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_engagement_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "lead_id" TEXT,
    "channel" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "sentiment_score" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "interaction_score" INTEGER NOT NULL DEFAULT 50,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_engagement_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_activities" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT,
    "lead_id" TEXT,
    "customer_id" TEXT,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "outcome" TEXT,
    "duration_minutes" INTEGER,
    "scheduled_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_territories" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "region" TEXT NOT NULL,
    "vertical" TEXT,
    "target_arr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "manager_user_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_territories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_quota_allocations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "territory_id" TEXT,
    "user_id" TEXT,
    "team_name" TEXT,
    "period_type" TEXT NOT NULL DEFAULT 'monthly',
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "target_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "achieved_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "deals_closed_count" INTEGER NOT NULL DEFAULT 0,
    "attainment_percent" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_quota_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revenue_metric_snapshots" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "snapshot_date" TIMESTAMP(3) NOT NULL,
    "mrr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "arr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "new_customer_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "expansion_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "contraction_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "churned_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "nrr_percent" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "grr_percent" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "cac" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "ltv" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "arpu" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "active_subscribers_count" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revenue_metric_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_health_snapshots" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "overall_score" INTEGER NOT NULL,
    "classification" TEXT NOT NULL,
    "usage_score" INTEGER NOT NULL,
    "payment_score" INTEGER NOT NULL,
    "engagement_score" INTEGER NOT NULL,
    "support_sentiment_score" INTEGER NOT NULL,
    "key_factors" JSONB NOT NULL DEFAULT '{}',
    "trend" TEXT NOT NULL DEFAULT 'stable',
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_health_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_expansion_proposals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "opportunity_type" TEXT NOT NULL,
    "target_product" TEXT NOT NULL,
    "expected_arr_uplift" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "evidence" JSONB NOT NULL DEFAULT '[]',
    "suggested_pitch" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'detected',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_expansion_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_renewal_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "current_arr" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "renewal_date" TIMESTAMP(3) NOT NULL,
    "days_until_renewal" INTEGER NOT NULL,
    "renewal_status" TEXT NOT NULL DEFAULT 'upcoming',
    "renewal_probability" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "proposed_arr" DECIMAL(15,2),
    "assigned_user_id" TEXT,
    "early_intervention_required" BOOLEAN NOT NULL DEFAULT false,
    "intervention_reason" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_renewal_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revenue_leakage_alerts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "leakage_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'warning',
    "estimated_amount_lost" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "description" TEXT NOT NULL,
    "evidence_details" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'open',
    "remediated_at" TIMESTAMP(3),
    "remediated_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revenue_leakage_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_action_recommendations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'medium',
    "title" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "evidence" JSONB NOT NULL DEFAULT '[]',
    "expected_benefit" TEXT NOT NULL,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "draft_content" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_action_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_sales_closing_analyses" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "buying_signals" JSONB NOT NULL DEFAULT '[]',
    "detected_objections" JSONB NOT NULL DEFAULT '[]',
    "recommended_negotiation_strategy" TEXT NOT NULL,
    "draft_follow_up_message" TEXT NOT NULL,
    "closing_readiness_score" INTEGER NOT NULL DEFAULT 70,
    "risk_of_loss" TEXT NOT NULL DEFAULT 'moderate',
    "key_stakeholder_dynamics" TEXT,
    "analyzed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_sales_closing_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_automation_rules" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "trigger_event" TEXT NOT NULL,
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "action_type" TEXT NOT NULL,
    "action_payload" JSONB NOT NULL DEFAULT '{}',
    "requires_human_approval" BOOLEAN NOT NULL DEFAULT true,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_automation_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_automation_executions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "triggered_by_event" TEXT NOT NULL,
    "target_entity_type" TEXT NOT NULL,
    "target_entity_id" TEXT NOT NULL,
    "execution_status" TEXT NOT NULL DEFAULT 'executed',
    "result" JSONB NOT NULL DEFAULT '{}',
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_by_id" TEXT,
    "error_message" TEXT,

    CONSTRAINT "sales_automation_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_integration_accounts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "account_identifier" TEXT NOT NULL,
    "account_display_name" TEXT NOT NULL,
    "auth_type" TEXT NOT NULL DEFAULT 'oauth2',
    "encrypted_credentials" TEXT NOT NULL,
    "token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "scopes" JSONB NOT NULL DEFAULT '[]',
    "external_account_id" TEXT,
    "external_tenant_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "last_validated_at" TIMESTAMP(3),
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_integration_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_health_metrics" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "health_status" TEXT NOT NULL DEFAULT 'healthy',
    "latency_ms" INTEGER NOT NULL DEFAULT 0,
    "success_rate_percent" DECIMAL(5,2) NOT NULL DEFAULT 100.0,
    "consecutive_failures" INTEGER NOT NULL DEFAULT 0,
    "last_checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error_details" TEXT,
    "rate_limit_remaining" INTEGER,
    "rate_limit_reset_at" TIMESTAMP(3),

    CONSTRAINT "integration_health_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inbound_webhook_receipts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "event_identifier" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "signature_header" TEXT,
    "is_signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "payload_hash" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "processing_status" TEXT NOT NULL DEFAULT 'received',
    "processing_error" TEXT,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "inbound_webhook_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_transformation_rules" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "source_entity" TEXT NOT NULL,
    "target_entity" TEXT NOT NULL,
    "source_field" TEXT NOT NULL,
    "target_field" TEXT NOT NULL,
    "transformation_type" TEXT NOT NULL DEFAULT 'direct',
    "transformation_params" JSONB NOT NULL DEFAULT '{}',
    "default_value" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_transformation_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_sync_conflicts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "source_value" JSONB NOT NULL,
    "target_value" JSONB NOT NULL,
    "conflict_reason" TEXT NOT NULL,
    "applied_policy" TEXT NOT NULL DEFAULT 'manual_review',
    "resolution_status" TEXT NOT NULL DEFAULT 'pending',
    "resolved_value" JSONB,
    "resolved_by_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_sync_conflicts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_integration_sessions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_provider_key" TEXT,
    "session_title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "conversation_history" JSONB NOT NULL DEFAULT '[]',
    "recommended_config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_integration_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_integration_agent_actions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "agent_code" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "action_name" TEXT NOT NULL,
    "request_payload" JSONB NOT NULL,
    "response_payload" JSONB,
    "execution_status" TEXT NOT NULL DEFAULT 'success',
    "error_message" TEXT,
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_integration_agent_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_workflow_nodes" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_definition_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "action_name" TEXT NOT NULL,
    "input_mapping" JSONB NOT NULL DEFAULT '{}',
    "output_mapping" JSONB NOT NULL DEFAULT '{}',
    "config" JSONB NOT NULL DEFAULT '{}',
    "step_order" INTEGER NOT NULL DEFAULT 1,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_workflow_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_governance_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "is_allowlist_strict" BOOLEAN NOT NULL DEFAULT false,
    "allowed_provider_keys" JSONB NOT NULL DEFAULT '[]',
    "restricted_scopes" JSONB NOT NULL DEFAULT '[]',
    "requires_admin_approval" BOOLEAN NOT NULL DEFAULT true,
    "max_connections_per_org" INTEGER NOT NULL DEFAULT 50,
    "auto_credential_rotation_days" INTEGER NOT NULL DEFAULT 90,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_governance_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_approval_requests" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "business_justification" TEXT NOT NULL,
    "requested_scopes" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_partner_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "developer_name" TEXT NOT NULL,
    "company_name" TEXT,
    "website_url" TEXT,
    "support_email" TEXT NOT NULL,
    "is_verified_partner" BOOLEAN NOT NULL DEFAULT false,
    "partner_tier" TEXT NOT NULL DEFAULT 'community',
    "sandbox_api_key_prefix" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "developer_partner_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_app_submissions" (
    "id" TEXT NOT NULL,
    "developer_profile_id" TEXT NOT NULL,
    "app_key" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "short_description" TEXT NOT NULL,
    "full_description" TEXT NOT NULL,
    "logo_url" TEXT,
    "manifest_config" JSONB NOT NULL,
    "submission_status" TEXT NOT NULL DEFAULT 'submitted',
    "review_feedback" TEXT,
    "reviewed_by_id" TEXT,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "developer_app_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "developer_app_versions" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "version_number" TEXT NOT NULL,
    "release_notes" TEXT NOT NULL,
    "api_changes_summary" TEXT,
    "is_deprecated" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "developer_app_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_credential_rotations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "rotated_by_user_id" TEXT NOT NULL,
    "rotation_reason" TEXT NOT NULL,
    "prior_key_fingerprint" TEXT NOT NULL,
    "new_key_fingerprint" TEXT NOT NULL,
    "rotated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_credential_rotations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_usage_meter_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "operation_type" TEXT NOT NULL,
    "operations_count" INTEGER NOT NULL DEFAULT 1,
    "bytes_processed" INTEGER NOT NULL DEFAULT 0,
    "billed_units" INTEGER NOT NULL DEFAULT 1,
    "metered_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_usage_meter_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_groups" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "parent_org_id" TEXT,
    "owner_user_id" TEXT NOT NULL,
    "plan_tier" TEXT NOT NULL DEFAULT 'ENTERPRISE_GROUP',
    "status" TEXT NOT NULL DEFAULT 'active',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisation_hierarchies" (
    "id" TEXT NOT NULL,
    "enterprise_group_id" TEXT NOT NULL,
    "parent_org_id" TEXT NOT NULL,
    "child_org_id" TEXT NOT NULL,
    "relationship_type" TEXT NOT NULL DEFAULT 'subsidiary',
    "ownership_percentage" DECIMAL(5,2) NOT NULL DEFAULT 100.0,
    "data_sharing_level" TEXT NOT NULL DEFAULT 'restricted',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organisation_hierarchies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisation_units" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "parent_unit_id" TEXT,
    "unit_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "country_code" TEXT NOT NULL DEFAULT 'NG',
    "city" TEXT,
    "address" TEXT,
    "manager_user_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organisation_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisation_unit_memberships" (
    "id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organisation_unit_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "white_label_accounts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "primary_domain" TEXT,
    "is_custom_domain_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_email_branding_enabled" BOOLEAN NOT NULL DEFAULT true,
    "max_sub_tenants" INTEGER NOT NULL DEFAULT 50,
    "contract_agreement_ref" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "white_label_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "white_label_branding" (
    "id" TEXT NOT NULL,
    "white_label_account_id" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "tagline" TEXT,
    "logo_url" TEXT,
    "logo_dark_url" TEXT,
    "favicon_url" TEXT,
    "primary_color" TEXT NOT NULL DEFAULT '#4F46E5',
    "accent_color" TEXT NOT NULL DEFAULT '#06B6D4',
    "email_sender_name" TEXT,
    "email_sender_address" TEXT,
    "support_email" TEXT,
    "help_centre_url" TEXT,
    "custom_css" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "white_label_branding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_domains" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "domain_name" TEXT NOT NULL,
    "cname_target" TEXT NOT NULL DEFAULT 'cname.flowreach.ai',
    "status" TEXT NOT NULL DEFAULT 'pending_verification',
    "ssl_status" TEXT NOT NULL DEFAULT 'pending',
    "ssl_expires_at" TIMESTAMP(3),
    "is_apex" BOOLEAN NOT NULL DEFAULT false,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "custom_domains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "domain_verification_records" (
    "id" TEXT NOT NULL,
    "domain_id" TEXT NOT NULL,
    "verification_type" TEXT NOT NULL,
    "record_host" TEXT NOT NULL,
    "record_expected_value" TEXT NOT NULL,
    "last_checked_at" TIMESTAMP(3),
    "check_attempts" INTEGER NOT NULL DEFAULT 0,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "domain_verification_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reseller_accounts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "partner_category" TEXT NOT NULL,
    "partner_tier" TEXT NOT NULL DEFAULT 'bronze',
    "commission_model" TEXT NOT NULL DEFAULT 'percentage',
    "default_commission_rate" DECIMAL(5,2) NOT NULL DEFAULT 20.0,
    "commission_duration_months" INTEGER NOT NULL DEFAULT 12,
    "minimum_payout_threshold" DECIMAL(10,2) NOT NULL DEFAULT 100.0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "total_earned" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "total_paid" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "referral_code" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reseller_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reseller_applications" (
    "id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "applicant_name" TEXT NOT NULL,
    "applicant_email" TEXT NOT NULL,
    "applicant_phone" TEXT,
    "website_url" TEXT,
    "country_code" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "annual_expected_deals" INTEGER NOT NULL DEFAULT 10,
    "business_proposal" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "reviewed_by_user_id" TEXT,
    "review_notes" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reseller_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reseller_customer_assignments" (
    "id" TEXT NOT NULL,
    "reseller_account_id" TEXT NOT NULL,
    "customer_org_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attribution_type" TEXT NOT NULL DEFAULT 'referral_link',
    "custom_commission_rate" DECIMAL(5,2),
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "reseller_customer_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reseller_commissions" (
    "id" TEXT NOT NULL,
    "reseller_account_id" TEXT NOT NULL,
    "customer_org_id" TEXT NOT NULL,
    "invoice_id" TEXT,
    "payment_id" TEXT,
    "source_amount" DECIMAL(12,2) NOT NULL,
    "source_currency" TEXT NOT NULL,
    "commission_rate" DECIMAL(5,2) NOT NULL,
    "commission_amount" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'approved',
    "reversal_reason" TEXT,
    "earned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payout_id" TEXT,

    CONSTRAINT "reseller_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reseller_payouts" (
    "id" TEXT NOT NULL,
    "reseller_account_id" TEXT NOT NULL,
    "payout_ref" TEXT NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "payout_method" TEXT NOT NULL,
    "payment_reference" TEXT,
    "tax_withheld" DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "disbursed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reseller_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_currency_settings" (
    "id" TEXT NOT NULL,
    "currency_code" TEXT NOT NULL,
    "currency_name" TEXT NOT NULL,
    "currency_symbol" TEXT NOT NULL,
    "decimal_places" INTEGER NOT NULL DEFAULT 2,
    "is_billing_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_settlement_supported" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "global_currency_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_rate_records" (
    "id" TEXT NOT NULL,
    "base_currency" TEXT NOT NULL DEFAULT 'USD',
    "quote_currency" TEXT NOT NULL,
    "exchange_rate" DECIMAL(18,6) NOT NULL,
    "rate_source" TEXT NOT NULL DEFAULT 'ecb',
    "effective_timestamp" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rate_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regional_price_lists" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "currency_code" TEXT NOT NULL,
    "country_code" TEXT,
    "monthly_price" DECIMAL(10,2) NOT NULL,
    "annual_price" DECIMAL(10,2) NOT NULL,
    "setup_fee" DECIMAL(10,2) NOT NULL DEFAULT 0.0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regional_price_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regional_payment_providers" (
    "id" TEXT NOT NULL,
    "provider_key" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "supported_currencies" JSONB NOT NULL,
    "supported_payment_methods" JSONB NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_fallback" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "regional_payment_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_tax_rules" (
    "id" TEXT NOT NULL,
    "jurisdiction_code" TEXT NOT NULL,
    "tax_name" TEXT NOT NULL,
    "tax_rate" DECIMAL(5,2) NOT NULL,
    "is_inclusive" BOOLEAN NOT NULL DEFAULT false,
    "tax_id_type" TEXT,
    "requires_tax_id" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "global_tax_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_provisioning_jobs" (
    "id" TEXT NOT NULL,
    "job_key" TEXT NOT NULL,
    "organisation_name" TEXT NOT NULL,
    "admin_email" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "selected_plan" TEXT NOT NULL,
    "enterprise_group_id" TEXT,
    "reseller_account_id" TEXT,
    "white_label_account_id" TEXT,
    "current_step" INTEGER NOT NULL DEFAULT 1,
    "total_steps" INTEGER NOT NULL DEFAULT 10,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "provisioned_org_id" TEXT,
    "step_logs" JSONB NOT NULL DEFAULT '[]',
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "tenant_provisioning_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_audit_records" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT,
    "enterprise_group_id" TEXT,
    "user_id" TEXT,
    "action_category" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "payload_before" JSONB,
    "payload_after" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "signature_hash" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "global_audit_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_departments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "email" TEXT,
    "manager_user_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "working_hours_id" TEXT,
    "default_sla_policy_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_department_members" (
    "id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'agent',
    "skills" JSONB NOT NULL DEFAULT '[]',
    "max_concurrent_tickets" INTEGER NOT NULL DEFAULT 10,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_department_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_agent_availabilities" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'offline',
    "active_tickets_count" INTEGER NOT NULL DEFAULT 0,
    "last_status_change" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_agent_availabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_business_hours" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "schedule" JSONB NOT NULL DEFAULT '{}',
    "is_24x7" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_business_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_holiday_calendars" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "holidayDates" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_holiday_calendars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_sla_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "first_response_minutes" INTEGER NOT NULL DEFAULT 60,
    "resolution_minutes" INTEGER NOT NULL DEFAULT 1440,
    "priorityOverrides" JSONB NOT NULL DEFAULT '{}',
    "escalation_email" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_sla_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_sla_events" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "policy_id" TEXT,
    "event_type" TEXT NOT NULL,
    "target_minutes" INTEGER NOT NULL,
    "actual_minutes" INTEGER NOT NULL,
    "is_breached" BOOLEAN NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_sla_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_ticket_events" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'agent',
    "event_type" TEXT NOT NULL,
    "event_details" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_ticket_attachments" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "comment_id" TEXT,
    "file_name" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL,
    "storage_url" TEXT NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_ticket_tags" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#3B82F6',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_ticket_tag_assignments" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,

    CONSTRAINT "support_ticket_tag_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_conversations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT,
    "ticket_id" TEXT,
    "channel" TEXT NOT NULL,
    "external_thread_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigned_agent_id" TEXT,
    "last_message_snippet" TEXT,
    "last_message_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_conversation_messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "sender_type" TEXT NOT NULL,
    "sender_id" TEXT,
    "sender_name" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "delivery_status" TEXT NOT NULL DEFAULT 'delivered',
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_conversation_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_channel_identities" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channel_identifier" TEXT NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "linked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_channel_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_livechat_sessions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "session_token" TEXT NOT NULL,
    "visitor_name" TEXT,
    "visitor_email" TEXT,
    "visitor_ip" TEXT,
    "user_agent" TEXT,
    "page_url" TEXT,
    "conversation_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),

    CONSTRAINT "support_livechat_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_knowledge_categories" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "parent_category_id" TEXT,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_knowledge_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_knowledge_article_versions" (
    "id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "change_summary" TEXT,
    "author_user_id" TEXT NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_knowledge_article_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_knowledge_feedbacks" (
    "id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "is_helpful" BOOLEAN NOT NULL,
    "feedback_comment" TEXT,
    "visitor_token" TEXT,
    "user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_knowledge_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_ai_configs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "autonomy_mode" TEXT NOT NULL DEFAULT 'ASSISTANCE',
    "response_tone" TEXT NOT NULL DEFAULT 'professional',
    "confidence_threshold" DECIMAL(3,2) NOT NULL DEFAULT 0.85,
    "auto_escalate_urgent" BOOLEAN NOT NULL DEFAULT true,
    "emergency_shutoff" BOOLEAN NOT NULL DEFAULT false,
    "allowed_categories" JSONB NOT NULL DEFAULT '[]',
    "restricted_keywords" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_ai_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_customer_feedbacks" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "satisfaction_score" INTEGER NOT NULL,
    "feedback_comment" TEXT,
    "agent_score" INTEGER,
    "resolution_quality" TEXT,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_customer_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_campaigns" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "objective" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'promotional',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "target_audience_id" TEXT,
    "channels" JSONB NOT NULL DEFAULT '["email"]',
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "scheduled_at" TIMESTAMP(3),
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "budget" DECIMAL(15,2),
    "actual_spend" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "owner_user_id" TEXT NOT NULL,
    "requires_approval" BOOLEAN NOT NULL DEFAULT false,
    "approval_status" TEXT NOT NULL DEFAULT 'not_required',
    "tracking_config" JSONB NOT NULL DEFAULT '{}',
    "total_recipients_count" INTEGER NOT NULL DEFAULT 0,
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "delivered_count" INTEGER NOT NULL DEFAULT 0,
    "opened_count" INTEGER NOT NULL DEFAULT 0,
    "clicked_count" INTEGER NOT NULL DEFAULT 0,
    "converted_count" INTEGER NOT NULL DEFAULT 0,
    "revenue_attributed" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "cloned_from_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_campaign_channels" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channel_account_id" TEXT,
    "template_id" TEXT,
    "sender_identifier" TEXT,
    "schedule_offset_minutes" INTEGER NOT NULL DEFAULT 0,
    "daily_rate_limit" INTEGER NOT NULL DEFAULT 1000,
    "channel_config" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "delivered_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_campaign_channels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_campaign_recipients" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "customer_id" TEXT,
    "contact_id" TEXT,
    "recipient_identifier" TEXT NOT NULL,
    "recipient_name" TEXT,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'enrolled',
    "idempotency_key" TEXT,
    "provider_message_id" TEXT,
    "delivery_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "opened_at" TIMESTAMP(3),
    "clicked_at" TIMESTAMP(3),
    "converted_at" TIMESTAMP(3),
    "error_message" TEXT,
    "personalisation_data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_campaign_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_campaign_events" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'user',
    "event_type" TEXT NOT NULL,
    "event_details" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_campaign_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_campaign_approvals" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "reviewed_by_user_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewer_comments" TEXT,
    "required_role" TEXT NOT NULL DEFAULT 'marketing_manager',
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "marketing_campaign_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_brand_profiles" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "tagline" TEXT,
    "brand_description" TEXT,
    "tone_of_voice" TEXT NOT NULL DEFAULT 'professional',
    "preferred_vocabulary" JSONB NOT NULL DEFAULT '[]',
    "restricted_vocabulary" JSONB NOT NULL DEFAULT '[]',
    "approved_slogans" JSONB NOT NULL DEFAULT '[]',
    "style_guidelines" TEXT,
    "sample_content_snippets" JSONB NOT NULL DEFAULT '[]',
    "target_audience_persona" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_brand_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_generated_contents" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT,
    "content_type" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "generated_text" TEXT NOT NULL,
    "variations" JSONB NOT NULL DEFAULT '[]',
    "tone" TEXT NOT NULL,
    "confidence_score" DECIMAL(3,2),
    "status" TEXT NOT NULL DEFAULT 'draft',
    "author_user_id" TEXT,
    "model_used" TEXT NOT NULL DEFAULT 'gpt-4o',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_generated_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_content_templates" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'promotional',
    "subject_template" TEXT,
    "body_template" TEXT NOT NULL,
    "tokens" JSONB NOT NULL DEFAULT '[]',
    "token_fallbacks" JSONB NOT NULL DEFAULT '{}',
    "is_html" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_content_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_audience_segments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "segment_type" TEXT NOT NULL DEFAULT 'dynamic',
    "target_entity" TEXT NOT NULL DEFAULT 'lead',
    "match_type" TEXT NOT NULL DEFAULT 'all',
    "estimated_size" INTEGER NOT NULL DEFAULT 0,
    "eligible_count" INTEGER NOT NULL DEFAULT 0,
    "suppressed_count" INTEGER NOT NULL DEFAULT 0,
    "last_calculated_at" TIMESTAMP(3),
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_audience_segments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_audience_rules" (
    "id" TEXT NOT NULL,
    "segment_id" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "marketing_audience_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_journeys" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "entry_trigger" TEXT NOT NULL,
    "entry_criteria" JSONB NOT NULL DEFAULT '{}',
    "exit_criteria" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "total_enrolled_count" INTEGER NOT NULL DEFAULT 0,
    "active_count" INTEGER NOT NULL DEFAULT 0,
    "completed_count" INTEGER NOT NULL DEFAULT 0,
    "goal_conversion_count" INTEGER NOT NULL DEFAULT 0,
    "goal_revenue_attributed" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_journeys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_journey_nodes" (
    "id" TEXT NOT NULL,
    "journey_id" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "node_config" JSONB NOT NULL DEFAULT '{}',
    "next_pass_node_id" TEXT,
    "next_fail_node_id" TEXT,
    "order_index" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "marketing_journey_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_journey_executions" (
    "id" TEXT NOT NULL,
    "journey_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "customer_id" TEXT,
    "current_node_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "enrolled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resume_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "history" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "marketing_journey_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_experiments" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "experiment_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "evaluation_metric" TEXT NOT NULL,
    "min_sample_size" INTEGER NOT NULL DEFAULT 100,
    "confidence_level" DECIMAL(5,2) NOT NULL DEFAULT 95.00,
    "winning_variant_id" TEXT,
    "started_at" TIMESTAMP(3),
    "concluded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_experiments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_experiment_variants" (
    "id" TEXT NOT NULL,
    "experiment_id" TEXT NOT NULL,
    "variant_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "allocation_percent" INTEGER NOT NULL DEFAULT 50,
    "content_payload" JSONB NOT NULL DEFAULT '{}',
    "recipients_count" INTEGER NOT NULL DEFAULT 0,
    "opened_count" INTEGER NOT NULL DEFAULT 0,
    "clicked_count" INTEGER NOT NULL DEFAULT 0,
    "converted_count" INTEGER NOT NULL DEFAULT 0,
    "is_winner" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "marketing_experiment_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_experiment_results" (
    "id" TEXT NOT NULL,
    "experiment_id" TEXT NOT NULL,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statistical_significance" DECIMAL(5,2) NOT NULL,
    "p_value" DECIMAL(6,4) NOT NULL,
    "winner_variant_key" TEXT,
    "confidence_interval" JSONB NOT NULL DEFAULT '{}',
    "analysis_summary" TEXT,
    "is_statistically_significant" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "marketing_experiment_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_attribution_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "recipient_id" TEXT,
    "lead_id" TEXT,
    "customer_id" TEXT,
    "opportunity_id" TEXT,
    "channel" TEXT NOT NULL,
    "touchpoint_type" TEXT NOT NULL,
    "attribution_model" TEXT NOT NULL,
    "attributed_weight" DECIMAL(5,4) NOT NULL DEFAULT 1.0000,
    "attributed_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "touchpoint_timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_attribution_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_budget_allocations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT,
    "period" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER,
    "channel" TEXT,
    "allocated_amount" DECIMAL(15,2) NOT NULL,
    "spent_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "alert_threshold_percent" INTEGER NOT NULL DEFAULT 80,
    "is_alert_triggered" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_budget_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_cost_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT,
    "cost_type" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "is_estimated" BOOLEAN NOT NULL DEFAULT false,
    "invoice_reference" TEXT,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "marketing_cost_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_ai_recommendations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "campaign_id" TEXT,
    "recommendation_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "expected_impact" TEXT,
    "confidence_score" DECIMAL(3,2) NOT NULL,
    "suggested_action" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "applied_at" TIMESTAMP(3),
    "applied_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflows" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "department" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "active_version" INTEGER NOT NULL DEFAULT 1,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "locked_by_user_id" TEXT,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "sla_policy_id" TEXT,
    "legacy_workflow_id" TEXT,
    "created_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_versions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "definition_hash" TEXT NOT NULL,
    "change_summary" TEXT,
    "canvas_viewport" JSONB NOT NULL DEFAULT '{"x":0,"y":0,"zoom":1}',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "published_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_nodes" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "position_x" DOUBLE PRECISION NOT NULL,
    "position_y" DOUBLE PRECISION NOT NULL,
    "domain_adapter" TEXT,
    "action_name" TEXT,
    "config" JSONB NOT NULL DEFAULT '{}',
    "input_schema" JSONB NOT NULL DEFAULT '{}',
    "output_schema" JSONB NOT NULL DEFAULT '{}',
    "retry_policy" JSONB NOT NULL DEFAULT '{"maxAttempts":3,"backoff":"exponential"}',
    "timeout_seconds" INTEGER NOT NULL DEFAULT 300,
    "is_compensation" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "enterprise_workflow_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_edges" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "edge_key" TEXT NOT NULL,
    "source_node_key" TEXT NOT NULL,
    "target_node_key" TEXT NOT NULL,
    "source_port" TEXT NOT NULL DEFAULT 'default',
    "target_port" TEXT NOT NULL DEFAULT 'default',
    "condition_expression" TEXT,
    "label" TEXT,

    CONSTRAINT "enterprise_workflow_edges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_triggers" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "event_name" TEXT,
    "filter_expression" TEXT,
    "webhook_token" TEXT,
    "webhook_secret" TEXT,
    "debounce_window_ms" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_triggers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_schedules" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "cron_expression" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "start_time" TIMESTAMP(3),
    "end_time" TIMESTAMP(3),
    "next_run_at" TIMESTAMP(3),
    "last_run_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_variables" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "variable_key" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "default_value" TEXT,
    "is_encrypted" BOOLEAN NOT NULL DEFAULT false,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,

    CONSTRAINT "enterprise_workflow_variables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_executions" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "correlation_id" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "trigger_type" TEXT NOT NULL,
    "trigger_payload" JSONB NOT NULL DEFAULT '{}',
    "context_data" JSONB NOT NULL DEFAULT '{}',
    "current_node_keys" JSONB NOT NULL DEFAULT '[]',
    "legacy_execution_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "error_stack" TEXT,
    "failed_node_key" TEXT,
    "is_compensated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_step_executions" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "node_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "input_data" JSONB NOT NULL DEFAULT '{}',
    "output_data" JSONB,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "duration_ms" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "enterprise_workflow_step_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_execution_logs" (
    "id" TEXT NOT NULL,
    "step_execution_id" TEXT NOT NULL,
    "log_level" TEXT NOT NULL DEFAULT 'info',
    "message" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_execution_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_requests" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "approval_title" TEXT NOT NULL,
    "approval_description" TEXT,
    "required_role" TEXT NOT NULL,
    "approval_type" TEXT NOT NULL DEFAULT 'single',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "requesting_user_id" TEXT,
    "policy_id" TEXT,
    "form_id" TEXT,
    "chain_level" INTEGER NOT NULL DEFAULT 1,
    "max_chain_levels" INTEGER NOT NULL DEFAULT 1,
    "minimum_approvals" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "proposed_changes" JSONB NOT NULL DEFAULT '{}',
    "context_snapshot" JSONB NOT NULL DEFAULT '{}',
    "resolution_details" JSONB NOT NULL DEFAULT '{}',
    "resolved_at" TIMESTAMP(3),
    "legacy_approval_id" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_decisions" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "approver_user_id" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "comments" TEXT,
    "signature_hash" TEXT NOT NULL,
    "delegated_to_user_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "decided_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_templates" (
    "id" TEXT NOT NULL,
    "template_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "definition_snapshot" JSONB NOT NULL,
    "is_system_template" BOOLEAN NOT NULL DEFAULT true,
    "organisation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_connectors" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "connector_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "base_url" TEXT,
    "auth_type" TEXT NOT NULL DEFAULT 'none',
    "encrypted_credentials" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "integration_account_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_connectors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_sla_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_duration_minutes" INTEGER NOT NULL,
    "warning_threshold_pct" INTEGER NOT NULL DEFAULT 80,
    "escalation_action" TEXT NOT NULL DEFAULT 'notify_manager',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_sla_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_sla_violations" (
    "id" TEXT NOT NULL,
    "sla_policy_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "actual_duration_ms" INTEGER NOT NULL,
    "target_duration_ms" INTEGER NOT NULL,
    "breached_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action_taken" TEXT,

    CONSTRAINT "enterprise_workflow_sla_violations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_insights" (
    "id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "insight_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "suggested_action" JSONB NOT NULL DEFAULT '{}',
    "is_applied" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_compensation_actions" (
    "id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "node_key" TEXT NOT NULL,
    "compensation_handler" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'registered',
    "is_compensatable" BOOLEAN NOT NULL DEFAULT true,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "failure_reason" TEXT,
    "executed_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_compensation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_quotas" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "monthly_execution_limit" INTEGER NOT NULL DEFAULT 10000,
    "executions_this_month" INTEGER NOT NULL DEFAULT 0,
    "max_concurrent_runs" INTEGER NOT NULL DEFAULT 25,
    "ai_tokens_budget_monthly" INTEGER NOT NULL DEFAULT 1000000,
    "ai_tokens_used_monthly" INTEGER NOT NULL DEFAULT 0,
    "period_start" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "period_end" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_quotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_audit_logs" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "execution_id" TEXT,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'user',
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_rules" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "rule_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "priority" INTEGER NOT NULL DEFAULT 100,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "workflow_id" TEXT,
    "node_key" TEXT,
    "is_reusable" BOOLEAN NOT NULL DEFAULT true,
    "rule_group" TEXT,
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_rule_versions" (
    "id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "expression" TEXT NOT NULL,
    "ast" JSONB NOT NULL DEFAULT '{}',
    "action_config" JSONB NOT NULL DEFAULT '{}',
    "condition_type" TEXT NOT NULL DEFAULT 'EXPRESSION',
    "decision_tree" JSONB,
    "change_log" TEXT,
    "published_at" TIMESTAMP(3),
    "published_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_rule_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_decision_tables" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "table_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "hit_policy" TEXT NOT NULL DEFAULT 'FIRST',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "workflow_id" TEXT,
    "node_key" TEXT,
    "is_reusable" BOOLEAN NOT NULL DEFAULT true,
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_decision_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_decision_table_versions" (
    "id" TEXT NOT NULL,
    "table_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "hit_policy" TEXT NOT NULL DEFAULT 'FIRST',
    "input_columns" JSONB NOT NULL DEFAULT '[]',
    "output_columns" JSONB NOT NULL DEFAULT '[]',
    "rules" JSONB NOT NULL DEFAULT '[]',
    "default_output" JSONB NOT NULL DEFAULT '{}',
    "change_log" TEXT,
    "published_at" TIMESTAMP(3),
    "published_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_decision_table_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_rule_test_scenarios" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "target_version" INTEGER,
    "input_context" JSONB NOT NULL DEFAULT '{}',
    "expected_outcome" JSONB NOT NULL DEFAULT '{}',
    "last_run_at" TIMESTAMP(3),
    "last_result" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_rule_test_scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_workers" (
    "id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "pid" INTEGER NOT NULL,
    "roles" JSONB NOT NULL DEFAULT '["orchestrator", "executor"]',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "max_concurrency" INTEGER NOT NULL DEFAULT 10,
    "active_jobs_count" INTEGER NOT NULL DEFAULT 0,
    "poll_interval_ms" INTEGER NOT NULL DEFAULT 1000,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_heartbeat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "organisation_id" TEXT,

    CONSTRAINT "enterprise_workflow_workers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_execution_leases" (
    "id" TEXT NOT NULL,
    "lock_key" TEXT NOT NULL,
    "execution_id" TEXT,
    "worker_id" TEXT NOT NULL,
    "fencing_token" BIGINT NOT NULL DEFAULT 1,
    "token" TEXT NOT NULL,
    "lease_duration_ms" INTEGER NOT NULL DEFAULT 30000,
    "acquired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "renew_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "enterprise_workflow_execution_leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_outbox_events" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "aggregate_type" TEXT NOT NULL,
    "aggregate_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 5,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduled_for" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_saga_instances" (
    "id" TEXT NOT NULL,
    "saga_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "compensation_strategy" TEXT NOT NULL DEFAULT 'BACKWARD_SEQUENTIAL',
    "total_steps" INTEGER NOT NULL DEFAULT 0,
    "completed_steps_count" INTEGER NOT NULL DEFAULT 0,
    "compensated_steps_count" INTEGER NOT NULL DEFAULT 0,
    "failed_steps_count" INTEGER NOT NULL DEFAULT 0,
    "failure_reason" TEXT,
    "manual_intervention_note" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "compensation_started_at" TIMESTAMP(3),
    "compensation_completed_at" TIMESTAMP(3),
    "details" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "enterprise_workflow_saga_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_dead_letters" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "original_queue" TEXT NOT NULL,
    "job_id" TEXT,
    "job_payload" JSONB NOT NULL,
    "error_classification" TEXT NOT NULL DEFAULT 'UNHANDLED_EXCEPTION',
    "error_message" TEXT NOT NULL,
    "error_stack" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DEAD_LETTERED',
    "replayed_at" TIMESTAMP(3),
    "replayed_by_user_id" TEXT,
    "discarded_at" TIMESTAMP(3),
    "discarded_by_user_id" TEXT,
    "discard_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_dead_letters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_assignments" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "assigned_type" TEXT NOT NULL,
    "assigned_to_id" TEXT NOT NULL,
    "assigned_user_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_approval_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_policies" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "outcome_rule" TEXT NOT NULL DEFAULT 'ALL_APPROVE',
    "minimum_approval_count" INTEGER NOT NULL DEFAULT 1,
    "majority_threshold_pct" INTEGER NOT NULL DEFAULT 50,
    "allow_self_approval" BOOLEAN NOT NULL DEFAULT false,
    "allow_delegation" BOOLEAN NOT NULL DEFAULT true,
    "fallback_approver_role" TEXT,
    "fallback_approver_user_id" TEXT,
    "config" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_approval_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_delegations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "delegator_user_id" TEXT NOT NULL,
    "delegatee_user_id" TEXT,
    "delegatee_role" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'ALL',
    "workflow_id" TEXT,
    "max_amount" DECIMAL(15,2),
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_delegations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_forms" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "schema" JSONB NOT NULL,
    "ui_schema" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_approval_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_form_responses" (
    "id" TEXT NOT NULL,
    "form_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "submitted_by_user_id" TEXT NOT NULL,
    "response_data" JSONB NOT NULL,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_form_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_sla_instances" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "request_id" TEXT,
    "policy_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "deadline_at" TIMESTAMP(3) NOT NULL,
    "warning_at" TIMESTAMP(3),
    "target_duration_minutes" INTEGER NOT NULL,
    "business_calendar" TEXT NOT NULL DEFAULT 'DEFAULT',
    "time_zone" TEXT NOT NULL DEFAULT 'UTC',
    "paused_at" TIMESTAMP(3),
    "total_paused_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "breached_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_sla_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_escalations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "sla_instance_id" TEXT,
    "escalation_level" INTEGER NOT NULL DEFAULT 1,
    "escalation_action" TEXT NOT NULL,
    "triggered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "target_user_id" TEXT,
    "target_role" TEXT,
    "status" TEXT NOT NULL DEFAULT 'TRIGGERED',
    "notes" TEXT,

    CONSTRAINT "enterprise_workflow_escalations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_tokens" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_used" BOOLEAN NOT NULL DEFAULT false,
    "used_at" TIMESTAMP(3),

    CONSTRAINT "enterprise_workflow_approval_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_approval_audits" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "actor_user_id" TEXT,
    "actor_type" TEXT NOT NULL DEFAULT 'USER',
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_approval_audits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_sessions" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "title" TEXT NOT NULL DEFAULT 'New AI Workflow Session',
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "initial_prompt" TEXT NOT NULL,
    "refined_prompt" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'openai',
    "model" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "context_metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_ai_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_requirements" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "business_objective" TEXT NOT NULL,
    "trigger_definition" JSONB NOT NULL,
    "actions_definition" JSONB NOT NULL DEFAULT '[]',
    "conditions_definition" JSONB NOT NULL DEFAULT '[]',
    "delays_definition" JSONB NOT NULL DEFAULT '[]',
    "approvals_definition" JSONB NOT NULL DEFAULT '[]',
    "escalations_definition" JSONB NOT NULL DEFAULT '[]',
    "integrations_needed" JSONB NOT NULL DEFAULT '[]',
    "completion_condition" TEXT,
    "failure_condition" TEXT,
    "is_complete" BOOLEAN NOT NULL DEFAULT false,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    "raw_interpretation" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_clarifications" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "question_key" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "options" JSONB NOT NULL DEFAULT '[]',
    "allows_custom_input" BOOLEAN NOT NULL DEFAULT true,
    "selected_answer" TEXT,
    "is_answered" BOOLEAN NOT NULL DEFAULT false,
    "answered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_clarifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_syntheses" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "synthesis_version" INTEGER NOT NULL DEFAULT 1,
    "workflow_name" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'general',
    "category" TEXT NOT NULL DEFAULT 'general',
    "nodes" JSONB NOT NULL,
    "edges" JSONB NOT NULL,
    "viewport" JSONB NOT NULL DEFAULT '{"x":0,"y":0,"zoom":1}',
    "definition_hash" TEXT NOT NULL,
    "is_valid" BOOLEAN NOT NULL DEFAULT false,
    "validation_errors" JSONB NOT NULL DEFAULT '[]',
    "validation_warnings" JSONB NOT NULL DEFAULT '[]',
    "rationale" TEXT,
    "applied_to_draft_id" TEXT,
    "is_applied" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_syntheses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_optimizations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "optimization_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "affected_node_keys" JSONB NOT NULL DEFAULT '[]',
    "current_config" JSONB NOT NULL DEFAULT '{}',
    "proposed_config" JSONB NOT NULL DEFAULT '{}',
    "reason" TEXT NOT NULL,
    "expected_benefit" TEXT NOT NULL,
    "potential_risk" TEXT,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 0.9,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewed_by_user_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_optimizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_simulation_reports" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "session_id" TEXT,
    "scenario_name" TEXT NOT NULL DEFAULT 'Default Scenario',
    "input_payload" JSONB NOT NULL DEFAULT '{}',
    "simulated_path" JSONB NOT NULL DEFAULT '[]',
    "estimated_duration_ms" INTEGER NOT NULL DEFAULT 0,
    "identified_bottlenecks" JSONB NOT NULL DEFAULT '[]',
    "sla_breach_risk_pct" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "branch_evaluation_trace" JSONB NOT NULL DEFAULT '[]',
    "compensation_simulated" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_simulation_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_explanations" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT,
    "execution_id" TEXT,
    "user_id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "explanation_type" TEXT NOT NULL DEFAULT 'general',
    "answer_text" TEXT NOT NULL,
    "referenced_node_keys" JSONB NOT NULL DEFAULT '[]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_explanations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_repair_proposals" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "workflow_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "failed_node_key" TEXT NOT NULL,
    "error_category" TEXT NOT NULL,
    "root_cause_analysis" TEXT NOT NULL,
    "suggested_correction" TEXT NOT NULL,
    "patch_config" JSONB NOT NULL,
    "requires_approval" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'PROPOSED',
    "reviewed_by_user_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "applied_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_repair_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_ai_usage_records" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "user_id" TEXT,
    "session_id" TEXT,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "prompt_tokens" INTEGER NOT NULL,
    "completion_tokens" INTEGER NOT NULL,
    "total_tokens" INTEGER NOT NULL,
    "estimated_cost_usd" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "status_code" INTEGER NOT NULL DEFAULT 200,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_ai_usage_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_templates" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_marketplace_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_versions" (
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

    CONSTRAINT "enterprise_workflow_marketplace_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_categories" (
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

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_tags" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_template_tags" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_template_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_shares" (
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

    CONSTRAINT "enterprise_workflow_marketplace_shares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_imports" (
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

    CONSTRAINT "enterprise_workflow_marketplace_imports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_reviews" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enterprise_workflow_marketplace_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_review_votes" (
    "id" TEXT NOT NULL,
    "review_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_helpful" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enterprise_workflow_marketplace_review_votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_reports" (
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

    CONSTRAINT "enterprise_workflow_marketplace_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_moderations" (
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

    CONSTRAINT "enterprise_workflow_marketplace_moderations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enterprise_workflow_marketplace_audits" (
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

-- CreateTable
CREATE TABLE "commercial_customer_profiles" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_customer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_privacy_requests" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_privacy_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_lifecycle_audits" (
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

-- CreateTable
CREATE TABLE "commercial_products" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'platform',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_prices" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT,
    "addon_id" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_decimal" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "display_formatted" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "market" TEXT NOT NULL DEFAULT 'GLOBAL',
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_addons" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_addons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_plan_addons" (
    "id" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,
    "is_included_default" BOOLEAN NOT NULL DEFAULT false,
    "max_allowed" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commercial_plan_addons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_features" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commercial_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commercial_plan_versions" (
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

-- CreateTable
CREATE TABLE "subscription_change_requests" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "request_type" TEXT NOT NULL,
    "current_plan_id" TEXT NOT NULL,
    "target_plan_id" TEXT NOT NULL,
    "target_plan_version" INTEGER NOT NULL DEFAULT 1,
    "current_price_id" TEXT,
    "target_price_id" TEXT,
    "target_billing_interval" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "effective_date" TIMESTAMP(3) NOT NULL,
    "is_immediate" BOOLEAN NOT NULL DEFAULT false,
    "prorated_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "unused_credit" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "impact_assessment" JSONB NOT NULL DEFAULT '{}',
    "requested_by_user_id" TEXT,
    "applied_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_provisioning_records" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "applied_plan_id" TEXT NOT NULL,
    "applied_version" INTEGER NOT NULL,
    "applied_quotas" JSONB NOT NULL DEFAULT '{}',
    "applied_features" JSONB NOT NULL DEFAULT '[]',
    "applied_addon_effects" JSONB NOT NULL DEFAULT '{}',
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_provisioning_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_addon_assignments" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "addon_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_to" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_addon_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_renewal_schedules" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "scheduled_renewal_date" TIMESTAMP(3) NOT NULL,
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "locked_price_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "locked_price_currency" TEXT NOT NULL DEFAULT 'USD',
    "locked_plan_version" INTEGER NOT NULL DEFAULT 1,
    "auto_renew" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "reminder_sent_at" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_renewal_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_contract_snapshots" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "snapshot_type" TEXT NOT NULL,
    "plan_id" TEXT NOT NULL,
    "plan_code" TEXT NOT NULL,
    "plan_name" TEXT NOT NULL,
    "plan_version" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billing_interval" TEXT NOT NULL DEFAULT 'monthly',
    "agreed_amount" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "agreed_amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "included_features" JSONB NOT NULL DEFAULT '[]',
    "included_quotas" JSONB NOT NULL DEFAULT '{}',
    "active_addons_snapshot" JSONB NOT NULL DEFAULT '[]',
    "contract_terms_hash" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "signed_by_user_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_contract_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_cancellation_requests" (
    "id" TEXT NOT NULL,
    "subscription_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "requested_by_user_id" TEXT NOT NULL,
    "cancellation_type" TEXT NOT NULL DEFAULT 'END_OF_PERIOD',
    "reason" TEXT NOT NULL,
    "customer_feedback" TEXT,
    "churn_category" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "effective_date" TIMESTAMP(3) NOT NULL,
    "reversed_at" TIMESTAMP(3),
    "reversed_by_user_id" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_cancellation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_transactions" (
    "id" TEXT NOT NULL,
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
    "amount_decimal" DECIMAL(15,2) NOT NULL,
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
    "verification_evidence" JSONB NOT NULL DEFAULT '{}',
    "failure_reason" TEXT,
    "gateway_response" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_gateway_configurations" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_live_mode" BOOLEAN NOT NULL DEFAULT false,
    "encrypted_credentials" TEXT NOT NULL,
    "credential_iv" TEXT NOT NULL,
    "credential_auth_tag" TEXT NOT NULL,
    "supported_currencies" JSONB NOT NULL DEFAULT '[]',
    "supported_countries" JSONB NOT NULL DEFAULT '[]',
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
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_gateway_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_webhook_events" (
    "id" TEXT NOT NULL,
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
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_refunds" (
    "id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "refund_reference" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "provider_refund_id" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "refund_amount_decimal" DECIMAL(15,2) NOT NULL,
    "refund_amount_minor_units" BIGINT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "is_partial" BOOLEAN NOT NULL DEFAULT false,
    "approved_by_user_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "provider_response" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_fulfillments" (
    "id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "subscription_id" TEXT,
    "fulfillment_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "provisioning_record_id" TEXT,
    "fulfilled_at" TIMESTAMP(3),
    "fulfillment_payload" JSONB NOT NULL DEFAULT '{}',
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_fulfillments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_reconciliation_batches" (
    "id" TEXT NOT NULL,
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
    "summary" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_reconciliation_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_reconciliation_exceptions" (
    "id" TEXT NOT NULL,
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
    "resolutionStatus" TEXT NOT NULL DEFAULT 'OPEN',
    "resolution_notes" TEXT,
    "resolved_by_user_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_reconciliation_exceptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_provider_accounts" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "settlement_currency" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_provider_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_profiles" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_contacts" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "role_or_title" TEXT,
    "notification_types" TEXT[] DEFAULT ARRAY['invoice', 'receipt', 'payment_failed']::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_sequences" (
    "id" TEXT NOT NULL,
    "organisation_id" TEXT,
    "prefix" TEXT NOT NULL DEFAULT 'INV',
    "year" INTEGER NOT NULL,
    "current_number" INTEGER NOT NULL DEFAULT 0,
    "padding" INTEGER NOT NULL DEFAULT 6,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_payment_allocations" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "organisation_id" TEXT NOT NULL,
    "allocated_amount_decimal" DECIMAL(15,2) NOT NULL,
    "allocated_amount_minor_units" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "allocation_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "allocation_source" TEXT NOT NULL DEFAULT 'AUTOMATIC_WEBHOOK',
    "status" TEXT NOT NULL DEFAULT 'ALLOCATED',
    "notes" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_notes" (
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
    "total_amount_decimal" DECIMAL(15,2) NOT NULL DEFAULT 0.0,
    "issued_by_user_id" TEXT,
    "issued_at" TIMESTAMP(3),
    "voided_at" TIMESTAMP(3),
    "immutable_snapshot" JSONB,
    "snapshot_hash" TEXT,
    "pdf_document_url" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "credit_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_note_line_items" (
    "id" TEXT NOT NULL,
    "credit_note_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1.0,
    "unit_price_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_minor_units" BIGINT NOT NULL DEFAULT 0,
    "amount_decimal" DECIMAL(15,2) NOT NULL,
    "original_invoice_item_id" TEXT,

    CONSTRAINT "credit_note_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_documents" (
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
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_audit_events" (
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

    CONSTRAINT "billing_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organisations_slug_key" ON "organisations"("slug");

-- CreateIndex
CREATE INDEX "organisations_slug_idx" ON "organisations"("slug");

-- CreateIndex
CREATE INDEX "organisations_status_idx" ON "organisations"("status");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

-- CreateIndex
CREATE INDEX "organisation_members_organisation_id_idx" ON "organisation_members"("organisation_id");

-- CreateIndex
CREATE INDEX "organisation_members_user_id_idx" ON "organisation_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "organisation_members_organisation_id_user_id_key" ON "organisation_members"("organisation_id", "user_id");

-- CreateIndex
CREATE INDEX "roles_organisation_id_idx" ON "roles"("organisation_id");

-- CreateIndex
CREATE INDEX "roles_code_idx" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "roles_organisation_id_code_key" ON "roles"("organisation_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "permissions_code_idx" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "permissions_category_idx" ON "permissions"("category");

-- CreateIndex
CREATE INDEX "user_roles_organisation_id_idx" ON "user_roles"("organisation_id");

-- CreateIndex
CREATE INDEX "user_roles_user_id_idx" ON "user_roles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_organisation_id_user_id_role_id_key" ON "user_roles"("organisation_id", "user_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_refresh_token_hash_key" ON "user_sessions"("refresh_token_hash");

-- CreateIndex
CREATE INDEX "user_sessions_user_id_idx" ON "user_sessions"("user_id");

-- CreateIndex
CREATE INDEX "user_sessions_refresh_token_hash_idx" ON "user_sessions"("refresh_token_hash");

-- CreateIndex
CREATE INDEX "user_sessions_is_revoked_idx" ON "user_sessions"("is_revoked");

-- CreateIndex
CREATE UNIQUE INDEX "email_verification_tokens_token_key" ON "email_verification_tokens"("token");

-- CreateIndex
CREATE INDEX "email_verification_tokens_user_id_idx" ON "email_verification_tokens"("user_id");

-- CreateIndex
CREATE INDEX "email_verification_tokens_token_idx" ON "email_verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_key" ON "password_reset_tokens"("token");

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");

-- CreateIndex
CREATE INDEX "password_reset_tokens_token_idx" ON "password_reset_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "organisation_invitations_token_key" ON "organisation_invitations"("token");

-- CreateIndex
CREATE INDEX "organisation_invitations_organisation_id_idx" ON "organisation_invitations"("organisation_id");

-- CreateIndex
CREATE INDEX "organisation_invitations_email_idx" ON "organisation_invitations"("email");

-- CreateIndex
CREATE INDEX "organisation_invitations_token_idx" ON "organisation_invitations"("token");

-- CreateIndex
CREATE INDEX "audit_logs_organisation_id_idx" ON "audit_logs"("organisation_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "business_categories_code_key" ON "business_categories"("code");

-- CreateIndex
CREATE INDEX "business_categories_code_idx" ON "business_categories"("code");

-- CreateIndex
CREATE INDEX "business_categories_parent_id_idx" ON "business_categories"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE INDEX "countries_code_idx" ON "countries"("code");

-- CreateIndex
CREATE INDEX "geographic_locations_country_code_idx" ON "geographic_locations"("country_code");

-- CreateIndex
CREATE INDEX "geographic_locations_name_idx" ON "geographic_locations"("name");

-- CreateIndex
CREATE INDEX "discovery_searches_organisation_id_idx" ON "discovery_searches"("organisation_id");

-- CreateIndex
CREATE INDEX "discovery_searches_user_id_idx" ON "discovery_searches"("user_id");

-- CreateIndex
CREATE INDEX "discovery_searches_status_idx" ON "discovery_searches"("status");

-- CreateIndex
CREATE INDEX "discovery_searches_created_at_idx" ON "discovery_searches"("created_at");

-- CreateIndex
CREATE INDEX "discovery_search_jobs_search_id_idx" ON "discovery_search_jobs"("search_id");

-- CreateIndex
CREATE INDEX "discovery_search_jobs_status_idx" ON "discovery_search_jobs"("status");

-- CreateIndex
CREATE INDEX "business_profiles_organisation_id_idx" ON "business_profiles"("organisation_id");

-- CreateIndex
CREATE INDEX "business_profiles_normalized_name_idx" ON "business_profiles"("normalized_name");

-- CreateIndex
CREATE INDEX "business_profiles_normalized_domain_idx" ON "business_profiles"("normalized_domain");

-- CreateIndex
CREATE INDEX "business_profiles_phone_e164_idx" ON "business_profiles"("phone_e164");

-- CreateIndex
CREATE INDEX "business_profiles_country_code_city_idx" ON "business_profiles"("country_code", "city");

-- CreateIndex
CREATE INDEX "business_profiles_primary_category_code_idx" ON "business_profiles"("primary_category_code");

-- CreateIndex
CREATE INDEX "discovery_search_results_search_id_idx" ON "discovery_search_results"("search_id");

-- CreateIndex
CREATE INDEX "discovery_search_results_business_profile_id_idx" ON "discovery_search_results"("business_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_search_results_search_id_business_profile_id_key" ON "discovery_search_results"("search_id", "business_profile_id");

-- CreateIndex
CREATE INDEX "business_provider_records_business_profile_id_idx" ON "business_provider_records"("business_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "business_provider_records_provider_code_provider_reference_key" ON "business_provider_records"("provider_code", "provider_reference");

-- CreateIndex
CREATE INDEX "business_enrichment_records_business_profile_id_idx" ON "business_enrichment_records"("business_profile_id");

-- CreateIndex
CREATE INDEX "saved_businesses_organisation_id_idx" ON "saved_businesses"("organisation_id");

-- CreateIndex
CREATE INDEX "saved_businesses_user_id_idx" ON "saved_businesses"("user_id");

-- CreateIndex
CREATE INDEX "saved_businesses_assigned_user_id_idx" ON "saved_businesses"("assigned_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "saved_businesses_organisation_id_business_profile_id_key" ON "saved_businesses"("organisation_id", "business_profile_id");

-- CreateIndex
CREATE INDEX "prospect_records_organisation_id_idx" ON "prospect_records"("organisation_id");

-- CreateIndex
CREATE INDEX "prospect_records_lead_stage_idx" ON "prospect_records"("lead_stage");

-- CreateIndex
CREATE UNIQUE INDEX "prospect_records_organisation_id_business_profile_id_key" ON "prospect_records"("organisation_id", "business_profile_id");

-- CreateIndex
CREATE INDEX "provider_usage_records_organisation_id_billed_period_idx" ON "provider_usage_records"("organisation_id", "billed_period");

-- CreateIndex
CREATE INDEX "provider_usage_records_provider_code_idx" ON "provider_usage_records"("provider_code");

-- CreateIndex
CREATE INDEX "sales_pipelines_organisation_id_idx" ON "sales_pipelines"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_pipelines_organisation_id_code_key" ON "sales_pipelines"("organisation_id", "code");

-- CreateIndex
CREATE INDEX "pipeline_stages_pipeline_id_order_index_idx" ON "pipeline_stages"("pipeline_id", "order_index");

-- CreateIndex
CREATE UNIQUE INDEX "pipeline_stages_pipeline_id_code_key" ON "pipeline_stages"("pipeline_id", "code");

-- CreateIndex
CREATE INDEX "leads_organisation_id_idx" ON "leads"("organisation_id");

-- CreateIndex
CREATE INDEX "leads_pipeline_id_stage_id_idx" ON "leads"("pipeline_id", "stage_id");

-- CreateIndex
CREATE INDEX "leads_assigned_user_id_idx" ON "leads"("assigned_user_id");

-- CreateIndex
CREATE INDEX "leads_status_idx" ON "leads"("status");

-- CreateIndex
CREATE INDEX "leads_priority_idx" ON "leads"("priority");

-- CreateIndex
CREATE INDEX "leads_lead_score_idx" ON "leads"("lead_score");

-- CreateIndex
CREATE INDEX "leads_country_code_city_idx" ON "leads"("country_code", "city");

-- CreateIndex
CREATE INDEX "leads_business_email_idx" ON "leads"("business_email");

-- CreateIndex
CREATE INDEX "leads_business_phone_idx" ON "leads"("business_phone");

-- CreateIndex
CREATE INDEX "lead_contacts_organisation_id_idx" ON "lead_contacts"("organisation_id");

-- CreateIndex
CREATE INDEX "lead_contacts_lead_id_idx" ON "lead_contacts"("lead_id");

-- CreateIndex
CREATE INDEX "lead_contacts_email_idx" ON "lead_contacts"("email");

-- CreateIndex
CREATE INDEX "lead_contacts_phone_idx" ON "lead_contacts"("phone");

-- CreateIndex
CREATE INDEX "lead_stage_history_lead_id_idx" ON "lead_stage_history"("lead_id");

-- CreateIndex
CREATE INDEX "lead_stage_history_to_stage_id_idx" ON "lead_stage_history"("to_stage_id");

-- CreateIndex
CREATE INDEX "ideal_customer_profiles_organisation_id_idx" ON "ideal_customer_profiles"("organisation_id");

-- CreateIndex
CREATE INDEX "lead_qualification_assessments_lead_id_idx" ON "lead_qualification_assessments"("lead_id");

-- CreateIndex
CREATE INDEX "lead_qualification_assessments_organisation_id_idx" ON "lead_qualification_assessments"("organisation_id");

-- CreateIndex
CREATE INDEX "sales_tasks_organisation_id_idx" ON "sales_tasks"("organisation_id");

-- CreateIndex
CREATE INDEX "sales_tasks_lead_id_idx" ON "sales_tasks"("lead_id");

-- CreateIndex
CREATE INDEX "sales_tasks_assigned_user_id_idx" ON "sales_tasks"("assigned_user_id");

-- CreateIndex
CREATE INDEX "sales_tasks_status_due_date_idx" ON "sales_tasks"("status", "due_date");

-- CreateIndex
CREATE INDEX "customer_interactions_lead_id_idx" ON "customer_interactions"("lead_id");

-- CreateIndex
CREATE INDEX "customer_interactions_organisation_id_idx" ON "customer_interactions"("organisation_id");

-- CreateIndex
CREATE INDEX "customer_interactions_created_at_idx" ON "customer_interactions"("created_at");

-- CreateIndex
CREATE INDEX "sales_message_drafts_lead_id_idx" ON "sales_message_drafts"("lead_id");

-- CreateIndex
CREATE INDEX "sales_message_drafts_organisation_id_idx" ON "sales_message_drafts"("organisation_id");

-- CreateIndex
CREATE INDEX "crm_duplicate_matches_organisation_id_idx" ON "crm_duplicate_matches"("organisation_id");

-- CreateIndex
CREATE INDEX "crm_duplicate_matches_status_idx" ON "crm_duplicate_matches"("status");

-- CreateIndex
CREATE UNIQUE INDEX "crm_duplicate_matches_primary_lead_id_duplicate_lead_id_key" ON "crm_duplicate_matches"("primary_lead_id", "duplicate_lead_id");

-- CreateIndex
CREATE INDEX "sales_documents_lead_id_idx" ON "sales_documents"("lead_id");

-- CreateIndex
CREATE INDEX "sales_documents_organisation_id_idx" ON "sales_documents"("organisation_id");

-- CreateIndex
CREATE INDEX "crm_notifications_organisation_id_user_id_is_read_idx" ON "crm_notifications"("organisation_id", "user_id", "is_read");

-- CreateIndex
CREATE INDEX "crm_notifications_created_at_idx" ON "crm_notifications"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_bots_bot_username_key" ON "telegram_bots"("bot_username");

-- CreateIndex
CREATE INDEX "telegram_bots_organisation_id_idx" ON "telegram_bots"("organisation_id");

-- CreateIndex
CREATE INDEX "telegram_bots_status_idx" ON "telegram_bots"("status");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_user_links_telegram_user_id_key" ON "telegram_user_links"("telegram_user_id");

-- CreateIndex
CREATE INDEX "telegram_user_links_user_id_idx" ON "telegram_user_links"("user_id");

-- CreateIndex
CREATE INDEX "telegram_user_links_telegram_user_id_idx" ON "telegram_user_links"("telegram_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_linking_tokens_token_key" ON "telegram_linking_tokens"("token");

-- CreateIndex
CREATE INDEX "telegram_linking_tokens_user_id_idx" ON "telegram_linking_tokens"("user_id");

-- CreateIndex
CREATE INDEX "telegram_linking_tokens_token_idx" ON "telegram_linking_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_organisation_contexts_telegram_user_id_key" ON "telegram_organisation_contexts"("telegram_user_id");

-- CreateIndex
CREATE INDEX "telegram_organisation_contexts_user_id_idx" ON "telegram_organisation_contexts"("user_id");

-- CreateIndex
CREATE INDEX "telegram_organisation_contexts_active_organisation_id_idx" ON "telegram_organisation_contexts"("active_organisation_id");

-- CreateIndex
CREATE INDEX "telegram_conversation_states_telegram_user_id_idx" ON "telegram_conversation_states"("telegram_user_id");

-- CreateIndex
CREATE INDEX "telegram_conversation_states_expires_at_idx" ON "telegram_conversation_states"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_conversation_states_telegram_user_id_flow_type_key" ON "telegram_conversation_states"("telegram_user_id", "flow_type");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_update_logs_update_id_key" ON "telegram_update_logs"("update_id");

-- CreateIndex
CREATE INDEX "telegram_update_logs_bot_id_idx" ON "telegram_update_logs"("bot_id");

-- CreateIndex
CREATE INDEX "telegram_update_logs_update_id_idx" ON "telegram_update_logs"("update_id");

-- CreateIndex
CREATE INDEX "telegram_update_logs_status_idx" ON "telegram_update_logs"("status");

-- CreateIndex
CREATE INDEX "telegram_message_logs_bot_id_idx" ON "telegram_message_logs"("bot_id");

-- CreateIndex
CREATE INDEX "telegram_message_logs_telegram_user_id_idx" ON "telegram_message_logs"("telegram_user_id");

-- CreateIndex
CREATE INDEX "telegram_message_logs_created_at_idx" ON "telegram_message_logs"("created_at");

-- CreateIndex
CREATE INDEX "telegram_notification_preferences_telegram_user_id_idx" ON "telegram_notification_preferences"("telegram_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_notification_preferences_user_id_organisation_id_key" ON "telegram_notification_preferences"("user_id", "organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_agents_key_key" ON "ai_agents"("key");

-- CreateIndex
CREATE INDEX "ai_agents_category_idx" ON "ai_agents"("category");

-- CreateIndex
CREATE INDEX "ai_agents_is_enabled_idx" ON "ai_agents"("is_enabled");

-- CreateIndex
CREATE INDEX "ai_agent_tools_tool_name_idx" ON "ai_agent_tools"("tool_name");

-- CreateIndex
CREATE UNIQUE INDEX "ai_agent_tools_agent_id_tool_name_key" ON "ai_agent_tools"("agent_id", "tool_name");

-- CreateIndex
CREATE INDEX "ai_agent_executions_organisation_id_status_idx" ON "ai_agent_executions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "ai_agent_executions_agent_id_idx" ON "ai_agent_executions"("agent_id");

-- CreateIndex
CREATE INDEX "ai_agent_executions_user_id_idx" ON "ai_agent_executions"("user_id");

-- CreateIndex
CREATE INDEX "ai_agent_tasks_execution_id_task_index_idx" ON "ai_agent_tasks"("execution_id", "task_index");

-- CreateIndex
CREATE INDEX "ai_agent_task_steps_execution_id_step_index_idx" ON "ai_agent_task_steps"("execution_id", "step_index");

-- CreateIndex
CREATE INDEX "ai_conversations_organisation_id_user_id_idx" ON "ai_conversations"("organisation_id", "user_id");

-- CreateIndex
CREATE INDEX "ai_conversations_channel_idx" ON "ai_conversations"("channel");

-- CreateIndex
CREATE INDEX "ai_conversation_messages_conversation_id_created_at_idx" ON "ai_conversation_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_context_memories_organisation_id_memory_key_idx" ON "ai_context_memories"("organisation_id", "memory_key");

-- CreateIndex
CREATE INDEX "ai_context_memories_expires_at_idx" ON "ai_context_memories"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "ai_model_configurations_model_key_key" ON "ai_model_configurations"("model_key");

-- CreateIndex
CREATE INDEX "ai_usage_records_organisation_id_created_at_idx" ON "ai_usage_records"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_usage_records_user_id_idx" ON "ai_usage_records"("user_id");

-- CreateIndex
CREATE INDEX "automation_workflows_organisation_id_trigger_type_idx" ON "automation_workflows"("organisation_id", "trigger_type");

-- CreateIndex
CREATE INDEX "automation_workflows_is_active_idx" ON "automation_workflows"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "automation_workflow_versions_workflow_id_version_key" ON "automation_workflow_versions"("workflow_id", "version");

-- CreateIndex
CREATE INDEX "automation_executions_organisation_id_status_idx" ON "automation_executions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "automation_executions_workflow_id_idx" ON "automation_executions"("workflow_id");

-- CreateIndex
CREATE INDEX "automation_execution_steps_execution_id_step_key_idx" ON "automation_execution_steps"("execution_id", "step_key");

-- CreateIndex
CREATE INDEX "automation_approvals_organisation_id_status_idx" ON "automation_approvals"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "automation_approvals_status_idx" ON "automation_approvals"("status");

-- CreateIndex
CREATE UNIQUE INDEX "automation_templates_key_key" ON "automation_templates"("key");

-- CreateIndex
CREATE INDEX "communication_channel_accounts_organisation_id_channel_idx" ON "communication_channel_accounts"("organisation_id", "channel");

-- CreateIndex
CREATE INDEX "communication_campaigns_organisation_id_status_idx" ON "communication_campaigns"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "communication_campaign_steps_campaign_id_step_number_idx" ON "communication_campaign_steps"("campaign_id", "step_number");

-- CreateIndex
CREATE INDEX "communication_campaign_leads_campaign_id_status_idx" ON "communication_campaign_leads"("campaign_id", "status");

-- CreateIndex
CREATE INDEX "communication_campaign_leads_lead_id_idx" ON "communication_campaign_leads"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "communication_campaign_leads_campaign_id_lead_id_key" ON "communication_campaign_leads"("campaign_id", "lead_id");

-- CreateIndex
CREATE INDEX "communication_conversations_organisation_id_status_idx" ON "communication_conversations"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "communication_conversations_lead_id_idx" ON "communication_conversations"("lead_id");

-- CreateIndex
CREATE INDEX "communication_conversations_channel_session_id_idx" ON "communication_conversations"("channel_session_id");

-- CreateIndex
CREATE INDEX "communication_messages_conversation_id_sent_at_idx" ON "communication_messages"("conversation_id", "sent_at");

-- CreateIndex
CREATE INDEX "communication_messages_organisation_id_channel_idx" ON "communication_messages"("organisation_id", "channel");

-- CreateIndex
CREATE INDEX "communication_messages_provider_message_id_idx" ON "communication_messages"("provider_message_id");

-- CreateIndex
CREATE INDEX "communication_message_events_message_id_event_type_idx" ON "communication_message_events"("message_id", "event_type");

-- CreateIndex
CREATE INDEX "communication_templates_organisation_id_channel_idx" ON "communication_templates"("organisation_id", "channel");

-- CreateIndex
CREATE INDEX "communication_suppressions_identifier_idx" ON "communication_suppressions"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "communication_suppressions_organisation_id_identifier_chann_key" ON "communication_suppressions"("organisation_id", "identifier", "channel");

-- CreateIndex
CREATE INDEX "communication_consents_identifier_idx" ON "communication_consents"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "communication_consents_organisation_id_identifier_channel_key" ON "communication_consents"("organisation_id", "identifier", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "communication_webhook_events_event_id_key" ON "communication_webhook_events"("event_id");

-- CreateIndex
CREATE INDEX "communication_webhook_events_provider_received_at_idx" ON "communication_webhook_events"("provider", "received_at");

-- CreateIndex
CREATE UNIQUE INDEX "communication_analytics_organisation_id_date_channel_key" ON "communication_analytics"("organisation_id", "date", "channel");

-- CreateIndex
CREATE INDEX "sales_opportunities_organisation_id_status_idx" ON "sales_opportunities"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_opportunities_lead_id_idx" ON "sales_opportunities"("lead_id");

-- CreateIndex
CREATE INDEX "sales_opportunities_pipeline_id_stage_id_idx" ON "sales_opportunities"("pipeline_id", "stage_id");

-- CreateIndex
CREATE INDEX "sales_opportunities_assigned_user_id_idx" ON "sales_opportunities"("assigned_user_id");

-- CreateIndex
CREATE INDEX "sales_opportunity_history_opportunity_id_created_at_idx" ON "sales_opportunity_history"("opportunity_id", "created_at");

-- CreateIndex
CREATE INDEX "sales_products_services_organisation_id_category_idx" ON "sales_products_services"("organisation_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "sales_products_services_organisation_id_code_key" ON "sales_products_services"("organisation_id", "code");

-- CreateIndex
CREATE INDEX "sales_opportunity_products_opportunity_id_idx" ON "sales_opportunity_products"("opportunity_id");

-- CreateIndex
CREATE INDEX "sales_proposal_templates_organisation_id_idx" ON "sales_proposal_templates"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_proposals_proposal_number_key" ON "sales_proposals"("proposal_number");

-- CreateIndex
CREATE INDEX "sales_proposals_organisation_id_status_idx" ON "sales_proposals"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_proposals_opportunity_id_idx" ON "sales_proposals"("opportunity_id");

-- CreateIndex
CREATE INDEX "sales_proposals_lead_id_idx" ON "sales_proposals"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_quotations_quotation_number_key" ON "sales_quotations"("quotation_number");

-- CreateIndex
CREATE INDEX "sales_quotations_organisation_id_status_idx" ON "sales_quotations"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_quotations_opportunity_id_idx" ON "sales_quotations"("opportunity_id");

-- CreateIndex
CREATE INDEX "sales_quotation_items_quotation_id_idx" ON "sales_quotation_items"("quotation_id");

-- CreateIndex
CREATE INDEX "sales_discount_requests_organisation_id_status_idx" ON "sales_discount_requests"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_discount_requests_quotation_id_idx" ON "sales_discount_requests"("quotation_id");

-- CreateIndex
CREATE INDEX "sales_negotiations_opportunity_id_created_at_idx" ON "sales_negotiations"("opportunity_id", "created_at");

-- CreateIndex
CREATE INDEX "sales_negotiations_organisation_id_idx" ON "sales_negotiations"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_contracts_contract_number_key" ON "sales_contracts"("contract_number");

-- CreateIndex
CREATE INDEX "sales_contracts_organisation_id_status_idx" ON "sales_contracts"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_contracts_opportunity_id_idx" ON "sales_contracts"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_onboarding_records_opportunity_id_key" ON "sales_onboarding_records"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_onboarding_records_contract_id_key" ON "sales_onboarding_records"("contract_id");

-- CreateIndex
CREATE INDEX "sales_onboarding_records_organisation_id_status_idx" ON "sales_onboarding_records"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "sales_onboarding_records_lead_id_idx" ON "sales_onboarding_records"("lead_id");

-- CreateIndex
CREATE INDEX "sales_targets_organisation_id_period_date_idx" ON "sales_targets"("organisation_id", "period_date");

-- CreateIndex
CREATE UNIQUE INDEX "sales_targets_organisation_id_user_id_period_period_date_key" ON "sales_targets"("organisation_id", "user_id", "period", "period_date");

-- CreateIndex
CREATE INDEX "sales_forecast_snapshots_organisation_id_period_idx" ON "sales_forecast_snapshots"("organisation_id", "period");

-- CreateIndex
CREATE UNIQUE INDEX "sales_forecast_snapshots_organisation_id_pipeline_id_period_key" ON "sales_forecast_snapshots"("organisation_id", "pipeline_id", "period");

-- CreateIndex
CREATE UNIQUE INDEX "customer_accounts_customer_number_key" ON "customer_accounts"("customer_number");

-- CreateIndex
CREATE UNIQUE INDEX "customer_accounts_portal_access_code_key" ON "customer_accounts"("portal_access_code");

-- CreateIndex
CREATE INDEX "customer_accounts_organisation_id_customer_status_idx" ON "customer_accounts"("organisation_id", "customer_status");

-- CreateIndex
CREATE INDEX "customer_accounts_health_classification_idx" ON "customer_accounts"("health_classification");

-- CreateIndex
CREATE INDEX "customer_accounts_assigned_csm_id_idx" ON "customer_accounts"("assigned_csm_id");

-- CreateIndex
CREATE INDEX "customer_accounts_assigned_account_manager_id_idx" ON "customer_accounts"("assigned_account_manager_id");

-- CreateIndex
CREATE INDEX "customer_contacts_customer_id_idx" ON "customer_contacts"("customer_id");

-- CreateIndex
CREATE INDEX "customer_contacts_email_idx" ON "customer_contacts"("email");

-- CreateIndex
CREATE INDEX "customer_success_assignments_customer_id_user_id_idx" ON "customer_success_assignments"("customer_id", "user_id");

-- CreateIndex
CREATE INDEX "customer_onboarding_templates_organisation_id_idx" ON "customer_onboarding_templates"("organisation_id");

-- CreateIndex
CREATE INDEX "customer_onboarding_records_organisation_id_status_idx" ON "customer_onboarding_records"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "customer_onboarding_records_customer_id_idx" ON "customer_onboarding_records"("customer_id");

-- CreateIndex
CREATE INDEX "customer_onboarding_tasks_onboarding_record_id_stage_index_idx" ON "customer_onboarding_tasks"("onboarding_record_id", "stage_index");

-- CreateIndex
CREATE INDEX "customer_health_history_customer_id_recorded_at_idx" ON "customer_health_history"("customer_id", "recorded_at");

-- CreateIndex
CREATE UNIQUE INDEX "customer_support_tickets_ticket_number_key" ON "customer_support_tickets"("ticket_number");

-- CreateIndex
CREATE INDEX "customer_support_tickets_organisation_id_status_idx" ON "customer_support_tickets"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "customer_support_tickets_customer_id_idx" ON "customer_support_tickets"("customer_id");

-- CreateIndex
CREATE INDEX "customer_support_tickets_assigned_agent_id_idx" ON "customer_support_tickets"("assigned_agent_id");

-- CreateIndex
CREATE INDEX "customer_support_tickets_priority_idx" ON "customer_support_tickets"("priority");

-- CreateIndex
CREATE INDEX "customer_support_comments_ticket_id_created_at_idx" ON "customer_support_comments"("ticket_id", "created_at");

-- CreateIndex
CREATE INDEX "customer_knowledge_articles_organisation_id_category_idx" ON "customer_knowledge_articles"("organisation_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "customer_knowledge_articles_organisation_id_slug_key" ON "customer_knowledge_articles"("organisation_id", "slug");

-- CreateIndex
CREATE INDEX "customer_surveys_organisation_id_idx" ON "customer_surveys"("organisation_id");

-- CreateIndex
CREATE INDEX "customer_feedback_responses_survey_id_idx" ON "customer_feedback_responses"("survey_id");

-- CreateIndex
CREATE INDEX "customer_feedback_responses_customer_id_idx" ON "customer_feedback_responses"("customer_id");

-- CreateIndex
CREATE INDEX "customer_retention_assessments_customer_id_assessed_at_idx" ON "customer_retention_assessments"("customer_id", "assessed_at");

-- CreateIndex
CREATE INDEX "customer_renewals_organisation_id_renewal_status_idx" ON "customer_renewals"("organisation_id", "renewal_status");

-- CreateIndex
CREATE INDEX "customer_renewals_customer_id_idx" ON "customer_renewals"("customer_id");

-- CreateIndex
CREATE INDEX "customer_expansion_opportunities_customer_id_idx" ON "customer_expansion_opportunities"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "customer_portal_sessions_token_key" ON "customer_portal_sessions"("token");

-- CreateIndex
CREATE INDEX "customer_portal_sessions_customer_id_expires_at_idx" ON "customer_portal_sessions"("customer_id", "expires_at");

-- CreateIndex
CREATE INDEX "analytics_events_organisation_id_event_type_timestamp_idx" ON "analytics_events"("organisation_id", "event_type", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_organisation_id_event_category_timestamp_idx" ON "analytics_events"("organisation_id", "event_category", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_events_organisation_id_timestamp_idx" ON "analytics_events"("organisation_id", "timestamp");

-- CreateIndex
CREATE INDEX "analytics_metric_definitions_organisation_id_category_idx" ON "analytics_metric_definitions"("organisation_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "analytics_metric_definitions_organisation_id_metric_key_key" ON "analytics_metric_definitions"("organisation_id", "metric_key");

-- CreateIndex
CREATE INDEX "analytics_snapshots_organisation_id_period_date_idx" ON "analytics_snapshots"("organisation_id", "period_date");

-- CreateIndex
CREATE UNIQUE INDEX "analytics_snapshots_organisation_id_period_type_period_date_key" ON "analytics_snapshots"("organisation_id", "period_type", "period_date", "category");

-- CreateIndex
CREATE INDEX "analytics_report_definitions_organisation_id_category_idx" ON "analytics_report_definitions"("organisation_id", "category");

-- CreateIndex
CREATE INDEX "analytics_report_schedules_organisation_id_is_active_next_r_idx" ON "analytics_report_schedules"("organisation_id", "is_active", "next_run_at");

-- CreateIndex
CREATE INDEX "analytics_ai_question_logs_organisation_id_created_at_idx" ON "analytics_ai_question_logs"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "analytics_ai_question_logs_user_id_idx" ON "analytics_ai_question_logs"("user_id");

-- CreateIndex
CREATE INDEX "analytics_data_quality_logs_organisation_id_status_checked__idx" ON "analytics_data_quality_logs"("organisation_id", "status", "checked_at");

-- CreateIndex
CREATE UNIQUE INDEX "saas_plans_code_key" ON "saas_plans"("code");

-- CreateIndex
CREATE INDEX "saas_plans_status_is_public_idx" ON "saas_plans"("status", "is_public");

-- CreateIndex
CREATE INDEX "saas_subscriptions_organisation_id_status_idx" ON "saas_subscriptions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "saas_subscriptions_status_auto_renew_idx" ON "saas_subscriptions"("status", "auto_renew");

-- CreateIndex
CREATE INDEX "saas_subscription_history_subscription_id_created_at_idx" ON "saas_subscription_history"("subscription_id", "created_at");

-- CreateIndex
CREATE INDEX "saas_subscription_history_organisation_id_created_at_idx" ON "saas_subscription_history"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "saas_entitlements_organisation_id_is_enabled_idx" ON "saas_entitlements"("organisation_id", "is_enabled");

-- CreateIndex
CREATE UNIQUE INDEX "saas_entitlements_organisation_id_feature_key_key" ON "saas_entitlements"("organisation_id", "feature_key");

-- CreateIndex
CREATE UNIQUE INDEX "saas_usage_ledger_idempotency_key_key" ON "saas_usage_ledger"("idempotency_key");

-- CreateIndex
CREATE INDEX "saas_usage_ledger_organisation_id_category_billing_period_idx" ON "saas_usage_ledger"("organisation_id", "category", "billing_period");

-- CreateIndex
CREATE INDEX "saas_usage_ledger_organisation_id_timestamp_idx" ON "saas_usage_ledger"("organisation_id", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "saas_usage_summaries_organisation_id_billing_period_metric_key" ON "saas_usage_summaries"("organisation_id", "billing_period", "metric");

-- CreateIndex
CREATE UNIQUE INDEX "saas_invoices_invoice_number_key" ON "saas_invoices"("invoice_number");

-- CreateIndex
CREATE INDEX "saas_invoices_organisation_id_status_idx" ON "saas_invoices"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "saas_invoice_items_invoice_id_idx" ON "saas_invoice_items"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "saas_payments_provider_reference_key" ON "saas_payments"("provider_reference");

-- CreateIndex
CREATE INDEX "saas_payments_organisation_id_status_idx" ON "saas_payments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "saas_payment_webhook_events_provider_is_processed_idx" ON "saas_payment_webhook_events"("provider", "is_processed");

-- CreateIndex
CREATE UNIQUE INDEX "saas_payment_webhook_events_provider_event_id_key" ON "saas_payment_webhook_events"("provider", "event_id");

-- CreateIndex
CREATE UNIQUE INDEX "saas_coupons_code_key" ON "saas_coupons"("code");

-- CreateIndex
CREATE UNIQUE INDEX "saas_coupon_redemptions_coupon_id_organisation_id_key" ON "saas_coupon_redemptions"("coupon_id", "organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "saas_tax_configurations_country_code_state_or_province_tax__key" ON "saas_tax_configurations"("country_code", "state_or_province", "tax_name");

-- CreateIndex
CREATE UNIQUE INDEX "saas_operating_costs_period_cost_category_key" ON "saas_operating_costs"("period", "cost_category");

-- CreateIndex
CREATE INDEX "security_events_organisation_id_event_type_idx" ON "security_events"("organisation_id", "event_type");

-- CreateIndex
CREATE INDEX "security_events_severity_created_at_idx" ON "security_events"("severity", "created_at");

-- CreateIndex
CREATE INDEX "security_events_user_id_idx" ON "security_events"("user_id");

-- CreateIndex
CREATE INDEX "security_alerts_organisation_id_status_idx" ON "security_alerts"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "security_alerts_severity_status_idx" ON "security_alerts"("severity", "status");

-- CreateIndex
CREATE UNIQUE INDEX "security_incidents_reference_number_key" ON "security_incidents"("reference_number");

-- CreateIndex
CREATE INDEX "security_incidents_organisation_id_status_idx" ON "security_incidents"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "security_incidents_status_severity_idx" ON "security_incidents"("status", "severity");

-- CreateIndex
CREATE INDEX "security_incident_actions_incident_id_idx" ON "security_incident_actions"("incident_id");

-- CreateIndex
CREATE UNIQUE INDEX "security_policies_code_key" ON "security_policies"("code");

-- CreateIndex
CREATE INDEX "security_policies_category_status_idx" ON "security_policies"("category", "status");

-- CreateIndex
CREATE INDEX "security_compliance_controls_framework_status_idx" ON "security_compliance_controls"("framework", "status");

-- CreateIndex
CREATE UNIQUE INDEX "security_compliance_controls_framework_control_id_key" ON "security_compliance_controls"("framework", "control_id");

-- CreateIndex
CREATE UNIQUE INDEX "security_vendor_records_vendor_name_key" ON "security_vendor_records"("vendor_name");

-- CreateIndex
CREATE INDEX "security_vendor_records_service_category_risk_level_idx" ON "security_vendor_records"("service_category", "risk_level");

-- CreateIndex
CREATE INDEX "security_data_subject_requests_organisation_id_status_idx" ON "security_data_subject_requests"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "security_data_subject_requests_requester_email_idx" ON "security_data_subject_requests"("requester_email");

-- CreateIndex
CREATE UNIQUE INDEX "security_ai_model_registry_model_id_key" ON "security_ai_model_registry"("model_id");

-- CreateIndex
CREATE INDEX "security_ai_model_registry_provider_status_idx" ON "security_ai_model_registry"("provider", "status");

-- CreateIndex
CREATE INDEX "security_ai_tool_permissions_agent_role_is_enabled_idx" ON "security_ai_tool_permissions"("agent_role", "is_enabled");

-- CreateIndex
CREATE UNIQUE INDEX "security_ai_tool_permissions_agent_role_tool_name_key" ON "security_ai_tool_permissions"("agent_role", "tool_name");

-- CreateIndex
CREATE UNIQUE INDEX "integration_providers_provider_key_key" ON "integration_providers"("provider_key");

-- CreateIndex
CREATE INDEX "integration_providers_category_is_active_idx" ON "integration_providers"("category", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "integration_apps_app_key_key" ON "integration_apps"("app_key");

-- CreateIndex
CREATE INDEX "integration_apps_category_status_idx" ON "integration_apps"("category", "status");

-- CreateIndex
CREATE INDEX "integration_installations_organisation_id_status_idx" ON "integration_installations"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "integration_installations_organisation_id_app_id_key" ON "integration_installations"("organisation_id", "app_id");

-- CreateIndex
CREATE UNIQUE INDEX "integration_connections_installation_id_key" ON "integration_connections"("installation_id");

-- CreateIndex
CREATE INDEX "integration_connections_health_status_idx" ON "integration_connections"("health_status");

-- CreateIndex
CREATE INDEX "integration_field_mappings_installation_id_source_entity_idx" ON "integration_field_mappings"("installation_id", "source_entity");

-- CreateIndex
CREATE INDEX "integration_sync_jobs_installation_id_status_idx" ON "integration_sync_jobs"("installation_id", "status");

-- CreateIndex
CREATE INDEX "integration_sync_logs_sync_job_id_status_idx" ON "integration_sync_logs"("sync_job_id", "status");

-- CreateIndex
CREATE INDEX "integration_webhook_endpoints_organisation_id_status_idx" ON "integration_webhook_endpoints"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "integration_webhook_subscriptions_event_topic_is_active_idx" ON "integration_webhook_subscriptions"("event_topic", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "integration_webhook_subscriptions_endpoint_id_event_topic_key" ON "integration_webhook_subscriptions"("endpoint_id", "event_topic");

-- CreateIndex
CREATE INDEX "integration_webhook_events_organisation_id_event_topic_idx" ON "integration_webhook_events"("organisation_id", "event_topic");

-- CreateIndex
CREATE INDEX "integration_webhook_events_occurred_at_idx" ON "integration_webhook_events"("occurred_at");

-- CreateIndex
CREATE INDEX "integration_webhook_deliveries_endpoint_id_status_idx" ON "integration_webhook_deliveries"("endpoint_id", "status");

-- CreateIndex
CREATE INDEX "integration_webhook_deliveries_event_id_idx" ON "integration_webhook_deliveries"("event_id");

-- CreateIndex
CREATE INDEX "integration_webhook_deliveries_status_next_retry_at_idx" ON "integration_webhook_deliveries"("status", "next_retry_at");

-- CreateIndex
CREATE UNIQUE INDEX "integration_api_keys_key_hash_key" ON "integration_api_keys"("key_hash");

-- CreateIndex
CREATE INDEX "integration_api_keys_organisation_id_status_idx" ON "integration_api_keys"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "integration_oauth_clients_client_id_key" ON "integration_oauth_clients"("client_id");

-- CreateIndex
CREATE INDEX "integration_oauth_clients_organisation_id_idx" ON "integration_oauth_clients"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "integration_oauth_tokens_access_token_hash_key" ON "integration_oauth_tokens"("access_token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "integration_oauth_tokens_refresh_token_hash_key" ON "integration_oauth_tokens"("refresh_token_hash");

-- CreateIndex
CREATE INDEX "integration_oauth_tokens_organisation_id_client_id_idx" ON "integration_oauth_tokens"("organisation_id", "client_id");

-- CreateIndex
CREATE INDEX "integration_oauth_tokens_expires_at_idx" ON "integration_oauth_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "integration_api_usage_organisation_id_created_at_idx" ON "integration_api_usage"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "integration_api_usage_api_key_id_idx" ON "integration_api_usage"("api_key_id");

-- CreateIndex
CREATE INDEX "integration_api_usage_oauth_client_id_idx" ON "integration_api_usage"("oauth_client_id");

-- CreateIndex
CREATE INDEX "integration_event_outbox_status_created_at_idx" ON "integration_event_outbox"("status", "created_at");

-- CreateIndex
CREATE INDEX "integration_event_outbox_organisation_id_idx" ON "integration_event_outbox"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "deployment_environments_slug_key" ON "deployment_environments"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "deployment_releases_version_key" ON "deployment_releases"("version");

-- CreateIndex
CREATE INDEX "deployment_records_environment_id_started_at_idx" ON "deployment_records"("environment_id", "started_at");

-- CreateIndex
CREATE INDEX "deployment_records_release_id_idx" ON "deployment_records"("release_id");

-- CreateIndex
CREATE INDEX "deployment_health_checks_deployment_record_id_idx" ON "deployment_health_checks"("deployment_record_id");

-- CreateIndex
CREATE INDEX "infrastructure_resources_service_type_status_idx" ON "infrastructure_resources"("service_type", "status");

-- CreateIndex
CREATE INDEX "application_health_checks_snapshot_at_idx" ON "application_health_checks"("snapshot_at");

-- CreateIndex
CREATE INDEX "operational_alerts_status_severity_idx" ON "operational_alerts"("status", "severity");

-- CreateIndex
CREATE INDEX "operational_alerts_created_at_idx" ON "operational_alerts"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "incident_records_incident_number_key" ON "incident_records"("incident_number");

-- CreateIndex
CREATE INDEX "incident_records_status_severity_idx" ON "incident_records"("status", "severity");

-- CreateIndex
CREATE INDEX "backup_records_status_created_at_idx" ON "backup_records"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_devices_device_id_key" ON "mobile_devices"("device_id");

-- CreateIndex
CREATE INDEX "mobile_devices_user_id_organisation_id_idx" ON "mobile_devices"("user_id", "organisation_id");

-- CreateIndex
CREATE INDEX "mobile_devices_platform_is_active_idx" ON "mobile_devices"("platform", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_device_sessions_token_hash_key" ON "mobile_device_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "mobile_device_sessions_user_id_is_revoked_idx" ON "mobile_device_sessions"("user_id", "is_revoked");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_push_tokens_token_key" ON "mobile_push_tokens"("token");

-- CreateIndex
CREATE INDEX "mobile_push_tokens_device_id_is_valid_idx" ON "mobile_push_tokens"("device_id", "is_valid");

-- CreateIndex
CREATE INDEX "mobile_notification_preferences_organisation_id_user_id_idx" ON "mobile_notification_preferences"("organisation_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_notification_preferences_user_id_category_key" ON "mobile_notification_preferences"("user_id", "category");

-- CreateIndex
CREATE INDEX "mobile_notifications_user_id_is_read_idx" ON "mobile_notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "mobile_notifications_organisation_id_created_at_idx" ON "mobile_notifications"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "mobile_notification_deliveries_notification_id_status_idx" ON "mobile_notification_deliveries"("notification_id", "status");

-- CreateIndex
CREATE INDEX "mobile_notification_deliveries_device_id_created_at_idx" ON "mobile_notification_deliveries"("device_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_offline_drafts_client_draft_id_key" ON "mobile_offline_drafts"("client_draft_id");

-- CreateIndex
CREATE INDEX "mobile_offline_drafts_user_id_sync_status_idx" ON "mobile_offline_drafts"("user_id", "sync_status");

-- CreateIndex
CREATE INDEX "mobile_offline_drafts_organisation_id_entity_type_idx" ON "mobile_offline_drafts"("organisation_id", "entity_type");

-- CreateIndex
CREATE INDEX "mobile_sync_jobs_device_id_started_at_idx" ON "mobile_sync_jobs"("device_id", "started_at");

-- CreateIndex
CREATE INDEX "mobile_sync_jobs_user_id_status_idx" ON "mobile_sync_jobs"("user_id", "status");

-- CreateIndex
CREATE INDEX "mobile_app_versions_platform_released_at_idx" ON "mobile_app_versions"("platform", "released_at");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_app_versions_platform_version_key" ON "mobile_app_versions"("platform", "version");

-- CreateIndex
CREATE INDEX "mobile_device_audit_logs_device_id_created_at_idx" ON "mobile_device_audit_logs"("device_id", "created_at");

-- CreateIndex
CREATE INDEX "mobile_device_audit_logs_user_id_action_idx" ON "mobile_device_audit_logs"("user_id", "action");

-- CreateIndex
CREATE INDEX "ai_intelligence_jobs_organisation_id_job_type_status_idx" ON "ai_intelligence_jobs"("organisation_id", "job_type", "status");

-- CreateIndex
CREATE INDEX "ai_business_insights_organisation_id_domain_created_at_idx" ON "ai_business_insights"("organisation_id", "domain", "created_at");

-- CreateIndex
CREATE INDEX "ai_recommendations_organisation_id_business_area_status_idx" ON "ai_recommendations"("organisation_id", "business_area", "status");

-- CreateIndex
CREATE INDEX "ai_recommendation_evidences_recommendation_id_evidence_type_idx" ON "ai_recommendation_evidences"("recommendation_id", "evidence_type");

-- CreateIndex
CREATE INDEX "ai_prediction_records_organisation_id_target_entity_type_ta_idx" ON "ai_prediction_records"("organisation_id", "target_entity_type", "target_entity_id");

-- CreateIndex
CREATE INDEX "ai_prediction_records_prediction_type_probability_score_idx" ON "ai_prediction_records"("prediction_type", "probability_score");

-- CreateIndex
CREATE INDEX "ai_forecast_runs_organisation_id_forecast_type_period_start_idx" ON "ai_forecast_runs"("organisation_id", "forecast_type", "period_start");

-- CreateIndex
CREATE INDEX "ai_forecast_results_forecast_run_id_dimension_type_idx" ON "ai_forecast_results"("forecast_run_id", "dimension_type");

-- CreateIndex
CREATE UNIQUE INDEX "ai_enterprise_model_registry_model_identifier_key" ON "ai_enterprise_model_registry"("model_identifier");

-- CreateIndex
CREATE INDEX "ai_enterprise_model_registry_task_category_is_active_idx" ON "ai_enterprise_model_registry"("task_category", "is_active");

-- CreateIndex
CREATE INDEX "ai_model_versions_registry_id_version_tag_idx" ON "ai_model_versions"("registry_id", "version_tag");

-- CreateIndex
CREATE INDEX "ai_model_evaluations_registry_id_evaluated_at_idx" ON "ai_model_evaluations"("registry_id", "evaluated_at");

-- CreateIndex
CREATE INDEX "ai_experiments_organisation_id_status_idx" ON "ai_experiments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "ai_feedback_records_organisation_id_feedback_source_is_elig_idx" ON "ai_feedback_records"("organisation_id", "feedback_source", "is_eligible_for_training");

-- CreateIndex
CREATE INDEX "ai_agent_performance_metrics_organisation_id_agent_code_eva_idx" ON "ai_agent_performance_metrics"("organisation_id", "agent_code", "evaluation_window_start");

-- CreateIndex
CREATE UNIQUE INDEX "ai_autonomy_policies_organisation_id_agent_code_key" ON "ai_autonomy_policies"("organisation_id", "agent_code");

-- CreateIndex
CREATE INDEX "ai_autonomous_actions_organisation_id_agent_code_executionS_idx" ON "ai_autonomous_actions"("organisation_id", "agent_code", "executionStatus");

-- CreateIndex
CREATE INDEX "ai_anomaly_events_organisation_id_domain_status_idx" ON "ai_anomaly_events"("organisation_id", "domain", "status");

-- CreateIndex
CREATE INDEX "customer_lifecycle_events_organisation_id_customer_id_idx" ON "customer_lifecycle_events"("organisation_id", "customer_id");

-- CreateIndex
CREATE INDEX "customer_lifecycle_events_organisation_id_to_stage_idx" ON "customer_lifecycle_events"("organisation_id", "to_stage");

-- CreateIndex
CREATE INDEX "customer_engagement_events_organisation_id_customer_id_occu_idx" ON "customer_engagement_events"("organisation_id", "customer_id", "occurred_at");

-- CreateIndex
CREATE INDEX "customer_engagement_events_organisation_id_channel_idx" ON "customer_engagement_events"("organisation_id", "channel");

-- CreateIndex
CREATE INDEX "sales_activities_organisation_id_user_id_created_at_idx" ON "sales_activities"("organisation_id", "user_id", "created_at");

-- CreateIndex
CREATE INDEX "sales_activities_organisation_id_opportunity_id_idx" ON "sales_activities"("organisation_id", "opportunity_id");

-- CreateIndex
CREATE INDEX "sales_territories_organisation_id_is_active_idx" ON "sales_territories"("organisation_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "sales_territories_organisation_id_code_key" ON "sales_territories"("organisation_id", "code");

-- CreateIndex
CREATE INDEX "sales_quota_allocations_organisation_id_user_id_period_type_idx" ON "sales_quota_allocations"("organisation_id", "user_id", "period_type");

-- CreateIndex
CREATE INDEX "sales_quota_allocations_organisation_id_start_date_end_date_idx" ON "sales_quota_allocations"("organisation_id", "start_date", "end_date");

-- CreateIndex
CREATE INDEX "revenue_metric_snapshots_organisation_id_snapshot_date_idx" ON "revenue_metric_snapshots"("organisation_id", "snapshot_date");

-- CreateIndex
CREATE UNIQUE INDEX "revenue_metric_snapshots_organisation_id_snapshot_date_key" ON "revenue_metric_snapshots"("organisation_id", "snapshot_date");

-- CreateIndex
CREATE INDEX "customer_health_snapshots_organisation_id_customer_id_recor_idx" ON "customer_health_snapshots"("organisation_id", "customer_id", "recorded_at");

-- CreateIndex
CREATE INDEX "ai_expansion_proposals_organisation_id_customer_id_status_idx" ON "ai_expansion_proposals"("organisation_id", "customer_id", "status");

-- CreateIndex
CREATE INDEX "subscription_renewal_records_organisation_id_renewal_status_idx" ON "subscription_renewal_records"("organisation_id", "renewal_status", "renewal_date");

-- CreateIndex
CREATE INDEX "subscription_renewal_records_organisation_id_customer_id_idx" ON "subscription_renewal_records"("organisation_id", "customer_id");

-- CreateIndex
CREATE INDEX "revenue_leakage_alerts_organisation_id_leakage_type_status_idx" ON "revenue_leakage_alerts"("organisation_id", "leakage_type", "status");

-- CreateIndex
CREATE INDEX "sales_action_recommendations_organisation_id_entity_type_en_idx" ON "sales_action_recommendations"("organisation_id", "entity_type", "entity_id", "status");

-- CreateIndex
CREATE INDEX "ai_sales_closing_analyses_organisation_id_opportunity_id_idx" ON "ai_sales_closing_analyses"("organisation_id", "opportunity_id");

-- CreateIndex
CREATE INDEX "sales_automation_rules_organisation_id_trigger_event_is_ena_idx" ON "sales_automation_rules"("organisation_id", "trigger_event", "is_enabled");

-- CreateIndex
CREATE INDEX "sales_automation_executions_organisation_id_rule_id_executi_idx" ON "sales_automation_executions"("organisation_id", "rule_id", "execution_status");

-- CreateIndex
CREATE INDEX "enterprise_integration_accounts_organisation_id_provider_ke_idx" ON "enterprise_integration_accounts"("organisation_id", "provider_key", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_integration_accounts_organisation_id_provider_ke_key" ON "enterprise_integration_accounts"("organisation_id", "provider_key", "account_identifier");

-- CreateIndex
CREATE INDEX "integration_health_metrics_organisation_id_provider_key_hea_idx" ON "integration_health_metrics"("organisation_id", "provider_key", "health_status");

-- CreateIndex
CREATE INDEX "inbound_webhook_receipts_organisation_id_provider_key_proce_idx" ON "inbound_webhook_receipts"("organisation_id", "provider_key", "processing_status");

-- CreateIndex
CREATE UNIQUE INDEX "inbound_webhook_receipts_organisation_id_provider_key_paylo_key" ON "inbound_webhook_receipts"("organisation_id", "provider_key", "payload_hash");

-- CreateIndex
CREATE INDEX "integration_transformation_rules_organisation_id_provider_k_idx" ON "integration_transformation_rules"("organisation_id", "provider_key", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "integration_transformation_rules_organisation_id_provider_k_key" ON "integration_transformation_rules"("organisation_id", "provider_key", "source_entity", "target_entity", "source_field", "target_field");

-- CreateIndex
CREATE INDEX "integration_sync_conflicts_organisation_id_resolution_statu_idx" ON "integration_sync_conflicts"("organisation_id", "resolution_status");

-- CreateIndex
CREATE INDEX "ai_integration_sessions_organisation_id_user_id_status_idx" ON "ai_integration_sessions"("organisation_id", "user_id", "status");

-- CreateIndex
CREATE INDEX "ai_integration_agent_actions_organisation_id_agent_code_exe_idx" ON "ai_integration_agent_actions"("organisation_id", "agent_code", "execution_status");

-- CreateIndex
CREATE INDEX "integration_workflow_nodes_organisation_id_provider_key_idx" ON "integration_workflow_nodes"("organisation_id", "provider_key");

-- CreateIndex
CREATE UNIQUE INDEX "integration_workflow_nodes_workflow_definition_id_node_key_key" ON "integration_workflow_nodes"("workflow_definition_id", "node_key");

-- CreateIndex
CREATE UNIQUE INDEX "integration_governance_policies_organisation_id_key" ON "integration_governance_policies"("organisation_id");

-- CreateIndex
CREATE INDEX "integration_approval_requests_organisation_id_status_idx" ON "integration_approval_requests"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "developer_partner_profiles_organisation_id_key" ON "developer_partner_profiles"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "developer_app_submissions_app_key_key" ON "developer_app_submissions"("app_key");

-- CreateIndex
CREATE INDEX "developer_app_submissions_category_submission_status_idx" ON "developer_app_submissions"("category", "submission_status");

-- CreateIndex
CREATE UNIQUE INDEX "developer_app_versions_submission_id_version_number_key" ON "developer_app_versions"("submission_id", "version_number");

-- CreateIndex
CREATE INDEX "integration_credential_rotations_organisation_id_target_typ_idx" ON "integration_credential_rotations"("organisation_id", "target_type", "rotated_at");

-- CreateIndex
CREATE INDEX "integration_usage_meter_records_organisation_id_metered_dat_idx" ON "integration_usage_meter_records"("organisation_id", "metered_date");

-- CreateIndex
CREATE UNIQUE INDEX "integration_usage_meter_records_organisation_id_provider_ke_key" ON "integration_usage_meter_records"("organisation_id", "provider_key", "operation_type", "metered_date");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_groups_slug_key" ON "enterprise_groups"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "organisation_hierarchies_child_org_id_key" ON "organisation_hierarchies"("child_org_id");

-- CreateIndex
CREATE INDEX "organisation_hierarchies_enterprise_group_id_parent_org_id_idx" ON "organisation_hierarchies"("enterprise_group_id", "parent_org_id");

-- CreateIndex
CREATE INDEX "organisation_units_organisation_id_unit_type_idx" ON "organisation_units"("organisation_id", "unit_type");

-- CreateIndex
CREATE UNIQUE INDEX "organisation_units_organisation_id_code_key" ON "organisation_units"("organisation_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "organisation_unit_memberships_unit_id_user_id_key" ON "organisation_unit_memberships"("unit_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "white_label_accounts_organisation_id_key" ON "white_label_accounts"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "white_label_branding_white_label_account_id_key" ON "white_label_branding"("white_label_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "custom_domains_domain_name_key" ON "custom_domains"("domain_name");

-- CreateIndex
CREATE INDEX "custom_domains_organisation_id_status_idx" ON "custom_domains"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "domain_verification_records_domain_id_is_verified_idx" ON "domain_verification_records"("domain_id", "is_verified");

-- CreateIndex
CREATE UNIQUE INDEX "reseller_accounts_organisation_id_key" ON "reseller_accounts"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "reseller_accounts_referral_code_key" ON "reseller_accounts"("referral_code");

-- CreateIndex
CREATE INDEX "reseller_applications_status_country_code_idx" ON "reseller_applications"("status", "country_code");

-- CreateIndex
CREATE UNIQUE INDEX "reseller_customer_assignments_customer_org_id_key" ON "reseller_customer_assignments"("customer_org_id");

-- CreateIndex
CREATE INDEX "reseller_customer_assignments_reseller_account_id_is_active_idx" ON "reseller_customer_assignments"("reseller_account_id", "is_active");

-- CreateIndex
CREATE INDEX "reseller_commissions_reseller_account_id_status_idx" ON "reseller_commissions"("reseller_account_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "reseller_payouts_payout_ref_key" ON "reseller_payouts"("payout_ref");

-- CreateIndex
CREATE INDEX "reseller_payouts_reseller_account_id_status_idx" ON "reseller_payouts"("reseller_account_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "global_currency_settings_currency_code_key" ON "global_currency_settings"("currency_code");

-- CreateIndex
CREATE INDEX "exchange_rate_records_base_currency_quote_currency_idx" ON "exchange_rate_records"("base_currency", "quote_currency");

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rate_records_base_currency_quote_currency_effectiv_key" ON "exchange_rate_records"("base_currency", "quote_currency", "effective_timestamp");

-- CreateIndex
CREATE INDEX "regional_price_lists_currency_code_country_code_idx" ON "regional_price_lists"("currency_code", "country_code");

-- CreateIndex
CREATE UNIQUE INDEX "regional_price_lists_plan_id_currency_code_country_code_key" ON "regional_price_lists"("plan_id", "currency_code", "country_code");

-- CreateIndex
CREATE INDEX "regional_payment_providers_country_code_is_enabled_idx" ON "regional_payment_providers"("country_code", "is_enabled");

-- CreateIndex
CREATE UNIQUE INDEX "regional_payment_providers_provider_key_country_code_key" ON "regional_payment_providers"("provider_key", "country_code");

-- CreateIndex
CREATE UNIQUE INDEX "global_tax_rules_jurisdiction_code_key" ON "global_tax_rules"("jurisdiction_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_provisioning_jobs_job_key_key" ON "tenant_provisioning_jobs"("job_key");

-- CreateIndex
CREATE INDEX "tenant_provisioning_jobs_status_created_at_idx" ON "tenant_provisioning_jobs"("status", "created_at");

-- CreateIndex
CREATE INDEX "global_audit_records_tenant_id_action_category_timestamp_idx" ON "global_audit_records"("tenant_id", "action_category", "timestamp");

-- CreateIndex
CREATE INDEX "global_audit_records_enterprise_group_id_timestamp_idx" ON "global_audit_records"("enterprise_group_id", "timestamp");

-- CreateIndex
CREATE INDEX "support_departments_organisation_id_is_active_idx" ON "support_departments"("organisation_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "support_departments_organisation_id_code_key" ON "support_departments"("organisation_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "support_department_members_department_id_user_id_key" ON "support_department_members"("department_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_agent_availabilities_user_id_key" ON "support_agent_availabilities"("user_id");

-- CreateIndex
CREATE INDEX "support_agent_availabilities_organisation_id_status_idx" ON "support_agent_availabilities"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "support_business_hours_organisation_id_idx" ON "support_business_hours"("organisation_id");

-- CreateIndex
CREATE INDEX "support_holiday_calendars_organisation_id_country_code_idx" ON "support_holiday_calendars"("organisation_id", "country_code");

-- CreateIndex
CREATE INDEX "support_sla_policies_organisation_id_is_active_idx" ON "support_sla_policies"("organisation_id", "is_active");

-- CreateIndex
CREATE INDEX "support_sla_events_ticket_id_event_type_idx" ON "support_sla_events"("ticket_id", "event_type");

-- CreateIndex
CREATE INDEX "support_ticket_events_ticket_id_timestamp_idx" ON "support_ticket_events"("ticket_id", "timestamp");

-- CreateIndex
CREATE INDEX "support_ticket_attachments_ticket_id_idx" ON "support_ticket_attachments"("ticket_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_ticket_tags_organisation_id_name_key" ON "support_ticket_tags"("organisation_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "support_ticket_tag_assignments_ticket_id_tag_id_key" ON "support_ticket_tag_assignments"("ticket_id", "tag_id");

-- CreateIndex
CREATE INDEX "support_conversations_organisation_id_status_idx" ON "support_conversations"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "support_conversations_customer_id_idx" ON "support_conversations"("customer_id");

-- CreateIndex
CREATE INDEX "support_conversation_messages_conversation_id_created_at_idx" ON "support_conversation_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "support_channel_identities_customer_id_idx" ON "support_channel_identities"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_channel_identities_organisation_id_channel_channel__key" ON "support_channel_identities"("organisation_id", "channel", "channel_identifier");

-- CreateIndex
CREATE UNIQUE INDEX "support_livechat_sessions_session_token_key" ON "support_livechat_sessions"("session_token");

-- CreateIndex
CREATE INDEX "support_livechat_sessions_organisation_id_status_idx" ON "support_livechat_sessions"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "support_knowledge_categories_organisation_id_slug_key" ON "support_knowledge_categories"("organisation_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "support_knowledge_article_versions_article_id_version_numbe_key" ON "support_knowledge_article_versions"("article_id", "version_number");

-- CreateIndex
CREATE INDEX "support_knowledge_feedbacks_article_id_is_helpful_idx" ON "support_knowledge_feedbacks"("article_id", "is_helpful");

-- CreateIndex
CREATE UNIQUE INDEX "support_ai_configs_organisation_id_key" ON "support_ai_configs"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "support_customer_feedbacks_ticket_id_key" ON "support_customer_feedbacks"("ticket_id");

-- CreateIndex
CREATE INDEX "support_customer_feedbacks_customer_id_satisfaction_score_idx" ON "support_customer_feedbacks"("customer_id", "satisfaction_score");

-- CreateIndex
CREATE INDEX "marketing_campaigns_organisation_id_status_idx" ON "marketing_campaigns"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "marketing_campaigns_organisation_id_objective_idx" ON "marketing_campaigns"("organisation_id", "objective");

-- CreateIndex
CREATE INDEX "marketing_campaigns_owner_user_id_idx" ON "marketing_campaigns"("owner_user_id");

-- CreateIndex
CREATE INDEX "marketing_campaigns_scheduled_at_idx" ON "marketing_campaigns"("scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "marketing_campaign_channels_campaign_id_channel_key" ON "marketing_campaign_channels"("campaign_id", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "marketing_campaign_recipients_idempotency_key_key" ON "marketing_campaign_recipients"("idempotency_key");

-- CreateIndex
CREATE INDEX "marketing_campaign_recipients_campaign_id_status_idx" ON "marketing_campaign_recipients"("campaign_id", "status");

-- CreateIndex
CREATE INDEX "marketing_campaign_recipients_organisation_id_recipient_ide_idx" ON "marketing_campaign_recipients"("organisation_id", "recipient_identifier");

-- CreateIndex
CREATE INDEX "marketing_campaign_recipients_lead_id_idx" ON "marketing_campaign_recipients"("lead_id");

-- CreateIndex
CREATE INDEX "marketing_campaign_recipients_customer_id_idx" ON "marketing_campaign_recipients"("customer_id");

-- CreateIndex
CREATE INDEX "marketing_campaign_recipients_provider_message_id_idx" ON "marketing_campaign_recipients"("provider_message_id");

-- CreateIndex
CREATE INDEX "marketing_campaign_events_campaign_id_timestamp_idx" ON "marketing_campaign_events"("campaign_id", "timestamp");

-- CreateIndex
CREATE INDEX "marketing_campaign_approvals_campaign_id_status_idx" ON "marketing_campaign_approvals"("campaign_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "marketing_brand_profiles_organisation_id_key" ON "marketing_brand_profiles"("organisation_id");

-- CreateIndex
CREATE INDEX "marketing_generated_contents_organisation_id_content_type_idx" ON "marketing_generated_contents"("organisation_id", "content_type");

-- CreateIndex
CREATE INDEX "marketing_generated_contents_campaign_id_idx" ON "marketing_generated_contents"("campaign_id");

-- CreateIndex
CREATE INDEX "marketing_content_templates_organisation_id_channel_idx" ON "marketing_content_templates"("organisation_id", "channel");

-- CreateIndex
CREATE INDEX "marketing_audience_segments_organisation_id_segment_type_idx" ON "marketing_audience_segments"("organisation_id", "segment_type");

-- CreateIndex
CREATE INDEX "marketing_audience_rules_segment_id_idx" ON "marketing_audience_rules"("segment_id");

-- CreateIndex
CREATE INDEX "marketing_journeys_organisation_id_status_idx" ON "marketing_journeys"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "marketing_journey_nodes_journey_id_idx" ON "marketing_journey_nodes"("journey_id");

-- CreateIndex
CREATE INDEX "marketing_journey_executions_journey_id_status_idx" ON "marketing_journey_executions"("journey_id", "status");

-- CreateIndex
CREATE INDEX "marketing_journey_executions_resume_at_idx" ON "marketing_journey_executions"("resume_at");

-- CreateIndex
CREATE INDEX "marketing_experiments_campaign_id_idx" ON "marketing_experiments"("campaign_id");

-- CreateIndex
CREATE INDEX "marketing_experiment_variants_experiment_id_idx" ON "marketing_experiment_variants"("experiment_id");

-- CreateIndex
CREATE INDEX "marketing_experiment_results_experiment_id_idx" ON "marketing_experiment_results"("experiment_id");

-- CreateIndex
CREATE INDEX "marketing_attribution_events_organisation_id_attribution_mo_idx" ON "marketing_attribution_events"("organisation_id", "attribution_model");

-- CreateIndex
CREATE INDEX "marketing_attribution_events_campaign_id_idx" ON "marketing_attribution_events"("campaign_id");

-- CreateIndex
CREATE INDEX "marketing_attribution_events_opportunity_id_idx" ON "marketing_attribution_events"("opportunity_id");

-- CreateIndex
CREATE INDEX "marketing_budget_allocations_organisation_id_year_period_idx" ON "marketing_budget_allocations"("organisation_id", "year", "period");

-- CreateIndex
CREATE INDEX "marketing_cost_records_organisation_id_cost_type_idx" ON "marketing_cost_records"("organisation_id", "cost_type");

-- CreateIndex
CREATE INDEX "marketing_cost_records_campaign_id_idx" ON "marketing_cost_records"("campaign_id");

-- CreateIndex
CREATE INDEX "marketing_ai_recommendations_organisation_id_status_idx" ON "marketing_ai_recommendations"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "marketing_ai_recommendations_campaign_id_idx" ON "marketing_ai_recommendations"("campaign_id");

-- CreateIndex
CREATE INDEX "enterprise_workflows_organisation_id_status_idx" ON "enterprise_workflows"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflows_organisation_id_department_idx" ON "enterprise_workflows"("organisation_id", "department");

-- CreateIndex
CREATE INDEX "enterprise_workflows_created_by_id_idx" ON "enterprise_workflows"("created_by_id");

-- CreateIndex
CREATE INDEX "enterprise_workflows_legacy_workflow_id_idx" ON "enterprise_workflows"("legacy_workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_versions_organisation_id_is_published_idx" ON "enterprise_workflow_versions"("organisation_id", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_versions_workflow_id_version_key" ON "enterprise_workflow_versions"("workflow_id", "version");

-- CreateIndex
CREATE INDEX "enterprise_workflow_nodes_version_id_node_type_idx" ON "enterprise_workflow_nodes"("version_id", "node_type");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_nodes_version_id_node_key_key" ON "enterprise_workflow_nodes"("version_id", "node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_edges_version_id_source_node_key_idx" ON "enterprise_workflow_edges"("version_id", "source_node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_edges_version_id_target_node_key_idx" ON "enterprise_workflow_edges"("version_id", "target_node_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_edges_version_id_edge_key_key" ON "enterprise_workflow_edges"("version_id", "edge_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_triggers_webhook_token_key" ON "enterprise_workflow_triggers"("webhook_token");

-- CreateIndex
CREATE INDEX "enterprise_workflow_triggers_organisation_id_event_name_idx" ON "enterprise_workflow_triggers"("organisation_id", "event_name");

-- CreateIndex
CREATE INDEX "enterprise_workflow_triggers_webhook_token_idx" ON "enterprise_workflow_triggers"("webhook_token");

-- CreateIndex
CREATE INDEX "enterprise_workflow_schedules_organisation_id_is_active_nex_idx" ON "enterprise_workflow_schedules"("organisation_id", "is_active", "next_run_at");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_variables_workflow_id_variable_key_key" ON "enterprise_workflow_variables"("workflow_id", "variable_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_executions_idempotency_key_key" ON "enterprise_workflow_executions"("idempotency_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_organisation_id_status_idx" ON "enterprise_workflow_executions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_workflow_id_status_idx" ON "enterprise_workflow_executions"("workflow_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_correlation_id_idx" ON "enterprise_workflow_executions"("correlation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_started_at_idx" ON "enterprise_workflow_executions"("started_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_executions_legacy_execution_id_idx" ON "enterprise_workflow_executions"("legacy_execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_step_executions_execution_id_node_key_idx" ON "enterprise_workflow_step_executions"("execution_id", "node_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_step_executions_status_idx" ON "enterprise_workflow_step_executions"("status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_execution_logs_step_execution_id_timest_idx" ON "enterprise_workflow_execution_logs"("step_execution_id", "timestamp");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_organisation_id_statu_idx" ON "enterprise_workflow_approval_requests"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_execution_id_idx" ON "enterprise_workflow_approval_requests"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_policy_id_idx" ON "enterprise_workflow_approval_requests"("policy_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_form_id_idx" ON "enterprise_workflow_approval_requests"("form_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_requests_legacy_approval_id_idx" ON "enterprise_workflow_approval_requests"("legacy_approval_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_decisions_request_id_idx" ON "enterprise_workflow_approval_decisions"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_decisions_approver_user_id_idx" ON "enterprise_workflow_approval_decisions"("approver_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_templates_template_key_key" ON "enterprise_workflow_templates"("template_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_templates_department_category_idx" ON "enterprise_workflow_templates"("department", "category");

-- CreateIndex
CREATE INDEX "enterprise_workflow_connectors_organisation_id_connector_ty_idx" ON "enterprise_workflow_connectors"("organisation_id", "connector_type");

-- CreateIndex
CREATE INDEX "enterprise_workflow_connectors_integration_account_id_idx" ON "enterprise_workflow_connectors"("integration_account_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_policies_organisation_id_idx" ON "enterprise_workflow_sla_policies"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_violations_organisation_id_breached_idx" ON "enterprise_workflow_sla_violations"("organisation_id", "breached_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_violations_execution_id_idx" ON "enterprise_workflow_sla_violations"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_insights_organisation_id_insight_typ_idx" ON "enterprise_workflow_ai_insights"("organisation_id", "insight_type");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_insights_workflow_id_idx" ON "enterprise_workflow_ai_insights"("workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_compensation_actions_execution_id_statu_idx" ON "enterprise_workflow_compensation_actions"("execution_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_quotas_organisation_id_key" ON "enterprise_workflow_quotas"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_organisation_id_timestamp_idx" ON "enterprise_workflow_audit_logs"("organisation_id", "timestamp");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_workflow_id_idx" ON "enterprise_workflow_audit_logs"("workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_audit_logs_execution_id_idx" ON "enterprise_workflow_audit_logs"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rules_organisation_id_category_idx" ON "enterprise_workflow_rules"("organisation_id", "category");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rules_organisation_id_status_idx" ON "enterprise_workflow_rules"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rules_workflow_id_idx" ON "enterprise_workflow_rules"("workflow_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_rules_organisation_id_rule_key_key" ON "enterprise_workflow_rules"("organisation_id", "rule_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rule_versions_rule_id_status_idx" ON "enterprise_workflow_rule_versions"("rule_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_rule_versions_rule_id_version_key" ON "enterprise_workflow_rule_versions"("rule_id", "version");

-- CreateIndex
CREATE INDEX "enterprise_workflow_decision_tables_organisation_id_status_idx" ON "enterprise_workflow_decision_tables"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_decision_tables_workflow_id_idx" ON "enterprise_workflow_decision_tables"("workflow_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_decision_tables_organisation_id_table_k_key" ON "enterprise_workflow_decision_tables"("organisation_id", "table_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_decision_table_versions_table_id_status_idx" ON "enterprise_workflow_decision_table_versions"("table_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_decision_table_versions_table_id_versio_key" ON "enterprise_workflow_decision_table_versions"("table_id", "version");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rule_test_scenarios_organisation_id_tar_idx" ON "enterprise_workflow_rule_test_scenarios"("organisation_id", "target_type");

-- CreateIndex
CREATE INDEX "enterprise_workflow_rule_test_scenarios_target_id_idx" ON "enterprise_workflow_rule_test_scenarios"("target_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_workers_worker_id_key" ON "enterprise_workflow_workers"("worker_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_workers_status_last_heartbeat_at_idx" ON "enterprise_workflow_workers"("status", "last_heartbeat_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_workers_organisation_id_idx" ON "enterprise_workflow_workers"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_execution_leases_lock_key_key" ON "enterprise_workflow_execution_leases"("lock_key");

-- CreateIndex
CREATE INDEX "enterprise_workflow_execution_leases_expires_at_idx" ON "enterprise_workflow_execution_leases"("expires_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_execution_leases_execution_id_idx" ON "enterprise_workflow_execution_leases"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_outbox_events_organisation_id_status_idx" ON "enterprise_workflow_outbox_events"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_outbox_events_status_scheduled_for_idx" ON "enterprise_workflow_outbox_events"("status", "scheduled_for");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_saga_instances_saga_id_key" ON "enterprise_workflow_saga_instances"("saga_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_saga_instances_organisation_id_status_idx" ON "enterprise_workflow_saga_instances"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_saga_instances_execution_id_idx" ON "enterprise_workflow_saga_instances"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_dead_letters_organisation_id_status_idx" ON "enterprise_workflow_dead_letters"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_dead_letters_original_queue_status_idx" ON "enterprise_workflow_dead_letters"("original_queue", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_dead_letters_execution_id_idx" ON "enterprise_workflow_dead_letters"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_assignments_request_id_idx" ON "enterprise_workflow_approval_assignments"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_assignments_assigned_user_id_idx" ON "enterprise_workflow_approval_assignments"("assigned_user_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_assignments_organisation_id_st_idx" ON "enterprise_workflow_approval_assignments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_policies_organisation_id_is_ac_idx" ON "enterprise_workflow_approval_policies"("organisation_id", "is_active");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_delegations_organisation_id_de_idx" ON "enterprise_workflow_approval_delegations"("organisation_id", "delegator_user_id", "is_active");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_delegations_delegatee_user_id_idx" ON "enterprise_workflow_approval_delegations"("delegatee_user_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_delegations_start_date_end_dat_idx" ON "enterprise_workflow_approval_delegations"("start_date", "end_date");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_forms_organisation_id_is_activ_idx" ON "enterprise_workflow_approval_forms"("organisation_id", "is_active");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_form_responses_request_id_idx" ON "enterprise_workflow_approval_form_responses"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_form_responses_submitted_by_us_idx" ON "enterprise_workflow_approval_form_responses"("submitted_by_user_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_instances_organisation_id_status_idx" ON "enterprise_workflow_sla_instances"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_instances_deadline_at_idx" ON "enterprise_workflow_sla_instances"("deadline_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_sla_instances_request_id_idx" ON "enterprise_workflow_sla_instances"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_escalations_request_id_escalation_level_idx" ON "enterprise_workflow_escalations"("request_id", "escalation_level");

-- CreateIndex
CREATE INDEX "enterprise_workflow_escalations_organisation_id_status_idx" ON "enterprise_workflow_escalations"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_approval_tokens_token_hash_key" ON "enterprise_workflow_approval_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_tokens_token_hash_idx" ON "enterprise_workflow_approval_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_tokens_request_id_idx" ON "enterprise_workflow_approval_tokens"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_tokens_expires_at_idx" ON "enterprise_workflow_approval_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_audits_request_id_idx" ON "enterprise_workflow_approval_audits"("request_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_approval_audits_organisation_id_created_idx" ON "enterprise_workflow_approval_audits"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_sessions_organisation_id_status_idx" ON "enterprise_workflow_ai_sessions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_sessions_user_id_idx" ON "enterprise_workflow_ai_sessions"("user_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_sessions_workflow_id_idx" ON "enterprise_workflow_ai_sessions"("workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_requirements_session_id_idx" ON "enterprise_workflow_ai_requirements"("session_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_requirements_organisation_id_idx" ON "enterprise_workflow_ai_requirements"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_clarifications_session_id_is_answere_idx" ON "enterprise_workflow_ai_clarifications"("session_id", "is_answered");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_clarifications_organisation_id_idx" ON "enterprise_workflow_ai_clarifications"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_syntheses_session_id_idx" ON "enterprise_workflow_ai_syntheses"("session_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_syntheses_organisation_id_idx" ON "enterprise_workflow_ai_syntheses"("organisation_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_optimizations_organisation_id_workfl_idx" ON "enterprise_workflow_ai_optimizations"("organisation_id", "workflow_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_simulation_reports_organisation_id_w_idx" ON "enterprise_workflow_ai_simulation_reports"("organisation_id", "workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_simulation_reports_session_id_idx" ON "enterprise_workflow_ai_simulation_reports"("session_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_explanations_organisation_id_workflo_idx" ON "enterprise_workflow_ai_explanations"("organisation_id", "workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_explanations_execution_id_idx" ON "enterprise_workflow_ai_explanations"("execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_repair_proposals_organisation_id_exe_idx" ON "enterprise_workflow_ai_repair_proposals"("organisation_id", "execution_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_repair_proposals_workflow_id_status_idx" ON "enterprise_workflow_ai_repair_proposals"("workflow_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_usage_records_organisation_id_featur_idx" ON "enterprise_workflow_ai_usage_records"("organisation_id", "feature");

-- CreateIndex
CREATE INDEX "enterprise_workflow_ai_usage_records_organisation_id_create_idx" ON "enterprise_workflow_ai_usage_records"("organisation_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_templates_template_key_key" ON "enterprise_workflow_marketplace_templates"("template_key");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_templates_slug_key" ON "enterprise_workflow_marketplace_templates"("slug");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_templates_organisation_id_s_idx" ON "enterprise_workflow_marketplace_templates"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_templates_visibility_status_idx" ON "enterprise_workflow_marketplace_templates"("visibility", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_templates_department_catego_idx" ON "enterprise_workflow_marketplace_templates"("department", "category");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_templates_industry_idx" ON "enterprise_workflow_marketplace_templates"("industry");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_templates_rating_average_to_idx" ON "enterprise_workflow_marketplace_templates"("rating_average", "total_imports");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_versions_template_id_versio_idx" ON "enterprise_workflow_marketplace_versions"("template_id", "version_code");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_versions_template_id_versio_key" ON "enterprise_workflow_marketplace_versions"("template_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_categories_slug_key" ON "enterprise_workflow_marketplace_categories"("slug");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_categories_slug_is_active_idx" ON "enterprise_workflow_marketplace_categories"("slug", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_tags_name_key" ON "enterprise_workflow_marketplace_tags"("name");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_tags_slug_key" ON "enterprise_workflow_marketplace_tags"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_template_tags_template_id_t_key" ON "enterprise_workflow_marketplace_template_tags"("template_id", "tag_id");

-- CreateIndex
CREATE INDEX "ew_mkt_share_tmpl_org_idx" ON "enterprise_workflow_marketplace_shares"("template_id", "shared_with_org_id");

-- CreateIndex
CREATE INDEX "ew_mkt_share_tmpl_user_idx" ON "enterprise_workflow_marketplace_shares"("template_id", "shared_with_user_id");

-- CreateIndex
CREATE INDEX "ew_mkt_share_org_revoked_idx" ON "enterprise_workflow_marketplace_shares"("shared_with_org_id", "is_revoked");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_imports_importing_org_id_te_idx" ON "enterprise_workflow_marketplace_imports"("importing_org_id", "template_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_imports_generated_workflow__idx" ON "enterprise_workflow_marketplace_imports"("generated_workflow_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_reviews_template_id_moderat_idx" ON "enterprise_workflow_marketplace_reviews"("template_id", "moderation_status");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_reviews_template_id_user_id_key" ON "enterprise_workflow_marketplace_reviews"("template_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "enterprise_workflow_marketplace_review_votes_review_id_user_key" ON "enterprise_workflow_marketplace_review_votes"("review_id", "user_id");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_reports_template_id_status_idx" ON "enterprise_workflow_marketplace_reports"("template_id", "status");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_reports_status_created_at_idx" ON "enterprise_workflow_marketplace_reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_moderations_template_id_cre_idx" ON "enterprise_workflow_marketplace_moderations"("template_id", "created_at");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_moderations_moderator_user__idx" ON "enterprise_workflow_marketplace_moderations"("moderator_user_id", "action");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_audits_organisation_id_even_idx" ON "enterprise_workflow_marketplace_audits"("organisation_id", "event");

-- CreateIndex
CREATE INDEX "enterprise_workflow_marketplace_audits_template_id_created__idx" ON "enterprise_workflow_marketplace_audits"("template_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_customer_profiles_organisation_id_key" ON "commercial_customer_profiles"("organisation_id");

-- CreateIndex
CREATE INDEX "commercial_customer_profiles_organisation_id_lifecycle_stat_idx" ON "commercial_customer_profiles"("organisation_id", "lifecycle_status");

-- CreateIndex
CREATE INDEX "commercial_customer_profiles_verification_status_idx" ON "commercial_customer_profiles"("verification_status");

-- CreateIndex
CREATE INDEX "commercial_customer_profiles_country_code_tax_identificatio_idx" ON "commercial_customer_profiles"("country_code", "tax_identification_number");

-- CreateIndex
CREATE INDEX "customer_privacy_requests_organisation_id_request_type_stat_idx" ON "customer_privacy_requests"("organisation_id", "request_type", "status");

-- CreateIndex
CREATE INDEX "customer_privacy_requests_download_expires_at_idx" ON "customer_privacy_requests"("download_expires_at");

-- CreateIndex
CREATE INDEX "customer_lifecycle_audits_organisation_id_created_at_idx" ON "customer_lifecycle_audits"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "customer_lifecycle_audits_to_state_idx" ON "customer_lifecycle_audits"("to_state");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_products_code_key" ON "commercial_products"("code");

-- CreateIndex
CREATE INDEX "commercial_products_status_is_public_idx" ON "commercial_products"("status", "is_public");

-- CreateIndex
CREATE INDEX "commercial_prices_plan_id_currency_billing_interval_status_idx" ON "commercial_prices"("plan_id", "currency", "billing_interval", "status");

-- CreateIndex
CREATE INDEX "commercial_prices_addon_id_currency_billing_interval_status_idx" ON "commercial_prices"("addon_id", "currency", "billing_interval", "status");

-- CreateIndex
CREATE INDEX "commercial_prices_currency_market_idx" ON "commercial_prices"("currency", "market");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_addons_code_key" ON "commercial_addons"("code");

-- CreateIndex
CREATE INDEX "commercial_addons_category_status_idx" ON "commercial_addons"("category", "status");

-- CreateIndex
CREATE INDEX "commercial_plan_addons_plan_id_idx" ON "commercial_plan_addons"("plan_id");

-- CreateIndex
CREATE INDEX "commercial_plan_addons_addon_id_idx" ON "commercial_plan_addons"("addon_id");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_plan_addons_plan_id_addon_id_key" ON "commercial_plan_addons"("plan_id", "addon_id");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_features_feature_key_key" ON "commercial_features"("feature_key");

-- CreateIndex
CREATE INDEX "commercial_features_category_status_idx" ON "commercial_features"("category", "status");

-- CreateIndex
CREATE INDEX "commercial_plan_versions_plan_id_published_at_idx" ON "commercial_plan_versions"("plan_id", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "commercial_plan_versions_plan_id_version_key" ON "commercial_plan_versions"("plan_id", "version");

-- CreateIndex
CREATE INDEX "subscription_change_requests_subscription_id_status_idx" ON "subscription_change_requests"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "subscription_change_requests_organisation_id_status_idx" ON "subscription_change_requests"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_provisioning_records_idempotency_key_key" ON "subscription_provisioning_records"("idempotency_key");

-- CreateIndex
CREATE INDEX "subscription_provisioning_records_subscription_id_status_idx" ON "subscription_provisioning_records"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "subscription_provisioning_records_organisation_id_status_idx" ON "subscription_provisioning_records"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "subscription_addon_assignments_subscription_id_status_idx" ON "subscription_addon_assignments"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "subscription_addon_assignments_organisation_id_status_idx" ON "subscription_addon_assignments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "subscription_renewal_schedules_subscription_id_status_idx" ON "subscription_renewal_schedules"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "subscription_renewal_schedules_scheduled_renewal_date_statu_idx" ON "subscription_renewal_schedules"("scheduled_renewal_date", "status");

-- CreateIndex
CREATE INDEX "subscription_contract_snapshots_subscription_id_created_at_idx" ON "subscription_contract_snapshots"("subscription_id", "created_at");

-- CreateIndex
CREATE INDEX "subscription_contract_snapshots_organisation_id_created_at_idx" ON "subscription_contract_snapshots"("organisation_id", "created_at");

-- CreateIndex
CREATE INDEX "subscription_cancellation_requests_subscription_id_status_idx" ON "subscription_cancellation_requests"("subscription_id", "status");

-- CreateIndex
CREATE INDEX "subscription_cancellation_requests_organisation_id_status_idx" ON "subscription_cancellation_requests"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_transaction_reference_key" ON "payment_transactions"("transaction_reference");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transactions_idempotency_key_key" ON "payment_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "payment_transactions_organisation_id_status_idx" ON "payment_transactions"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "payment_transactions_provider_status_idx" ON "payment_transactions"("provider", "status");

-- CreateIndex
CREATE INDEX "payment_transactions_transaction_reference_status_idx" ON "payment_transactions"("transaction_reference", "status");

-- CreateIndex
CREATE INDEX "payment_transactions_created_at_idx" ON "payment_transactions"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payment_gateway_configurations_provider_key" ON "payment_gateway_configurations"("provider");

-- CreateIndex
CREATE INDEX "payment_gateway_configurations_is_enabled_is_live_mode_idx" ON "payment_gateway_configurations"("is_enabled", "is_live_mode");

-- CreateIndex
CREATE INDEX "payment_webhook_events_provider_status_idx" ON "payment_webhook_events"("provider", "status");

-- CreateIndex
CREATE INDEX "payment_webhook_events_transaction_reference_idx" ON "payment_webhook_events"("transaction_reference");

-- CreateIndex
CREATE UNIQUE INDEX "payment_webhook_events_provider_event_id_key" ON "payment_webhook_events"("provider", "event_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_refunds_refund_reference_key" ON "payment_refunds"("refund_reference");

-- CreateIndex
CREATE UNIQUE INDEX "payment_refunds_idempotency_key_key" ON "payment_refunds"("idempotency_key");

-- CreateIndex
CREATE INDEX "payment_refunds_transaction_id_status_idx" ON "payment_refunds"("transaction_id", "status");

-- CreateIndex
CREATE INDEX "payment_refunds_organisation_id_status_idx" ON "payment_refunds"("organisation_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_fulfillments_transaction_id_key" ON "payment_fulfillments"("transaction_id");

-- CreateIndex
CREATE INDEX "payment_fulfillments_organisation_id_status_idx" ON "payment_fulfillments"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "payment_fulfillments_fulfillment_type_status_idx" ON "payment_fulfillments"("fulfillment_type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_reconciliation_batches_batch_number_key" ON "payment_reconciliation_batches"("batch_number");

-- CreateIndex
CREATE INDEX "payment_reconciliation_batches_provider_status_idx" ON "payment_reconciliation_batches"("provider", "status");

-- CreateIndex
CREATE INDEX "payment_reconciliation_batches_created_at_idx" ON "payment_reconciliation_batches"("created_at");

-- CreateIndex
CREATE INDEX "payment_reconciliation_exceptions_batch_id_resolutionStatus_idx" ON "payment_reconciliation_exceptions"("batch_id", "resolutionStatus");

-- CreateIndex
CREATE INDEX "payment_reconciliation_exceptions_exception_type_severity_idx" ON "payment_reconciliation_exceptions"("exception_type", "severity");

-- CreateIndex
CREATE INDEX "payment_provider_accounts_country_status_idx" ON "payment_provider_accounts"("country", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payment_provider_accounts_provider_merchant_id_key" ON "payment_provider_accounts"("provider", "merchant_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_profiles_organisation_id_key" ON "billing_profiles"("organisation_id");

-- CreateIndex
CREATE INDEX "billing_contacts_organisation_id_is_primary_idx" ON "billing_contacts"("organisation_id", "is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_sequences_organisation_id_prefix_year_key" ON "invoice_sequences"("organisation_id", "prefix", "year");

-- CreateIndex
CREATE INDEX "invoice_payment_allocations_invoice_id_status_idx" ON "invoice_payment_allocations"("invoice_id", "status");

-- CreateIndex
CREATE INDEX "invoice_payment_allocations_transaction_id_idx" ON "invoice_payment_allocations"("transaction_id");

-- CreateIndex
CREATE INDEX "invoice_payment_allocations_organisation_id_idx" ON "invoice_payment_allocations"("organisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "credit_notes_credit_note_number_key" ON "credit_notes"("credit_note_number");

-- CreateIndex
CREATE INDEX "credit_notes_organisation_id_status_idx" ON "credit_notes"("organisation_id", "status");

-- CreateIndex
CREATE INDEX "credit_notes_invoice_id_idx" ON "credit_notes"("invoice_id");

-- CreateIndex
CREATE INDEX "credit_note_line_items_credit_note_id_idx" ON "credit_note_line_items"("credit_note_id");

-- CreateIndex
CREATE INDEX "billing_documents_organisation_id_document_type_idx" ON "billing_documents"("organisation_id", "document_type");

-- CreateIndex
CREATE INDEX "billing_documents_invoice_id_idx" ON "billing_documents"("invoice_id");

-- CreateIndex
CREATE INDEX "billing_documents_credit_note_id_idx" ON "billing_documents"("credit_note_id");

-- CreateIndex
CREATE INDEX "billing_audit_events_organisation_id_action_idx" ON "billing_audit_events"("organisation_id", "action");

-- CreateIndex
CREATE INDEX "billing_audit_events_invoice_id_idx" ON "billing_audit_events"("invoice_id");

-- CreateIndex
CREATE INDEX "billing_audit_events_credit_note_id_idx" ON "billing_audit_events"("credit_note_id");

-- CreateIndex
CREATE INDEX "billing_audit_events_created_at_idx" ON "billing_audit_events"("created_at");

-- AddForeignKey
ALTER TABLE "organisation_members" ADD CONSTRAINT "organisation_members_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_members" ADD CONSTRAINT "organisation_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_invitations" ADD CONSTRAINT "organisation_invitations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_invitations" ADD CONSTRAINT "organisation_invitations_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_invitations" ADD CONSTRAINT "organisation_invitations_invited_by_id_fkey" FOREIGN KEY ("invited_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_categories" ADD CONSTRAINT "business_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "business_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geographic_locations" ADD CONSTRAINT "geographic_locations_country_code_fkey" FOREIGN KEY ("country_code") REFERENCES "countries"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geographic_locations" ADD CONSTRAINT "geographic_locations_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "geographic_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_searches" ADD CONSTRAINT "discovery_searches_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_searches" ADD CONSTRAINT "discovery_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_search_jobs" ADD CONSTRAINT "discovery_search_jobs_search_id_fkey" FOREIGN KEY ("search_id") REFERENCES "discovery_searches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_country_code_fkey" FOREIGN KEY ("country_code") REFERENCES "countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_primary_category_code_fkey" FOREIGN KEY ("primary_category_code") REFERENCES "business_categories"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_search_results" ADD CONSTRAINT "discovery_search_results_search_id_fkey" FOREIGN KEY ("search_id") REFERENCES "discovery_searches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_search_results" ADD CONSTRAINT "discovery_search_results_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_provider_records" ADD CONSTRAINT "business_provider_records_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_enrichment_records" ADD CONSTRAINT "business_enrichment_records_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_businesses" ADD CONSTRAINT "saved_businesses_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_businesses" ADD CONSTRAINT "saved_businesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_businesses" ADD CONSTRAINT "saved_businesses_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_businesses" ADD CONSTRAINT "saved_businesses_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospect_records" ADD CONSTRAINT "prospect_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospect_records" ADD CONSTRAINT "prospect_records_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospect_records" ADD CONSTRAINT "prospect_records_converted_by_user_id_fkey" FOREIGN KEY ("converted_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prospect_records" ADD CONSTRAINT "prospect_records_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_usage_records" ADD CONSTRAINT "provider_usage_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_usage_records" ADD CONSTRAINT "provider_usage_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_pipelines" ADD CONSTRAINT "sales_pipelines_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pipeline_stages" ADD CONSTRAINT "pipeline_stages_pipeline_id_fkey" FOREIGN KEY ("pipeline_id") REFERENCES "sales_pipelines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_pipeline_id_fkey" FOREIGN KEY ("pipeline_id") REFERENCES "sales_pipelines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "pipeline_stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_contacts" ADD CONSTRAINT "lead_contacts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_contacts" ADD CONSTRAINT "lead_contacts_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_stage_history" ADD CONSTRAINT "lead_stage_history_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_stage_history" ADD CONSTRAINT "lead_stage_history_from_stage_id_fkey" FOREIGN KEY ("from_stage_id") REFERENCES "pipeline_stages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_stage_history" ADD CONSTRAINT "lead_stage_history_to_stage_id_fkey" FOREIGN KEY ("to_stage_id") REFERENCES "pipeline_stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_stage_history" ADD CONSTRAINT "lead_stage_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ideal_customer_profiles" ADD CONSTRAINT "ideal_customer_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_qualification_assessments" ADD CONSTRAINT "lead_qualification_assessments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_qualification_assessments" ADD CONSTRAINT "lead_qualification_assessments_icp_id_fkey" FOREIGN KEY ("icp_id") REFERENCES "ideal_customer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_tasks" ADD CONSTRAINT "sales_tasks_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_tasks" ADD CONSTRAINT "sales_tasks_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_tasks" ADD CONSTRAINT "sales_tasks_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_tasks" ADD CONSTRAINT "sales_tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_interactions" ADD CONSTRAINT "customer_interactions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_interactions" ADD CONSTRAINT "customer_interactions_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_interactions" ADD CONSTRAINT "customer_interactions_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "lead_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_interactions" ADD CONSTRAINT "customer_interactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_message_drafts" ADD CONSTRAINT "sales_message_drafts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_message_drafts" ADD CONSTRAINT "sales_message_drafts_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_message_drafts" ADD CONSTRAINT "sales_message_drafts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_duplicate_matches" ADD CONSTRAINT "crm_duplicate_matches_primary_lead_id_fkey" FOREIGN KEY ("primary_lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_duplicate_matches" ADD CONSTRAINT "crm_duplicate_matches_duplicate_lead_id_fkey" FOREIGN KEY ("duplicate_lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_notifications" ADD CONSTRAINT "crm_notifications_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crm_notifications" ADD CONSTRAINT "crm_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_bots" ADD CONSTRAINT "telegram_bots_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_user_links" ADD CONSTRAINT "telegram_user_links_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_linking_tokens" ADD CONSTRAINT "telegram_linking_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_organisation_contexts" ADD CONSTRAINT "telegram_organisation_contexts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_organisation_contexts" ADD CONSTRAINT "telegram_organisation_contexts_active_organisation_id_fkey" FOREIGN KEY ("active_organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_update_logs" ADD CONSTRAINT "telegram_update_logs_bot_id_fkey" FOREIGN KEY ("bot_id") REFERENCES "telegram_bots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_message_logs" ADD CONSTRAINT "telegram_message_logs_bot_id_fkey" FOREIGN KEY ("bot_id") REFERENCES "telegram_bots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_notification_preferences" ADD CONSTRAINT "telegram_notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_notification_preferences" ADD CONSTRAINT "telegram_notification_preferences_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_tools" ADD CONSTRAINT "ai_agent_tools_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_executions" ADD CONSTRAINT "ai_agent_executions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_executions" ADD CONSTRAINT "ai_agent_executions_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "ai_agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_tasks" ADD CONSTRAINT "ai_agent_tasks_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "ai_agent_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_task_steps" ADD CONSTRAINT "ai_agent_task_steps_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "ai_agent_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_conversation_messages" ADD CONSTRAINT "ai_conversation_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_records" ADD CONSTRAINT "ai_usage_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_workflows" ADD CONSTRAINT "automation_workflows_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_workflow_versions" ADD CONSTRAINT "automation_workflow_versions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "automation_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_executions" ADD CONSTRAINT "automation_executions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_executions" ADD CONSTRAINT "automation_executions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "automation_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_execution_steps" ADD CONSTRAINT "automation_execution_steps_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "automation_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_approvals" ADD CONSTRAINT "automation_approvals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_approvals" ADD CONSTRAINT "automation_approvals_agent_execution_id_fkey" FOREIGN KEY ("agent_execution_id") REFERENCES "ai_agent_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "automation_approvals" ADD CONSTRAINT "automation_approvals_workflow_execution_id_fkey" FOREIGN KEY ("workflow_execution_id") REFERENCES "automation_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_channel_accounts" ADD CONSTRAINT "communication_channel_accounts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_campaigns" ADD CONSTRAINT "communication_campaigns_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_campaign_steps" ADD CONSTRAINT "communication_campaign_steps_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "communication_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_campaign_leads" ADD CONSTRAINT "communication_campaign_leads_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "communication_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_campaign_leads" ADD CONSTRAINT "communication_campaign_leads_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_conversations" ADD CONSTRAINT "communication_conversations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_conversations" ADD CONSTRAINT "communication_conversations_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_messages" ADD CONSTRAINT "communication_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "communication_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_message_events" ADD CONSTRAINT "communication_message_events_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "communication_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_templates" ADD CONSTRAINT "communication_templates_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_suppressions" ADD CONSTRAINT "communication_suppressions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_consents" ADD CONSTRAINT "communication_consents_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_analytics" ADD CONSTRAINT "communication_analytics_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunities" ADD CONSTRAINT "sales_opportunities_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunities" ADD CONSTRAINT "sales_opportunities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunities" ADD CONSTRAINT "sales_opportunities_pipeline_id_fkey" FOREIGN KEY ("pipeline_id") REFERENCES "sales_pipelines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunities" ADD CONSTRAINT "sales_opportunities_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "pipeline_stages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunities" ADD CONSTRAINT "sales_opportunities_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunity_history" ADD CONSTRAINT "sales_opportunity_history_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunity_history" ADD CONSTRAINT "sales_opportunity_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_products_services" ADD CONSTRAINT "sales_products_services_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunity_products" ADD CONSTRAINT "sales_opportunity_products_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_opportunity_products" ADD CONSTRAINT "sales_opportunity_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "sales_products_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposal_templates" ADD CONSTRAINT "sales_proposal_templates_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "sales_proposal_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_proposals" ADD CONSTRAINT "sales_proposals_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotations" ADD CONSTRAINT "sales_quotations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotations" ADD CONSTRAINT "sales_quotations_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotations" ADD CONSTRAINT "sales_quotations_proposal_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "sales_proposals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotations" ADD CONSTRAINT "sales_quotations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotations" ADD CONSTRAINT "sales_quotations_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotation_items" ADD CONSTRAINT "sales_quotation_items_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "sales_quotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_quotation_items" ADD CONSTRAINT "sales_quotation_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "sales_products_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_discount_requests" ADD CONSTRAINT "sales_discount_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_discount_requests" ADD CONSTRAINT "sales_discount_requests_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "sales_quotations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_discount_requests" ADD CONSTRAINT "sales_discount_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_discount_requests" ADD CONSTRAINT "sales_discount_requests_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_negotiations" ADD CONSTRAINT "sales_negotiations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_negotiations" ADD CONSTRAINT "sales_negotiations_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_negotiations" ADD CONSTRAINT "sales_negotiations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_contracts" ADD CONSTRAINT "sales_contracts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_contracts" ADD CONSTRAINT "sales_contracts_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_contracts" ADD CONSTRAINT "sales_contracts_proposal_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "sales_proposals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_contracts" ADD CONSTRAINT "sales_contracts_responsible_user_id_fkey" FOREIGN KEY ("responsible_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_onboarding_records" ADD CONSTRAINT "sales_onboarding_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_onboarding_records" ADD CONSTRAINT "sales_onboarding_records_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_onboarding_records" ADD CONSTRAINT "sales_onboarding_records_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_onboarding_records" ADD CONSTRAINT "sales_onboarding_records_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "sales_contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_onboarding_records" ADD CONSTRAINT "sales_onboarding_records_assigned_account_manager_id_fkey" FOREIGN KEY ("assigned_account_manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_targets" ADD CONSTRAINT "sales_targets_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_targets" ADD CONSTRAINT "sales_targets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_forecast_snapshots" ADD CONSTRAINT "sales_forecast_snapshots_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_forecast_snapshots" ADD CONSTRAINT "sales_forecast_snapshots_pipeline_id_fkey" FOREIGN KEY ("pipeline_id") REFERENCES "sales_pipelines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_accounts" ADD CONSTRAINT "customer_accounts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_accounts" ADD CONSTRAINT "customer_accounts_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_accounts" ADD CONSTRAINT "customer_accounts_assigned_account_manager_id_fkey" FOREIGN KEY ("assigned_account_manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_accounts" ADD CONSTRAINT "customer_accounts_assigned_csm_id_fkey" FOREIGN KEY ("assigned_csm_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_contacts" ADD CONSTRAINT "customer_contacts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_success_assignments" ADD CONSTRAINT "customer_success_assignments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_success_assignments" ADD CONSTRAINT "customer_success_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_templates" ADD CONSTRAINT "customer_onboarding_templates_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_records" ADD CONSTRAINT "customer_onboarding_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_records" ADD CONSTRAINT "customer_onboarding_records_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_records" ADD CONSTRAINT "customer_onboarding_records_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "customer_onboarding_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_tasks" ADD CONSTRAINT "customer_onboarding_tasks_onboarding_record_id_fkey" FOREIGN KEY ("onboarding_record_id") REFERENCES "customer_onboarding_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_onboarding_tasks" ADD CONSTRAINT "customer_onboarding_tasks_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_health_history" ADD CONSTRAINT "customer_health_history_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_tickets" ADD CONSTRAINT "customer_support_tickets_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_tickets" ADD CONSTRAINT "customer_support_tickets_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_tickets" ADD CONSTRAINT "customer_support_tickets_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "customer_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_tickets" ADD CONSTRAINT "customer_support_tickets_assigned_agent_id_fkey" FOREIGN KEY ("assigned_agent_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_comments" ADD CONSTRAINT "customer_support_comments_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "customer_support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_support_comments" ADD CONSTRAINT "customer_support_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_knowledge_articles" ADD CONSTRAINT "customer_knowledge_articles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_knowledge_articles" ADD CONSTRAINT "customer_knowledge_articles_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_surveys" ADD CONSTRAINT "customer_surveys_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback_responses" ADD CONSTRAINT "customer_feedback_responses_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "customer_surveys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback_responses" ADD CONSTRAINT "customer_feedback_responses_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_retention_assessments" ADD CONSTRAINT "customer_retention_assessments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_renewals" ADD CONSTRAINT "customer_renewals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_renewals" ADD CONSTRAINT "customer_renewals_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_renewals" ADD CONSTRAINT "customer_renewals_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_expansion_opportunities" ADD CONSTRAINT "customer_expansion_opportunities_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_portal_sessions" ADD CONSTRAINT "customer_portal_sessions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_metric_definitions" ADD CONSTRAINT "analytics_metric_definitions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_snapshots" ADD CONSTRAINT "analytics_snapshots_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_report_definitions" ADD CONSTRAINT "analytics_report_definitions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_report_definitions" ADD CONSTRAINT "analytics_report_definitions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_report_schedules" ADD CONSTRAINT "analytics_report_schedules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_report_schedules" ADD CONSTRAINT "analytics_report_schedules_report_definition_id_fkey" FOREIGN KEY ("report_definition_id") REFERENCES "analytics_report_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_ai_question_logs" ADD CONSTRAINT "analytics_ai_question_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_ai_question_logs" ADD CONSTRAINT "analytics_ai_question_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_data_quality_logs" ADD CONSTRAINT "analytics_data_quality_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_plans" ADD CONSTRAINT "saas_plans_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "commercial_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_subscriptions" ADD CONSTRAINT "saas_subscriptions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_subscriptions" ADD CONSTRAINT "saas_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_subscription_history" ADD CONSTRAINT "saas_subscription_history_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_subscription_history" ADD CONSTRAINT "saas_subscription_history_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_entitlements" ADD CONSTRAINT "saas_entitlements_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_entitlements" ADD CONSTRAINT "saas_entitlements_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_usage_ledger" ADD CONSTRAINT "saas_usage_ledger_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_usage_summaries" ADD CONSTRAINT "saas_usage_summaries_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_invoices" ADD CONSTRAINT "saas_invoices_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_invoices" ADD CONSTRAINT "saas_invoices_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_invoice_items" ADD CONSTRAINT "saas_invoice_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_payments" ADD CONSTRAINT "saas_payments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_payments" ADD CONSTRAINT "saas_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_payments" ADD CONSTRAINT "saas_payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_coupon_redemptions" ADD CONSTRAINT "saas_coupon_redemptions_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "saas_coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saas_coupon_redemptions" ADD CONSTRAINT "saas_coupon_redemptions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_events" ADD CONSTRAINT "security_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_events" ADD CONSTRAINT "security_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_alerts" ADD CONSTRAINT "security_alerts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_incidents" ADD CONSTRAINT "security_incidents_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_incidents" ADD CONSTRAINT "security_incidents_assigned_investigator_id_fkey" FOREIGN KEY ("assigned_investigator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_incident_actions" ADD CONSTRAINT "security_incident_actions_incident_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "security_incidents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_data_subject_requests" ADD CONSTRAINT "security_data_subject_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_apps" ADD CONSTRAINT "integration_apps_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "integration_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_installations" ADD CONSTRAINT "integration_installations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_installations" ADD CONSTRAINT "integration_installations_app_id_fkey" FOREIGN KEY ("app_id") REFERENCES "integration_apps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_installations" ADD CONSTRAINT "integration_installations_installed_by_user_id_fkey" FOREIGN KEY ("installed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_connections" ADD CONSTRAINT "integration_connections_installation_id_fkey" FOREIGN KEY ("installation_id") REFERENCES "integration_installations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_field_mappings" ADD CONSTRAINT "integration_field_mappings_installation_id_fkey" FOREIGN KEY ("installation_id") REFERENCES "integration_installations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_sync_jobs" ADD CONSTRAINT "integration_sync_jobs_installation_id_fkey" FOREIGN KEY ("installation_id") REFERENCES "integration_installations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_sync_logs" ADD CONSTRAINT "integration_sync_logs_sync_job_id_fkey" FOREIGN KEY ("sync_job_id") REFERENCES "integration_sync_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_webhook_endpoints" ADD CONSTRAINT "integration_webhook_endpoints_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_webhook_subscriptions" ADD CONSTRAINT "integration_webhook_subscriptions_endpoint_id_fkey" FOREIGN KEY ("endpoint_id") REFERENCES "integration_webhook_endpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_webhook_events" ADD CONSTRAINT "integration_webhook_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_webhook_deliveries" ADD CONSTRAINT "integration_webhook_deliveries_endpoint_id_fkey" FOREIGN KEY ("endpoint_id") REFERENCES "integration_webhook_endpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_webhook_deliveries" ADD CONSTRAINT "integration_webhook_deliveries_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "integration_webhook_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_api_keys" ADD CONSTRAINT "integration_api_keys_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_api_keys" ADD CONSTRAINT "integration_api_keys_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_oauth_clients" ADD CONSTRAINT "integration_oauth_clients_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_oauth_clients" ADD CONSTRAINT "integration_oauth_clients_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_oauth_tokens" ADD CONSTRAINT "integration_oauth_tokens_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "integration_oauth_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_oauth_tokens" ADD CONSTRAINT "integration_oauth_tokens_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_oauth_tokens" ADD CONSTRAINT "integration_oauth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_api_usage" ADD CONSTRAINT "integration_api_usage_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_api_usage" ADD CONSTRAINT "integration_api_usage_api_key_id_fkey" FOREIGN KEY ("api_key_id") REFERENCES "integration_api_keys"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_api_usage" ADD CONSTRAINT "integration_api_usage_oauth_client_id_fkey" FOREIGN KEY ("oauth_client_id") REFERENCES "integration_oauth_clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_event_outbox" ADD CONSTRAINT "integration_event_outbox_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deployment_records" ADD CONSTRAINT "deployment_records_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "deployment_environments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deployment_records" ADD CONSTRAINT "deployment_records_release_id_fkey" FOREIGN KEY ("release_id") REFERENCES "deployment_releases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deployment_health_checks" ADD CONSTRAINT "deployment_health_checks_deployment_record_id_fkey" FOREIGN KEY ("deployment_record_id") REFERENCES "deployment_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_device_sessions" ADD CONSTRAINT "mobile_device_sessions_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "mobile_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_push_tokens" ADD CONSTRAINT "mobile_push_tokens_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "mobile_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_notification_deliveries" ADD CONSTRAINT "mobile_notification_deliveries_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "mobile_notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_notification_deliveries" ADD CONSTRAINT "mobile_notification_deliveries_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "mobile_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_sync_jobs" ADD CONSTRAINT "mobile_sync_jobs_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "mobile_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_device_audit_logs" ADD CONSTRAINT "mobile_device_audit_logs_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "mobile_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_recommendation_evidences" ADD CONSTRAINT "ai_recommendation_evidences_recommendation_id_fkey" FOREIGN KEY ("recommendation_id") REFERENCES "ai_recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_forecast_results" ADD CONSTRAINT "ai_forecast_results_forecast_run_id_fkey" FOREIGN KEY ("forecast_run_id") REFERENCES "ai_forecast_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_model_versions" ADD CONSTRAINT "ai_model_versions_registry_id_fkey" FOREIGN KEY ("registry_id") REFERENCES "ai_enterprise_model_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_model_evaluations" ADD CONSTRAINT "ai_model_evaluations_registry_id_fkey" FOREIGN KEY ("registry_id") REFERENCES "ai_enterprise_model_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_autonomous_actions" ADD CONSTRAINT "ai_autonomous_actions_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "ai_autonomy_policies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_health_metrics" ADD CONSTRAINT "integration_health_metrics_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "enterprise_integration_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_sync_conflicts" ADD CONSTRAINT "integration_sync_conflicts_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "enterprise_integration_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_integration_agent_actions" ADD CONSTRAINT "ai_integration_agent_actions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "enterprise_integration_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_app_submissions" ADD CONSTRAINT "developer_app_submissions_developer_profile_id_fkey" FOREIGN KEY ("developer_profile_id") REFERENCES "developer_partner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "developer_app_versions" ADD CONSTRAINT "developer_app_versions_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "developer_app_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_hierarchies" ADD CONSTRAINT "organisation_hierarchies_enterprise_group_id_fkey" FOREIGN KEY ("enterprise_group_id") REFERENCES "enterprise_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisation_unit_memberships" ADD CONSTRAINT "organisation_unit_memberships_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "organisation_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "white_label_branding" ADD CONSTRAINT "white_label_branding_white_label_account_id_fkey" FOREIGN KEY ("white_label_account_id") REFERENCES "white_label_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domain_verification_records" ADD CONSTRAINT "domain_verification_records_domain_id_fkey" FOREIGN KEY ("domain_id") REFERENCES "custom_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reseller_customer_assignments" ADD CONSTRAINT "reseller_customer_assignments_reseller_account_id_fkey" FOREIGN KEY ("reseller_account_id") REFERENCES "reseller_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reseller_commissions" ADD CONSTRAINT "reseller_commissions_reseller_account_id_fkey" FOREIGN KEY ("reseller_account_id") REFERENCES "reseller_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reseller_commissions" ADD CONSTRAINT "reseller_commissions_payout_id_fkey" FOREIGN KEY ("payout_id") REFERENCES "reseller_payouts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reseller_payouts" ADD CONSTRAINT "reseller_payouts_reseller_account_id_fkey" FOREIGN KEY ("reseller_account_id") REFERENCES "reseller_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_department_members" ADD CONSTRAINT "support_department_members_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "support_departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_sla_events" ADD CONSTRAINT "support_sla_events_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "support_sla_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_ticket_tag_assignments" ADD CONSTRAINT "support_ticket_tag_assignments_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "support_ticket_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_conversation_messages" ADD CONSTRAINT "support_conversation_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "support_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaigns" ADD CONSTRAINT "marketing_campaigns_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaigns" ADD CONSTRAINT "marketing_campaigns_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaigns" ADD CONSTRAINT "marketing_campaigns_target_audience_id_fkey" FOREIGN KEY ("target_audience_id") REFERENCES "marketing_audience_segments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_channels" ADD CONSTRAINT "marketing_campaign_channels_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_channels" ADD CONSTRAINT "marketing_campaign_channels_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "marketing_content_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_recipients" ADD CONSTRAINT "marketing_campaign_recipients_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_recipients" ADD CONSTRAINT "marketing_campaign_recipients_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_recipients" ADD CONSTRAINT "marketing_campaign_recipients_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_events" ADD CONSTRAINT "marketing_campaign_events_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_campaign_approvals" ADD CONSTRAINT "marketing_campaign_approvals_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_brand_profiles" ADD CONSTRAINT "marketing_brand_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_generated_contents" ADD CONSTRAINT "marketing_generated_contents_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_audience_rules" ADD CONSTRAINT "marketing_audience_rules_segment_id_fkey" FOREIGN KEY ("segment_id") REFERENCES "marketing_audience_segments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_journey_nodes" ADD CONSTRAINT "marketing_journey_nodes_journey_id_fkey" FOREIGN KEY ("journey_id") REFERENCES "marketing_journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_journey_executions" ADD CONSTRAINT "marketing_journey_executions_journey_id_fkey" FOREIGN KEY ("journey_id") REFERENCES "marketing_journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_journey_executions" ADD CONSTRAINT "marketing_journey_executions_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_journey_executions" ADD CONSTRAINT "marketing_journey_executions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_experiments" ADD CONSTRAINT "marketing_experiments_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_experiment_variants" ADD CONSTRAINT "marketing_experiment_variants_experiment_id_fkey" FOREIGN KEY ("experiment_id") REFERENCES "marketing_experiments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_experiment_results" ADD CONSTRAINT "marketing_experiment_results_experiment_id_fkey" FOREIGN KEY ("experiment_id") REFERENCES "marketing_experiments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_attribution_events" ADD CONSTRAINT "marketing_attribution_events_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_attribution_events" ADD CONSTRAINT "marketing_attribution_events_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_attribution_events" ADD CONSTRAINT "marketing_attribution_events_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_attribution_events" ADD CONSTRAINT "marketing_attribution_events_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "sales_opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_budget_allocations" ADD CONSTRAINT "marketing_budget_allocations_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_cost_records" ADD CONSTRAINT "marketing_cost_records_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "marketing_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_sla_policy_id_fkey" FOREIGN KEY ("sla_policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflows" ADD CONSTRAINT "enterprise_workflows_legacy_workflow_id_fkey" FOREIGN KEY ("legacy_workflow_id") REFERENCES "automation_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_versions" ADD CONSTRAINT "enterprise_workflow_versions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_nodes" ADD CONSTRAINT "enterprise_workflow_nodes_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_edges" ADD CONSTRAINT "enterprise_workflow_edges_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_triggers" ADD CONSTRAINT "enterprise_workflow_triggers_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_schedules" ADD CONSTRAINT "enterprise_workflow_schedules_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_variables" ADD CONSTRAINT "enterprise_workflow_variables_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_executions" ADD CONSTRAINT "enterprise_workflow_executions_legacy_execution_id_fkey" FOREIGN KEY ("legacy_execution_id") REFERENCES "automation_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_step_executions" ADD CONSTRAINT "enterprise_workflow_step_executions_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_execution_logs" ADD CONSTRAINT "enterprise_workflow_execution_logs_step_execution_id_fkey" FOREIGN KEY ("step_execution_id") REFERENCES "enterprise_workflow_step_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_legacy_approval_id_fkey" FOREIGN KEY ("legacy_approval_id") REFERENCES "automation_approvals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "enterprise_workflow_approval_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_requests" ADD CONSTRAINT "enterprise_workflow_approval_requests_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "enterprise_workflow_approval_forms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_decisions" ADD CONSTRAINT "enterprise_workflow_approval_decisions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_decisions" ADD CONSTRAINT "enterprise_workflow_approval_decisions_approver_user_id_fkey" FOREIGN KEY ("approver_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_connectors" ADD CONSTRAINT "enterprise_workflow_connectors_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_connectors" ADD CONSTRAINT "enterprise_workflow_connectors_integration_account_id_fkey" FOREIGN KEY ("integration_account_id") REFERENCES "enterprise_integration_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_policies" ADD CONSTRAINT "enterprise_workflow_sla_policies_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_violations" ADD CONSTRAINT "enterprise_workflow_sla_violations_sla_policy_id_fkey" FOREIGN KEY ("sla_policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_violations" ADD CONSTRAINT "enterprise_workflow_sla_violations_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_insights" ADD CONSTRAINT "enterprise_workflow_ai_insights_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_compensation_actions" ADD CONSTRAINT "enterprise_workflow_compensation_actions_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_quotas" ADD CONSTRAINT "enterprise_workflow_quotas_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_audit_logs" ADD CONSTRAINT "enterprise_workflow_audit_logs_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_rules" ADD CONSTRAINT "enterprise_workflow_rules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_rules" ADD CONSTRAINT "enterprise_workflow_rules_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_rule_versions" ADD CONSTRAINT "enterprise_workflow_rule_versions_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "enterprise_workflow_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_decision_tables" ADD CONSTRAINT "enterprise_workflow_decision_tables_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_decision_tables" ADD CONSTRAINT "enterprise_workflow_decision_tables_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_decision_table_versions" ADD CONSTRAINT "enterprise_workflow_decision_table_versions_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "enterprise_workflow_decision_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_rule_test_scenarios" ADD CONSTRAINT "enterprise_workflow_rule_test_scenarios_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_workers" ADD CONSTRAINT "enterprise_workflow_workers_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_execution_leases" ADD CONSTRAINT "enterprise_workflow_execution_leases_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_execution_leases" ADD CONSTRAINT "enterprise_workflow_execution_leases_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "enterprise_workflow_workers"("worker_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_outbox_events" ADD CONSTRAINT "enterprise_workflow_outbox_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_saga_instances" ADD CONSTRAINT "enterprise_workflow_saga_instances_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_saga_instances" ADD CONSTRAINT "enterprise_workflow_saga_instances_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_dead_letters" ADD CONSTRAINT "enterprise_workflow_dead_letters_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_dead_letters" ADD CONSTRAINT "enterprise_workflow_dead_letters_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_assignments" ADD CONSTRAINT "enterprise_workflow_approval_assignments_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_policies" ADD CONSTRAINT "enterprise_workflow_approval_policies_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_delegations" ADD CONSTRAINT "enterprise_workflow_approval_delegations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_forms" ADD CONSTRAINT "enterprise_workflow_approval_forms_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_form_responses" ADD CONSTRAINT "enterprise_workflow_approval_form_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "enterprise_workflow_approval_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_form_responses" ADD CONSTRAINT "enterprise_workflow_approval_form_responses_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_instances" ADD CONSTRAINT "enterprise_workflow_sla_instances_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_instances" ADD CONSTRAINT "enterprise_workflow_sla_instances_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_instances" ADD CONSTRAINT "enterprise_workflow_sla_instances_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_sla_instances" ADD CONSTRAINT "enterprise_workflow_sla_instances_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "enterprise_workflow_sla_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_escalations" ADD CONSTRAINT "enterprise_workflow_escalations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_escalations" ADD CONSTRAINT "enterprise_workflow_escalations_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_escalations" ADD CONSTRAINT "enterprise_workflow_escalations_sla_instance_id_fkey" FOREIGN KEY ("sla_instance_id") REFERENCES "enterprise_workflow_sla_instances"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_tokens" ADD CONSTRAINT "enterprise_workflow_approval_tokens_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_approval_audits" ADD CONSTRAINT "enterprise_workflow_approval_audits_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "enterprise_workflow_approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_sessions" ADD CONSTRAINT "enterprise_workflow_ai_sessions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_sessions" ADD CONSTRAINT "enterprise_workflow_ai_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_sessions" ADD CONSTRAINT "enterprise_workflow_ai_sessions_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_requirements" ADD CONSTRAINT "enterprise_workflow_ai_requirements_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_clarifications" ADD CONSTRAINT "enterprise_workflow_ai_clarifications_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_syntheses" ADD CONSTRAINT "enterprise_workflow_ai_syntheses_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_optimizations" ADD CONSTRAINT "enterprise_workflow_ai_optimizations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_optimizations" ADD CONSTRAINT "enterprise_workflow_ai_optimizations_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_simulation_reports" ADD CONSTRAINT "enterprise_workflow_ai_simulation_reports_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "enterprise_workflow_ai_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_simulation_reports" ADD CONSTRAINT "enterprise_workflow_ai_simulation_reports_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_explanations" ADD CONSTRAINT "enterprise_workflow_ai_explanations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_explanations" ADD CONSTRAINT "enterprise_workflow_ai_explanations_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_explanations" ADD CONSTRAINT "enterprise_workflow_ai_explanations_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_repair_proposals" ADD CONSTRAINT "enterprise_workflow_ai_repair_proposals_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_repair_proposals" ADD CONSTRAINT "enterprise_workflow_ai_repair_proposals_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "enterprise_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_repair_proposals" ADD CONSTRAINT "enterprise_workflow_ai_repair_proposals_execution_id_fkey" FOREIGN KEY ("execution_id") REFERENCES "enterprise_workflow_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_ai_usage_records" ADD CONSTRAINT "enterprise_workflow_ai_usage_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_templates" ADD CONSTRAINT "enterprise_workflow_marketplace_templates_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_versions" ADD CONSTRAINT "enterprise_workflow_marketplace_versions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_template_tags" ADD CONSTRAINT "enterprise_workflow_marketplace_template_tags_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_template_tags" ADD CONSTRAINT "enterprise_workflow_marketplace_template_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "enterprise_workflow_marketplace_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_shares" ADD CONSTRAINT "enterprise_workflow_marketplace_shares_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_imports" ADD CONSTRAINT "enterprise_workflow_marketplace_imports_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_imports" ADD CONSTRAINT "enterprise_workflow_marketplace_imports_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "enterprise_workflow_marketplace_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_reviews" ADD CONSTRAINT "enterprise_workflow_marketplace_reviews_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_review_votes" ADD CONSTRAINT "enterprise_workflow_marketplace_review_votes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "enterprise_workflow_marketplace_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_reports" ADD CONSTRAINT "enterprise_workflow_marketplace_reports_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enterprise_workflow_marketplace_moderations" ADD CONSTRAINT "enterprise_workflow_marketplace_moderations_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "enterprise_workflow_marketplace_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_customer_profiles" ADD CONSTRAINT "commercial_customer_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_privacy_requests" ADD CONSTRAINT "customer_privacy_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_lifecycle_audits" ADD CONSTRAINT "customer_lifecycle_audits_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_prices" ADD CONSTRAINT "commercial_prices_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_prices" ADD CONSTRAINT "commercial_prices_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_addons" ADD CONSTRAINT "commercial_addons_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "commercial_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_plan_addons" ADD CONSTRAINT "commercial_plan_addons_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_plan_addons" ADD CONSTRAINT "commercial_plan_addons_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commercial_plan_versions" ADD CONSTRAINT "commercial_plan_versions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_change_requests" ADD CONSTRAINT "subscription_change_requests_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_change_requests" ADD CONSTRAINT "subscription_change_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_provisioning_records" ADD CONSTRAINT "subscription_provisioning_records_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_provisioning_records" ADD CONSTRAINT "subscription_provisioning_records_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_addon_assignments" ADD CONSTRAINT "subscription_addon_assignments_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "commercial_addons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_renewal_schedules" ADD CONSTRAINT "subscription_renewal_schedules_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_renewal_schedules" ADD CONSTRAINT "subscription_renewal_schedules_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_contract_snapshots" ADD CONSTRAINT "subscription_contract_snapshots_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_contract_snapshots" ADD CONSTRAINT "subscription_contract_snapshots_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_cancellation_requests" ADD CONSTRAINT "subscription_cancellation_requests_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_cancellation_requests" ADD CONSTRAINT "subscription_cancellation_requests_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "saas_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_fulfillments" ADD CONSTRAINT "payment_fulfillments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_fulfillments" ADD CONSTRAINT "payment_fulfillments_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_fulfillments" ADD CONSTRAINT "payment_fulfillments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_reconciliation_exceptions" ADD CONSTRAINT "payment_reconciliation_exceptions_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "payment_reconciliation_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_profiles" ADD CONSTRAINT "billing_profiles_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_contacts" ADD CONSTRAINT "billing_contacts_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payment_allocations" ADD CONSTRAINT "invoice_payment_allocations_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payment_allocations" ADD CONSTRAINT "invoice_payment_allocations_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "payment_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payment_allocations" ADD CONSTRAINT "invoice_payment_allocations_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "payment_refunds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_note_line_items" ADD CONSTRAINT "credit_note_line_items_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_documents" ADD CONSTRAINT "billing_documents_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_documents" ADD CONSTRAINT "billing_documents_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_documents" ADD CONSTRAINT "billing_documents_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_audit_events" ADD CONSTRAINT "billing_audit_events_organisation_id_fkey" FOREIGN KEY ("organisation_id") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_audit_events" ADD CONSTRAINT "billing_audit_events_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_audit_events" ADD CONSTRAINT "billing_audit_events_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

