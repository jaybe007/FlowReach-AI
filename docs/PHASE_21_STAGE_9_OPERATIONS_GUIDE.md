# FLOWREACH AI — PHASE 21, STAGE 9 OPERATIONS GUIDE
## APPROVALS RUNTIME, SLA WATCHDOG & SRE INCIDENT PLAYBOOKS

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 9 of 14 — Human Approvals, Interactive Steps & SLA Escalation Runtime  
**Document:** SRE Runbook & Cluster Operations Manual  
**Date:** 26 November 2026  
**Status:** PRODUCTION READY  

---

## 1. SLA WATCHDOG SCHEDULING & CONFIGURATION

The SLA watchdog operates as a background cron sentinel running every 60 seconds across the cluster:

```bash
# Recommended Cron Schedule in production
* * * * * curl -X POST https://api.flowreach.ai/api/v1/enterprise-workflows/approvals/sla/check \
  -H "Authorization: Bearer $SUPERADMIN_TOKEN"
```

### Environment Variables in `apps/api/.env`:
| Variable | Default | Description |
|---|---|---|
| `DEFAULT_BUSINESS_CALENDAR` | `STANDARD_BUSINESS_HOURS` | Default calendar if not specified in node |
| `DEFAULT_TIMEZONE` | `UTC` | Default time zone if not specified in organization profile |
| `SLA_WARNING_THRESHOLD_PCT` | `80` | Percentage of SLA time elapsed before triggering warning |
| `APPROVAL_TOKEN_TTL_HOURS` | `48` | Expiry duration for quick-approval tokens |
| `MAX_CHAIN_LEVELS_LIMIT` | `10` | Maximum hierarchy levels in approval chains |

---

## 2. NOTIFICATION DISPATCH ARCHITECTURE

Approval notifications decouple from workflow execution using the Transactional Outbox pattern:
```
[ Approval / Escalation Action ]
              │ Atomic Commit
              ▼
  [ PostgreSQL Outbox Event (Model 303) ]
              │ Polling Loop
              ▼
  [ EnterpriseWorkflowOutboxService ]
              │ Dispatch
              ├─► In-App Notification Center
              ├─► Mobile Push Notifications (Expo)
              ├─► SendGrid / Postmark (Email with Secure Token Link)
              └─► WhatsApp / Telegram Channels
```

---

## 3. INCIDENT RESPONSE PLAYBOOKS

### 3.1 Playbook: Stalled Approval Request in `PENDING` Status
- **Symptoms:** Workflow has been in `WAITING` state exceeding the SLA deadline without reviewer action.
- **Triage Steps:**
  1. Inspect the request status:
     ```bash
     GET /api/v1/enterprise-workflows/approvals/requests/:id
     ```
  2. Verify assigned users and active delegations:
     ```bash
     GET /api/v1/enterprise-workflows/approvals/delegations?userId=<approverId>
     ```
  3. If approver is absent, administratively reassign or escalate:
     ```bash
     POST /api/v1/enterprise-workflows/approvals/requests/:id/escalate
     {"escalationLevel": 2, "escalationAction": "REASSIGN_MANAGER", "targetUserId": "usr_deputy"}
     ```

### 3.2 Playbook: Expired Quick-Approval Link
- **Symptoms:** User clicks email approval button and receives HTTP 400 `Approval token has expired`.
- **Triage Steps:**
  1. Generate a new high-entropy token:
     ```bash
     POST /api/v1/enterprise-workflows/approvals/requests/:id/tokens
     {"userId": "usr_approver", "action": "APPROVE", "expiresInMinutes": 1440}
     ```
  2. The generated link is re-sent to the user via verified communication channels.

### 3.3 Playbook: Administrative Emergency Cancellation
- **Procedure:**
  1. Submit cancellation with compliance justification:
     ```bash
     POST /api/v1/enterprise-workflows/approvals/requests/:id/cancel
     {"reason": "Emergency order cancellation approved by Legal Director"}
     ```
  2. The request status transitions to `CANCELLED`, any active SLA timers halt, and the workflow execution transitions to `CANCELLED` with audit logs recorded.

---

## 4. PROMETHEUS METRICS EXPORT RECOMMENDATION

- `workflow_approvals_pending_gauge`: Count of currently pending approval requests.
- `workflow_approvals_breached_total`: Cumulative counter of breached SLAs.
- `workflow_sla_instances_active_gauge`: Active running SLA timers.
- `workflow_escalations_triggered_total{level="..."}`: Escalations triggered by tier.
- `workflow_approval_tokens_consumed_total`: Quick-approval links validated.
