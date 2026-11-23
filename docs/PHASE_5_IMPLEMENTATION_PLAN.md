# FLOWREACH AI – PHASE 5: IMPLEMENTATION PLAN
## AUTONOMOUS AI AGENTS, INTELLIGENT BUSINESS AUTOMATION & WORKFLOW ORCHESTRATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 5 – Autonomous AI Agents & Intelligent Workflow Orchestration  
**Status:** Approved for Implementation  
**Document Reference:** `CC-PLAN-P5-002`  
**Date:** November 23, 2026  
**Environment:** Google Antigravity Monorepo  

---

## 1. EXECUTIVE VISION & ARCHITECTURAL MANDATES

Phase 5 introduces the autonomous nervous system of FlowReach AI. Building seamlessly on the foundation established in Phase 1 (Core & Auth), Phase 2 (Business Discovery), Phase 3 (CRM & Lead Scoring), and Phase 4 (Telegram Bot Integration), Phase 5 implements a multi-tenant, secure AI Agent and Workflow Orchestration Engine.

### Core Architectural Principles:
1. **Zero Shadow Architecture:** AI Agents do not create independent, disconnected databases or shadow CRM stores. Agents interact with the platform exclusively through strongly typed, permission-gated tools bound to existing NestJS backend services.
2. **Strict Human-in-the-Loop Supervision:** Consequential, external, or high-impact actions (sending emails, publishing Telegram communications, modifying critical deals, or deleting data) are classified as Category C actions and require explicit human review and approval in the Approval Inbox before execution.
3. **Deterministic & Resilient Execution:** Directed Acyclic Graphs (DAGs) and agent tasks are executed via BullMQ background queues with step-level idempotency, failure recovery, exponential backoff, and dead-letter queue containment.
4. **Tenant Isolation & Model Cost Governance:** Every agent, task, workflow, context memory, and execution log is strictly scoped by `organisationId`. Model usage, prompt and completion tokens, and estimated provider costs are recorded on every invocation to enforce organization-level budget quotas.
5. **No Hallucinated Data:** Agents strictly distinguish verified facts from hypotheses. Sales intelligence, company research, and analytics are computed from actual database records.

---

## 2. SYSTEM ARCHITECTURE & EXECUTION TOPOLOGY

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    INTERFACES & EVENT INGRESS GATES                          │
│  - Web Dashboard: AI Command Centre, Workflow Builder, Approval Inbox        │
│  - Telegram Bot: Conversational AI Commands, 1-Tap Approvals, Alerts         │
│  - Domain Event Emitters: LeadCreated, StageMoved, DiscoveryCompleted        │
│  - Temporal Triggers: BullMQ Cron Scheduler (Daily, Hourly, Inactivity)      │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    AI ORCHESTRATION & AGENT REGISTRY                         │
│  1. Agent Registry: Manages 8 Specialised Agents, Configs, Tools, Permissions│
│  2. AI Orchestrator: Decomposes Goals into DAG Tasks & Action Dependencies   │
│  3. Context & Memory Manager: Scoped by Organisation & User, Ephemeral TTL   │
│  4. Tool Registry: 19 Strongly Typed Tools (Search, Lead, Task, Draft, etc.) │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    POLICY & HUMAN SUPERVISION ENGINE                         │
│  - Category A (Read-Only): Auto-executed if user has permissions             │
│  - Category B (Low-Risk Internal): Auto-executed if Org policy enables       │
│  - Category C (High-Impact / External): Gated by Approval Inbox / Telegram   │
└──────────────┬───────────────────────────────────────────────┬───────────────┘
               │ Approved / Auto-Exec                          │ Pending Review
               ▼                                               ▼
┌──────────────────────────────────────────────┐ ┌─────────────────────────────┐
│           BULLMQ EXECUTION QUEUES            │ │    APPROVAL INBOX SYSTEM    │
│  - 'agent-execution-queue'                   │ │  - Web Approval Modal       │
│  - 'workflow-execution-queue'                │ │  - Telegram 1-Tap Inline    │
│  - 'scheduled-automation-queue'              │ │  - Anti-Double Execution    │
└──────────────────────┬───────────────────────┘ └─────────────┬───────────────┘
                       │                                       │ Approved
                       ▼                                       │
