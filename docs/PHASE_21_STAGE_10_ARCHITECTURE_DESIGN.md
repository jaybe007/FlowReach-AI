# FLOWREACH AI — PHASE 21, STAGE 10 ARCHITECTURE DESIGN
## ENTERPRISE AI WORKFLOW INTELLIGENCE, SYNTHESIS & ORCHESTRATION ENGINE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 10 of 14 — AI Workflow Intelligence, Synthesis & Natural-Language Orchestration  
**Document:** System Architecture, Synthesis Pipeline, Provider Abstraction & Component Design  
**Date:** 26 November 2026  
**Status:** ARCHITECTURE APPROVED  

---

## 1. EXECUTIVE SUMMARY & ARCHITECTURAL FOUNDATION

Phase 21, Stage 10 introduces the **Enterprise AI Workflow Intelligence & Orchestration Engine** to FlowReach AI. The engine empowers non-technical business operators and enterprise architects to design, generate, optimize, simulate, explain, and repair complex business workflows using natural-language instructions.

### Core Architectural Principle: Non-Autonomous Controlled Orchestration
The AI functions strictly as an **Intelligent Workflow Architect**, never as an unconstrained execution agent:
1. **Zero Execution of Unvalidated AI Output:** AI-generated workflows are persisted as `DRAFT` versions only. No workflow can be published or executed automatically upon generation.
2. **Deterministic Structural Gating:** All synthesized DAGs must pass rigorous deterministic structural and topological validation (`EnterpriseWorkflowGraphService.validateGraph`) before saving or simulating.
3. **Explicit Human Authorization:** All publications, optimization applications, and execution repair proposals require explicit human review and authorization.
4. **Zero Arbitrary Code Execution:** The AI generates structured JSON AST definitions matching registered node archetypes and verified domain adapters. No raw JavaScript, shell scripts, or SQL are emitted or evaluated.

```mermaid
flowchart TD
    UserPrompt["1. Natural Language Input<br/>('Whenever a quote is submitted...')"] --> Sanitizer["Prompt Sanitizer & Injection Guard"]
    Sanitizer --> Interpreter["2. Natural Language Interpreter<br/>(Extracts Business Intent & Structure)"]
    Interpreter --> Requirements["3. Requirements Analyzer<br/>(Detects Gaps, Ambiguities & Missing Info)"]
    
    Requirements -- "Missing Info / Ambiguity" --> Clarifications["Clarification Dialog<br/>(Interactive Questions & User Answers)"]
    Clarifications --> Interpreter
    
    Requirements -- "Requirements Complete" --> Synthesizer["4. AI Workflow Synthesis Engine<br/>(Generates Structured Node/Edge AST)"]
    Synthesizer --> DeterministicValidator{"5. Deterministic Graph Validator<br/>(EnterpriseWorkflowGraphService)"}
    
    DeterministicValidator -- "Invalid Graph" --> AutoCorrection["Synthesis Self-Correction Loop<br/>(Max 2 iterations)"]
    AutoCorrection --> DeterministicValidator
    
    DeterministicValidator -- "Valid Graph" --> SandboxSim["6. Sandboxed Simulation & Predictive Engine<br/>(Dry-run, Branch Evaluation & Latency)"]
    SandboxSim --> Optimizer["7. AI Optimization Engine<br/>(Bottlenecks, Parallelism & Cost)"]
    
    Optimizer --> DraftStore[("PostgreSQL Draft Store<br/>(Models 276-279, 315-323)")]
    DraftStore --> StudioUI["8. Enterprise Visual Studio Canvas<br/>(User Inspects, Edits & Approves)"]
    StudioUI --> PublicationGate{"Explicit Human Authorization"}
    PublicationGate -- "Authorized" --> ActiveWorkflow["Active Published Workflow (Model 276)"]
```

---

## 2. NATURAL LANGUAGE WORKFLOW INTERPRETER

The Natural Language Workflow Interpreter (`EnterpriseWorkflowAiInterpreterService`) parses unstructured English business instructions into an intermediate representation (`IWorkflowIntermediateRepresentation`):

