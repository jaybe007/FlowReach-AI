# FLOWREACH AI — ENTERPRISE DOMAIN ADAPTERS REFERENCE
## Comprehensive Specification of Canonical Business Connectors & Actions

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 5 — Action Execution Framework & Domain Adapters  

---

## 1. ADAPTER REGISTRY OVERVIEW

FlowReach AI provides eight (8) canonical domain adapters connecting the Workflow Automation Engine directly to core operational departments without requiring external webhook relays or fragile custom scripts.

| Adapter Key | Display Name | Department | Supported Actions | Compensatable |
| :--- | :--- | :--- | :--- | :--- |
| `crm` | CRM Operations | Sales & Marketing | `update_lead_score`, `add_contact_tag`, `create_crm_task`, `update_deal_stage` | Yes (LIFO) |
| `sales` | Sales Pipeline | Sales | `advance_opportunity_stage`, `create_quotation`, `apply_discount` | Yes (LIFO) |
| `marketing` | Marketing Engine | Marketing | `trigger_campaign`, `enroll_audience_segment`, `request_ai_content` | Yes (LIFO) |
| `finance` | Finance & Billing | Finance | `create_invoice`, `record_payment`, `apply_credit_note` | Yes (LIFO) |
| `support` | Customer Support & Helpdesk | Customer Support | `create_support_ticket`, `escalate_ticket_priority`, `assign_ticket_agent` | Yes (LIFO) |
| `operations` | IT Operations & DevOps | IT & DevOps | `create_incident_alert`, `resolve_incident`, `dispatch_webhook_notification` | Yes (LIFO) |
| `custom_api` | External REST API | Integrations & API | `http_request` (GET, POST, PUT, PATCH, DELETE with SSRF protection) | No |
| `hr` | Human Resources & Provisioning | People & HR | `advance_onboarding_step`, `assign_provisioning_role` | Yes (LIFO) |

---

## 2. DETAILED ACTION SPECIFICATIONS

### 2.1 CRM Adapter (`crm`)
Manages lead qualification, contact tagging, task creation, and pipeline stage advancement.
- **Action:** `update_lead_score`
  - Parameters: `leadId` (string, required), `scoreDelta` (number, required), `reason` (string, optional).
  - Output: `{ leadId: string, previousScore: number, newScore: number }`
  - Compensation Handler: `revert_lead_score` (restores `previousScore`).
- **Action:** `add_contact_tag`
  - Parameters: `contactId` (string, required), `tag` (string, required).
  - Output: `{ contactId: string, tag: string, appliedAt: string }`
  - Compensation Handler: `remove_contact_tag`.
- **Action:** `create_crm_task`
  - Parameters: `title` (string, required), `leadId` (string, optional), `assignedTo` (string, optional), `dueDate` (string, optional), `priority` (string, optional).
  - Output: `{ taskId: string, title: string, status: string }`
  - Compensation Handler: `cancel_crm_task`.
- **Action:** `update_deal_stage`
  - Parameters: `dealId` (string, required), `targetStage` (string, required).
  - Output: `{ dealId: string, previousStage: string, newStage: string }`
  - Compensation Handler: `revert_deal_stage`.

### 2.2 Sales Adapter (`sales`)
Manages sales opportunities, proposals, quotes, and contract progression.
- **Action:** `advance_opportunity_stage`
  - Parameters: `opportunityId` (string, required), `targetStage` (string, required), `probability` (number, optional).
  - Output: `{ opportunityId: string, previousStage: string, newStage: string }`
  - Compensation Handler: `revert_opportunity_stage`.
- **Action:** `create_quotation`
  - Parameters: `opportunityId` (string, required), `amount` (number, required), `currency` (string, optional), `validUntilDays` (number, optional), `items` (array, optional).
  - Output: `{ quoteId: string, quoteNumber: string, amount: number, status: string }`
  - Compensation Handler: `cancel_quotation`.
- **Action:** `apply_discount`
  - Parameters: `opportunityId` (string, required), `discountPercentage` (number, required), `approvalReference` (string, optional).
  - Output: `{ opportunityId: string, discountPercentage: number, applied: boolean }`
  - Compensation Handler: `remove_discount`.

### 2.3 Marketing Adapter (`marketing`)
Connects to Phase 20 marketing journeys, audience segmentation, and AI Content Studio.
- **Action:** `trigger_campaign`
  - Parameters: `campaignId` (string, required), `channel` (string, optional), `overrideVariables` (object, optional).
  - Output: `{ campaignId: string, dispatchId: string, status: string }`
  - Compensation Handler: `pause_campaign_enrollment`.
- **Action:** `enroll_audience_segment`
  - Parameters: `segmentId` (string, required), `contactId` (string, required), `source` (string, optional).
  - Output: `{ segmentId: string, contactId: string, enrolledAt: string }`
  - Compensation Handler: `unenroll_audience_segment`.