┌──────────────────────────────────────────────────────────────┴───────────────┐
│                    CORE BACKEND SERVICE EXECUTION                            │
│  - DiscoveryService: Search international companies, categories, locations   │
│  - LeadsService: CRUD, stage moves, assignments, duplicate merges            │
│  - PipelinesService: Kanban stages, win probabilities, stage durations       │
│  - TasksService: Scheduled follow-ups, overdue alerts, completion toggles    │
│  - TelegramApiService: Deliver alerts, approval cards, workflow updates      │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    POSTGRESQL AUDIT, RUN LOGS & USAGE                        │
│  - WorkflowRuns & StepLogs: Exact execution durations, inputs, outputs       │
│  - AiUsageRecords: Tokens in/out, model name, estimated provider costs       │
│  - AutomationAuditLogs: Immutable audit trail for compliance & governance    │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. THE 8 SPECIALISED AI AGENTS

| Agent Key | Agent Name | Category | Primary Responsibilities & Safeguards |
|---|---|---|---|
| `business_discovery_agent` | Business Discovery Agent | Discovery | Natural language business search, categories/location extraction, calls `DiscoveryService`, duplicate check, result summaries. Zero fake companies. |
| `lead_qualification_agent` | Lead Qualification Agent | Qualification | Analyzes business records, scores lead relevance against ICP (0–100), provides reasoning, evidence, confidence, and recommended next action. |
| `crm_management_agent` | CRM Management Agent | CRM | Finds leads, summarizes profiles, identifies inactive deals, recommends pipeline moves, prepares follow-up tasks. Sensitive edits require confirmation. |
| `sales_intelligence_agent` | Sales Intelligence Agent | Intelligence | Researches prospective customers from verified data, analyzes company offerings, identifies sales opportunities, recommends engagement strategies. |
| `sales_communication_agent` | Sales Communication Agent | Communication | Drafts professional emails, proposals, follow-ups, and Telegram drafts adapted to recipient context. **Strict human review mandatory** before sending. |
| `followup_task_agent` | Follow-up & Task Agent | Task Automation | Detects missed follow-ups, reviews overdue tasks, creates CRM tasks, schedules reminders, summarizes daily priorities. |
| `reporting_analytics_agent` | Reporting & Analytics Agent | Analytics | Generates daily sales summaries, discovery reports, conversion metrics, AI usage & cost audits. Strictly computes from real DB records. |
| `telegram_conversational_agent` | Telegram Conversational Agent | Messaging | Natural language interface for Telegram bot, agent selection, 1-tap approval cards, workflow status alerts, multi-tenant scoped. |

---

## 4. AGENT TOOL REGISTRY (19 STRONGLY TYPED TOOLS)

1. `SearchBusinesses`: Queries Google Places / Register APIs via `DiscoveryService`.
2. `GetBusinessDetails`: Fetches verified business profile and metadata.
3. `CreateDiscoveryJob`: Enqueues an asynchronous prospect harvesting job.
4. `GetDiscoveryResults`: Retrieves completed discovery candidates.
5. `GetLead`: Fetches 360° lead record with contacts, stage, and tasks.
6. `SearchLeads`: Searches CRM opportunities by query, status, or stage.
7. `ScoreLead`: Computes BANT, ICP, and AI qualification score (0–100).
8. `UpdateLead`: Updates authorized CRM fields (deal value, priority, tags).
9. `GetPipeline`: Retrieves pipeline stages, deal counts, and win probabilities.
10. `CreateTask`: Creates a sales follow-up task with due date and priority.
11. `GetTasks`: Retrieves pending or overdue tasks for rep/organization.
12. `GetFollowUps`: Retrieves upcoming customer meetings and touchpoints.
13. `GenerateEmailDraft`: Generates a personalized email saved to lead draft records.
14. `GenerateProposalDraft`: Prepares proposal outlines based on lead requirements.
15. `GenerateReport`: Compiles executive sales, conversion, or pipeline reports.
16. `SendTelegramNotification`: Sends formatted notifications to linked users.
17. `CreateWorkflow`: Creates or clones a workflow definition.
18. `ExecuteWorkflow`: Triggers execution of an active workflow DAG.
19. `GetAutomationStatus`: Inspects workflow runs, step logs, and queue metrics.

---

## 5. HUMAN APPROVAL & SUPERVISION SYSTEM

