# FLOWREACH AI — PHASE 21, STAGE 10 PREFLIGHT AUDIT
## AI WORKFLOW INTELLIGENCE, SYNTHESIS & NATURAL-LANGUAGE ORCHESTRATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 10 of 14 — AI Workflow Intelligence, Synthesis & Natural-Language Orchestration  
**Document:** Preflight Repository Audit, Schema Verification & Integration Gap Analysis  
**Date:** 26 November 2026  
**Status:** AUDIT COMPLETE & PRODUCTION READY  

---

## 1. MANDATORY REPOSITORY AUDIT SUMMARY

Before modifying any source files or introducing database schema extensions for Phase 21, Stage 10, a comprehensive audit of the complete repository was conducted across backend, frontend, mobile, shared libraries, and test suites.

### Audit Findings:
1. **Existing Workflow DAG Architecture (Stages 1–3):**
   - Core workflow models (`EnterpriseWorkflow`, `EnterpriseWorkflowVersion`, `EnterpriseWorkflowVersionNode`, `EnterpriseWorkflowVersionEdge` — Models 276–279) are active and fully operational.
   - `EnterpriseWorkflowGraphService` provides deterministic topological sorting, graph cycle detection, fork/join balancing, and comprehensive structural validation via `validateGraph()`.
   - Node registry (`EnterpriseWorkflowNodeRegistryService`) supports canonical node types: `TRIGGER`, `ACTION`, `CONDITION`, `SWITCH`, `FORK`, `JOIN`, `DELAY`, `APPROVAL`, `LOOP`, `TRANSFORM`, `AI`, `WEBHOOK`, `SUB_WORKFLOW`, and `END`.
   - Workflows maintain strict versioning with SHA-256 graph definition hashes (`calculateDefinitionHash`) and immutable published snapshots.

2. **Trigger & Action Execution Architecture (Stages 4–6):**
   - Trigger engine supports webhooks, cron schedules, internal domain events, and database mutations with rate limiting and debounce.
   - Action adapters cover CRM, Sales, Marketing, Support, Operations, Finance, HR, and Custom REST integrations.
   - Parameter interpolation (`EnterpriseWorkflowInterpolationService`) securely resolves dynamic context paths with SSRF sanitization and zero credential exposure.

3. **Rules & BRMS Decision Architecture (Stage 7):**
   - AST-based condition evaluation, decision tables (Models 298–299), rule sets (Model 296), and expression simulation (`EnterpriseWorkflowRuleSimulationService`) provide deterministic business logic gating.

4. **Distributed Worker & Saga Coordination (Stage 8):**
   - Multi-worker orchestration with distributed locking (`EnterpriseWorkflowLockManagerService`), monotonic fencing tokens, transactional outbox (Model 303), dead-letter queues (Model 304), and compensating transactions (`EnterpriseWorkflowCompensationService`).

5. **Human Approvals, Interactive Forms & SLA Runtime (Stage 9):**
   - Models 306–314 operational: consensus policies (`ALL_APPROVE`, `MAJORITY_APPROVE`, `MINIMUM_APPROVAL_COUNT`, `FIRST_RESPONSE`), interactive JSON Schema forms (Models 309–310), business calendars (`24x7` and `STANDARD_BUSINESS_HOURS`), IANA time zone normalisation (Model 311), multi-tier escalations (Model 312), single-use SHA-256 hashed approval tokens (Model 313), and immutable compliance journals (Model 314).
   - `EnterpriseWorkflowStepRuntimeService` handles human-in-the-loop gating by releasing worker locks on `WAITING` status and re-enqueuing at elevated priority (7) upon decision resolution.

6. **Current Prisma Model Numbering & Schema State:**
   - The Prisma schema currently concludes at **Model 314** (`EnterpriseWorkflowApprovalAudit`).
   - The next available model numbering begins strictly at **Model 315**.
   - Model 292 (`EnterpriseWorkflowAiInsight`) exists as a high-level operational record. Stage 10 introduces dedicated, granular persistence structures for sessions, requirements, clarifications, synthesis, optimizations, simulation reports, explanations, repair proposals, and token usage records starting from **Model 315 through Model 323**.

---

## 2. REUSABLE INFRASTRUCTURE & EXTENSION POINTS

