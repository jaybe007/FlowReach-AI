# FLOWREACH AI — PHASE 21, STAGE 6
## ENTERPRISE ACTION SCHEMA & CONTRACT REFERENCE
### Input Specifications, Output Contracts, Type Constraints & Domain Registry

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 6 of 14 — Advanced Action Adapters, Domain Executors & Enterprise Integration Framework  
**Document Classification:** Enterprise Technical Standard  
**Revision:** 1.0.0  
**Effective Date:** 2026-11-26  

---

## 1. ARCHITECTURAL OVERVIEW

The FlowReach AI Action Execution Framework provides a standardized contract for all workflow step executions. Every domain action registered with `EnterpriseWorkflowAdapterRegistryService` exposes:
1. **Metadata Contract:** Domain key, action key, display name, version, deprecation status, rate limit policies, and required RBAC permissions.
2. **Input Parameter Schema:** Strictly validated JSON schema defining mandatory and optional parameters, data types, and interpolation rules.
3. **Output Result Schema:** Standardized JSON structure guaranteeing that downstream workflow steps receive deterministic data structures for token resolution (`{{steps.stepKey.output.field}}`).
4. **Error Handling Contract:** Standardized error codes and retry classifications governed by `ACTION_ERROR_CODE`.

---

## 2. STANDARD ACTION EXECUTION ENVELOPE

Every action execution returns an envelope conforming to `IActionResult`:

```typescript
export interface IActionResult {
  success: boolean;
  data: Record<string, any>;
  error?: {
    code: string;
    message: string;
    details?: any;
    retryable?: boolean;
  };
  errorCode?: string;
  executionDurationMs?: number;
  outputSanitized?: boolean;
}
```

---

## 3. DOMAIN 1: CRM (`crm`)

### 3.1 `create_contact`
- **Version:** `1.0.0`
- **Required Permission:** `crm:contacts:write`
- **Rate Limit:** 60 req/min
- **Input Parameters:**
  - `email` (string, required): Valid email address.
  - `firstName` (string, optional): First name.
  - `lastName` (string, optional): Last name.
  - `phone` (string, optional): E.164 phone number.
  - `companyId` (string, optional): Associated company ID.
  - `customFields` (object, optional): Custom attributes.
- **Output Schema:**
  - `contactId` (string): Generated or updated contact UUID.
  - `email` (string): Contact email.
  - `action` (string): `'created'` or `'updated'`.
- **Example Input:**
  ```json
  {
    "email": "sarah.connor@cyberdyne.com",
    "firstName": "Sarah",
    "lastName": "Connor",
    "phone": "+14155552671",
    "companyId": "comp_98765"
  }
  ```

---

### 3.2 `update_contact`
- **Version:** `1.0.0`
- **Required Permission:** `crm:contacts:write`
- **Input Parameters:**
  - `contactId` (string, required): Target contact UUID.
  - `updates` (object, required): Key-value pairs to update.
- **Output Schema:**
  - `contactId` (string): Target contact UUID.
  - `updatedFields` (string[]): List of modified fields.

---

### 3.3 `create_lead`
- **Version:** `1.0.0`
- **Required Permission:** `crm:leads:write`
- **Input Parameters:**
  - `email` (string, required): Lead email address.
  - `firstName` (string, optional): First name.
  - `lastName` (string, optional): Last name.
  - `source` (string, optional): Acquisition source (e.g., `'webinar'`, `'inbound'`).
  - `initialScore` (number, optional, default: 0): Starting qualification score.
- **Output Schema:**
  - `leadId` (string): Generated lead UUID.
  - `email` (string): Lead email.
  - `score` (number): Assigned lead score.
  - `status` (string): `'NEW'`.

---

### 3.4 `update_lead_score`
- **Version:** `1.0.0`
- **Required Permission:** `crm:leads:write`
- **Input Parameters:**
  - `leadId` (string, required): Lead identifier.
  - `delta` (number, optional): Increment or decrement value.
  - `score` (number, optional): Explicit absolute score override.
  - `reason` (string, optional): Audit reason for score modification.