### Action Classification:
- **Category A (Read-only):** Auto-executes with normal RBAC permissions (e.g., `SearchBusinesses`, `GetLead`, `GenerateReport`).
- **Category B (Low-risk internal):** Auto-executes only if organization admin policy enables it (e.g., `CreateTask`, `UpdateLead`, internal notes).
- **Category C (External or high-impact):** Requires explicit human review and approval (e.g., sending emails, external Telegram messages, deleting records, changing major stages).

### Approval Capabilities:
- **Approval Inbox:** Dedicated Web UI (`/approvals`) displaying pending actions, initiating agent, target record, proposed content, risk classification, expiration time, and diffs.
- **Actions:** Approve, Reject, Edit proposed draft, Request Revisions.
- **Telegram Inline Notification:** Interactive card sent to linked managers with `[✅ Approve]` and `[❌ Reject]` buttons.
- **Anti-Double Execution:** Atomic state lock preventing duplicate execution on concurrent clicks.

---

## 6. VISUAL WORKFLOW AUTOMATION & DAG ENGINE

### 6.1 Supported Triggers:
1. `manual_execution`: On-demand invocation by user.
2. `lead_created`: Triggered when a new lead enters CRM.
3. `business_discovered`: Triggered when a discovery candidate is saved.
4. `discovery_completed`: Triggered when a batch discovery job finishes.
5. `lead_score_threshold`: Triggered when lead score exceeds threshold (e.g. >= 80).
6. `lead_stage_changed`: Triggered when a deal moves to a new pipeline stage.
7. `task_created`: Triggered when a follow-up task is scheduled.
8. `task_due`: Triggered 1 hour before task deadline.
9. `task_overdue`: Triggered when task passes deadline without completion.
10. `telegram_message_received`: Inbound message from verified client.
11. `scheduled_cron`: Scheduled temporal trigger (e.g., daily at 08:00).
12. `inactivity_detected`: Triggered when lead has no touchpoint for X days.

### 6.2 Condition Evaluator:
Supports nested JSON logic with `AND` / `OR` gates:
- Numerical comparisons: `greater_than`, `less_than`, `equals`.
- String/Categorical: `equals`, `contains`, `in_list`.
- Boolean checks: `has_website`, `has_email`, `is_verified`.

### 6.3 12 Ready-to-Use Workflow Templates:
1. *New Business Discovery* – Automates category discovery and lead saving.
2. *Automatic Lead Qualification* – Evaluates incoming leads against ICP.
3. *High-Quality Lead Notification* – Alerts sales director when lead score >= 85.
4. *New Lead Assignment* – Round-robin or territory assignment to reps.
5. *Lead Follow-up Reminder* – Proactive notification 24h before due date.
6. *Overdue Task Escalation* – Alerts manager when critical tasks are overdue.
7. *Daily Sales Summary* – Morning briefing of pipeline metrics and priorities.
8. *Weekly Lead Generation Report* – End-of-week performance scorecard.
9. *New Discovery Results Summary* – Summarizes prospects found in target cities.
10. *Sales Proposal Preparation* – Drafts proposal when deal reaches Qualified stage.
11. *Inactive Lead Re-Engagement* – Schedules re-touch task after 14 days of silence.
12. *Lead Pipeline Progression Monitor* – Tracks conversion velocity through stages.

---

## 7. DATABASE SCHEMA EXTENSIONS (PRISMA SCHEMA)

Add 16 dedicated models to `apps/api/prisma/schema.prisma`:
1. `AiAgent`: Agent catalog, version, category, model config, enabled status.
2. `AiAgentTool`: Registered tool metadata, permission, risk category.
3. `AiAgentExecution`: Record of agent task invocations, prompt, output, status.
4. `AiAgentTask`: Sub-tasks created during orchestration decomposition.
5. `AiAgentTaskStep`: Granular step logs, tool invocations, duration.
6. `AiConversation`: Multi-turn conversational sessions with agents.
7. `AiConversationMessage`: Messages, roles (user, agent, system, tool), tokens.
8. `AiContextMemory`: Scoped short-term & long-term memory key-values with TTL.
9. `AiModelConfiguration`: Model selections (GPT-4o, GPT-4o-mini), temperature, tokens.
10. `AiUsageRecord`: Token usage (prompt/completion), cost tracking per org/user.
11. `AutomationWorkflow`: Workflow definitions, version, trigger type, JSON DAG.
12. `AutomationWorkflowVersion`: Immutable history of published workflow versions.
13. `AutomationExecution`: Instance of workflow execution run, trigger payload, status.
14. `AutomationExecutionStep`: Individual DAG step run, action type, input/output diff.
15. `AutomationApproval`: Pending, approved, or rejected human approval requests.
16. `AutomationTemplate`: Pre-built workflow templates for 1-click instantiation.