| Component | Location | Role in Stage 10 |
|---|---|---|
| `EnterpriseWorkflowGraphService` | `apps/api/src/modules/enterprise-workflows/services/` | Validates synthesized DAGs (`validateGraph`), checks connectivity, detects cycles, and generates canvas snapshots. |
| `EnterpriseWorkflowNodeRegistryService` | `apps/api/src/modules/enterprise-workflows/services/` | Provides canonical node types, archetype definitions, and port schemas to constrain AI synthesis. |
| `EnterpriseWorkflowVersionService` | `apps/api/src/modules/enterprise-workflows/services/` | Creates draft versions, computes definition hashes, and prepares workflows for review and publication. |
| `EnterpriseWorkflowRuleSimulationService` | `apps/api/src/modules/enterprise-workflows/services/` | Extended to simulate conditional branches, decision tables, and rule expressions within AI dry-run simulations. |
| `EnterpriseWorkflowStepRuntimeService` | `apps/api/src/modules/enterprise-workflows/services/` | Node execution contracts, input/output mappings, and retry/timeout semantics. |
| `EnterpriseWorkflowCompensationService` | `apps/api/src/modules/enterprise-workflows/services/` | Verifies compensation handler references in synthesized and repaired workflows. |
| `EnterpriseWorkflowApprovalService` | `apps/api/src/modules/enterprise-workflows/services/` | Generates approval nodes and policies required for HITL steps in synthesized workflows. |
| `EnterpriseWorkflowOutboxService` | `apps/api/src/modules/enterprise-workflows/services/` | Dispatches asynchronous AI generation events, audit logs, and notification dispatches. |
| `SearchInterpreterService` & `AiContentStudioService` | `apps/api/src/modules/ai-interpreter/`, `apps/api/src/modules/marketing/` | Establishes tested patterns: prompt sanitization, token limiting, structured JSON extraction, and rule-based fallback. |

---

## 3. INTEGRATION REQUIREMENTS & GAP ANALYSIS

### Identified Gaps to be Implemented in Stage 10:

1. **Natural Language Workflow Interpreter (`EnterpriseWorkflowAiInterpreterService`):**
   - *Gap:* No existing service parses free-form English business instructions into structured workflow requirements.
   - *Requirement:* Implement NLP extraction identifying business objective, trigger, required data, sequential/parallel actions, conditions, delays, approvals, escalations, integrations, and termination conditions.

2. **Requirements & Clarification Analyzer (`EnterpriseWorkflowAiRequirementsService`):**
   - *Gap:* Current workflow definition APIs require pre-structured graph nodes from the visual canvas.
   - *Requirement:* Implement requirements completeness checking, identifying missing triggers, ambiguous criteria, undefined roles, unconfigured credentials, and generate structured clarification questions before DAG generation.

3. **AI Workflow Synthesis Engine (`EnterpriseWorkflowAiSynthesisService`):**
   - *Gap:* Automatic transformation of business requirements into valid Phase 21 DAGs does not exist.
   - *Requirement:* Transform approved requirements into structured nodes and edges compatible with `EnterpriseWorkflowNodeRegistryService`, generating input/output schemas, retry policies, timeout configurations, and compensation references.

4. **Deterministic Graph Validator Integration:**
   - *Gap:* AI responses cannot be trusted to produce valid graphs without deterministic verification.
   - *Requirement:* Mandate that synthesized DAGs undergo structural verification via `EnterpriseWorkflowGraphService.validateGraph()` before persistence or approval.

5. **AI Workflow Optimization Engine (`EnterpriseWorkflowAiOptimizationService`):**
   - *Gap:* Workflows cannot currently be inspected automatically for efficiency, parallelisation, or bottleneck risks.
   - *Requirement:* Implement rule-based and AI optimization analysis producing actionable recommendations (concurrency, step consolidation, timeout tuning) without altering published workflows.

6. **Workflow Simulation & Predictive Analysis (`EnterpriseWorkflowAiSimulationService`):**
   - *Gap:* Simulation is currently restricted to expression/rule simulation; no full DAG dry-run or predictive latency analysis exists.
   - *Requirement:* Build sandboxed DAG simulation evaluating branching paths, approval waiting states, delay durations, and estimating execution latency and failure probabilities.

7. **AI Workflow Explanation Engine (`EnterpriseWorkflowAiExplanationService`):**
   - *Gap:* Users cannot query workflows in natural language regarding graph behavior, delays, or failure implications.
   - *Requirement:* Context-aware explanation service that inspects actual workflow graph nodes, execution histories, and SLA instances with strict credential and PII redaction.

8. **AI Workflow Repair Assistant (`EnterpriseWorkflowAiRepairService`):**
   - *Gap:* Failed executions require manual log inspection without guided root-cause diagnosis.
   - *Requirement:* Diagnostic assistant analyzing failed steps, error codes, and execution contexts to propose actionable repair patches requiring explicit human authorization.

9. **AI Provider Abstraction (`EnterpriseWorkflowAiProviderService`):**
   - *Gap:* AI calls across other modules use direct OpenAI calls without a unified multi-provider abstraction.
   - *Requirement:* Build a provider-agnostic abstraction supporting OpenAI, Google Gemini, Anthropic, and local mock engines with token tracking, rate limiting, and automated fallback.

