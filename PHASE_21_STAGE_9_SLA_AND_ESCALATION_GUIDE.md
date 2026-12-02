# FLOWREACH AI — PHASE 21, STAGE 9 SLA & ESCALATION GUIDE
## BUSINESS CALENDARS, TIMERS, BREACH DETECTION & ESCALATION LADDERS

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** SLA & Escalation Engine Runbook  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. SLA INSTANCE ARCHITECTURE (MODEL 311)

Every time-sensitive human interaction is bound to an active SLA instance:

```typescript
export interface ISlaInstance {
  id: string;
  organisationId: string;
  executionId: string;
  requestId?: string;
  status: 'RUNNING' | 'WARNING' | 'BREACHED' | 'COMPLETED' | 'PAUSED';
  deadlineAt: Date;
  warningAt?: Date;
  targetDurationMinutes: number;
  businessCalendar: string;      // '24x7' or 'STANDARD_BUSINESS_HOURS'
  timeZone: string;              // e.g. 'UTC', 'America/New_York', 'Europe/London'
  pausedAt?: Date;
  totalPausedDurationMs: number;
  breachedAt?: Date;
  completedAt?: Date;
}
```

---

## 2. BUSINESS CALENDAR CALCULATION ALGORITHM

### 2.1 Continuous Calendar (`24x7` / `CONTINUOUS`)
Calculates straight elapsed wall-clock time:
$$\text{Deadline} = \text{StartTime} + (\text{targetDurationMinutes} \times 60 \times 1000)$$

### 2.2 Standard Business Hours (`STANDARD_BUSINESS_HOURS`)
- Working Days: Monday through Friday.
- Working Hours: 09:00 to 17:00 (8 business hours = 480 working minutes/day).
- Off-hours and weekends are skipped:
  - If a 120-minute SLA starts on Friday at 16:00, 60 minutes are consumed on Friday (until 17:00).
  - The remaining 60 minutes roll over Saturday and Sunday, completing on **Monday at 10:00 AM**.

---

## 3. SLA PAUSE & RESUME MECHANICS

When a human reviewer requests more information or an external dependency is blocked:
1. `pauseSla(orgId, slaInstanceId)` marks `status = PAUSED` and records `pausedAt = now`.
2. When the blocker clears, `resumeSla(orgId, slaInstanceId)` calculates:
   $$\text{pausedDurationMs} = \text{now} - \text{pausedAt}$$
   $$\text{newDeadline} = \text{currentDeadline} + \text{pausedDurationMs}$$
   $$\text{newWarning} = \text{currentWarning} + \text{pausedDurationMs}$$
   $$\text{totalPausedDurationMs} = \text{totalPausedDurationMs} + \text{pausedDurationMs}$$
3. The deadline is pushed forward by the exact paused interval, preserving the reviewer's fair working window.

---

## 4. ESCALATION LADDER & IDEMPOTENCY (MODEL 312)

```mermaid
sequenceDiagram
    autonumber
    participant Watchdog as SLA Sentinel
    participant Sla as SLA Service
    participant Esc as Escalation Service
    participant Outbox as Transactional Outbox
    participant DB as PostgreSQL

    Watchdog->>Sla: checkSlaBreaches()
    Sla->>Sla: Detect Warning / Breach (deadlineAt <= now)
    Watchdog->>Esc: triggerEscalation(req_99, level: 1, action: REMINDER)
    Esc->>DB: Check existing escalation for (req_99, level: 1)
    Note over Esc,DB: Idempotency Guard: Suppresses duplicates if already triggered!
    Esc->>DB: Persist EnterpriseWorkflowEscalation (status: TRIGGERED)
    Esc->>Outbox: createEvent("workflow.approval.reminder", payload)
    Outbox->>Outbox: Push notification to approver
```

### Escalation Tiers:
- **Tier 1 (Reminder):** Automated notification via email/in-app/push when warning threshold is reached.
- **Tier 2 (Manager Reassignment):** Adds department manager as a mandatory co-approver upon deadline breach.
- **Tier 3 (Executive Alert):** Escalates to organization administrator.
- **Tier 4 (Auto-Cancel / Expiry):** Cancels stalled request to prevent deadlock.
