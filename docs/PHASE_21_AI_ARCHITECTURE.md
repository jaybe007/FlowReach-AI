# FLOWREACH AI — PHASE 21 AI ARCHITECTURE
## Generative Workflow Synthesis, Predictive Process Optimization, Intelligent Routing and AI Safety

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. AI ARCHITECTURE OVERVIEW

Phase 21 introduces enterprise **AI Workflow Intelligence** as a first-class citizen of the automation engine. Rather than simply embedding a generic chat widget, AI operates as both an **authoring accelerator** (Natural Language to validated DAG workflow) and an **autonomous process optimizer** (predictive SLA analysis, bottleneck mitigation, intelligent routing).

```mermaid
flowchart TD
    subgraph Human Process Architect
        NLPrompt[Natural Language Prompt<br/>'When enterprise deal closes...']
        ApproveUI[Visual Diff & Safety Review]
    end

    subgraph AI Intelligence Subsystem
        Synthesizer[NL-to-DAG Synthesizer<br/>GPT-4o Structured Output]
        SchemaValidator[Graph Validator & Port Checker]
        Optimizer[Continuous Process Analyzer<br/>Execution Telemetry Ingestion]
        Predictor[Predictive SLA Risk Engine]
    end

    subgraph Workflow Engine Core
        DraftStore[(Unpublished Draft State)]
        LiveRunner[Live DAG Execution Engine]
        TelemetryDB[(Execution Logs & Latency Data)]
    end

    NLPrompt --> Synthesizer
    Synthesizer --> SchemaValidator
    SchemaValidator --> DraftStore
    DraftStore --> ApproveUI
    ApproveUI --> LiveRunner

    LiveRunner --> TelemetryDB
    TelemetryDB --> Optimizer
    TelemetryDB --> Predictor
    Optimizer --> AIInsights[Actionable AI Recommendations]
    Predictor --> EarlyAlerts[Early SLA Escalations]
```

---

## 2. NATURAL LANGUAGE WORKFLOW SYNTHESIS (NL-TO-DAG)

### 2.1 Prompting Protocol & Domain Context Injection
When a user describes a desired business process in plain English, the `WorkflowAiService` constructs a prompt enriched with:
1. Active enterprise tenant metadata (industry, enabled connectors, authorized departments).
2. Available Trigger catalogue (CRM events, webhooks, cron options).
3. Available Action adapter catalogue (Sales, Finance, HR, Marketing Journey, Support).
4. Four-eyes safety guidelines (mandatory approval nodes for financial transactions > $1,000 or PII data export).

### 2.2 Structured JSON Output Schema
OpenAI API JSON mode enforces strict adherence to the DAG compilation schema:
```json
{
  "name": "Enterprise Deal Onboarding & Billing",
  "description": "Automatically generates invoice, requests CFO approval if discount > 15%, provisions access, and starts onboarding journey.",
  "department": "sales",
  "category": "lifecycle",
  "nodes": [
    {
      "nodeKey": "trigger_deal_won",
      "nodeType": "trigger",
      "label": "Deal Closed Won",
      "config": { "eventName": "crm.deal.won", "filterExpression": "deal.amount >= 10000" },
      "position": { "x": 100, "y": 250 }
    },
    {
      "nodeKey": "condition_high_discount",
      "nodeType": "condition",
      "label": "Discount > 15%?",
      "config": { "expression": "trigger.deal.discountPercent > 15" },
      "position": { "x": 350, "y": 250 }
    },
    {
      "nodeKey": "approval_cfo",
      "nodeType": "approval",
      "label": "CFO Discount Signoff",
      "config": { "requiredRole": "cfo", "approvalType": "four_eyes" },
      "position": { "x": 600, "y": 150 }
    },
    {
      "nodeKey": "action_generate_invoice",
      "nodeType": "action",
      "label": "Generate Finance Invoice",
      "config": { "domainAdapter": "finance", "actionName": "create_invoice" },
      "position": { "x": 850, "y": 250 }
    },
    {
      "nodeKey": "action_mktg_journey",
      "nodeType": "action",
      "label": "Enroll in VIP Onboarding Journey",
      "config": { "domainAdapter": "marketing_journey", "actionName": "enroll_recipient" },
      "position": { "x": 1100, "y": 250 }
    }
  ],
  "edges": [
    { "source": "trigger_deal_won", "target": "condition_high_discount" },
    { "source": "condition_high_discount", "target": "approval_cfo", "sourcePort": "true" },
    { "source": "condition_high_discount", "target": "action_generate_invoice", "sourcePort": "false" },
    { "source": "approval_cfo", "target": "action_generate_invoice" },
    { "source": "action_generate_invoice", "target": "action_mktg_journey" }
  ]
}
```

---

## 3. SERVER-SIDE AI SAFETY & GOVERNANCE RULES

To prevent malicious, hallucinated, or unsafe workflow creation:
1. **Unpublished Draft Isolation:** AI-generated workflows are saved strictly in `draft` state with `isPublished = false`. They **cannot be executed** until a human administrator reviews the visual canvas and explicitly clicks **"Publish Version"**.
2. **Mandatory Approval Insertion:** If an AI prompt mentions destructive operations (e.g. `delete_customer`, `wipe_database`, `refund_charge`, `grant_superadmin`), the server-side validator rejects any DAG that lacks a preceding `approval` node assigned to `admin` or `cfo`.
3. **Circular Reference Shield:** The server runs cycle detection (Kahn's algorithm) on all AI outputs; if a loop is detected without an explicit `loop` iterator node, synthesis is automatically rejected and regenerated.

---

## 4. PREDICTIVE PROCESS OPTIMIZATION & BOTTLENECK ANALYSIS

The `WorkflowAiService` runs periodic background analysis over execution telemetry stored in `EnterpriseWorkflowStepExecution`:
- **Bottleneck Detection:** Calculates variance and mean latency per step. Nodes that consume > 60% of total workflow duration or exhibit wide variance ($p99 / p50 > 5$) are flagged as bottlenecks.
- **Redundant Step Identification:** Detects consecutive sequential steps that have no data inter-dependency and recommends converting them into a `parallel_fork` pattern.
- **SLA Breach Prediction:** Machine learning regression models evaluate active running instances; if current step duration indicates that total time will exceed the SLA threshold with > 85% probability, an early SLA warning is dispatched to the process owner.

---

## 5. INTELLIGENT TASK ROUTING & AGENT DELEGATION

The workflow engine seamlessly bridges to the Phase 14 AI Agent infrastructure:
- **`ai_agent` Node Archetype:** A dedicated node allows a workflow to invoke a specialized autonomous agent (e.g. `ResearchAgent`, `DataEnrichmentAgent`, `SupportTriageAgent`).
- **Dynamic Context Passing:** The agent receives structured workflow context variables, operates in an isolated sandbox, and returns a verified JSON payload back to the workflow execution context.

---

## 6. TENANT TOKEN BUDGETING & QUOTA CONTROLS

To protect against uncontrolled LLM billing surges:
- Each organization is governed by `EnterpriseWorkflowQuota` (default: 1,000,000 AI tokens/month).
- All AI operations (synthesis, optimization analysis, agent node calls) decrement the tenant meter.
- When 80% quota is reached, alerts are dispatched; when 100% quota is reached, automated AI nodes safely fall back to pre-configured static fallback heuristics.
