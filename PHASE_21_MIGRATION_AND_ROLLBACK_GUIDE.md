# FlowReach AI — Phase 21 Migration & Rollback Guide
## Enterprise Workflow Automation & Orchestration Engine (Models 276–295)

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Migration Path:** `apps/api/prisma/migrations/20261125_phase_21_enterprise_workflows/migration.sql`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 2 of 14 — Database Schema, Shared Types & Backward-Compatible Foundation  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T12:20:00+01:00  

---

## 1. Executive Summary

This guide provides definitive procedures for applying, verifying, and rolling back the Phase 21 database schema migration in FlowReach AI environments (Development, Staging, and Production).

The Phase 21 schema introduces 20 new database tables (Models 276–295) supporting the Enterprise Workflow Automation & Orchestration Engine.

### Core Architectural Guarantees
1. **Additive Only:** The migration contains zero `DROP TABLE`, zero `DROP COLUMN`, zero `RENAME COLUMN`, and zero `ALTER COLUMN TYPE` operations on existing Phase 1–20 tables.
2. **Zero Downtime:** Existing workloads (CRM operations, Phase 5 automations, Phase 20 marketing campaigns, web/mobile APIs) continue functioning without interruption during and after migration.
3. **Non-Breaking Foreign Keys:** All new foreign keys referencing existing tables (`Organisation`, `User`, `AutomationWorkflow`, `AutomationExecution`, `EnterpriseIntegrationAccount`) are either optional (nullable) or point to mandatory parent tenants (`Organisation`) with cascading deletions.

---

## 2. Migration Overview & DDL Inventory

The migration script (`migration.sql`) consists of **94 SQL DDL statements**:
- **20 `CREATE TABLE` statements:** Models 276 to 295.
- **32 `CREATE UNIQUE INDEX` and composite indexes:** Ensuring fast tenant-isolated querying and idempotent lookups.
- **42 `ALTER TABLE ADD CONSTRAINT` statements:** Establishing foreign key relations and referential integrity.

### 2.1. Model-to-Table Mapping
| Model # | Prisma Model Name | Database Table Name | Primary Purpose |
| :--- | :--- | :--- | :--- |
| 276 | `EnterpriseWorkflow` | `EnterpriseWorkflow` | Workflow root definition, tenant scope, department, SLA, legacy link |
| 277 | `EnterpriseWorkflowVersion` | `EnterpriseWorkflowVersion` | Immutable semantic versioning, graph snapshot, publish state |
| 278 | `EnterpriseWorkflowNode` | `EnterpriseWorkflowNode` | Relational node representation, archetype, canvas coordinates |
| 279 | `EnterpriseWorkflowEdge` | `EnterpriseWorkflowEdge` | Relational edge representation, source/target ports, transition logic |
| 280 | `EnterpriseWorkflowTrigger` | `EnterpriseWorkflowTrigger` | Event, schedule, and webhook trigger definitions |
| 281 | `EnterpriseWorkflowSchedule` | `EnterpriseWorkflowSchedule` | Cron and interval scheduling configuration with timezone support |
| 282 | `EnterpriseWorkflowVariable` | `EnterpriseWorkflowVariable` | Typed workflow variables, data types, default values, schemas |
| 283 | `EnterpriseWorkflowExecution` | `EnterpriseWorkflowExecution` | Workflow run instance, status, duration, context payload, error details |
| 284 | `EnterpriseWorkflowStepExecution` | `EnterpriseWorkflowStepExecution`| Individual node execution record, inputs/outputs, retries, timing |
| 285 | `EnterpriseWorkflowExecutionLog` | `EnterpriseWorkflowExecutionLog` | High-frequency execution telemetry and log messages |
| 286 | `EnterpriseWorkflowApprovalRequest` | `EnterpriseWorkflowApprovalRequest`| Human-in-the-loop approval request, policy, timeout escalation |
| 287 | `EnterpriseWorkflowApprovalDecision`| `EnterpriseWorkflowApprovalDecision`| Individual approver decision, signature, comment, client context |
| 288 | `EnterpriseWorkflowTemplate` | `EnterpriseWorkflowTemplate` | Curated cross-departmental automation templates |
| 289 | `EnterpriseWorkflowConnector` | `EnterpriseWorkflowConnector` | External/internal API connectors, auth config, OAuth vault link |
| 290 | `EnterpriseWorkflowSlaPolicy` | `EnterpriseWorkflowSlaPolicy` | SLA targets, execution limits, escalation tiers, calendars |
| 291 | `EnterpriseWorkflowSlaViolation` | `EnterpriseWorkflowSlaViolation` | SLA breach records, escalation tracking, notification logs |
| 292 | `EnterpriseWorkflowAiInsight` | `EnterpriseWorkflowAiInsight` | AI workflow optimizations, bottleneck analysis, performance hints |
| 293 | `EnterpriseWorkflowCompensationAction`| `EnterpriseWorkflowCompensationAction`| Saga pattern rollback action registrations and execution states |
| 294 | `EnterpriseWorkflowQuota` | `EnterpriseWorkflowQuota` | Multi-tenant concurrency limits and monthly run counters |
| 295 | `EnterpriseWorkflowAuditLog` | `EnterpriseWorkflowAuditLog` | Immutable audit trail of all definition, state, and permission events |

---

## 3. Pre-Migration Checklist

Execute the following checks before applying the migration in any environment:

1. **Database Version:** Ensure PostgreSQL version is 14.0 or higher.
2. **Database Permissions:** The database connection user must have `CREATE TABLE`, `CREATE INDEX`, and `ALTER TABLE` privileges on the `public` schema.
3. **Storage Headroom:** Ensure at least 1 GB of free disk space is available for new tables and initial indexes.
4. **Current Schema Validation:**
   ```bash
   cd apps/api
   npx prisma validate
   ```
