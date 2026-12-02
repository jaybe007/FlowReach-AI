# FLOWREACH AI — PHASE 21, STAGE 8 OPERATIONS GUIDE
## DISTRIBUTED WORKFLOW RUNTIME, DEPLOYMENT & INCIDENT RESPONSE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 8 of 14 — Distributed Execution Orchestration & Saga Enhancements  
**Document:** Cluster Operations & SRE Runbook  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. ENVIRONMENT CONFIGURATION REFERENCE

The Stage 8 distributed execution runtime is configured via environment variables in `apps/api/.env`:

| Variable | Default | Description |
|---|---|---|
| `WORKER_ROLE` | `ALL` | Assigned role: `ALL`, `ORCHESTRATOR`, `TASK_RUNNER`, or `RECOVERY` |
| `WORKER_ID` | Auto-generated | Node identifier string (e.g., `prod-worker-orchestrator-01`) |
| `WORKER_HEARTBEAT_INTERVAL_SEC` | `30` | Heartbeat telemetry broadcast interval |
| `WORKER_DEAD_THRESHOLD_SEC` | `90` | Time after which a silent worker is reaped as `DEAD` |
| `DEFAULT_LEASE_TTL_MS` | `30000` | Default execution lease duration (30 seconds) |
| `OUTBOX_POLLER_INTERVAL_MS` | `5000` | Polling interval for pending transactional outbox events |
| `OUTBOX_MAX_RETRIES` | `5` | Maximum dispatch attempts before flagging outbox event `FAILED` |
| `DLQ_AUTO_RETRY_ENABLED` | `false` | Whether unclassified failures auto-retry (production recommendation: `false`) |
| `TENANT_MAX_CONCURRENT_JOBS` | `50` | Default per-tenant concurrency ceiling |

---

## 2. CLUSTER TOPOLOGY & HORIZONTAL SCALING GUIDELINES

For enterprise production deployments processing thousands of workflow events per minute:

```
[ Ingress / Load Balancer ]
            │
            ├─► [ API Nodes (NestJS) ] ── (3-5 Replicas) ── Handles REST & Webhooks
            │
            ├─► [ Orchestrator Pool ] ── (2-4 Replicas) ── WORKER_ROLE=ORCHESTRATOR
            │     - Dedicated to DAG progression, AST rule evaluation, and lease management.
            │
            ├─► [ Task Runner Pool ]  ── (5-20 Replicas, Auto-scaled) ── WORKER_ROLE=TASK_RUNNER
            │     - Dedicated to external HTTP, CRM, Finance, and AI domain adapters.
            │
            └─► [ Recovery Sentinel ] ── (1 Active Replica) ── WORKER_ROLE=RECOVERY
                  - Dedicated to watchdog reconciliation, dead worker reaping, and DLQ analysis.
```

### Auto-Scaling Metrics (HPA)
- Scale `TASK_RUNNER` pool on:
  - Queue depth: `workflow_queue_depth > 100`
  - Average step execution latency: `step_duration_seconds > 5s`
- Scale `ORCHESTRATOR` pool on:
  - CPU utilization: `cpu_utilization > 70%`

---

## 3. INCIDENT RESPONSE PLAYBOOKS

### 3.1 Playbook: Stalled Workflow Execution
- **Symptoms:** Workflow execution remains in `RUNNING` status with no progression for $> 10$ minutes.
- **Triage Steps:**
  1. Inspect the execution lease status:
     ```bash
     GET /api/v1/enterprise-workflows/distributed/workers
     ```
  2. If the lease expired and worker crashed, trigger reconciliation:
     ```bash
     POST /api/v1/enterprise-workflows/distributed/reconciliation/run
     ```
  3. The recovery watchdog re-enqueues the execution with priority boost (priority 8).

### 3.2 Playbook: Poison-Pill Job Flood (DLQ Quarantine)
- **Symptoms:** High alert on `workflow_dead_letter_count_total`.
- **Triage Steps:**
  1. Query active DLQ records:
     ```bash
     GET /api/v1/enterprise-workflows/distributed/dead-letters?status=DEAD_LETTERED
     ```
  2. Inspect `errorClassification` and `errorMessage`.
  3. If failure is due to temporary vendor outage (e.g., `DEPENDENCY_UNAVAILABLE`), wait for vendor resolution, then trigger bulk replay:
     ```bash
     POST /api/v1/enterprise-workflows/distributed/dead-letters/:id/replay
     ```
  4. If failure is malformed payload or corrupted data, discard with audit reason:
     ```bash
     POST /api/v1/enterprise-workflows/distributed/dead-letters/:id/discard
     {"reason": "Invalid payload schema from deprecated v1 webhook caller"}
     ```

### 3.3 Playbook: Graceful Node Maintenance / Pod Eviction
- **Procedure:**
  1. Set node status to draining prior to pod termination:
     ```bash
     PATCH /api/v1/enterprise-workflows/distributed/workers/:workerId/status
     {"status": "DRAINING"}
     ```
  2. Wait for `currentLoad` to reach 0.
  3. Safely stop process and proceed with host maintenance or Kubernetes node drain.

---

## 4. PROMETHEUS METRICS EXPORT RECOMMENDATION

The distributed engine exposes the following Prometheus-compatible metrics for Grafana dashboards:

- `workflow_workers_active_gauge`: Number of registered active workers by role.
- `workflow_leases_active_gauge`: Number of executions currently under active lease.
- `workflow_lease_contention_total`: Counter of rejected lease acquisition attempts.
- `workflow_saga_status_total{status="..."}`: Sagas partitioned by state.
- `workflow_dead_letter_total{classification="..."}`: Count of DLQ entries by category.
- `workflow_outbox_lag_gauge`: Number of un-dispatched outbox events.
