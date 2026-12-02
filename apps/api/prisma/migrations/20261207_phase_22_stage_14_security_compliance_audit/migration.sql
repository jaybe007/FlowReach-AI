-- ==============================================================================
-- FLOWREACH AI — PHASE 22, STAGE 14: SECURITY, COMPLIANCE & FINANCIAL AUDIT
-- Additive Database Migration (Models 401 - 402)
-- Owner: Cloud Current International Limited
-- Tagline: Discover. Connect. Automate. Grow.
-- ==============================================================================
-- CreateTable
CREATE TABLE "financial_integrity_check_runs" (
    "id" TEXT NOT NULL,
    "run_code" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'FULL_COMMERCIAL',
    "status" TEXT NOT NULL DEFAULT 'PASSED',
    "checks_total" INTEGER NOT NULL DEFAULT 0,
    "checks_passed" INTEGER NOT NULL DEFAULT 0,
    "checks_warned" INTEGER NOT NULL DEFAULT 0,
    "checks_failed" INTEGER NOT NULL DEFAULT 0,
    "triggered_by_user_id" TEXT NOT NULL,
    "summary_json" JSONB NOT NULL DEFAULT '{}',
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_integrity_check_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compliance_audit_findings" (
    "id" TEXT NOT NULL,
    "run_id" TEXT NOT NULL,
    "finding_code" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "remediation_guidance" TEXT NOT NULL,
    "resolved_by_user_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compliance_audit_findings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "financial_integrity_check_runs_run_code_key" ON "financial_integrity_check_runs"("run_code");

-- CreateIndex
CREATE INDEX "financial_integrity_check_runs_scope_executed_at_idx" ON "financial_integrity_check_runs"("scope", "executed_at");

-- CreateIndex
CREATE INDEX "compliance_audit_findings_run_id_severity_idx" ON "compliance_audit_findings"("run_id", "severity");

-- CreateIndex
CREATE INDEX "compliance_audit_findings_status_domain_idx" ON "compliance_audit_findings"("status", "domain");

-- AddForeignKey
ALTER TABLE "compliance_audit_findings" ADD CONSTRAINT "compliance_audit_findings_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "financial_integrity_check_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

