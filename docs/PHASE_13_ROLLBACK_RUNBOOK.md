# FlowReach AI – Phase 13 Rollback Runbook
## Emergency Reversion Procedures for Production Incidents & Deployment Failures

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Rollback Criteria & Decision Matrix

Initiate an immediate rollback if any of the following occur within 30 minutes of deployment:
1. **Elevated 5xx Rate:** API 5xx errors exceed 1.0% of total traffic.
2. **Crash Loops:** New ECS container tasks fail health checks repeatedly.
3. **Database Contention:** Deadlocks or CPU utilization exceeding 90% caused by new queries.
4. **Queue Stoppage:** BullMQ background workers failing all incoming jobs.

---

## 2. Automated Rollback in CI/CD

The `cd-production.yml` workflow records the previous active task definition before rolling out. If post-deployment health probes fail 5 consecutive checks, the workflow automatically issues:

```bash
aws ecs update-service \
  --cluster flowreach-production-cluster \
  --service flowreach-production-api \
  --task-definition $PREV_API_TASK
```

---

## 3. Manual Operator Rollback Procedures

### Step 1: Identify Last Healthy Release
Open `/operations` dashboard or run:
```bash
aws ecs list-task-definitions --family-prefix flowreach-production-api --sort DESC --max-items 5
```

### Step 2: Revert ECS Service to Previous Task Definition
```bash
# Revert API Service
aws ecs update-service \
  --cluster flowreach-production-cluster \
  --service flowreach-production-api \
  --task-definition flowreach-production-api:14

# Revert Worker Service
aws ecs update-service \
  --cluster flowreach-production-cluster \
  --service flowreach-production-worker \
  --task-definition flowreach-production-worker:14
```

### Step 3: Verify Rollback Health
```bash
curl -i https://api.flowreach.ai/api/v1/health/readiness
```

### Step 4: Record Post-Rollback Incident
Open `/operations` -> **Incidents & Postmortems** -> **Declare Incident**. Record the failure cause, rollback time, and affected services.