- **Output Schema:**
  - `leadId` (string): Lead UUID.
  - `previousScore` (number): Prior score value.
  - `newScore` (number): Updated score value.
  - `delta` (number): Score delta applied.

---

### 3.5 `assign_lead`
- **Version:** `1.0.0`
- **Required Permission:** `crm:leads:write`
- **Input Parameters:**
  - `leadId` (string, required): Lead identifier.
  - `ownerId` (string, required): User UUID to assign.
  - `routingRule` (string, optional): Routing algorithm (`'round_robin'`, `'territory'`).
- **Output Schema:**
  - `leadId` (string): Lead UUID.
  - `assignedTo` (string): Assigned user UUID.
  - `assignedAt` (string): ISO timestamp.

---

### 3.6 `create_deal`
- **Version:** `1.0.0`
- **Required Permission:** `crm:deals:write`
- **Input Parameters:**
  - `title` (string, required): Deal title.
  - `amount` (number, required): Deal currency value.
  - `stage` (string, optional, default: `'lead'`): Pipeline stage.
  - `contactId` (string, optional): Associated contact UUID.
- **Output Schema:**
  - `dealId` (string): Generated deal UUID.
  - `title` (string): Deal title.
  - `amount` (number): Deal value.
  - `stage` (string): Pipeline stage.

---

### 3.7 `update_deal_stage`
- **Version:** `1.0.0`
- **Required Permission:** `crm:deals:write`
- **Input Parameters:**
  - `dealId` (string, required): Deal identifier.
  - `stage` (string, required): Target stage (`'qualification'`, `'proposal'`, `'won'`, `'lost'`).
- **Output Schema:**
  - `dealId` (string): Deal identifier.
  - `stage` (string): New stage.

---

### 3.8 Additional CRM Actions
- `create_company`: `{ name: string, domain?: string, industry?: string }` -> `{ companyId, name }`
- `update_company`: `{ companyId: string, updates: object }` -> `{ companyId, updatedFields }`
- `assign_account_owner`: `{ accountId: string, ownerId: string }` -> `{ accountId, ownerId }`
- `create_opportunity`: `{ title: string, value: number, accountId: string }` -> `{ opportunityId, title, value }`
- `get_customer_info`: `{ contactId?: string, email?: string }` -> `{ customer: object }`
- `update_crm_record`: `{ entityType: string, entityId: string, data: object }` -> `{ entityType, entityId, success: true }`

---

## 4. DOMAIN 2: SALES (`sales`)

### 4.1 `create_order`
- **Version:** `1.0.0`
- **Required Permission:** `sales:orders:write`
- **Input Parameters:**
  - `customerId` (string, required): Customer identifier.
  - `items` (array, required): Line items `[{ sku, quantity, unitPrice }]`.
  - `currency` (string, optional, default: `'USD'`).
- **Output Schema:**
  - `orderId` (string): Order UUID.
  - `status` (string): `'pending'`.
  - `totalAmount` (number): Calculated order total.

---

### 4.2 `generate_invoice`
- **Version:** `1.0.0`
- **Required Permission:** `sales:invoices:write`
- **Input Parameters:**
  - `orderId` (string, required): Associated order UUID.
  - `dueDate` (string, optional): Payment due date (ISO string).
  - `paymentTerms` (string, optional, default: `'NET30'`).
- **Output Schema:**
  - `invoiceId` (string): Generated invoice UUID.
  - `orderId` (string): Order UUID.
  - `status` (string): `'issued'`.
  - `dueDate` (string): Due date.

---

### 4.3 Additional Sales Actions
- `update_order_status`: `{ orderId: string, status: string }` -> `{ orderId, status }`
- `create_quotation`: `{ customerId: string, items: array, expirationDate?: string }` -> `{ quotationId, totalAmount }`
- `update_quotation`: `{ quotationId: string, updates: object }` -> `{ quotationId, updatedFields }`
- `create_sales_order`: `{ quotationId: string }` -> `{ salesOrderId, status: 'confirmed' }`
- `update_sales_order`: `{ salesOrderId: string, status: string }` -> `{ salesOrderId, status }`
- `assign_sales_rep`: `{ accountId: string, repId: string }` -> `{ accountId, repId }`

