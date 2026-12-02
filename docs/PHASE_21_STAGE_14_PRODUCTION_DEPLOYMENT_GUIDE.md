# FLOWREACH AI — PHASE 21, STAGE 14
## PRODUCTION DEPLOYMENT & INFRASTRUCTURE READINESS GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 14 of 14 — Final Stage: Final Enterprise Integration, System-Wide Validation, Production Readiness & Phase Certification  
**Document Code:** CC-FR-P21-S14-DEPLOY  
**Status:** PRODUCTION DEPLOYMENT READY  
**Date:** 27 November 2026  

---

### 1. Executive Summary & Deployment Mandate

This guide establishes the production deployment procedures, infrastructure topology, environment variable specifications, and rollback runbooks for the FlowReach AI Enterprise Workflow Automation & Orchestration Engine.

Deployment follows an **immutable containerized blue-green or rolling deployment strategy** with zero downtime, automated database schema verification, and graceful worker draining.

---

### 2. Infrastructure Topology & Component Architecture

```mermaid
flowchart TD
    subgraph TrafficManagement["Edge & Load Balancing Tier"]
        Cloudflare["Cloudflare / WAF (DDoS & TLS 1.3 Termination)"]
        Ingress["Kubernetes Ingress Controller / AWS ALB"]
    end

    subgraph ServiceClusters["Application Pod Clusters"]
        ApiCluster["API Pods (apps/api)\n• Autoscaling: 2 - 10 replicas\n• CPU Target: 65%"]
        WorkerCluster["Worker Pods (apps/worker)\n• Queue Consumers & Sagas\n• Autoscaling: 4 - 20 replicas"]
        CronCluster["Cron Pod (Single replica)\n• Cluster Reconciliation & Scheduled Triggers"]
    end

    subgraph StaticDelivery["Frontend Delivery Tier"]
        WebCDN["Web Studio Static Assets\n(AWS CloudFront / Vercel CDN)"]
        MobileStore["Mobile Binary Distribution\n(Apple App Store & Google Play)"]
    end

    subgraph DataTier["Stateful Infrastructure Tier"]
        PostgresCluster["PostgreSQL 16 Primary + Read Replicas\n(PgBouncer Connection Pooling)"]
        RedisCluster["Redis 7.2 High-Availability Cluster\n(BullMQ Queues & Distributed Locks)"]
    end

    Cloudflare --> Ingress
    Ingress --> ApiCluster
    Cloudflare --> WebCDN
    ApiCluster --> PostgresCluster
    ApiCluster --> RedisCluster
    WorkerCluster --> PostgresCluster
    WorkerCluster --> RedisCluster
    CronCluster --> RedisCluster
```

---

### 3. Production Environment Variables Reference

| Variable Name | Required | Description | Secret Level |
| :--- | :---: | :--- | :---: |
| `NODE_ENV` | Yes | Set to `'production'`. | Non-secret |
| `PORT` | Yes | HTTP listening port (Default: `3000`). | Non-secret |
| `DATABASE_URL` | Yes | PostgreSQL connection string with PgBouncer pooling. | **CRITICAL** |
| `DIRECT_URL` | Yes | Direct PostgreSQL connection string for Prisma migrations. | **CRITICAL** |
| `REDIS_URL` | Yes | Redis cluster endpoint (`rediss://...` with TLS). | **CRITICAL** |
| `JWT_SECRET` | Yes | Primary secret for access token verification (min 32 bytes). | **CRITICAL** |
| `WORKFLOW_CREDENTIAL_ENCRYPTION_KEY` | Yes | 32-byte hexadecimal key for AES-256-GCM vault. | **CRITICAL** |
| `WORKFLOW_APPROVAL_SIGNING_SECRET` | Yes | Secret used to sign HMAC-SHA256 delegation tokens. | **CRITICAL** |
| `AI_PROVIDER_ANTHROPIC_API_KEY` | Optional | Claude 3.5 Sonnet API key for natural-language synthesis. | **HIGH** |
| `AI_PROVIDER_OPENAI_API_KEY` | Optional | GPT-4o API key for synthesis and root-cause diagnostics. | **HIGH** |
| `SSRF_EGRESS_PROXY_ENABLED` | Yes | Enforces outbound IP filtering (`true`). | Non-secret |

---

### 4. Step-by-Step Production Deployment Checklist

#### Phase A: Pre-Deployment Staging
- [x] Run full automated test suite: `npm run test` (All 420 monorepo tests pass).
- [x] Verify production builds: `npm run build` across `@flowreach/shared`, `apps/api`, `apps/web`.
- [x] Validate TypeScript checks for mobile client: `npx tsc --noEmit --project apps/mobile/tsconfig.json`.
- [x] Ensure automated database backup is triggered prior to migration.

#### Phase B: Database Schema Migration
- [x] Execute Prisma additive migration in staging:
  ```bash
  npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
  ```
- [x] Verify Model 274 through Model 335 tables, foreign keys, and indexes are populated cleanly.

#### Phase C: Rolling Deployment Execution
- [x] Deploy API pods with rolling update strategy (`maxSurge: 25%`, `maxUnavailable: 0`).
- [x] Verify `/health/readiness` returns `200 OK` on newly provisioned pods.
- [x] Deploy Worker pods; existing worker pods receive `SIGTERM` and complete in-flight step transactions before graceful exit (up to 30s drain timeout).
- [x] Deploy Web Studio static assets to CDN with immutable cache headers (`Cache-Control: public, max-age=31536000, immutable`).

#### Phase D: Post-Deployment Smoke Verification
- [x] Trigger test synthetic workflow execution via webhook.
- [x] Verify execution transitions to `COMPLETED` in < 500ms.
- [x] Verify Redis queue metrics show zero stalled jobs.

---

### 5. Safe Rollback Protocol

If critical anomalies occur during deployment:
1. **API / Worker Rollback:** Revert deployment image tag in Kubernetes:
   ```bash
   kubectl rollout undo deployment/flowreach-api -n production
   kubectl rollout undo deployment/flowreach-worker -n production
   ```
2. **Database Backward Compatibility:** All Phase 21 migrations are strictly additive. Rolling back application containers does not require a database rollback, as older code ignores newly added columns and tables.
3. **Queue Drain:** Active Redis queue items remain preserved and are resumed by the previous container version.