---

## 4. DATABASE CHANGES & MODEL NUMBERING

The database schema will be extended with Models 315–323 via additive, non-destructive migrations:

| Model # | Model Name | Table Name | Purpose |
|---|---|---|---|
| **Model 315** | `EnterpriseWorkflowAiSession` | `enterprise_workflow_ai_sessions` | Tracks multi-turn AI generation and orchestration sessions. |
| **Model 316** | `EnterpriseWorkflowAiRequirement` | `enterprise_workflow_ai_requirements` | Stores extracted structured requirements from user instructions. |
| **Model 317** | `EnterpriseWorkflowAiClarification` | `enterprise_workflow_ai_clarifications` | Interactive clarification questions and user responses. |
| **Model 318** | `EnterpriseWorkflowAiSynthesis` | `enterprise_workflow_ai_syntheses` | Proposed workflow DAG nodes, edges, and metadata. |
| **Model 319** | `EnterpriseWorkflowAiOptimization` | `enterprise_workflow_ai_optimizations` | Graph optimization recommendations with confidence scores. |
| **Model 320** | `EnterpriseWorkflowAiSimulationReport` | `enterprise_workflow_ai_simulation_reports` | Sandboxed execution simulation traces and predictive metrics. |
| **Model 321** | `EnterpriseWorkflowAiExplanation` | `enterprise_workflow_ai_explanations` | User queries and sanitized AI-generated workflow explanations. |
| **Model 322** | `EnterpriseWorkflowAiRepairProposal` | `enterprise_workflow_ai_repair_proposals` | Post-mortem failure diagnostics and authorized repair patches. |
| **Model 323** | `EnterpriseWorkflowAiUsageRecord` | `enterprise_workflow_ai_usage_records` | Token consumption, latency, and cost accounting per tenant. |

---

## 5. SECURITY CONSIDERATIONS

1. **Zero Untrusted Execution:**
   - Under no circumstances will AI-generated code, arbitrary scripts, or raw SQL be executed.
   - All AI synthesis outputs are strictly mapped to registered, sandboxed node archetypes and verified domain adapters.
2. **Prompt Injection & Adversarial Sanitization:**
   - All natural-language instructions, clarification responses, and diagnostic inputs are sanitized to strip prompt-injection patterns (`ignore previous instructions`, `system:`, `assistant:`, `developer:`).
   - Strict input length caps prevent token-exhaustion denial of service.
3. **Mandatory Human-in-the-Loop Publication:**
   - AI-generated workflows are persisted as `DRAFT` versions only.
   - Publication to active production requires deterministic validation and explicit human authorization.
4. **Credential & PII Redaction:**
   - Explanations, diagnostic logs, and simulation traces must sanitize all API tokens, client secrets, passwords, and sensitive personally identifiable information.
5. **Strict Multi-Tenant Scoping:**
   - Every AI session, requirement, synthesis, optimization, and usage record is partitioned by `organisationId` with database foreign keys and `@CurrentTenant()` JWT validation.

---

## 6. TESTING REQUIREMENTS & ZERO-REGRESSION MANDATE

1. **Dedicated Stage 10 Test Suites:**
   - Natural language interpretation and requirement analysis.
   - Clarification questioning and requirement refinement.
   - DAG synthesis and deterministic graph validation.
   - Optimization recommendations and diff comparisons.
   - Sandboxed simulation and predictive latency estimation.
   - Workflow explanations and failure repair proposals.
   - AI provider abstraction, token metering, and fallback.
   - Security verification (prompt injection resistance, credential masking, tenant isolation).
2. **Monorepo Regression Verification:**
   - Verify all 29 Stage 9 approval tests continue to pass.
   - Verify all 27 Stage 8 distributed worker tests continue to pass.
   - Verify all 46 Stage 7 rules tests continue to pass.
   - Verify all 115 Stage 1–6 workflow tests continue to pass.
   - Verify all 52 Phase 20 marketing tests continue to pass.
   - Total regression test suite count: $\ge 298$ tests with a 100% pass rate.
3. **Clean Monorepo Production Builds:**
   - Clean compilation of `@flowreach/shared`, `apps/api`, `apps/web`, and `apps/mobile`.

---

## 7. PREFLIGHT CERTIFICATION

The repository structure, database schema, workflow DAG runtime, and security constraints have been audited. All prerequisite foundations are stable, healthy, and ready for Stage 10 implementation.

**Authorisation:** Cloud Current International Limited  
**Lead Architect:** Principal Enterprise Software Architect  
**Preflight Status:** **APPROVED TO PROCEED TO ARCHITECTURE DESIGN & IMPLEMENTATION**
