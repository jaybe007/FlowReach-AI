# FLOWREACH AI — PHASE 21, STAGE 6
## DOMAIN INTEGRATIONS & ACTION EXECUTORS REFERENCE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 6 of 14 — Advanced Action Adapters, Domain Executors & Enterprise Integration Framework  
**Publication Date:** November 2026  

---

## 1. DOMAIN ADAPTER ECOSYSTEM SUMMARY

Phase 21 Stage 6 provides native, zero-trust, multi-tenant action executors across eight (8) business domains:

| Domain Key | Display Name | Department | Actions Count | Supported Connectors |
| :--- | :--- | :--- | :---: | :--- |
| `crm` | CRM Operations | Sales & Marketing | 13 | `salesforce`, `hubspot`, `custom` |
| `sales` | Sales Pipeline | Sales | 8 | `salesforce`, `hubspot`, `custom` |
| `marketing` | Marketing Engine | Marketing | 9 | `sendgrid`, `hubspot`, `custom` |
| `finance` | Finance & Billing | Finance | 9 | `stripe`, `custom` |
| `support` | Customer Support & Helpdesk | Customer Support | 6 | `jira`, `custom` |
| `hr` | Human Resources & Provisioning | People & HR | 8 | `custom` |
| `operations` | IT Operations & Infrastructure | IT & DevOps | 8 | `slack`, `jira`, `custom` |
| `custom_api` | External REST API Dispatcher | Integrations & API | 1 | All connectors + generic REST |

---

## 2. DETAILED DOMAIN ACTION CONTRACTS

### 2.1 CRM Domain (`crm`)
- `update_lead_score`: Increments/decrements numeric lead score; records reason. Compensatable via `revert_lead_score`.
- `add_contact_tag`: Attaches business tag to contact or lead. Compensatable via `remove_contact_tag`.
- `create_crm_task`: Creates scheduled task assigned to a team member. Compensatable via `cancel_crm_task`.
- `update_deal_stage`: Advances deal or lead pipeline stage. Compensatable via `revert_deal_stage`.
- `create_contact`: Registers new contact with name, email, phone, and company. Compensatable via `delete_contact`.
- `update_contact`: Modifies fields on existing contact record.
- `create_company`: Registers corporate account with industry and annual revenue. Compensatable via `archive_company`.
- `update_company`: Modifies attributes on company account.
- `create_lead`: Ingests and scores inbound prospective lead. Compensatable via `archive_lead`.
- `assign_account_owner`: Dedicated representative assignment to account.
- `create_opportunity`: Spawns sales opportunity with deal value and stage. Compensatable via `archive_opportunity`.
- `get_customer_info`: Queries unified customer profile and activity timeline.
- `update_crm_record`: Generic record update across custom CRM entities.

### 2.2 Sales Pipeline Domain (`sales`)
- `advance_opportunity_stage`: Advances pipeline stage and records win probability. Compensatable via `revert_opportunity_stage`.
- `create_quotation`: Generates formal quote with line items, currency, and validity SLA. Compensatable via `cancel_quotation`.
- `update_quotation`: Modifies quote status (draft, sent, accepted, rejected).
- `apply_discount`: Applies percentage discount with approval reference. Compensatable via `remove_discount`.
- `generate_invoice`: Generates billing invoice from closed deal. Compensatable via `void_invoice`.
- `create_sales_order`: Records confirmed sales order with line items. Compensatable via `cancel_sales_order`.
- `update_sales_order`: Updates fulfillment status of sales order.
- `assign_sales_rep`: Assigns sales representative to opportunity.

### 2.3 Marketing Engine Domain (`marketing`)
- `trigger_campaign`: Dispatches multichannel marketing campaign run. Compensatable via `pause_campaign_enrollment`.
- `pause_campaign`: Gracefully suspends active marketing campaign.
- `enroll_audience_segment`: Adds contact to dynamic audience segment. Compensatable via `unenroll_audience_segment`.
- `remove_from_audience`: Removes contact from audience segment.
- `request_ai_content`: Synthesizes email, headline, or SMS copy via AI Content Studio.
- `create_campaign`: Spawns marketing campaign draft with channel and budget. Compensatable via `archive_campaign`.
- `update_campaign`: Updates campaign properties and status.
- `manage_subscriber`: Manages subscription status across marketing lists.
- `get_campaign_performance`: Queries real-time send, open, click, and conversion analytics.

### 2.4 Finance & Billing Domain (`finance`)
- `create_invoice`: Issues customer invoice with terms and currency. Compensatable via `void_invoice`.
- `update_invoice_status`: Transitions invoice status (paid, void, uncollectible).
- `record_payment`: Records incoming payment against invoice. Compensatable via `refund_payment`.
- `apply_credit_note`: Credits customer balance with audit justification. Compensatable via `cancel_credit_note`.
- `create_transaction_request`: Queues payment request for managerial approval. Compensatable via `cancel_transaction_request`.
- `get_payment_status`: Queries gateway status and receipt metadata.
- `create_expense`: Logs corporate expense entry. Compensatable via `cancel_expense`.
- `get_financial_summary`: Aggregates invoiced, collected, and outstanding receivables.
- `initiate_approved_payment`: Disburses approved payment only upon validation of cryptographic `appr_` approval token.

### 2.5 Customer Support & Helpdesk Domain (`support`)
- `create_support_ticket`: Logs customer support ticket with priority and department. Compensatable via `close_ticket`.
- `update_ticket_status`: Transitions ticket state (open, pending, resolved, closed).
- `assign_ticket_agent`: Routes ticket to designated support representative.
- `escalate_ticket_priority`: Escalates priority level on SLA risk. Compensatable via `deescalate_ticket_priority`.
- `get_ticket_info`: Fetches ticket metadata, assignment, and status.
- `send_customer_notification`: Sends approved multi-channel ticket update to customer.

### 2.6 Human Resources Domain (`hr`)
- `advance_onboarding_step`: Checkpoints employee onboarding milestone.
- `assign_provisioning_role`: Provisions application role to employee. Compensatable via `revoke_provisioning_role`.
- `update_employee_record`: Modifies authorized employee profile attributes.
- `create_onboarding_task`: Creates discrete checklist item. Compensatable via `cancel_onboarding_task`.
- `assign_employee_task`: Delegates task to manager or peer mentor.
- `update_leave_request`: Reviews and approves/rejects leave request.
- `send_hr_notification`: Dispatches confidential notification to employee.
- `get_employee_info`: Queries employee directory attributes.

### 2.7 Operations & DevOps Domain (`operations`)
- `create_incident_alert`: Logs infrastructure incident alert with severity. Compensatable via `archive_incident_alert`.
- `resolve_incident`: Closes operational incident with post-mortem summary.
- `dispatch_webhook_notification`: Broadcasts message across internal channels (e.g. Slack).
- `create_operational_task`: Spawns technical checklist item. Compensatable via `cancel_operational_task`.
- `assign_operational_task`: Assigns responsibility to on-call engineer.
- `update_operational_task_status`: Updates task execution state.
- `manage_operational_approval`: Records operational change-window gate decision.
- `trigger_business_process`: Initiates external asynchronous business process orchestration.

### 2.8 Custom API Dispatcher (`custom_api`)
- `http_request`: Executes outbound HTTP requests (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`) with:
  - Dynamic connector authentication (`bearer_token`, `api_key`, `basic`, `oauth2`).
  - Automatic header sanitization in logs.
  - Comprehensive SSRF prevention blocking loopback and RFC 1918 private subnets.
  - Expected status code validation and latency tracking.
  - Token-bucket rate limiting integration.