---

## 5. DOMAIN 3: MARKETING (`marketing`)

### 5.1 `send_email`
- **Version:** `1.0.0`
- **Required Permission:** `marketing:communications:send`
- **Rate Limit:** 300 req/min
- **Input Parameters:**
  - `to` (string, required): Recipient email.
  - `subject` (string, required): Email subject line.
  - `templateId` (string, optional): FlowReach template UUID.
  - `body` (string, optional): HTML or text body.
  - `variables` (object, optional): Dynamic template substitution variables.
- **Output Schema:**
  - `messageId` (string): Dispatched message UUID.
  - `channel` (string): `'email'`.
  - `status` (string): `'delivered'`.

---

### 5.2 `request_ai_content`
- **Version:** `1.0.0`
- **Required Permission:** `marketing:ai:generate`
- **Input Parameters:**
  - `prompt` (string, required): Content generation instruction.
  - `format` (string, optional, default: `'email_body'`): Content target format.
  - `tone` (string, optional, default: `'professional'`): Brand voice tone.
- **Output Schema:**
  - `generationId` (string): Generation task UUID.
  - `status` (string): `'queued'`.
  - `format` (string): Target format.

---

### 5.3 Additional Marketing Actions
- `send_sms`: `{ to: string, message: string }` -> `{ messageId, channel: 'sms', status: 'delivered' }`
- `add_to_audience`: `{ audienceId: string, contactId: string }` -> `{ audienceId, contactId, added: true }`
- `remove_from_audience`: `{ audienceId: string, contactId: string }` -> `{ audienceId, contactId, removed: true }`
- `trigger_journey`: `{ journeyId: string, contactId: string, entryContext?: object }` -> `{ journeyRunId, status: 'started' }`
- `create_campaign`: `{ name: string, type: string, targetAudienceId: string }` -> `{ campaignId, status: 'DRAFT' }`
- `update_campaign`: `{ campaignId: string, updates: object }` -> `{ campaignId, updatedFields }`
- `pause_campaign`: `{ campaignId: string }` -> `{ campaignId, status: 'PAUSED' }`
- `get_campaign_performance`: `{ campaignId: string }` -> `{ campaignId, metrics: object }`
- `manage_subscriber`: `{ contactId: string, action: 'opt_in' | 'opt_out' }` -> `{ contactId, subscriptionStatus }`

---

## 6. DOMAIN 4: FINANCE (`finance`)

### 6.1 `record_payment`
- **Version:** `1.0.0`
- **Required Permission:** `finance:payments:write`
- **Input Parameters:**
  - `orderId` (string, required): Associated order or invoice UUID.
  - `amount` (number, required): Payment amount.
  - `currency` (string, optional, default: `'USD'`).
  - `paymentMethod` (string, optional, default: `'credit_card'`).
- **Output Schema:**
  - `paymentId` (string): Payment transaction UUID.
  - `amount` (number): Recorded amount.
  - `currency` (string): Transaction currency.
  - `status` (string): `'succeeded'`.

---

### 6.2 `issue_refund`
- **Version:** `1.0.0`
- **Required Permission:** `finance:refunds:write`
- **Input Parameters:**
  - `paymentId` (string, required): Original payment transaction UUID.
  - `amount` (number, required): Refund amount.
  - `reason` (string, optional): Refund justification.
- **Output Schema:**
  - `refundId` (string): Refund transaction UUID.
  - `paymentId` (string): Original payment UUID.
  - `amount` (number): Refunded value.
  - `status` (string): `'succeeded'`.

---

