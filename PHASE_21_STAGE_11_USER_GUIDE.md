# FLOWREACH AI — PHASE 21, STAGE 11 USER GUIDE
## ENTERPRISE WORKFLOW STUDIO — USER MANUAL & VISUAL WORKSTATION HANDBOOK

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 11 of 14 — Enterprise Workflow Studio — Advanced Web Application & Visual Orchestration Interface  
**Date:** 27 November 2026  
**Status:** END-USER READY  

---

## 1. WELCOME TO ENTERPRISE WORKFLOW STUDIO

The **FlowReach Enterprise Workflow Studio** is a unified visual environment for designing, orchestrating, testing, publishing, and monitoring mission-critical enterprise workflows.

Whether you prefer dragging and dropping nodes on a visual canvas, starting from an industry template, or describing your workflow in natural language using the AI Studio, the workstation gives you complete control over your business automation pipelines.

---

## 2. STUDIO NAVIGATION OVERVIEW

The studio is organized into 9 specialized workspaces accessible via the top navigation bar:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [Dashboard] [Visual Designer] [AI Studio] [Live Monitor] [Approvals]                  │
│ [Versions & Diff] [Templates] [Analytics] [Connectors]                                 │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

1. **Dashboard:** High-level operational health, telemetry cards, execution volume trends, and workflow catalog.
2. **Visual Designer:** The flagship drag-and-drop DAG canvas for designing nodes, branches, and connections.
3. **AI Studio:** Natural language prompt synthesis, interactive clarifications, optimization proposals, and simulation.
4. **Live Monitor:** Real-time execution tracking, step runs timeline, pause/resume/retry controls, and console logs.
5. **Approvals:** Human-in-the-loop (HITL) approval inbox, SLA countdown timers, and decision action modals.
6. **Versions & Diff:** Side-by-side version comparison highlighting added, removed, and modified nodes, with 1-click draft branching.
7. **Templates:** Curated enterprise blueprints for Sales, Finance, Marketing, Customer Success, and IT.
8. **Analytics:** Performance intelligence, success rates, mean duration (MTTE), SLA adherence, and CSV export.
9. **Connectors:** External service directory (Stripe, HubSpot, Salesforce, SendGrid, Slack) and connection health tests.

---

## 3. HOW TO BUILD A WORKFLOW VISUALLY

### Step 1: Open the Visual Designer
- In the top bar, click **Visual Designer** (or navigate to `/workflows/designer`).
- Select your target workflow from the workflow selector dropdown.

### Step 2: Add Nodes from the Palette
- On the left sidebar, click any node archetype to add it to your canvas:
  - **Trigger:** Start your workflow with an Inbound Webhook, Schedule (Cron), or Domain Event.
  - **Condition:** Add branching logic using AST rules (e.g., `leadScore >= 80`).
  - **Action:** Connect to CRM, send emails, trigger billing events, or call external REST endpoints.
  - **Approval:** Insert human-in-the-loop review gates with SLA deadlines.
  - **Delay:** Insert wait timers (hours, days, or business calendar schedules).
  - **End:** Conclude your workflow execution.

### Step 3: Connect Nodes
- Hover over the **right circular port** of the source node and click it.
- A connection indicator will guide your cursor.
- Click the **left circular port** of the target node to lock the connection.
- A smooth cubic Bézier curve with an arrowhead will connect the two steps.

### Step 4: Configure Node Properties
- Click on any node on the canvas to open the **Node Properties Drawer** on the right.
- Customize the name, description, timeout ceiling, and retry policies (Exponential Backoff).
- For condition nodes, inspect the output branches (`True` / `False`).
- Click **Apply Changes**.

### Step 5: Validate Your Graph
- Click **Validate Graph** on the top toolbar.
- The validation engine checks for:
  - Missing terminal nodes.
  - Circular edge loops (cycles).
  - Orphan unreachable nodes.
- If issues exist, click any error in the validation tray to immediately highlight the offending node.

### Step 6: Save Draft & Publish
- Click **Save Draft** to store your changes.
- When ready for production, click **Publish Version**. Enter release notes and confirm to promote the draft into an immutable, active production version.

---

## 4. MONITORING LIVE EXECUTIONS

When your workflows execute in production:
1. Navigate to the **Live Monitor** tab.
2. Select any active or completed execution to view its **Step Progression Timeline**.
3. Inspect step durations, retry counts, and exact timestamps.
4. If an execution encounters an error (e.g. rate limit), review the **Runtime Console Logs** and click **AI Diagnostics** or **Retry Run**.

---

## 5. REVERSION & VERSION COMPARISON

1. Open the **Versions & Diff** tab.
2. Select your base version ($v_1$) and target version ($v_2$).
3. The comparison engine automatically highlights:
   - **Green:** Added nodes and connections.
   - **Amber:** Modified configurations and retries.
   - **Rose:** Removed nodes.
4. Click **Branch New Draft** to restore any historical version into an editable draft without overwriting audit history.
