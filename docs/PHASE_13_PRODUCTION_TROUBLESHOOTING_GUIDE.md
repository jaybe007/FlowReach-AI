# FlowReach AI – Phase 13 Production Troubleshooting Guide
## Common Production Anomalies, Diagnostic Commands & Remediation Runbooks

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 13 – Enterprise Deployment & Production Operations  

---

## 1. Diagnostic Triage Flowchart

When an incident or alert occurs:
1. **Check System Health:** Run `curl https://api.flowreach.ai/api/v1/health/deep` or open `/operations`.
2. **Check Ingress Alarms:** Determine if ALB 5xx errors originate from the load balancer or upstream ECS targets.
3. **Inspect CloudWatch Logs:** Search `/ecs/flowreach-production` for error stack traces.

---

## 2. Common Issues & Remediations

### Issue A: ECS Tasks Failing Health Checks / Crash Looping
- **Symptoms:** ALB returns HTTP 502 / 503; ECS keeps restarting tasks.
- **Root Cause Candidates:** Missing environment variable in Secrets Manager, database unreachable, or out-of-memory (OOM) kill.
- **Diagnostic Command:**
  ```bash
  aws ecs describe-tasks --cluster flowreach-production-cluster --tasks <TASK_ID> --query "tasks[0].containers[0].reason"
  ```
- **Remediation:** If `OutOfMemoryError`, increase task memory in task definition from 2048 to 4096.

### Issue B: High Database Latency / Connection Starvation
- **Symptoms:** API response times spike > 1,000ms; health check reports `database: degraded`.
- **Diagnostic Query:**
  ```sql
  SELECT count(*), state FROM pg_stat_activity GROUP BY state;
  SELECT pid, now() - query_start AS duration, query FROM pg_stat_activity WHERE state != 'idle' ORDER BY duration DESC LIMIT 5;
  ```
- **Remediation:** Terminate long-running locking queries using `SELECT pg_terminate_backend(<pid>)`. Consider scaling RDS to `db.t4g.xlarge` or enabling AWS RDS Proxy.

### Issue C: Redis Memory Pressure / Queue Stoppage
- **Symptoms:** BullMQ workers cease accepting new jobs; Redis latency increases.
- **Diagnostic Command:**
  ```bash
  redis-cli -h $REDIS_HOST -a $REDIS_PASSWORD info memory
  ```
- **Remediation:** Check if Redis `maxmemory-policy` is set to `noeviction`. Flush transient cache keys that do not belong to BullMQ queues.