---

## 8. BACKEND MODULE STRUCTURE (`apps/api/src/modules`)

- `agents/`:
  - `agent-registry.service.ts`: Catalog of 8 specialized agents, configs, permissions.
  - `agent-tool-registry.service.ts`: Catalog of 19 tools with schemas & risk checks.
  - `ai-orchestrator.service.ts`: Decomposes user goals, selects agents, plans DAG steps.
  - `agent-execution-engine.service.ts`: Runs agent tasks, invokes tools, handles retries.
  - `ai-memory.service.ts`: Scoped contextual memory with TTL.
  - `specialized/`: Implementations for Discovery, Qualification, CRM, Intelligence, Communication, Follow-up, Reporting, Telegram agents.
- `workflows/`:
  - `workflow.service.ts`: CRUD, visual builder serialization, versioning, template clone.
  - `workflow-engine.service.ts`: DAG runner, topological sort, condition evaluator.
  - `workflow-trigger.service.ts`: Listens to domain events and dispatches workflow runs.
- `approvals/`:
  - `approval.service.ts`: Manages approval requests, anti-double execution lock, status changes.
- `ai-models/`:
  - `ai-model-management.service.ts`: Manages OpenAI model configs, token limits, cost calculations.
- Controllers:
  - `AgentController`, `WorkflowController`, `ApprovalController`, `AiModelController`.

---

## 9. WORKER IMPLEMENTATION (`apps/worker`)

- `processors/agent-execution.processor.ts`: Consumes `agent-execution-queue`.
- `processors/workflow-execution.processor.ts`: Consumes `workflow-execution-queue`.
- `processors/scheduled-automation.processor.ts`: Consumes `scheduled-automation-queue`.

---

## 10. FRONTEND WORKSPACE (`apps/web`)

Create 6 dedicated enterprise modules:
1. `AiCommandCentrePage.tsx` (`/ai/command`): Interactive conversational copilot for natural language business commands, agent selection, and execution preview.
2. `AiAgentsPage.tsx` (`/ai/agents`): Agent directory, configuration sliders, token limits, and performance statistics.
3. `WorkflowListPage.tsx` (`/workflows`): Directory of workflows, templates library, execution counts, and status toggles.
4. `VisualWorkflowBuilderPage.tsx` (`/workflows/builder/:id`): Interactive visual flow editor with drag/drop triggers, condition gates, action nodes, and delays.
5. `ApprovalInboxPage.tsx` (`/approvals`): Pending approvals inbox, diff preview modal, one-click Approve/Reject, and audit history.
6. `AutomationAnalyticsPage.tsx` (`/ai/analytics`): Execution volume, win rates, AI token usage, and cost tracking scorecards.

---

## 11. STEP-BY-STEP IMPLEMENTATION PLAN

1. **Step 1:** Extend `apps/api/prisma/schema.prisma` with Phase 5 models and run `prisma generate`.
2. **Step 2:** Define shared contracts, interfaces, and constants in `packages/shared/src/types/agents.types.ts` and `workflows.types.ts`.
3. **Step 3:** Implement backend AI Agent Registry, Tool Registry, AI Orchestrator, and Memory Management in `apps/api/src/modules/agents`.
4. **Step 4:** Implement the 8 Specialised Agents with verified tool handlers.
5. **Step 5:** Implement Human Approval System in `apps/api/src/modules/approvals`.
6. **Step 6:** Implement Workflow Engine, Condition Evaluator, DAG Runner, and Templates in `apps/api/src/modules/workflows`.
7. **Step 7:** Implement background queue processors in `apps/worker`.
8. **Step 8:** Extend Telegram bot with approval callback actions and workflow alerts.
9. **Step 9:** Implement Frontend UI pages and visual workflow builder in `apps/web`.
10. **Step 10:** Author automated unit, integration, and security tests.
11. **Step 11:** Verify full monorepo build and generate Phase 5 completion deliverables.
12. **Step 12:** Pause and await explicit user approval before proceeding to Phase 6.