- **Action:** `request_ai_content`
  - Parameters: `prompt` (string, required), `contentType` (string, required), `brandVoiceId` (string, optional).
  - Output: `{ assetRequestId: string, contentType: string, status: string }`
  - Compensation Handler: N/A.

### 2.4 Finance Adapter (`finance`)
Manages SaaS billing, subscription invoicing, payment capture, and balance adjustments.
- **Action:** `create_invoice`
  - Parameters: `customerId` (string, required), `amount` (number, required), `currency` (string, optional), `dueDays` (number, optional), `description` (string, optional).
  - Output: `{ invoiceId: string, invoiceNumber: string, amount: number, currency: string, status: string }`
  - Compensation Handler: `void_invoice`.
- **Action:** `record_payment`
  - Parameters: `invoiceId` (string, required), `amount` (number, required), `paymentMethod` (string, optional), `reference` (string, optional).
  - Output: `{ paymentId: string, invoiceId: string, amount: number, status: string }`
  - Compensation Handler: `refund_payment`.
- **Action:** `apply_credit_note`
  - Parameters: `customerId` (string, required), `creditAmount` (number, required), `reason` (string, optional).
  - Output: `{ creditNoteId: string, customerId: string, creditAmount: number }`
  - Compensation Handler: N/A.

### 2.5 Support Adapter (`support`)
Automates ticketing workflows, SLA escalation, and queue assignment.
- **Action:** `create_support_ticket`
  - Parameters: `subject` (string, required), `customerId` (string, required), `priority` (string, optional), `department` (string, optional), `description` (string, optional).
  - Output: `{ ticketId: string, ticketNumber: string, subject: string, status: string }`
  - Compensation Handler: `close_ticket`.
- **Action:** `escalate_ticket_priority`
  - Parameters: `ticketId` (string, required), `targetPriority` (string, required), `reason` (string, optional).
  - Output: `{ ticketId: string, previousPriority: string, newPriority: string }`
  - Compensation Handler: `deescalate_ticket_priority`.
- **Action:** `assign_ticket_agent`
  - Parameters: `ticketId` (string, required), `agentUserId` (string, required).
  - Output: `{ ticketId: string, agentUserId: string, assignedAt: string }`
  - Compensation Handler: N/A.

### 2.6 Operations Adapter (`operations`)
Manages IT incidents, DevOps alerts, health remediation, and outbound notifications.
- **Action:** `create_incident_alert`
  - Parameters: `serviceName` (string, required), `severity` (string, required), `message` (string, required), `runbookUrl` (string, optional).
  - Output: `{ incidentId: string, serviceName: string, severity: string, status: string }`
  - Compensation Handler: `archive_incident_alert`.
- **Action:** `resolve_incident`
  - Parameters: `incidentId` (string, required), `resolutionSummary` (string, optional).
  - Output: `{ incidentId: string, status: string, resolvedAt: string }`
  - Compensation Handler: N/A.
- **Action:** `dispatch_webhook_notification`
  - Parameters: `topic` (string, required), `title` (string, required), `payload` (object, optional).
  - Output: `{ notificationId: string, topic: string, delivered: boolean }`
  - Compensation Handler: N/A.

### 2.7 Custom API Adapter (`custom_api`)
Executes outbound REST calls to third-party endpoints, partner APIs, and enterprise webhooks.
- **Action:** `http_request`
  - Parameters:
    - `url` (string, required): Endpoint URL.
    - `method` (string, optional, default: `'POST'`): HTTP Method.
    - `headers` (object, optional): Outbound headers (e.g. `Authorization`, `X-Custom-Header`).
    - `body` (object, optional): Outbound JSON payload.
    - `timeoutMs` (number, optional, default: `10000`): Request timeout in milliseconds.
  - Security Enforcements:
    - Rejects loopback (`127.0.0.1`, `localhost`, `0.0.0.0`).
    - Rejects cloud metadata IP (`169.254.169.254`).
    - Timing-safe abort controller with automatic cancellation.

### 2.8 HR Adapter (`hr`)
Coordinates employee lifecycle milestones, security compliance, and identity provisioning.
- **Action:** `advance_onboarding_step`
  - Parameters: `employeeUserId` (string, required), `stepKey` (string, required), `notes` (string, optional).
  - Output: `{ employeeUserId: string, stepKey: string, completedAt: string }`
  - Compensation Handler: N/A.
- **Action:** `assign_provisioning_role`
  - Parameters: `employeeUserId` (string, required), `roleKey` (string, required).
  - Output: `{ employeeUserId: string, roleKey: string, assignedAt: string }`
  - Compensation Handler: `revoke_provisioning_role`.
