# FLOWREACH AI — PHASE 21, STAGE 5
## ENTERPRISE WORKFLOW QUEUE OPERATIONS GUIDE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 of 14 — Workflow Execution Engine & State Machine Runtime  
**Component:** BullMQ & Redis Queue Infrastructure  
**Publication Date:** November 2026  

---

## 1. QUEUE TOPOLOGY

The FlowReach AI Workflow Execution Engine utilizes BullMQ on Redis to decouple event ingestion from DAG execution, guarantee order of operations, and isolate worker failure domains.

```mermaid
flowchart LR
    EventIngest["Event & Trigger Ingestion"] --> ExecQueue["workflow.execution.queue"]
    
    subgraph Execution Pipeline
        ExecQueue -->|Claim Job| ExecWorker["Execution Worker"]
        ExecWorker -->|Evaluate DAG| StepQueue["workflow.step.queue"]
        StepQueue -->|Async Step Processing| StepWorker["Action Step Worker"]
    end
    
    subgraph Failure & Poison Pill Routing
        ExecWorker -->|Max Retries Exceeded| DLQ["workflow.dlq.queue"]
        StepWorker -->|Unrecoverable Error| DLQ
        ExecWorker -->|Timeout > 1 Hour| DLQ
    end
    
    subgraph Observability
        ExecQueue -.-> Metrics["Telemetry & Metrics Collector"]
        StepQueue -.-> Metrics
        DLQ -.-> Metrics
    end
```

### Queue Specifications

| Queue Name | Default Concurrency | Job Retention | Primary Function |
| :--- | :---: | :---: | :--- |
| `workflow.execution.queue` | 20 workers | Completed: 1,000 / Failed: 5,000 | Ingests pending executions from Stage 4 and dispatches DAG coordination. |
| `workflow.step.queue` | 50 workers | Completed: 5,000 / Failed: 10,000 | Executes individual domain action steps, external API requests, and webhooks asynchronously. |
| `workflow.dlq.queue` | 5 workers | Failed: Indefinite (until acknowledged) | Stores poison-pill executions, unrecoverable payload errors, and orphaned runs exceeding SLA. |

---

## 2. JOB PRIORITIZATION & RETRY STRATEGY

### 2.1 Priority Bands
BullMQ jobs are assigned integer priorities based on execution urgency:
- **Priority 1 (Emergency / Urgent):** Webhook-triggered transactions, billing updates, SLA breach escalations.
- **Priority 5 (Standard High):** Real-time CRM event updates, lead assignments, contact tagging.
- **Priority 10 (Standard Normal):** Scheduled marketing journeys, batch synchronization.
- **Priority 20 (Low / Background):** Analytics aggregations, audit archiving, report generation.

### 2.2 Retry Policy & Backoff
Jobs enqueued into `workflow.execution.queue` and `workflow.step.queue` are configured with exponential backoff:
```typescript
{
  attempts: 5,
  backoff: {
    type: 'exponential',
    delay: 2000, // 2s, 4s, 8s, 16s, 32s
  },
  removeOnComplete: true,
  removeOnFail: false
}
```

---

## 3. WORKER LIFECYCLE & GRACEFUL SHUTDOWN

All BullMQ workers register NestJS lifecycle hooks (`OnModuleInit` and `OnModuleDestroy`) to ensure that running executions are not dropped during deployments or container scaling events:

```typescript
async onModuleDestroy(): Promise<void> {
  this.logger.log('Initiating graceful shutdown of workflow execution queues...');
  // 1. Pause queue acceptance
  await Promise.all([
    this.executionQueue?.pause(),
    this.stepQueue?.pause(),
    this.dlqQueue?.pause(),
  ]);
  
  // 2. Allow active jobs 15 seconds to checkpoint step state
  await Promise.all([
    this.executionWorker?.close(),
    this.stepWorker?.close(),
  ]);
  
  // 3. Close underlying Redis connections cleanly
  this.logger.log('All workflow queues safely halted.');
}
```

---

## 4. METRICS & OPERATIONAL TELEMETRY

Operators can monitor real-time queue health through `GET /api/enterprise-workflows/executions/metrics/queues`:

### Sample Telemetry Response
```json
{
  "timestamp": "2026-11-26T08:00:00.000Z",
  "queues": {
    "workflow.execution.queue": {
      "waiting": 12,
      "active": 8,
      "completed": 48291,
      "failed": 14,
      "delayed": 3,
      "paused": false
    },
    "workflow.step.queue": {
      "waiting": 45,
      "active": 32,
      "completed": 194820,
      "failed": 28,
      "delayed": 0,
      "paused": false
    },
    "workflow.dlq.queue": {
      "waiting": 2,
      "active": 0,
      "completed": 15,
      "failed": 0,
      "delayed": 0,
      "paused": false
    }
  },
  "health": "OPTIMAL",
  "concurrencyUtilization": 0.40
}
```

---

## 5. INCIDENT RUNBOOKS & MITIGATION

### 5.1 Queue Stall or Backpressure Accumulation
- **Symptom:** Waiting count on `workflow.execution.queue` grows steadily while active workers remain low.
- **Root Cause:** Lock exhaustion, Redis memory pressure, or external service latency.
- **Remediation:**
  1. Inspect `GET /api/enterprise-workflows/executions/metrics/queues` for active job distribution.
  2. Increase worker concurrency through environment variable `WORKFLOW_ENGINE_CONCURRENCY=50`.
  3. Verify Redis responsiveness using `redis-cli ping` and check for slow queries via `SLOWLOG GET 10`.

### 5.2 Dead Letter Queue (DLQ) Triage
- **Symptom:** DLQ waiting count $> 0$.
- **Remediation:**
  1. Inspect failed executions using `GET /api/enterprise-workflows/executions?status=failed`.
  2. Inspect specific execution step failure using `GET /api/enterprise-workflows/executions/:id`.
  3. Correct the upstream configuration, API credentials, or network route.
  4. Trigger manual re-drive using `POST /api/enterprise-workflows/executions/:id/retry`.
