# FLOWREACH AI — PHASE 21, STAGE 14
## ENTERPRISE OBSERVABILITY, MONITORING & OPERATIONAL READINESS

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 14 of 14 — Final Stage: Final Enterprise Integration, System-Wide Validation, Production Readiness & Phase Certification  
**Document Code:** CC-FR-P21-S14-OBS  
**Status:** OBSERVABILITY VERIFIED & CERTIFIED  
**Date:** 27 November 2026  

---

### 1. Executive Summary & Observability Mandate

Enterprise workflow automation demands comprehensive, real-time operational visibility. Operators must be able to detect degraded adapter dependencies, trace individual workflow executions across asynchronous worker queues, intercept security anomalies, and track cluster health before failures impact business operations.

Stage 14 establishes full operational readiness covering structured distributed logging, health probes, Prometheus-compatible telemetry metrics, BullMQ queue telemetry, and administrative audit trails.

---

### 2. Multi-Tier Observability Architecture

```mermaid
flowchart TD
    subgraph InstrumentationTier["1. In-App Telemetry & Tracing"]
        WLogger["Structured NestJS Logger\n(JSON, TraceID, TenantID)"]
        ExecStepLog["Step State Machine Logger\n(Model 283 Step Durations)"]
        AuditLedger["Security Audit Ledger\n(Models 284, 334, 335)"]
    end

    subgraph MonitoringProbes["2. Health & Liveness Probes"]
        LiveProbe["GET /health/liveness\n(Process Memory & Event Loop)"]
        ReadyProbe["GET /health/readiness\n(PostgreSQL, Redis & Queues)"]
        WorkerProbe["GET /health/workers\n(Active BullMQ Worker Leases)"]
    end

    subgraph OperationalDashboards["3. Operations Command Center"]
        WebStudioTraces["Web Studio Trace Visualizer\n(Live Step Execution Timeline)"]
        MobileTelemetry["Mobile Workflow Hub\n(MTTE, Success Rate, SLA Breaches)"]
        GrafanaPrometheus["Prometheus / OpenTelemetry Metrics\n(Queue Drain Times & P99 Latencies)"]
    end

    InstrumentationTier --> OperationalDashboards
    MonitoringProbes --> OperationalDashboards
```

---

### 3. Health Checks & Readiness Probes

The backend exposes standardized Kubernetes-compliant health endpoints:

#### 3.1 Liveness Probe (`GET /health/liveness`)
- **Checks:** Node.js process uptime, event loop latency (< 50ms), and heap memory allocation (< 1.2 GB).
- **Failure Condition:** Event loop block > 2 seconds triggers container restart.

#### 3.2 Readiness Probe (`GET /health/readiness`)
- **Checks:**
  - **PostgreSQL Database:** Executes `SELECT 1` on connection pool; response required in < 100ms.
  - **Redis Cache & Lock Cluster:** Executes `PING`; latency required in < 25ms.
  - **BullMQ Queue Connection:** Validates Redis queue socket state for `workflow.execution.queue`.
- **Response `200 OK`:**
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up", "latencyMs": 4 },
    "redis": { "status": "up", "latencyMs": 2 },
    "queues": {
      "executionQueue": { "status": "up", "waitingJobs": 0, "activeJobs": 2 },
      "sagaQueue": { "status": "up", "waitingJobs": 0, "activeJobs": 0 }
    }
  }
}
```

---

### 4. Structured Distributed Logging & Traceability

All application logs adhere to structured JSON formatting containing mandatory correlation keys:
- `traceId`: UUID propagated across HTTP headers, BullMQ job payloads, and database transactions.
- `tenantId` / `organisationId`: Context identifier for multi-tenant query filtering.
- `workflowId`: Associated workflow definition.
- `executionId`: Unique runtime execution instance identifier.
- `nodeKey`: Target workflow step currently executing.

```json
{
  "timestamp": "2026-11-27T10:08:52.848Z",
  "level": "INFO",
  "service": "EnterpriseWorkflowExecutionEngine",
  "traceId": "trc_9827349823",
  "organisationId": "org-tenant-alpha-001",
  "executionId": "exec_1795770532899",
  "nodeKey": "stripe_charge_step",
  "message": "Step executed successfully in 142ms. Output schema verified.",
  "durationMs": 142
}
```

---

### 5. Alerting Thresholds & Operational Playbooks

| Alert Condition | Trigger Threshold | Severity | Immediate Operational Playbook |
| :--- | :--- | :---: | :--- |
| **Worker Queue Backlog** | > 500 waiting jobs for > 3 minutes | **WARNING** | HPA automatically spins up 2 additional worker replicas; notify On-Call. |
| **Dead-Letter Accumulation** | > 5 jobs routed to DLQ in 10 minutes | **HIGH** | Inspect DLQ payload via Studio; verify external vendor API availability (Stripe/Salesforce). |
| **SLA Escalation Spike** | > 10 SLA Level 3 breaches in 1 hour | **HIGH** | Escalate to Operations Director; notify department managers of pending approvals. |
| **Adapter Decryption Failure** | > 1 failure in 5 minutes | **CRITICAL** | Security incident; verify encryption key rotation and database tamper integrity. |
| **SSRF Probe Attempt** | > 1 blocked request to private/metadata IP | **CRITICAL** | Security team notified; offending tenant/user session suspended immediately. |

---

### 6. Observability Certification Sign-Off

The FlowReach AI workflow engine provides 360-degree observability, comprehensive structured logging, robust health probes, and enterprise-grade operational readiness.
