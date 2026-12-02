# FLOWREACH AI — PHASE 21, STAGE 9 ARCHITECTURE GUIDE
## ENTERPRISE APPROVAL ENGINE & HUMAN-IN-THE-LOOP ARCHITECTURE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** System Architecture & Runtime Blueprint  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. SUBSYSTEM ARCHITECTURAL OVERVIEW

The FlowReach AI Human Approval and Interactive Step subsystem bridges automated machine workflows with human decision-makers without compromising distributed system invariants:

```
+----------------------------------------------------------------------------------------------------+
|                         ENTERPRISE HUMAN-IN-THE-LOOP WORKFLOW FABRIC                               |
+----------------------------------------------------------------------------------------------------+
                                                  │
                 ┌────────────────────────────────┴────────────────────────────────┐
                 ▼                                                                 ▼
   +----------------------------+                                    +-----------------------------+
   |  Distributed Worker Engine |                                    |      Approval API & UI      |
   | (Lease Release on WAITING) |                                    |   (Decision Submission)     |
   +--------------┬-------------+                                    +--------------┬--------------+
                  │                                                                 │
                  │ Encounter APPROVAL Node                                         │ Decision Submitted
                  ▼                                                                 ▼
   +-----------------------------------------------------------------------------------------------+
   |                             CORE APPROVAL & SLA SERVICES                                      |
   |  - EnterpriseWorkflowApprovalService      : Lifecycle, Consensus, Self-Approval Anti-Cheat   |
   |  - EnterpriseWorkflowFormService          : Interactive JSON Schema & Server Validation       |
   |  - EnterpriseWorkflowSlaService           : Business Calendars, Time Zones, Pause/Resume      |
   |  - EnterpriseWorkflowEscalationService    : Idempotent Multi-Tier Reminders & Reassignments  |
   |  - EnterpriseWorkflowApprovalTokenService : High-Entropy Cryptographic Hashed Quick Approvals  |
   +----------------------------------------------┬------------------------------------------------+
                                                  │
                                                  ▼
   +-----------------------------------------------------------------------------------------------+
   |                             ENTERPRISE PERSISTENCE & PRISMA                                   |
   |  Models 286, 287, 306-314: Requests, Decisions, Policies, Forms, Responses, SLAs, Tokens      |
   +-----------------------------------------------------------------------------------------------+
```

---

## 2. APPROVAL REQUEST FINITE STATE MACHINE

Every approval request transitions through a deterministic lifecycle:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Initial Draft
    DRAFT --> PENDING: Submit to Approvers
    PENDING --> IN_REVIEW: Approver Opens Request
    PENDING --> APPROVED: Consensus Policy Satisfied
    IN_REVIEW --> APPROVED: Consensus Policy Satisfied
    PENDING --> REJECTED: Consensus Rejection / Single Veto
    IN_REVIEW --> REJECTED: Consensus Rejection / Single Veto
    PENDING --> CHANGES_REQUESTED: Changes Requested by Reviewer
    IN_REVIEW --> CHANGES_REQUESTED: Changes Requested by Reviewer
    CHANGES_REQUESTED --> PENDING: Request Resubmitted
    PENDING --> ESCALATED: SLA Exceeded / Reassigned
    IN_REVIEW --> ESCALATED: SLA Exceeded / Reassigned
    PENDING --> EXPIRED: SLA Deadline Elapsed
    IN_REVIEW --> EXPIRED: SLA Deadline Elapsed
    PENDING --> CANCELLED: Administrative Override
    PENDING --> WITHDRAWN: Withdrawn by Requester
    APPROVED --> [*]
    REJECTED --> [*]
    EXPIRED --> [*]
    CANCELLED --> [*]
    WITHDRAWN --> [*]
```

### State Definitions
- `PENDING`: Request created and dispatched to assigned approvers.
- `IN_REVIEW`: Assigned approver has viewed or opened the request details.
- `APPROVED`: Consensus policy conditions met; workflow resumes.
- `REJECTED`: Decision submitted as rejected or vetoed; workflow halts or rolls back.
- `CHANGES_REQUESTED`: Reviewer returned request for modification before re-evaluation.
- `DELEGATED`: Authority transferred to a proxy user for evaluation.
- `ESCALATED`: Reminders sent or reassigned to higher management tier.
- `EXPIRED`: SLA window elapsed without timely human decision.
- `CANCELLED`: Stalled or moot approval cancelled by an administrator.
- `WITHDRAWN`: Retracted by the original requesting user prior to final resolution.

---

## 3. ZERO-BLOCKING WORKER LEASE RELEASE MECHANICS

A common architectural flaw in naive workflow engines is blocking an active worker thread while awaiting human input.

In FlowReach AI:
1. When `EnterpriseWorkflowStepRuntimeService` encounters an `APPROVAL` node:
   - Checkpoints execution state and context.
   - Creates the approval request record in Model 286 (`EnterpriseWorkflowApprovalRequest`).
   - Creates target assignment records in Model 306 (`EnterpriseWorkflowApprovalAssignment`).
   - Creates the SLA monitoring instance in Model 311 (`EnterpriseWorkflowSlaInstance`).
   - Transitions workflow execution state from `RUNNING` to `WAITING` (Model 283).
   - **Immediately calls `lockManager.releaseLock("wf:lock:" + executionId)` to release the database lease.**
   - Updates the step execution record status to `WAITING` (Model 284).
2. The worker thread is immediately returned to the worker pool to execute other concurrent tasks.
3. The workflow remains completely dormant in PostgreSQL without consuming compute, CPU, or memory resources.
4. When a decision is approved, the approval service re-enqueues the execution at elevated priority (priority 7). A free worker picks up the job, re-acquires a fresh execution lease, and advances the DAG.

---

## 4. MULTI-APPROVER CONSENSUS ENGINE

The consensus engine evaluates registered decisions against the policy's configured `outcomeRule`:

$$\text{All-Approve Consensus}: \quad \text{Outcome} = \begin{cases} \text{APPROVED} & \text{if } N_{\text{approved}} \ge N_{\text{required}} \land N_{\text{rejected}} = 0 \\ \text{REJECTED} & \text{if } N_{\text{rejected}} > 0 \\ \text{PENDING} & \text{otherwise} \end{cases}$$

$$\text{Majority Consensus}: \quad \text{Outcome} = \begin{cases} \text{APPROVED} & \text{if } \frac{N_{\text{approved}}}{N_{\text{total}}} \times 100 \ge \text{majorityThresholdPct} \\ \text{REJECTED} & \text{if } \frac{N_{\text{rejected}}}{N_{\text{total}}} \times 100 > (100 - \text{majorityThresholdPct}) \\ \text{PENDING} & \text{otherwise} \end{cases}$$

---

## 5. NOTIFICATION INTEGRATION & TRANSACTIONAL OUTBOX

Approval events (`workflow.approval.requested`, `workflow.approval.reminder`, `workflow.approval.escalated`, `workflow.approval.completed`) are committed atomically to `EnterpriseWorkflowOutboxEvent` (Model 303) within the same database transaction as the approval mutations.

The background outbox worker polls and routes these events to configured notification channels (email, in-app push, WhatsApp, Telegram) without placing external HTTP delays on the approval transaction path.
