---
doc_id: FR-DOC-HC-0004
title: "Using AI Assistants & Enterprise Workflow Studio"
category: "ai-workflows"
audience: ["ORG_OWNER", "ORG_ADMIN", "MANAGER"]
product_version: "2.22.0"
feature_status: "C"
last_verified: "2026-12-04"
keywords: ["ai", "autonomy", "workflows", "dag", "visual designer", "approvals", "ast rules", "decision tables", "saga"]
related_routes: ["/intelligence", "/workflows", "/workflows/designer", "/approvals", "/analytics/ai-analyst"]
---

# Using AI Assistants & Enterprise Workflow Studio

> **Document Reference:** `FR-DOC-HC-0004` | **Product Version:** `2.22.0` | **Status:** `UI & AST Verified (A) / Runtime Workers & Adapters Partial (C)`

## AI Governance & Human-in-the-Loop Controls
- Open **Enterprise AI (P15)** (`/intelligence`) to inspect recommendations and configure server-enforced **Autonomy Levels 0–4** (default Level 2 requires human approval for all actions).
- Use **AI BI Analyst** (`/analytics/ai-analyst`) for safe zero-SQL KPI queries.

## Designing DAG Workflows & Processing Approvals
1. Open **AI & Automation** -> **Visual Designer** (`/workflows/designer`).
2. Assemble nodes from the 14 archetypes (`Trigger`, `Condition`, `Approval`, `Action`, `Webhook Out`, etc.), click **Validate Graph**, then **Save Draft** and **Publish**.
3. Review paused human approval steps in **Approval Inbox** (`/approvals`).
4. *Current Caveats:* **Visual Designer** and **AI Workflow Studio** (`/workflows/ai-studio`, auth headers fixed in `d3aba1f`) are ready for DAG authoring; use **Custom API HTTP** for real outbound calls (`6/7` internal adapters are simulated), and trigger workflows manually/via webhook until BullMQ cron pollers are wired.

**Full Guides:** [AI Assistant User Guide](../../04-ai-and-automation/AI_ASSISTANT_USER_GUIDE.md) | [Enterprise Workflow Automation Manual](../../04-ai-and-automation/ENTERPRISE_WORKFLOW_AUTOMATION_MANUAL.md)
