# FlowReachAI - Workflow Automation Engine Architecture

**Document Reference:** CC-WF-010  
**Project Owner:** Cloud Current International Limited  
**Engine Type:** Distributed Event-Driven DAG / Trigger-Condition-Action Pipeline  
**Status:** Approved for Architectural Baseline  

---

## 1. Workflow Architecture & Mental Model

The Workflow Automation Engine is the autonomous nervous system of FlowReachAI. It enables non-technical business operators to configure automated marketing, notification, and data-routing pipelines without writing code.

```mermaid
flowchart TD
    subgraph Triggers["1. Domain Event Triggers"]
        T1["Lead Created (Discovery / Manual)"]
        T2["Lead Stage Changed (e.g. Qualified)"]
        T3["Telegram Message Received"]
        T4["Airtable Record Updated"]
        T5["Inactivity Timer Expired (e.g. 24h no reply)"]
    end

    Triggers --> EventBus[NestJS Event Emitter / BullMQ Producer]
    EventBus --> Queue[BullMQ Queue: workflow.exec]

    subgraph Engine["2. Workflow Execution Engine"]
        Queue --> Worker[Workflow Worker Process]
        Worker --> Matcher[Workflow Trigger Matcher]
        Matcher --> CondEval{Condition Evaluator<br/>Rules & Logic Gates}
        
        CondEval -- Fail Conditions --> EndSkip[Log Skipped & Terminate]
        CondEval -- Pass Conditions --> StepExec[Step-by-Step Action Runner]
        
        subgraph StepExecution["Action Execution Pipeline"]
            A1[Action 1: Send Telegram Message] --> Delayer[Action 2: Wait Delay 2 Hours]
            Delayer --> A2[Action 3: Send Follow-up Email]
            A2 --> A3[Action 4: Sync to Airtable]
            A3 --> A4[Action 5: Reassign Lead to Rep]
        end
        StepExec --> StepExecution
    end

    StepExecution --> AuditLogger[Persist Execution Log & Step Diffs]
```

---

## 2. Declarative Workflow Definition Schema (AST)

Workflows are modeled as directed graphs stored in JSONB (`workflows.steps_definition`). Each workflow comprises:
1. **Trigger Configuration:** Event type and filters.
2. **Condition Trees:** Nested logical AND/OR expressions.
3. **Step Pipeline:** Sequential or branching executable actions.

### 2.1 Example: Automated Inbound Qualification & Airtable Sync
```json
{
  "workflowId": "wf-8812-4a01-9921",
  "name": "High-Value Solar Lead Fast-Track",
  "trigger": {
    "type": "lead.stage_changed",
    "config": {
      "fromStage": "new",
      "toStage": "qualified"
    }
  },
  "conditions": {
    "operator": "AND",
    "rules": [
      { "field": "lead_score", "comparator": "greater_than_or_equal", "value": 75 },
      { "field": "country_code", "comparator": "in", "value": ["NG", "GB", "US"] },
      { "field": "is_suppressed", "comparator": "equals", "value": false }
    ]
  },
  "steps": [
    {
      "stepId": "step_1",
      "type": "crm.assign_lead",
      "params": { "strategy": "round_robin", "role": "senior_sales_rep" }
    },
    {
      "stepId": "step_2",
      "type": "airtable.sync_record",
      "params": { "connectionId": "at-conn-9812", "tableName": "High Priority Leads" }
    },
    {
      "stepId": "step_3",
      "type": "telegram.send_template_message",
      "params": {
        "template": "Hello {{contact_name}}, our senior technical specialist has been assigned to your project and will reach out shortly."
      }
    },
    {
      "stepId": "step_4",
      "type": "flow.delay",
      "params": { "duration": 3600, "unit": "seconds" }
    },
    {
      "stepId": "step_5",
      "type": "notification.broadcast_internal",
      "params": {
        "channel": "web_push",
        "title": "High Priority Lead Pending Follow-up",
        "message": "Lead {{business_name}} has been in Qualified stage for 1 hour."
      }
    }
  ]
}
```

---

## 3. Supported Triggers, Conditions & Actions Matrix

### 3.1 Triggers
- `lead.created`: Fires whenever a lead is added via discovery, manual entry, or import.
- `lead.stage_changed`: Fires when a lead moves across pipeline stages.
- `lead.score_updated`: Fires when algorithmic score crosses a threshold.
- `telegram.message_received`: Fires on customer inbound message.
- `telegram.opt_out`: Fires when customer triggers `/stop` or blocks the bot.
- `timer.inactivity_expired`: Scheduled check when lead has had no activity for $X$ hours/days.

### 3.2 Condition Evaluators
- **Comparators:** `equals`, `not_equals`, `contains`, `starts_with`, `greater_than`, `less_than`, `in`, `not_in`, `is_empty`, `is_not_empty`.
- **Boolean Groups:** Combinations of `AND` / `OR` groups with arbitrary nesting depth.

### 3.3 Executable Actions
- **Telegram:** Send direct message, send inline keyboard, send audio/document.
- **CRM:** Update lead stage, assign user, add custom field value, schedule follow-up task.
- **Integrations:** Push to Airtable, append row to Google Sheets, fire outgoing HTTPS webhook.
- **Notifications:** Send email via SES/SendGrid, push browser notification to sales agent.
- **Flow Control:** Delay execution (via BullMQ delayed jobs), conditional branch (If/Else).

---

## 4. Fault Tolerance, Retries & Dead Letter Queue (DLQ)

1. **Step-Level Checkpointing:** The execution runner records progress after every individual step in `workflow_executions.step_results`. If an action fails (e.g. external Airtable API is temporarily down), only the failed step is retried—preventing duplicate emails or duplicate Telegram messages.
2. **Exponential Backoff:** Failed steps retry up to 3 times with exponential backoff (2s, 8s, 32s).
3. **Dead Letter Queue (DLQ):** Workflows failing after maximum retries are routed to `workflow.dlq`. An alert is emitted to the tenant admin with an inspectable error stack and a one-click "Retry From Failed Step" button in the web dashboard.