5. **Database Backup:** Create a full snapshot or `pg_dump` of the database prior to production execution:
   ```bash
   pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME -F c -b -v -f "flowreach_pre_phase21_backup_$(date +%Y%m%d_%H%M%S).dump"
   ```

---

## 4. Migration Execution

### Method 1: Using Prisma Migrate (Recommended for CI/CD)
From the repository root or `apps/api` directory:
```bash
cd apps/api
npx prisma migrate deploy
```

### Method 2: Direct SQL Execution (Recommended for Enterprise DBA Control)
Execute the migration script directly against the PostgreSQL database:
```bash
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f apps/api/prisma/migrations/20261125_phase_21_enterprise_workflows/migration.sql
```

---

## 5. Post-Migration Verification

Run the following verification steps immediately after migration:

### 5.1. Table Existence Verification Query
Verify that all 20 Phase 21 tables exist in the `public` schema:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'EnterpriseWorkflow',
    'EnterpriseWorkflowVersion',
    'EnterpriseWorkflowNode',
    'EnterpriseWorkflowEdge',
    'EnterpriseWorkflowTrigger',
    'EnterpriseWorkflowSchedule',
    'EnterpriseWorkflowVariable',
    'EnterpriseWorkflowExecution',
    'EnterpriseWorkflowStepExecution',
    'EnterpriseWorkflowExecutionLog',
    'EnterpriseWorkflowApprovalRequest',
    'EnterpriseWorkflowApprovalDecision',
    'EnterpriseWorkflowTemplate',
    'EnterpriseWorkflowConnector',
    'EnterpriseWorkflowSlaPolicy',
    'EnterpriseWorkflowSlaViolation',
    'EnterpriseWorkflowAiInsight',
    'EnterpriseWorkflowCompensationAction',
    'EnterpriseWorkflowQuota',
    'EnterpriseWorkflowAuditLog'
  );
```
*Expected Output:* 20 rows returned.

### 5.2. Prisma Client Generation & Schema Check
```bash
cd apps/api
npx prisma validate
npx prisma generate
```
*Expected Output:*
- Schema is valid.
- Generated Prisma Client to `./node_modules/@prisma/client`.

### 5.3. Execute Test Suite
Run the full test suite to confirm zero regressions across all modules:
```bash
npm run test:unit --workspace=@flowreach/tests
npm run test:unit:workflows --workspace=@flowreach/api
npm run test:unit:marketing --workspace=@flowreach/api
```

---

## 6. Backward Compatibility Verification

The Phase 21 schema was engineered to guarantee complete backward compatibility:

1. **Legacy Automation Workflow Unaffected:**
   Querying `AutomationWorkflow`, `AutomationExecution`, and `AutomationApproval` (Models 56–61) confirms all fields, foreign keys, and indexes remain 100% identical.
2. **Phase 20 Marketing Unaffected:**
   All Phase 20 marketing models (Models 256–275) continue functioning with no schema collisions or modified constraints.
3. **No Migration Locks:**
   Since no existing tables were altered, there are no table-level exclusive locks on existing production traffic during migration.

---

## 7. Rollback Strategy & DDL Script

If a rollback of Phase 21 is mandated during testing or staging evaluation, execute the following procedure.

> [!WARNING]
> Rolling back Phase 21 will permanently delete all Enterprise Workflow definitions, versions, and execution histories created in Phase 21. It will NOT affect any Phase 1–20 data (such as CRM leads, marketing campaigns, or Phase 5 legacy workflows).

### 7.1. Rollback Execution Order
Tables must be dropped in strict reverse topological dependency order (child tables before parent tables):

```sql
-- ==============================================================================
-- FLOWREACH AI — PHASE 21 ZERO-DOWNTIME ROLLBACK SCRIPT
-- Drops Models 276-295 in reverse topological dependency order.
-- ==============================================================================

BEGIN;

-- 1. Step executions, logs, and compensation actions (deepest children)
DROP TABLE IF EXISTS "EnterpriseWorkflowExecutionLog" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowCompensationAction" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowStepExecution" CASCADE;

-- 2. Approval decisions and requests
DROP TABLE IF EXISTS "EnterpriseWorkflowApprovalDecision" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowApprovalRequest" CASCADE;

-- 3. Executions and SLA violations
DROP TABLE IF EXISTS "EnterpriseWorkflowSlaViolation" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowExecution" CASCADE;

-- 4. Workflow definition components (edges, nodes, triggers, schedules, variables, SLA, insights)
DROP TABLE IF EXISTS "EnterpriseWorkflowEdge" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowNode" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowTrigger" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowSchedule" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowVariable" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowSlaPolicy" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowAiInsight" CASCADE;

-- 5. Workflow versions
DROP TABLE IF EXISTS "EnterpriseWorkflowVersion" CASCADE;

-- 6. Connectors, Templates, Quotas, and Audit Logs
DROP TABLE IF EXISTS "EnterpriseWorkflowConnector" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowTemplate" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowQuota" CASCADE;
DROP TABLE IF EXISTS "EnterpriseWorkflowAuditLog" CASCADE;

-- 7. Root EnterpriseWorkflow table
DROP TABLE IF EXISTS "EnterpriseWorkflow" CASCADE;

COMMIT;
```

### 7.2. Post-Rollback Code Restoration
1. Revert `apps/api/prisma/schema.prisma` to pre-Phase 21 state:
   ```bash
   git checkout origin/main -- apps/api/prisma/schema.prisma
   ```
2. Regenerate Prisma Client:
   ```bash
   cd apps/api
   npx prisma generate
   ```
3. Verify that Phase 1–20 test suites continue passing at 100%.