### 2.1 Extraction Schema:
```typescript
export interface IWorkflowIntermediateRepresentation {
  businessObjective: string;
  trigger: {
    type: string;             // e.g. 'crm.lead_created', 'webhook', 'schedule'
    sourceDomain: string;     // 'crm', 'sales', 'marketing', 'support', 'custom_api'
    eventFilter?: Record<string, any>;
    description: string;
  };
  actions: Array<{
    actionKey: string;
    domainAdapter: string;    // 'crm', 'marketing', 'sales', 'finance', 'support', 'operations'
    actionName: string;
    description: string;
    requiredInputs: Record<string, any>;
    dependsOn?: string[];
  }>;
  conditions: Array<{
    conditionKey: string;
    expression: string;
    trueBranchNext: string;
    falseBranchNext?: string;
  }>;
  delays: Array<{
    delayKey: string;
    durationMinutes: number;
    businessCalendar?: string;
  }>;
  approvals: Array<{
    approvalKey: string;
    title: string;
    requiredRole?: string;
    consensusPolicy?: string; // 'ALL_APPROVE', 'ANY_APPROVE', 'MAJORITY_APPROVE'
    timeoutHours?: number;
  }>;
  escalations: Array<{
    escalationKey: string;
    triggerCondition: string;
    action: string;
    targetRole?: string;
  }>;
  integrations: string[];
  completionCondition: string;
  failureCondition: string;
  confidenceScore: number;
}
```

---

## 3. WORKFLOW REQUIREMENTS ANALYZER & CLARIFICATIONS

The Requirements Analyzer (`EnterpriseWorkflowAiRequirementsService`) examines the intermediate representation against organizational context and domain schemas:

### 3.1 Gap & Risk Detection Matrix:
- **Missing Trigger:** No clear initiating event defined.
- **Undefined Business Logic:** Conditional branches missing alternative outcomes.
- **Unconfigured Credentials:** Step references external service lacking an active `EnterpriseIntegrationAccount`.
- **Missing Role/Assignee:** Approval step lacks target role, department, or user assignment.
- **SLA Ambiguity:** Escalation step specified without timeout threshold or business calendar.
- **Potentially Destructive Operations:** Bulk data deletions, high-volume email dispatches, or financial refund actions flagged for mandatory approval.

### 3.2 Clarification Lifecycle:
When gaps are detected, the system generates targeted multiple-choice or open-ended clarification questions (`EnterpriseWorkflowAiClarification`). The user answers via Web or Mobile UI, and the requirements are deterministically refined prior to DAG synthesis.

---

## 4. AI WORKFLOW SYNTHESIS ENGINE

The Synthesis Engine (`EnterpriseWorkflowAiSynthesisService`) transforms approved requirements into complete Phase 21 workflow graphs:

### 4.1 Node Mapping & Contract Enforcement:
Every node is synthesized strictly according to canonical node types registered in `EnterpriseWorkflowNodeRegistryService`:
- `TRIGGER`: Maps event sources, schedules, or webhooks.
- `ACTION`: Maps to verified domain adapters (`crm`, `sales`, `marketing`, `support`, `operations`, `finance`, `hr`, `custom_api`).
- `CONDITION` & `SWITCH`: Configures AST expressions and branch targets.
- `FORK` & `JOIN`: Groups parallel actions with matching join barriers.
- `DELAY`: Configures timer duration and calendar rules.
- `APPROVAL`: Configures human-in-the-loop gating with Model 307 consensus policies.
- `END`: Terminates execution branches with terminal status codes.

### 4.2 Auto-Generated Attributes:
- **`inputSchema` / `outputSchema`:** Typed JSON schemas for inter-step data pipelines.
- **`retryPolicy`:** Exponential backoff with jitter (`maxAttempts: 3, backoff: 'exponential'`).
- **`timeoutSeconds`:** Bounded execution timeouts (default: 300s).
- **`compensationHandler`:** Automatic rollback handler reference for transactional operations.
- **Visual Coordinates:** Deterministic layout calculation assigning $(X, Y)$ grid positions for clean visual canvas rendering.

---

## 5. DETERMINISTIC GRAPH VALIDATOR INTEGRATION

The AI engine must never validate its own output. All synthesized DAGs are passed directly to `EnterpriseWorkflowGraphService.validateGraph()`.