### 6.3 `initiate_approved_payment`
- **Version:** `1.0.0`
- **Required Permission:** `finance:treasury:disburse`
- **Security Constraint:** Enforces cryptographic approval token check (`approvalToken.startsWith('appr_')`).
- **Input Parameters:**
  - `beneficiaryId` (string, required): Recipient vendor or account UUID.
  - `amount` (number, required): Disbursement amount.
  - `currency` (string, required): Currency code.
  - `approvalToken` (string, required): Valid cryptographic approval token.
- **Output Schema:**
  - `disbursementId` (string): Payment execution UUID.
  - `status` (string): `'settled'`.
  - `approvalVerified` (boolean): `true`.

---

### 6.4 Additional Finance Actions
- `create_transaction_request`: `{ accountId: string, amount: number, type: 'DEBIT' | 'CREDIT' }` -> `{ transactionId, status: 'pending' }`
- `get_payment_status`: `{ paymentId: string }` -> `{ paymentId, status, settledAt }`
- `update_invoice_status`: `{ invoiceId: string, status: string }` -> `{ invoiceId, status }`
- `create_expense`: `{ category: string, amount: number, receiptUrl?: string }` -> `{ expenseId, status: 'pending_review' }`
- `get_financial_summary`: `{ timeframe: string }` -> `{ totalRevenue, totalExpenses, netIncome }`

---

## 7. DOMAIN 5: SUPPORT (`support`)

### 7.1 `create_ticket`
- **Version:** `1.0.0`
- **Required Permission:** `support:tickets:write`
- **Input Parameters:**
  - `customerId` (string, required): Customer identifier.
  - `subject` (string, required): Ticket subject.
  - `priority` (string, optional, default: `'medium'`): `'low'`, `'medium'`, `'high'`, `'urgent'`.
  - `description` (string, optional): Ticket body description.
- **Output Schema:**
  - `ticketId` (string): Support ticket UUID.
  - `ticketNumber` (string): Human-readable ticket reference (e.g. `TICK-1001`).
  - `priority` (string): Ticket priority.
  - `status` (string): `'open'`.

---

### 7.2 Additional Support Actions
- `escalate_ticket`: `{ ticketId: string, reason: string, escalateTo?: string }` -> `{ ticketId, escalated: true, level: 2 }`
- `update_ticket_status`: `{ ticketId: string, status: string }` -> `{ ticketId, status }`
- `assign_ticket_agent`: `{ ticketId: string, agentId: string }` -> `{ ticketId, agentId }`
- `get_ticket_info`: `{ ticketId: string }` -> `{ ticket: object }`
- `send_customer_notification`: `{ ticketId: string, message: string }` -> `{ ticketId, notificationSent: true }`

---

## 8. DOMAIN 6: HUMAN RESOURCES (`hr`)

### 8.1 `create_onboarding_checklist`
- **Version:** `1.0.0`
- **Required Permission:** `hr:employees:write`
- **Input Parameters:**
  - `employeeId` (string, required): Employee identifier.
  - `role` (string, required): Position title.
  - `department` (string, optional): Department name.
- **Output Schema:**
  - `checklistId` (string): Onboarding checklist UUID.
  - `employeeId` (string): Employee UUID.
  - `itemCount` (number): Number of checklist items generated.
  - `status` (string): `'initialized'`.

---

### 8.2 Additional HR Actions
- `update_employee_status`: `{ employeeId: string, status: string }` -> `{ employeeId, status }`
- `update_employee_record`: `{ employeeId: string, updates: object }` -> `{ employeeId, updatedFields }`
- `create_onboarding_task`: `{ employeeId: string, taskTitle: string, dueDate: string }` -> `{ taskId, status: 'PENDING' }`
- `assign_employee_task`: `{ taskId: string, assigneeId: string }` -> `{ taskId, assigneeId }`
- `update_leave_request`: `{ requestId: string, decision: 'APPROVED' | 'REJECTED' }` -> `{ requestId, decision }`
- `send_hr_notification`: `{ employeeId: string, message: string }` -> `{ employeeId, delivered: true }`
- `get_employee_info`: `{ employeeId: string }` -> `{ employee: object }`

