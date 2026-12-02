# FLOWREACH AI — PHASE 21, STAGE 8 OPERATIONS GUIDE
## CLUSTER RECOVERY, WATCHDOG RECONCILIATION & DLQ RUNBOOK

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 8 of 14 — Distributed Execution Orchestration & Saga Enhancements  
**Document:** Recovery & Dead-Letter Queue Operations Guide  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. RECOVERY WATCHDOG SUBSYSTEM

Distributed systems inevitably experience node crashes, memory exhaustion, network partitions, and ungraceful pod evictions. The `EnterpriseWorkflowRecoveryService` runs as an automated sentinel to detect and heal stranded work across the cluster.

```
+----------------------------------------------------------------------------------------------------+
|                         ENTERPRISE RECOVERY WATCHDOG (runFullReconciliation)                       |
+----------------------------------------------------------------------------------------------------+
                                                  │
                 ┌────────────────────────────────┼────────────────────────────────┐
                 ▼                                ▼                                ▼
   +----------------------------+   +----------------------------+   +----------------------------+
   |   REAP DEAD WORKERS        |   | RECOVER ABANDONED RUNS     |   |   FLUSH PENDING OUTBOX     |
   |                            |   |                            |   |                            |
   | - Scan EnterpriseWorkflow- |   | - Find executions RUNNING  |   | - Scan outbox for PENDING  |
   |   Worker records           |   |   with expired lease       |   |   or RETRYING with         |
   | - Identify heartbeat > 90s |   | - Clear stale lease        |   |   nextRetryAt <= now       |
   | - Set status = DEAD        |   | - Re-enqueue execution     |   | - Dispatch to destination  |
   | - Free allocated capacity  |   |   with priority boost      |   | - Mark PUBLISHED or DLQ    |
   +----------------------------+   +----------------------------+   +----------------------------+
```

---

## 2. DEAD WORKER DETECTION & REAPING

Workers report heartbeats every 15–30 seconds. If a worker goes silent:
1. **Warning Threshold (45s):** The cluster marks the worker health as `DEGRADED` in monitoring metrics.
2. **Dead Threshold (90s):** The watchdog invokes `reapDeadWorkers()`:
   ```typescript
   const deadThreshold = new Date(Date.now() - 90 * 1000);
   const reaped = await this.prisma.enterpriseWorkflowWorker.updateMany({
     where: {
       status: { in: [WORKER_STATUS.ACTIVE, WORKER_STATUS.DRAINING] },
       lastHeartbeatAt: { lt: deadThreshold },
     },
     data: { status: WORKER_STATUS.DEAD },
   });
   ```
3. **Lease Invalidation:** Any leases associated with the dead worker will naturally expire and become eligible for safe takeover by healthy nodes.

---

## 3. ABANDONED EXECUTION RECOVERY

An execution is classified as **abandoned** when:
$$\text{Execution Status} = \text{RUNNING} \quad \land \quad \text{Associated Lease ExpiresAt} \le \text{now}$$

### Recovery Procedure
When the watchdog reconciles abandoned executions:
1. Validates that no active worker holds an unexpired lease.
2. Increments the execution retry count.
3. If retry count is below the maximum allowed, releases or resets the lease and re-enqueues the execution at priority 8 (elevated priority to finish interrupted work).
4. If retry count is exhausted, marks execution `FAILED` and quarantines the job to the Dead-Letter Queue.

---

## 4. DEAD-LETTER QUEUE (DLQ) RUNBOOK

Model 305 (`EnterpriseWorkflowDeadLetter`) stores jobs that cannot proceed automatically.

### Error Classification Scheme
| Classification | Root Cause | Operator Action |
|---|---|---|
| `FATAL_SYSTEM_ERROR` | Unhandled runtime exception or code bug | Inspect stack trace; hotfix code before replaying |
| `DEPENDENCY_UNAVAILABLE` | External API (Stripe, HubSpot, ERP) 503/504 | Await upstream vendor recovery, then replay |
| `RATE_LIMIT_EXHAUSTED` | HTTP 429 quota exhaustion | Await quota reset or adjust rate-limiter, then replay |
| `VALIDATION_FAILED` | Corrupted payload or schema mismatch | Correct payload in database or discard job |
| `COMPENSATION_FAILED` | Saga rollback error | Perform manual intervention then mark resolved |
| `UNCLASSIFIED` | Uncategorized failure | Triage via logs and assign correct classification |

### Operator Replay Procedure
To replay a dead-lettered job:
```bash
curl -X POST \
  https://api.flowreach.ai/api/v1/enterprise-workflows/distributed/dead-letters/dlq_987/replay \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priority": 9}'
```
- The DLQ record status updates to `REPLAYED`, stamping `replayedAt` and `replayedBy`.
- The job payload is re-submitted to the priority queue with priority 9.

### Operator Discard Procedure
If a job is permanently invalid and must not be retried:
```bash
curl -X POST \
  https://api.flowreach.ai/api/v1/enterprise-workflows/distributed/dead-letters/dlq_987/discard \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Malformed JSON payload from legacy webhook endpoint."}'
```
- The DLQ record status updates to `DISCARDED`, storing `discardedAt`, `discardedBy`, and the mandatory audit `discardReason`.

---

## 5. DISASTER RECOVERY RUNBOOK

### Full Cluster Cold Restart
If the entire cluster loses connectivity or is rebooted:
1. **Database & Redis Check:** Ensure PostgreSQL and Redis are online and accepting connections.
2. **Boot Workers:** Start workers with standard systemd or Kubernetes deployment specs.
3. **Trigger Manual Cluster Reconciliation:**
   ```bash
   curl -X POST \
     https://api.flowreach.ai/api/v1/enterprise-workflows/distributed/reconciliation/run \
     -H "Authorization: Bearer $SUPERADMIN_TOKEN"
   ```
4. **Inspect Metrics:** Confirm:
   - Workers registered in `EnterpriseWorkflowWorker` with status `ACTIVE`.
   - Outbox events processing and transitioning from `PENDING` to `PUBLISHED`.
   - Abandoned workflow executions successfully resumed.
