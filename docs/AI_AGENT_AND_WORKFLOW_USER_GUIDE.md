# FlowReach AI – AI Agents & Workflow Automation User Guide
## Autonomous Business Automation, Human Supervision & Visual DAG Workflows

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Module:** Phase 5 – Autonomous AI Agents & Workflow Orchestration  
**Document Reference:** `CC-GUIDE-AI-001`  

---

## 1. Overview & Business Value

The **FlowReach AI Autonomous AI Agent and Workflow Orchestration Engine** provides an intelligent, multi-agent operational platform for scaling business discovery, CRM maintenance, lead scoring, and automated communications.

Key business capabilities include:
- **Autonomous Multi-Agent Orchestration:** 8 specialized AI agents that decompose natural-language business goals into structured, reproducible tasks.
- **Strict Human-in-the-Loop Supervision:** Consequential, external, or high-impact actions (such as sending emails, publishing Telegram communications, or modifying high-value deals) are gated by an Approval Inbox and require human sign-off.
- **Visual Directed Acyclic Graph (DAG) Workflow Builder:** Build and publish automated event-driven sequences without writing a single line of code.
- **12 Ready-to-Use Business Templates:** 1-click deployment for lead discovery, automated ICP qualification, overdue task escalation, and daily sales briefings.
- **Granular AI Cost & Token Governance:** Real-time visibility into prompt/completion token usage and estimated OpenAI API expenditures.

---

## 2. The 8 Specialised AI Agents

FlowReach AI includes 8 dedicated, permission-gated agents accessible from the **AI Command Centre** (`/ai/command`) and **Agents Directory** (`/ai/agents`):

| Agent | Purpose & Operational Scope | Key Tools |
|---|---|---|
| **Business Discovery Agent** | Translates natural language requests into verified searches across international registers and Google Places. Never hallucinates companies. | `SearchBusinesses`, `GetBusinessDetails`, `CreateDiscoveryJob`, `GetDiscoveryResults` |
| **Lead Qualification Agent** | Evaluates prospects against Ideal Customer Profiles (ICP), scores viability (0–100), and computes BANT metrics with supporting reasoning. | `ScoreLead`, `SearchLeads`, `GetLead` |
| **CRM Management Agent** | Maintains CRM hygiene, tracks deal distribution across pipeline stages, and summarizes customer interaction histories. | `GetPipeline`, `SearchLeads`, `GetLead`, `UpdateLead` |
| **Sales Intelligence Agent** | Analyzes company offerings, customer needs, and competitor landscapes to formulate tailored engagement angles. | `GetLead`, `GetBusinessDetails`, `GenerateReport` |
| **Sales Communication Agent** | Prepares personalized sales emails, proposal outlines, and follow-ups. **Always requires human approval before sending.** | `GenerateEmailDraft`, `GenerateProposalDraft` |
| **Follow-up & Task Agent** | Monitors sales follow-up cadences, identifies overdue tasks, and organizes daily rep priorities. | `GetTasks`, `CreateTask`, `GetFollowUps` |
| **Reporting & Analytics Agent** | Generates real-time sales summaries, conversion velocity audits, and AI token expenditure reports from actual database records. | `GenerateReport`, `GetAutomationStatus` |
| **Telegram Conversational Agent** | Coordinates conversational AI on Telegram, delivers 1-tap approval cards, and reports workflow execution status. | `SendTelegramNotification`, `ExecuteWorkflow` |

---

## 3. Human Approval & Supervision System

To protect corporate reputations and avoid unauthorized external communication, FlowReach AI enforces a strict three-tier risk classification:

### Risk Categories:
1. **Category A (Read-Only):** Automatic execution with normal user permissions (e.g., searching businesses, viewing leads, compiling reports).
2. **Category B (Low-Risk Internal):** Automatic execution governed by organization policy (e.g., creating internal follow-up tasks, adding internal notes).
3. **Category C (External / High-Impact):** **Mandatory human review.** Any action that sends an external email, publishes a public message, updates an enterprise deal, or modifies critical data is immediately paused and routed to the **Approval Inbox** (`/approvals`).

### Reviewing & Approving Actions:
1. Navigate to **AI & Automation** -> **Approval Inbox** (`/approvals`).
2. Inspect the proposed action, initiating agent, target record, and proposed payload diff.
3. Click **Approve & Execute** to authorize the operation, or **Reject** to cancel.
4. **Anti-Double Execution Lock:** The system uses atomic database locks to ensure that clicking an approval button multiple times will never duplicate external communications.
5. **Telegram 1-Tap Approvals:** Linked managers receive interactive Telegram cards with `[✅ Approve]` and `[❌ Reject]` buttons for immediate mobile review.

---

## 4. Visual Workflow Builder & Pre-built Templates

### 4.1 Creating Workflows
1. Navigate to **AI & Automation** -> **Workflows & DAG** (`/workflows`).
2. Click **New Workflow** or choose **Templates Library**.
3. Configure the **Trigger Node**:
   - `Lead Created`
   - `Lead Score Threshold` (e.g., >= 80)
   - `Lead Stage Changed` (e.g., moved to 'Proposal')
   - `Task Overdue`
   - `Scheduled Cron` (e.g., daily at 08:00 AM)
4. Add **Action Nodes**:
   - `Auto-Score Lead`
   - `Assign Sales Rep`
   - `Draft Intro Email`
   - `Request Human Approval`
   - `Send Telegram Alert`
   - `Wait Delay`
5. Click **Save & Publish**. The engine creates an immutable version snapshot (e.g. `v1`, `v2`) so active execution runs remain reproducible even if edited later.

### 4.2 Standard Templates Library:
- **New Business Discovery:** Searches target industry and stages candidates into CRM.
- **Automatic Lead Qualification:** Evaluates incoming leads and tags hot opportunities.
- **High-Quality Lead Notification:** Dispatches urgent alerts when lead score >= 85.
- **Automated Sales Rep Lead Routing:** Round-robin territory distribution for new leads.
- **Daily Executive Sales Briefing:** Morning Telegram briefing of pipeline value and tasks.
- **Sales Proposal Preparation:** Drafts proposal outlines when deals advance to Qualified.

---

## 5. AI Cost Governance & Quota Management

FlowReach AI provides complete transparency into third-party AI provider expenditures:
- Track prompt and completion tokens for every agent invocation in **AI Usage & Analytics** (`/ai/analytics`).
- Default model: `gpt-4o-mini` (cost-optimized at ~$0.15 / 1M prompt tokens).
- Per-run token limits (default: 4,000 tokens) prevent runaway recursive loops.
- Configurable execution timeouts (default: 60,000ms) terminate hanging operations safely.
