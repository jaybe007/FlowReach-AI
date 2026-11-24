# Phase 17: Visual Integration Workflow Builder Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** Integration Workflow Node Engine  
**Database Table:** `integration_workflow_nodes`  

---

## 1. Visual Integration Workflow Architecture

Phase 17 extends the Phase 5 Visual Workflow Builder with integration-aware workflow nodes. Administrators can construct end-to-end automation pipelines spanning internal CRM logic, AI agents, and external software applications.

```
[Shopify Trigger: Order Created]
               │
               v
   [AI Classification Node]
               │
               v
[Conditional Branch: Order Value > $1,000]
       │                        │
       │ (Yes)                  │ (No)
       v                        v
[Salesforce: Create Lead]  [HubSpot: Add to Nurture]
       │
       v
[Slack: Notify #vip-sales]
```

---

## 2. Integration Node Types

| Node Type | Purpose | Example Actions |
| :--- | :--- | :--- |
| `app_trigger` | Ingests real-time events from third-party systems | `shopify:order_created`, `hubspot:deal_won`, `stripe:payment_succeeded` |
| `app_action` | Mutates data or sends dispatches to external systems | `salesforce:create_opportunity`, `slack:send_message`, `twilio:send_sms` |
| `data_transformer`| Formats, maps, and filters attributes between nodes | Field mapping, currency normalization, date ISO conversion |
| `approval_gate` | Pauses execution pending human supervisor confirmation | Tier discount review, executive email dispatch confirmation |

---

## 3. Data Model (`IntegrationWorkflowNode`)

```prisma
model IntegrationWorkflowNode {
  id                   String   @id @default(uuid())
  organisationId       String   @map("organisation_id")
  workflowDefinitionId String   @map("workflow_definition_id")
  nodeKey              String   @map("node_key")
  providerKey          String   @map("provider_key")
  nodeType             String   @map("node_type")
  actionName           String   @map("action_name")
  inputMapping         Json     @default("{}")
  outputMapping        Json     @default("{}")
  config               Json     @default("{}")
  stepOrder            Int      @default(1)
  isEnabled            Boolean  @default(true)
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt

  @@unique([workflowDefinitionId, nodeKey])
  @@index([organisationId, providerKey])
  @@map("integration_workflow_nodes")
}
```

Nodes execute asynchronously in DAG sequence with execution logs persisted in `workflow_step_executions`.
