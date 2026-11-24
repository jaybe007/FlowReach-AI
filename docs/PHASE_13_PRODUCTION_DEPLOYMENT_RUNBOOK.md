# FlowReach AI – Phase 13 Production Deployment Runbook
## Step-by-Step Operator Procedures for Zero-Downtime Production Releases

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Pre-Deployment Checklist (T-30 Minutes)

1. [ ] **Verify Staging Stability:** Ensure the release candidate has run on Staging for at least 24 hours without uncaught exceptions.
2. [ ] **Check Automated Backup State:** Verify that RDS PostgreSQL automated snapshot completed successfully within the last 24 hours.
3. [ ] **Review Database Migrations:** Ensure all new schema migrations follow the **expand-and-contract** policy (non-destructive, backwards-compatible).
4. [ ] **Verify On-Call Coverage:** Confirm on-call engineers are monitoring Slack/Telegram alert channels.

---

## 2. Release Execution (T-0)

### Method A: Automated GitHub Release (Recommended)
1. Navigate to GitHub -> **Releases** -> **Draft a new release**.
2. Tag release version: `v1.0.0` (matching semantic versioning).
3. Paste changelog and click **Publish release**.
4. GitHub Actions launches `cd-production.yml`.
5. Authorized approver reviews plan and clicks **Approve and deploy**.

### Method B: Emergency Manual CLI Deployment
```bash
# 1. Build and push image
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com
docker build -t 123456789012.dkr.ecr.us-east-1.amazonaws.com/flowreach-api:v1.0.0 -f apps/api/Dockerfile .
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/flowreach-api:v1.0.0

# 2. Trigger ECS Rolling Update
aws ecs update-service --cluster flowreach-production-cluster --service flowreach-production-api --force-new-deployment
```

---

## 3. Post-Deployment Verification (T+10 Minutes)

1. [ ] **Check Public Health Endpoint:**
   ```bash
   curl -i https://api.flowreach.ai/api/v1/health
   ```
   Must return HTTP 200 with `"status": "ok"`.
2. [ ] **Check CloudWatch Error Logs:** Inspect `/ecs/flowreach-production` for 5xx errors or uncaught exceptions.
3. [ ] **Verify BullMQ Worker Throughput:** Check `/operations` dashboard to confirm queues are processing jobs.
4. [ ] **Confirm Deployment Completion:** Record completed status in the operations ledger.
