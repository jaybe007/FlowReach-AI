# FlowReach AI — Phase 21 Debounce & Rate-Limiting Guide
## Sliding-Window Debounce Buffering & Burst Event Coalescing

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowDebounceService`  
**Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-debounce.service.ts`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 4 of 14 — Trigger & Event Engine Subsystem  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T15:25:00+01:00  

---

## 1. Problem Statement: Event Storms & Burst Flooding

In modern enterprise architectures, integrations frequently produce high-frequency bursts of events:
- **CRM Sync Storms:** A bulk CSV import or contact deduplication job updates 500 contacts in 2 seconds.
- **File/Document Edits:** Real-time collaborative document editing dispatches 10 change events per second.
- **Sensor Telemetry / Webhooks:** External webhooks retrying aggressively or firing rapid updates for every order line item.

Without an intelligent buffer, a workflow configured to run on `crm.contact.updated` would spawn 500 concurrent workflow executions, flooding BullMQ worker queues, exhausting third-party API rate limits, and draining compute resources.

---

## 2. Sliding-Window Debounce Architecture

FlowReach AI Phase 21 introduces the **Sliding-Window Debounce Engine**:

```
Events In:  [Event 1] ──► [Event 2] ──► [Event 3] ──► [Event 4]
                │             │             │             │
                ▼             ▼             ▼             ▼
Buffer:   (Start Timer) ─ (Reset Timer) ─ (Reset Timer) ─ (Reset Timer)
                                                                 │
                                                                 ▼ (Window Closes after debounceWindowMs)
                                                        [ Single Execution ]
                                                      (Latest Payload + Count=4)
```

### 2.1. Buffer Key Partitioning
Events are partitioned by a composite key ensuring isolation across tenants, triggers, and workflows:
$$\text{BufferKey} = \text{organisationId} : \text{triggerId} : \text{workflowId}$$

### 2.2. Configuration Bounds
The debounce window is configured per trigger via `debounceWindowMs`:
- **Default:** `0` (Immediate dispatch, zero debounce).
- **Minimum:** `0` ms.
- **Maximum:** `60,000` ms (1 minute maximum sliding window).

---

## 3. Coalescing Strategy & Flush Execution

When events arrive within an active window:
1. The pending `setTimeout` handle is cleared.
2. The latest event payload is preserved (or merged with prior context).
3. The internal `coalescedCount` counter increments.
4. A new timer for `debounceWindowMs` is established.
5. Upon window expiration:
   - The buffer entry is deleted.
   - `triggerService.dispatchExecution` is called with the coalesced payload.
   - Audit and log output records:
     `"Debounce window closed for key '...'. Dispatched execution with 5 coalesced events."`

---

## 4. Lifecycle & Graceful Shutdown

To prevent orphaned timers or unhandled promises during container restarts or deployments, `EnterpriseWorkflowDebounceService` implements NestJS `OnModuleDestroy`:

```typescript
onModuleDestroy() {
  for (const entry of this.buffer.values()) {
    clearTimeout(entry.timer);
  }
  this.buffer.clear();
}
```

This guarantees zero memory leaks and clean process termination during blue/green deployments.
