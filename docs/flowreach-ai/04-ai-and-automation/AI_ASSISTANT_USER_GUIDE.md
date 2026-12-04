# FlowReach AI — AI Assistant User Guide

> **Document Reference:** `FR-DOC-AIW-001` | **Version:** `1.0.0-stage5` | **Status:** `Draft — Stage 5 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Business Users, Sales & Support Teams, Operations Managers, AI Governance Administrators  
> **Canonical Source:** `docs/flowreach-ai/04-ai-and-automation/AI_ASSISTANT_USER_GUIDE.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [How AI Works in FlowReach AI (Honest Provider & Fallback Model)](#2-how-ai-works-in-flowreach-ai-honest-provider--fallback-model)
3. [AI Safety, Autonomy Levels 0–4 & Prompt Injection Protection](#3-ai-safety-autonomy-levels-04--prompt-injection-protection)
4. [Enterprise AI Command Centre (`/intelligence`)](#4-enterprise-ai-command-centre-intelligence)
5. [Discovery, CRM, Sales & Outreach AI Assistants](#5-discovery-crm-sales--outreach-ai-assistants)
6. [Telegram AI Assistant & Support AI Helpdesk (Modes A, B & C)](#6-telegram-ai-assistant--support-ai-helpdesk-modes-a-b--c)
7. [Safe Zero-SQL AI BI Analyst (`/analytics/ai-analyst`)](#7-safe-zero-sql-ai-bi-analyst-analyticsai-analyst)
8. [Legacy Specialised Agents & AI Command Centre (`/ai/command`, `/ai/agents`)](#8-legacy-specialised-agents--ai-command-centre-aicommand-aiagents)
9. [Effective Prompting Guide & Practical Business Examples](#9-effective-prompting-guide--practical-business-examples)
10. [AI Troubleshooting & Known Capability Boundaries](#10-ai-troubleshooting--known-capability-boundaries)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-AIW-001` |
| Publication Track | `04-ai-and-automation/` (Stage 5 Deliverable 1 of 2) |
| Companion Manual | [Enterprise Workflow Automation Manual](./ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md) (`FR-DOC-AIW-002`) |
| Verification Baseline | [`VERIFIED_FEATURE_REGISTER.md`](../VERIFIED_FEATURE_REGISTER.md), [`INTEGRATION_INVENTORY.md`](../INTEGRATION_INVENTORY.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage5` | 2026-12-04 | AI Architecture & Docs Audit | Initial Stage 5 AI Assistant User Guide distinguishing live LLM-backed services from deterministic rule engines and seeded telemetry. |

---

## 2. How AI Works in FlowReach AI (Honest Provider & Fallback Model)

FlowReach AI communicates with external Large Language Models (LLMs) directly via native Node `fetch()` calls (no heavyweight third-party LLM SDK required) and is engineered with **graceful deterministic fallbacks** so workspaces remain usable even when external LLM API keys are omitted or temporarily unreachable.

### Transparent AI Implementation Matrix

| AI Capability / Service | Web Route | Live External LLM Support | Behaviour When API Key Is Omitted |
| :--- | :--- | :--- | :--- |
| **Discovery Search Interpreter** (`SearchInterpreterService`) | `/discovery` | OpenAI (`OPENAI_API_KEY`, default `gpt-4o-mini`, JSON mode) | Deterministic keyword/country/industry rule parser |
| **CRM Lead Summary & Message Drafting** (`AiAssistantService`) | `/crm/leads/:id` | OpenAI (`summarizeLead`, `draftSalesMessage`) | Structured deterministic templates (`recommendNextActions` is always deterministic) |
| **CRM ICP / BANT Lead Qualification** (`ScoringService`) | `/crm/leads` | OpenAI (`qualifyLead`) | Weighted rule-based `calculateLeadScore` |
| **Reply Intent Classification & Sales Outreach** (`CommunicationReplyService`, `SalesOutreachAgentService`) | `/inbox`, `/campaigns` | OpenAI (11 reply intents + outreach copy) | Keyword intent heuristics & rule-based outreach synthesis |
| **Deal Strategy & 14-Section Proposals** (`DealStrategyAgentService`, `SalesProposalService`) | `/sales/opportunities/:id`, `/sales/proposals` | Optional OpenAI augmentation (3 of 14 proposal sections) | Deterministic strategy scoring & 14 standard proposal sections |
| **Enterprise Workflow AI Synthesis & Explanations** (`EnterpriseWorkflowAiProviderService`) | `/workflows/ai-studio` | OpenAI, Google Gemini (`GEMINI_API_KEY`), Anthropic Claude (`ANTHROPIC_API_KEY`) | Deterministic rule interpreter & mock synthesis |
| **Telegram AI Assistant** (`TelegramAiAssistantService`) | Telegram Bot | Single-turn OpenAI prompt *(sends no function `tools` definitions)* | Deterministic path executes live CRM analytics, tasks, and leads queries |
| **AI BI Analyst, Support Helpdesk AI, Marketing Content/Strategy AI, CS Agents, Sales Assistant, Legacy Orchestrator** | `/analytics/ai-analyst`, `/support`, `/marketing`, `/ai/command` | **None currently** *(deterministic rule/template engines; do not invoke external LLM HTTP endpoints yet)* | Runs 100% deterministically against live Prisma workspace data (or static templates) |

---

## 3. AI Safety, Autonomy Levels 0–4 & Prompt Injection Protection

FlowReach AI enforces server-side guardrails so AI never executes sensitive business or financial actions unchecked:

```mermaid
flowchart LR
  Prompt["User / Event Prompt"] --> San["Prompt Injection & PII Filter<br/>(Strip jailbreaks, SQL patterns, redacts secrets)"]
  San --> Engine["LLM or Deterministic Engine"]
  Engine --> Gate{"Autonomy Level Gate<br/>(AutonomousExecutionService)"}
  Gate -->|"Levels 0–2 OR Critical Action<br/>OR Over Daily Spend Cap"| Hold["Held for Human Approval<br/>(/intelligence & /approvals)"]
  Gate -->|"Level 3 (Allowlisted) or Level 4<br/>(Within Daily Cap, Non-Critical)"| Exec["Recorded in AI Action Ledger"]
```

### Server-Enforced Autonomy Levels (`AutonomousExecutionService`)
- **Level 0 — Observation Only:** Generates insights; every proposed action is held for human approval (`held_for_approval`).
- **Level 1 — Recommendation Mode:** Surfaces evidence-backed recommendations; all actions require explicit approval.
- **Level 2 — Assisted Approval (Default Seeded Policy):** All actions are held in the approval queue pending human sign-off.
- **Level 3 — Conditional Bounded Autonomy:** Only actions explicitly listed in `allowedAutonomousActions` and within `spendingLimitPerDayUsd` may proceed without holding.
- **Level 4 — High Autonomy (Hard-Capped):** Still strictly blocks every action in `CRITICAL_ACTIONS_REQUIRING_HUMAN_APPROVAL` and enforces daily USD spend limits (`currentDaySpentUsd + cost <= spendingLimitPerDayUsd`).

### Prompt Injection & Data-Leak Defenses
- **`AiGovernanceService` (`/security` -> `AI Governance`):** Scans prompts for jailbreak, DAN-mode, and system-prompt extraction signatures, logging `AI_PROMPT_INJECTION_DETECTED` security events and raising `HIGH` severity alerts.
- **`AiBiAnalystService` (`/analytics/ai-analyst`):** Blocks SQL keywords (`DROP TABLE`, `UNION SELECT`, `SELECT ... FROM`, `--`, `/*`) and `<script>` tags — queries execute strictly through parameterised Prisma services with zero raw SQL generation.
- **`EnterpriseWorkflowAiProviderService` (`/workflows/ai-studio`):** Strips 11 known injection markers (`[INST]`, `<|im_start|>`, *"ignore previous instructions"*), caps prompts at 2,000 characters, and redacts Bearer tokens, API keys, emails, and phone numbers before sending context to external LLMs.

---

## 4. Enterprise AI Command Centre (`/intelligence`)

### Procedure 4.1 — Review AI Recommendations & Configure Autonomy Policy
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`.
2. **Required Permissions:** Authenticated workspace membership (`IntelligenceController`).
3. **Prerequisites:** Active organisation workspace.
4. **Exact Navigation:** Sidebar -> **AI & Automation** -> **Enterprise AI (P15)** (`/intelligence`).
5. **Step-by-Step Instructions:**
   1. On **Executive Overview**, inspect active operational anomalies, forecast scenarios, and **Priority Recommendations** (click **Approve** or **Reject** to log a decision and record reinforcement feedback in `AiFeedbackRecord`).
   2. Switch across the 7 tabs: **Executive Overview**, **Predictive Analytics**, **Sales Forecasting**, **Decision Support & Actions**, **Agent Autonomy & Safety**, **Model Registry & Tuning**, and **Governed AI Assistant**.
   3. Open **Agent Autonomy & Safety** to inspect or adjust your organisation's Autonomy Level (0–4), allowed autonomous actions, and daily USD spend cap.
   4. Click **Sync Intelligence** to refresh insights from the workspace.
6. **Expected Result:** Decisions and autonomy policy changes persist in PostgreSQL (`AiRecommendation`, `AiAutonomyPolicy`, `AiFeedbackRecord`).
7. **Possible Errors & Honest Data Note:**
   - When an organisation has no live historical recommendations yet, `BusinessDecisionService` seeds 3 sample baseline records (e.g., *Apex Logistics*, *TechCorp*) for evaluation, and `ModelGovernanceService.getCostBreakdown()` / `AgentOptimizationService` display static baseline summaries until real usage aggregation is wired.
   - Minor horizontal overflow may occur at 1440px viewport width; scroll horizontally if the rightmost tab or action button clips.
8. **Resolution Procedures:** Treat freshly seeded recommendation cards as illustrative evaluation items until real CRM opportunities and customer accounts accumulate, and keep Autonomy Policy at Level 2 during initial rollout.

![FlowReach AI Enterprise AI Command Centre](../08-screenshots-and-media/web-ai-command-centre.png)
*Figure 1 — Authentic live capture of Enterprise AI Command Centre (`/intelligence`) showing `Human-in-Loop Enforced` status, the 7 intelligence tabs, anomaly alert banner, scenario cards, and Priority Recommendations.*

---

## 5. Discovery, CRM, Sales & Outreach AI Assistants

### Procedure 5.1 — Use AI Parse in Discovery Studio & AI Drafting in CRM
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `MANAGER`, `SALES_REP`.
2. **Required Permissions:** `discovery:search`, `leads:read`, `leads:write`.
3. **Prerequisites:** Active workspace; optional `OPENAI_API_KEY` for live GPT-4o-mini parsing/drafting (deterministic fallback runs automatically if unset).
4. **Exact Navigation:**
   - Discovery: Sidebar -> **Lead Discovery** -> **Discovery Studio** (`/discovery`)
   - Lead Drafting: Sidebar -> **Sales & CRM** -> **Lead Management** (`/crm/leads`) -> click a lead (`/crm/leads/:id`)
   - Proposal Enhancement: Sidebar -> **Sales & Deal Operations** -> **Proposals Studio** (`/sales/proposals`).
5. **Step-by-Step Instructions:**
   1. In **Discovery Studio**, type a plain-English target description (e.g., *"Find construction firms in Dubai with websites"*) and click **AI Parse** to inspect structured filters before clicking **Discover**.
   2. Inside any **Lead 360 Detail** screen (`/crm/leads/:id`), trigger **Summarize Lead** or **Draft Sales Message** to generate tailored outreach copy you can review and edit before sending.
   3. In **Proposals Studio**, enable AI enhancement when generating a 14-section proposal to refine executive summary and value narrative sections.
6. **Expected Result:** Parsed filters, lead summaries, outreach drafts, and proposal sections populate cleanly for human review before any external message is sent.
7. **Possible Errors:** Generic/templated wording if `OPENAI_API_KEY` is missing or starts with `mock-`.
8. **Resolution Procedures:** Ask your platform operator to add a valid `OPENAI_API_KEY` in `.env` and restart `apps/api`.

---

## 6. Telegram AI Assistant & Support AI Helpdesk (Modes A, B & C)

### Support AI Helpdesk Modes (`SupportAiConfig` at `/support`)
- **Mode A (Assistance Only — Safest Default):** AI classifies incoming tickets by category/sentiment and drafts suggested replies; `requiresHumanReview` is forced `true`, so agents must click Send manually.
- **Mode B & Mode C (Governed Auto-Reply):** Allows automated ticket replies (`REPLIED_AI`) **only when all 4 safety gates pass**:
  1. `emergencyShutoff` is `false`,
  2. No restricted keywords or forbidden actions appear in the ticket,
  3. Confidence score meets or exceeds `config.confidenceThreshold`, and
  4. The ticket category is explicitly listed in `allowedCategories`.
- **Emergency Shutoff:** Clicking the emergency kill switch immediately halts all AI auto-replies across the tenant helpdesk.
- *(Implementation Note: `AiSupportHelpdeskService` currently uses deterministic keyword classification and structured response templates rather than live OpenAI calls.)*

### Telegram AI Assistant (`/settings/telegram`)
- Linked team members can message their organisation's Telegram bot to inspect lead pipelines, overdue tasks, and CRM metrics.
- *(Implementation Note: When `OPENAI_API_KEY` is unset, `TelegramAiAssistantService` executes deterministic CRM queries directly against `crmAnalyticsService`, `tasksService`, and `leadsService`; when an OpenAI key is set, the current OpenAI call runs a single plain prompt without OpenAI tool-calling definitions.)*

---

## 7. Safe Zero-SQL AI BI Analyst (`/analytics/ai-analyst`)

### Procedure 7.1 — Ask Business Intelligence Questions Safely
1. **Who Can Perform:** `ORG_OWNER`, `ORG_ADMIN`, `FINANCE_ADMIN`, `MANAGER`.
2. **Required Permissions:** Active tenant membership (`AnalyticsController`).
3. **Prerequisites:** Workspace CRM, sales, or campaign activity data.
4. **Exact Navigation:** Sidebar -> **Enterprise BI & Analytics** -> **AI BI Analyst** (`/analytics/ai-analyst`).
5. **Step-by-Step Instructions:**
   1. Type a natural-language business question (e.g., *"What is our current sales pipeline value and win rate?"* or *"Summarise lead conversion performance this month"*).
   2. Submit the question and inspect the structured metric summary and logged audit record (`AnalyticsAiQuestionLog`).
6. **Expected Result:** Grounded numerical answer computed directly by Prisma analytics services without ever constructing or executing raw SQL.
7. **Possible Errors:** Prompt rejected if it contains SQL keywords (`SELECT ... FROM`, `DROP TABLE`, `--`) or `<script>` tags.
8. **Resolution Procedures:** Rephrase questions in plain business English without SQL syntax.

---

## 8. Legacy Specialised Agents & AI Command Centre (`/ai/command`, `/ai/agents`)

- **Navigation:** Sidebar -> **AI & Automation** -> **AI Command Centre** (`/ai/command`), **Specialised Agents** (`/ai/agents`), **AI Usage & Analytics** (`/ai/analytics`).
- **Role in Current Release:** Provides the Phase 5 `AgentRegistryService` catalog and `AiOrchestratorService` goal execution ledger with Category C human approval gating (`ApprovalsModule`). `AiOrchestratorService` uses regex goal routing and static template steps rather than live LLM calls; for multi-step enterprise automation, use **Workflow Studio (P21)** (`/workflows`).

---

## 9. Effective Prompting Guide & Practical Business Examples

| Use Case | Strong Prompt Example | Why It Works Better |
| :--- | :--- | :--- |
| **B2B Discovery (`/discovery`)** | *"Find logistics and cold-chain warehousing companies in Lagos, Nigeria with active websites"* | Names industry, city/country, and website filter so `SearchInterpreterService` maps clean structured criteria. |
| **Workflow Synthesis (`/workflows/ai-studio`)** | *"When a new enterprise lead scores above 80, notify the sales manager, require approval within 24 hours, and send a webhook to our CRM"* | Explicitly states trigger, numeric condition, approval SLA, and final action step. |
| **BI Analyst (`/analytics/ai-analyst`)** | *"Compare qualified leads and closed-won deal value over the last 30 days"* | Focuses on supported CRM/Sales KPI terms without raw SQL keywords. |

---

## 10. AI Troubleshooting & Known Capability Boundaries

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| AI copy / search parsing looks generic | `OPENAI_API_KEY` not configured (running in deterministic fallback mode) | Configure `OPENAI_API_KEY` (and optional `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` for Workflow AI) in `.env`. |
| Enterprise AI `/intelligence` shows *Apex Logistics* sample records | Default seeded evaluation data populated when DB has 0 recommendations | Approve/reject or populate real CRM opportunities and re-sync. |
| Marketing AI Content Studio (`/marketing`) returns structured templates despite showing `gpt-4o` | `AiContentStudioService` currently synthesises static templates (`LIM-AI-01`) | Review and customise generated copy manually before publishing campaigns. |
| Prompt blocked with security warning | Prompt matched injection or SQL signature filters | Remove instruction-override phrasing or SQL syntax and resubmit. |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