---

## 9. DOMAIN 7: OPERATIONS (`operations`)

### 9.1 `create_incident_alert`
- **Version:** `1.0.0`
- **Required Permission:** `ops:incidents:write`
- **Input Parameters:**
  - `severity` (string, required): `'sev1'`, `'sev2'`, `'sev3'`, `'sev4'`.
  - `title` (string, required): Incident summary.
  - `affectedService` (string, required): Service name.
  - `details` (object, optional): Incident diagnostic metadata.
- **Output Schema:**
  - `incidentId` (string): Incident tracking UUID.
  - `severity` (string): Incident severity.
  - `status` (string): `'investigating'`.

---

### 9.2 Additional Operations Actions
- `sync_inventory`: `{ warehouseId: string, skuList?: string[] }` -> `{ syncId, itemsSynced: number }`
- `create_operational_task`: `{ title: string, priority: string, facilityId?: string }` -> `{ taskId, status: 'OPEN' }`
- `assign_operational_task`: `{ taskId: string, operatorId: string }` -> `{ taskId, operatorId }`
- `update_operational_task_status`: `{ taskId: string, status: string }` -> `{ taskId, status }`
- `manage_operational_approval`: `{ approvalId: string, decision: string }` -> `{ approvalId, decision }`
- `trigger_business_process`: `{ processName: string, payload: object }` -> `{ processRunId, status: 'TRIGGERED' }`

---

## 10. DOMAIN 8: CUSTOM API & EXTERNAL INTEGRATIONS (`custom_api`)

### 10.1 `http_request`
- **Version:** `1.0.0`
- **Required Permission:** `integrations:custom_api:execute`
- **Input Parameters:**
  - `method` (string, required): `'GET'`, `'POST'`, `'PUT'`, `'PATCH'`, `'DELETE'`, `'HEAD'`, `'OPTIONS'`.
  - `url` (string, required): Destination HTTP/HTTPS endpoint (SSRF validated).
  - `headers` (object, optional): Request HTTP headers.
  - `body` (any, optional): JSON, form-data, or raw payload.
  - `timeoutMs` (number, optional, default: 30000): Execution timeout in milliseconds.
  - `connectorId` (string, optional): Stored enterprise connector UUID.
  - `expectedStatusCodes` (number[], optional, default: `[200, 201, 202, 204]`): Success assertion list.
- **Output Schema:**
  - `status` (number): HTTP response status code (e.g. 200).
  - `statusText` (string): Status text (e.g. 'OK').
  - `headers` (object): Sanitized response headers.
  - `data` (any): Parsed response body.
  - `executionDurationMs` (number): HTTP round-trip latency in milliseconds.

---

### 10.2 `call_rest_endpoint`
Specialized REST action injecting standard REST headers (`Accept: application/json`, `Content-Type: application/json`), automated token injection from `connectorId`, and JSON parsing.

---

### 10.3 `graphql_query`
- **Version:** `1.0.0`
- **Input Parameters:**
  - `url` (string, required): GraphQL endpoint URL.
  - `query` (string, required): GraphQL query or mutation string.
  - `variables` (object, optional): GraphQL variables dictionary.
  - `connectorId` (string, optional): Associated connector UUID.
- **Output Schema:**
  - `data` (object): GraphQL `data` node.
  - `errors` (array, optional): GraphQL execution errors if any.

---

## 11. VERSION COMPATIBILITY & DEPRECATION POLICY

1. **Semantic Versioning:** Actions follow `MAJOR.MINOR.PATCH`.
   - Major bumps indicate breaking changes to parameter schemas.
   - Minor bumps introduce optional parameters or extended output fields.
2. **Deprecation Handling:**
   - When an action is deprecated (`isDeprecated: true`), it continues executing normally for existing workflows.
   - The action runner emits an execution log warning: `Action <domain>.<action> is deprecated: <deprecationReason>`.
   - In Stage 11 (Visual Studio), deprecated actions will display deprecation warning badges and migration suggestions.