### Validation Gates:
1. **Topology:** Trigger count $= 1$, End count $\ge 1$, no dangling edges, no orphan nodes.
2. **Cycle Safety:** Acyclic Directed Graph verification (no unsupported circular loops).
3. **Fork/Join Balancing:** All branches originating from a `FORK` converge into a corresponding `JOIN`.
4. **Port Integrity:** Source and target port matching (`default`, `true_branch`, `false_branch`, `switch_case_*`).
5. **Governance:** Node count $\le 200$, edge count $\le 400$, mandatory approval nodes present for sensitive operations.

If validation fails, the error diagnostics are fed into a single self-correction synthesis loop. If validation fails a second time, the session pauses and requests user intervention.

---

## 6. AI WORKFLOW OPTIMIZATION ENGINE

The Optimization Engine (`EnterpriseWorkflowAiOptimizationService`) analyzes valid workflow DAGs and generates non-destructive recommendations (`EnterpriseWorkflowAiOptimization`):

### Optimization Dimensions:
- **Parallelization:** Identifies independent sequential actions that can execute concurrently inside a `FORK` / `JOIN` block.
- **API Efficiency:** Consolidates multiple single-record API calls into batch operations.
- **Timeout Tuning:** Tightens excessive timeouts on low-latency adapters to prevent worker starvation.
- **SLA Breach Mitigation:** Detects human approval steps lacking supervisory escalation ladders.
- **Redundancy Elimination:** Identifies duplicate data enrichment or redundant status checks.

*Constraint:* The optimizer is strictly prohibited from removing approval nodes, compliance checkpoints, security audits, or compensation actions.

---

## 7. SANDBOXED SIMULATION & PREDICTIVE ANALYSIS

The Simulation Engine (`EnterpriseWorkflowAiSimulationService`) extends Phase 21 rule and execution simulation:

### 7.1 Dry-Run Capabilities:
- **Mocked Integrations:** External API adapters return synthetic payloads without triggering live side effects.
- **Branch Evaluation:** Evaluates expressions across simulated input vectors (`success`, `edge_case`, `failure`).
- **Approval & Delay Simulation:** Advances virtual time instantaneously to simulate SLA expiry and escalation paths.
- **Compensation Path Tracing:** Simulates step failures and verifies that compensation handlers execute in reverse topological order.

### 7.2 Predictive Latency & SLA Analytics:
Where historical execution data exists in `EnterpriseWorkflowExecution` (Model 283) and `EnterpriseWorkflowStepExecution` (Model 284), the engine computes:
- Estimated P50, P90, P99 workflow duration:
  $$\text{Duration}_{\text{Est}} = \sum_{n \in \text{CriticalPath}} \text{MeanLatency}(n) + \text{SLA}(\text{Approvals})$$
- Bottleneck probability score per node.
- SLA breach risk probability.

---

## 8. AI WORKFLOW EXPLANATION & REPAIR ENGINES

### 8.1 Context-Aware Explanation Engine (`EnterpriseWorkflowAiExplanationService`):
Enables conversational querying of workflow definitions and execution runs:
- Explains end-to-end execution flow in plain language.
- Clarifies rejection consequences and fallback branches.
- Diagnoses delays and points to stalled approval reviewers or SLA warnings.
- **Zero Credential Exposure:** Redacts Authorization headers, API keys, webhook secrets, and customer PII before sending context to LLMs.

### 8.2 Intelligent Repair Assistant (`EnterpriseWorkflowAiRepairService`):
When an execution fails:
- Analyzes failed step logs, error codes, and step inputs.
- Classifies root causes: `CREDENTIAL_EXPIRED`, `RATE_LIMIT_EXCEEDED`, `SCHEMA_MISMATCH`, `TARGET_SYSTEM_UNAVAILABLE`, `TIMEOUT`, `VALIDATION_FAILED`.
- Generates structured repair proposals (`EnterpriseWorkflowAiRepairProposal`) containing node configuration diffs or alternative paths.
- Requires explicit user authorization before applying any patch to draft workflows.

---

## 9. AI PROVIDER ABSTRACTION ARCHITECTURE

The Provider Abstraction Layer (`EnterpriseWorkflowAiProviderService`) provides provider-agnostic LLM access with enterprise reliability controls:

```mermaid
flowchart LR
    Caller["Stage 10 Services<br/>(Interpreter, Synthesizer, Optimizer, Explainer)"] --> ProviderService["EnterpriseWorkflowAiProviderService"]
    
    subgraph ProviderService["Unified AI Provider Abstraction"]
        Router["Provider Router & Circuit Breaker"]
        TokenMeter["Token Meter & Cost Estimator"]
        RateLimiter["Tenant Rate Limiter & Concurrency Cap"]
        Fallback["Deterministic Rule-Based Fallback Engine"]
    end
    
    ProviderService --> P1["OpenAI Adapter (GPT-4o / GPT-4o-mini)"]
    ProviderService --> P2["Google Gemini Adapter (Gemini 1.5 Pro/Flash)"]
    ProviderService --> P3["Anthropic Adapter (Claude 3.5 Sonnet)"]
    ProviderService --> P4["Sandboxed Mock Adapter (Automated Tests)"]
```

### Key Provider Features:
1. **Configurable Providers:** Supports `openai`, `gemini`, `anthropic`, and `mock` via environment and tenant configurations.
2. **Structured Output Enforcement:** Forces strict JSON schema validation on model responses.
3. **Resilience & Fallback:** Circuit breakers with timeouts and automatic fallback to rule-based synthesis if provider APIs are unreachable.
4. **Token & Cost Accounting:** Every generation call persists prompt tokens, completion tokens, latency, and estimated USD cost to `EnterpriseWorkflowAiUsageRecord` (Model 323).

---

## 10. DATABASE SCHEMA (MODELS 315–323)

The database schema extends existing workflow tables with 9 dedicated Stage 10 models:

- **Model 315: `EnterpriseWorkflowAiSession`** — Orchestrates multi-turn AI synthesis sessions.
- **Model 316: `EnterpriseWorkflowAiRequirement`** — Stores structured business requirements.
- **Model 317: `EnterpriseWorkflowAiClarification`** — Clarification questions and user answers.
- **Model 318: `EnterpriseWorkflowAiSynthesis`** — Synthesized DAG proposals.
- **Model 319: `EnterpriseWorkflowAiOptimization`** — Graph optimization recommendations.
- **Model 320: `EnterpriseWorkflowAiSimulationReport`** — Dry-run simulation traces and predictive metrics.
- **Model 321: `EnterpriseWorkflowAiExplanation`** — Question-and-answer explanation records.
- **Model 322: `EnterpriseWorkflowAiRepairProposal`** — Execution failure diagnostics and authorized repair patches.
- **Model 323: `EnterpriseWorkflowAiUsageRecord`** — Token usage, latency, and cost ledger.

---

## 11. REST API SPECIFICATION

Endpoints hosted under `/api/v1/enterprise-workflows/ai`:

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/sessions` | Initialize an AI workflow generation session |
| `GET` | `/sessions/:id` | Get AI session status and artifacts |
| `POST` | `/sessions/:id/interpret` | Parse natural language prompt into requirements |
| `GET` | `/sessions/:id/clarifications` | Retrieve pending clarification questions |
| `POST` | `/sessions/:id/clarifications/:questionId/answer` | Submit clarification answer |
| `POST` | `/sessions/:id/synthesize` | Synthesize structured workflow DAG |
| `POST` | `/sessions/:id/validate` | Deterministically validate synthesized DAG |
| `POST` | `/sessions/:id/apply-draft` | Apply validated synthesis to workflow draft |
| `POST` | `/workflows/:workflowId/optimize` | Generate workflow optimization recommendations |
| `GET` | `/workflows/:workflowId/optimizations` | List optimization recommendations |
| `POST` | `/workflows/:workflowId/optimizations/:id/apply` | Apply approved optimization recommendation |
| `POST` | `/workflows/:workflowId/simulate` | Run sandboxed dry-run simulation |
| `POST` | `/workflows/:workflowId/explain` | Explain workflow graph or ask contextual question |
| `POST` | `/executions/:executionId/diagnose` | Diagnose failed execution and generate repair proposal |
| `POST` | `/repair-proposals/:id/apply` | Apply authorized repair patch |
| `GET` | `/usage` | Retrieve AI token consumption and cost metrics |

---

## 12. SUMMARY OF DESIGN COMPLIANCE

The architectural design strictly fulfills all Stage 10 objectives:
- Separates AI synthesis from workflow execution.
- Enforces deterministic structural validation via existing graph services.
- Maintains complete tenant isolation and RBAC.
- Reuses existing Phase 21 node archetypes, adapters, and simulation engines.
- Provides comprehensive auditability and token accounting.
