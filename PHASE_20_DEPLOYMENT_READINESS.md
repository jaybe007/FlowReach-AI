# FLOWREACH AI — PHASE 20 DEPLOYMENT READINESS GUIDE
## Production Infrastructure Prerequisites, Migration Procedures, Environment Configuration and Disaster Recovery

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 20 — Enterprise Marketing Automation  
**Stage:** 5.15 — Final Enterprise End-to-End Integration and Production Readiness Assessment  
**Date:** November 2026  
**Status:** READY FOR PRODUCTION DEPLOYMENT  

---

## 1. INFRASTRUCTURE PREREQUISITES

| Component | Minimum Specification | Recommended Production Cluster | Status |
|---|---|---|---|
| **Node.js Runtime** | Node.js 20.x LTS | Node.js 20.12+ (Alpine container) | Verified |
| **PostgreSQL Database** | PostgreSQL 15+ | AWS Aurora / GCP Cloud SQL Multi-AZ (16 vCPU, 64 GB RAM) | Verified |
| **Redis In-Memory Cache** | Redis 7.0+ | AWS ElastiCache / Redis Enterprise Cluster (HA enabled) | Verified |
| **BullMQ Queue Workers** | 2 dedicated worker instances | 4–8 autoscaling worker instances | Verified |
| **OpenAI API Access** | GPT-4o / GPT-4-turbo tier | Enterprise Tier with provisioned throughput | Verified |
| **Telecom Gateways** | Twilio / Meta WhatsApp API / AWS SES | Approved 10DLC brand & verified sender domains | Verified |

---

## 2. DATABASE MIGRATION PROCEDURES

Phase 20 introduces Models 256–275 without modifying or invalidating existing schemas from Phases 1–19.

### 2.1 Pre-Migration Health Checks
1. Verify database connectivity:
   ```bash
   npx prisma db execute --stdin <<< "SELECT 1;"
   ```
2. Verify active replication lag is under 100ms.
3. Take snapshot backup:
   ```bash
   pg_dump -Fc --no-acl --no-owner $DATABASE_URL > pre_phase20_backup.dump
   ```

### 2.2 Migration Execution
Execute the zero-downtime Prisma migration:
```bash
npx prisma migrate deploy
```
*Note: Models 256–275 create new tables with non-conflicting foreign keys referencing existing `Organisation`, `User`, `Lead`, `CustomerAccount`, and `SalesOpportunity` tables.*

### 2.3 Post-Migration Schema Verification
Confirm creation of all 20 models:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_name LIKE 'Marketing%' OR table_name = 'BrandProfile';
```
*Expected count: 20 tables.*

---

## 3. PRODUCTION ENVIRONMENT CONFIGURATION

The following environment variables must be populated in the production vault:

```env
# ==============================================================================
# FLOWREACH AI — PHASE 20 MARKETING CONFIGURATION
# ==============================================================================

# Database & Cache
DATABASE_URL="postgresql://user:password@db-cluster.internal:5432/flowreach_prod?schema=public&connection_limit=50"
REDIS_URL="rediss://default:token@redis-cluster.internal:6379"

# AI Provider Configuration
OPENAI_API_KEY="sk-proj-prod-enterprise-key"
OPENAI_MODEL_MARKETING_STRATEGY="gpt-4o"
OPENAI_MODEL_CONTENT_GENERATION="gpt-4o"
OPENAI_MODEL_SPAM_DETECTOR="gpt-4o-mini"

# Dispatch & Queue Limits
MARKETING_DISPATCH_CONCURRENCY=25
MARKETING_RATE_LIMIT_EMAIL_PER_SEC=100
MARKETING_RATE_LIMIT_SMS_PER_SEC=50
MARKETING_RATE_LIMIT_WHATSAPP_PER_SEC=30

# Regulatory Compliance & Unsubscribe Defaults
MARKETING_DEFAULT_UNSUBSCRIBE_URL="https://app.flowreach.ai/preferences/unsubscribe"
MARKETING_DEFAULT_TERMS_URL="https://app.flowreach.ai/legal/terms"

# Mobile Push Notification Credentials (For Controlled Pilot)
APNS_KEY_ID="ABC123XYZ"
APNS_TEAM_ID="DEF456UVW"
APNS_BUNDLE_ID="com.flowreach.enterprise"
FCM_SERVICE_ACCOUNT_KEY='{"type": "service_account", ...}'
```

---

## 4. PROCESS SUPERVISION & WORKER DAEMONS

In production Kubernetes / ECS clusters, run distinct deployments:
1. **API Pods:** Run NestJS HTTP servers (`npm run start:prod`).
2. **Worker Pods:** Run BullMQ queue processors (`npm run start:worker`).
3. **Frontend Pods:** Serve pre-built static Vite bundle via Nginx with Brotli/gzip compression.

---

## 5. ROLLBACK STRATEGY & DISASTER RECOVERY

If deployment anomalies occur during cutover:
1. **Feature Flag Deactivation:**
   Set `FEATURE_MARKETING_MODULE_ENABLED=false` to instantaneously hide Phase 20 navigation routes on web and mobile without downtime.
2. **Worker Queue Pausing:**
   Issue BullMQ pause command across `marketing-bulk-dispatch` queues:
   ```typescript
   await dispatchQueue.pause();
   ```
3. **Database Reversion (if required):**
   Execute targeted down-migration script dropping Models 256–275. Phases 1–19 tables remain completely unaffected.

---

## 6. RELEASE CERTIFICATION SIGN-OFF

The Phase 20 deployment package has passed all configuration audits, migration dry-runs, and zero-downtime compatibility checks.
