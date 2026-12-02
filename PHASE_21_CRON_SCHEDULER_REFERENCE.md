# FlowReach AI — Phase 21 Cron Scheduler Reference
## Recurring Timers, Timezone-Aware Evaluation & Due Schedule Processing

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Service:** `EnterpriseWorkflowScheduleService`  
**Location:** `apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-schedule.service.ts`  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** Stage 4 of 14 — Trigger & Event Engine Subsystem  
**Version:** 1.0.0  
**Timestamp:** 2026-11-25T15:20:00+01:00  

---

## 1. Executive Summary

The Cron Scheduler engine in FlowReach AI enables automated, recurring workflow execution based on calendar and time schedules.

Key architectural capabilities:
1. **Standard 5-Part Cron Syntax:** Full support for standard cron specifications (`minute hour day-of-month month day-of-week`).
2. **Timezone Awareness:** Schedules evaluate against configured IANA timezones (e.g., `'America/New_York'`, `'Europe/London'`, `'Asia/Tokyo'`, `'UTC'`), preventing daylight savings drift.
3. **Deterministic Next-Run Evaluation:** Computes and persists exact future execution timestamps (`nextRunAt`) in PostgreSQL, allowing efficient index scans (`@@index([organisationId, isActive, nextRunAt])`).
4. **Idempotent Due-Schedule Processing:** Queries and dispatches due schedules batch-by-batch without missing scheduled runs or executing duplicate runs.

---

## 2. Cron Syntax Specification

The scheduler validates 5-part expressions formatted as:
```
┌───────────── Minute (0 - 59)
│ ┌────────────── Hour (0 - 23)
│ │ ┌─────────────── Day of Month (1 - 31)
│ │ │ ┌──────────────── Month (1 - 12)
│ │ │ │ ┌───────────────── Day of Week (0 - 6, 0 = Sunday)
│ │ │ │ │
* * * * *
```

### Supported Syntax Operators
| Pattern | Meaning | Example |
| :--- | :--- | :--- |
| `*` | Any value | `* * * * *` (Every minute) |
| `*/n` | Step intervals | `*/15 * * * *` (Every 15 minutes) |
| `a-b` | Number ranges | `0 9 * * 1-5` (At 09:00, Monday through Friday) |
| `a,b,c`| Discrete values list | `0 0 1,15 * *` (At midnight on 1st and 15th of month) |
| `n` | Exact value match | `30 14 * * 0` (At 14:30 every Sunday) |

---

## 3. Database Model (`EnterpriseWorkflowSchedule`, Model 281)

```prisma
model EnterpriseWorkflowSchedule {
  id                    String                         @id @default(uuid())
  workflowId            String                         @map("workflow_id")
  organisationId        String                         @map("organisation_id")
  cronExpression        String                         @map("cron_expression")
  timezone              String                         @default("UTC")
  startTime             DateTime?                      @map("start_time")
  endTime               DateTime?                      @map("end_time")
  nextRunAt             DateTime?                      @map("next_run_at")
  lastRunAt             DateTime?                      @map("last_run_at")
  isActive              Boolean                        @default(true) @map("is_active")
  createdAt             DateTime                       @default(now()) @map("created_at")

  workflow              EnterpriseWorkflow             @relation(fields: [workflowId], references: [id], onDelete: Cascade)

  @@index([organisationId, isActive, nextRunAt])
  @@map("enterprise_workflow_schedules")
}
```

---

## 4. Next-Run Calculation & Evaluation

`EnterpriseWorkflowScheduleService.calculateNextRun` evaluates from the current minute forward up to 366 days into the future:

1. Truncates seconds and milliseconds to zero.
2. Increments minute-by-minute checking field matching criteria.
3. Respects UTC and local timezone conversions:
   - For `UTC` schedules, evaluates `next.getUTCMinutes()`, `next.getUTCHours()`, `next.getUTCDate()`, `next.getUTCMonth() + 1`, `next.getUTCDay()`.
   - For regional timezones, evaluates localized clock values.
4. Returns the exact matching `Date` object.

---

## 5. Due-Schedule Processing Engine

The periodic runner invokes `processDueSchedules` on a background worker or cron interval:

1. **Indexed Lookup:** Scans `EnterpriseWorkflowSchedule` for entries where:
   - `isActive: true`
   - `nextRunAt <= now`
   - `endTime == null || endTime > now`
   - Parent `workflow.status === 'active'`
2. **Execution Dispatch:** Calls `triggerService.dispatchExecution`:
   - `triggerType: 'schedule'`
   - `payload: { scheduleId, cronExpression, scheduledRunTime: now }`
3. **Pointer Progression:** Immediately calculates the next execution time and updates:
   - `lastRunAt = now`
   - `nextRunAt = calculateNextRun(cronExpression, timezone, now)`
4. **Audit Trail:** Writes `workflow.triggered` event to audit log.

---

## 6. Schedule REST API Management

All schedule configuration endpoints require JWT authentication and active tenant context:

- `POST /api/v1/enterprise-workflows/:id/schedules`: Create new schedule.
- `GET /api/v1/enterprise-workflows/:id/schedules`: List all schedules for workflow.
- `PATCH /api/v1/enterprise-workflows/:id/schedules/:scheduleId`: Update cron expression or timezone.
- `DELETE /api/v1/enterprise-workflows/:id/schedules/:scheduleId`: Delete schedule.
