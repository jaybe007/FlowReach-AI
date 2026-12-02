# FLOWREACH AI — PHASE 21 UI/UX SPECIFICATION
## Visual DAG Studio, Node Component Design Systems, Real-Time Execution Observability and Mobile Experience

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 1 — Architecture Discovery, System Analysis & Technical Blueprint  
**Status:** DRAFT FOR APPROVAL  

---

## 1. DESIGN PHILOSOPHY & SYSTEM ARCHITECTURE

The user experience for Phase 21 reflects the international enterprise standards of FlowReach AI: clean, highly performant, accessible, and mathematically precise.

- **Web Application:** Houses the full-featured **Visual DAG Workflow Studio**, execution replay timeline, AI assistant side-drawer, and enterprise analytics dashboard.
- **Mobile Application:** Focuses on operational visibility, urgent human approvals, biometric authorization, and real-time SLA incident alerts.

```mermaid
flowchart LR
    subgraph Web Application [Enterprise Web Studio]
        Canvas[Visual DAG Canvas & Node Palette]
        ConfigDrawer[Node Property & Expression Drawer]
        Monitor[Real-Time Execution Replay & Logs]
        AiSide[AI Workflow Assistant Pane]
    end

    subgraph Mobile Application [Enterprise Mobile App]
        MobileApproval[Biometric Approval Center]
        MobileStatus[Executive Workflow KPI Monitor]
        MobileTimeline[Step Timeline & Error Alert]
    end

    Canvas <--> ConfigDrawer
    Canvas <--> AiSide
    Canvas --> Monitor
    Monitor -.-> MobileStatus
    ConfigDrawer -.-> MobileApproval
```

---

## 2. WEB VISUAL WORKFLOW STUDIO

### 2.1 Infinite DAG Canvas
- **Navigation:** Pan, infinite canvas, mouse-wheel zoom (25% to 200%), fit-to-screen button, and interactive mini-map.
- **Node Drag-and-Drop:** Left-hand palette categorizing the 14 node types by domain (Triggers, Logic, Actions, Approvals, AI). Dragging onto the canvas creates a node with snap-to-grid alignment.
- **Connection Handles (Ports):**
  - Left handle: Incoming execution flow.
  - Right handle: Default outgoing execution flow.
  - Condition nodes expose top/bottom handles for `True` (green) and `False` (red) branches.
- **Interactive Bezier Edges:** Visual connection curves showing animated pulsing dots during live execution simulations.

### 2.2 Visual Node Component System (14 Archetypes)

```
┌──────────────────────────────────────────────┐
│ [Icon] Trigger: Deal Closed Won      (v2) ⚙ │
├──────────────────────────────────────────────┤
│ Event: crm.deal.won                          │
│ Filter: amount >= $10,000                    │
└──────────────────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────┐
│ [Icon] Condition: High Discount (>15%)    ⚙ │
├──────────────────────────────────────────────┤
│ If trigger.deal.discount > 15                │
└──────┬────────────────────────────────┬──────┘
  True │ (Green)                  False │ (Gray)
       ▼                                ▼
┌────────────────────────┐   ┌────────────────────────┐
│ [Icon] Approval: CFO ⚙ │   │ [Icon] Action: Invoice │
├────────────────────────┤   ├────────────────────────┤
│ Role: cfo (Four-Eyes)  │   │ Adapter: Finance       │
└────────────────────────┘   └────────────────────────┘
```

- Each node card renders:
  - Header with archetype icon, user-defined label, and quick menu.
  - Body summary showing primary parameters or expression preview.
  - Status indicator ring:
    - *Gray:* Draft / Not Run
    - *Blue (Pulsing):* Running
    - *Green:* Completed
    - *Amber:* Waiting Approval / Delayed
    - *Red:* Failed / Retrying
    - *Purple:* Compensated

### 2.3 Contextual Node Configuration Drawer
Clicking a node slides open a right-hand property inspector:
- **Title & Description:** Editable labels.
- **Variable Autocomplete:** Typing `{{` triggers an autocomplete dropdown listing available variables from previous steps (`trigger.*`, `steps.<nodeKey>.*`).
- **AST Expression Builder:** Toggle between a visual condition builder (Field $\rightarrow$ Operator $\rightarrow$ Value) and raw expression mode.
- **Error & Compensation Settings:** Configure retry policies (max attempts, backoff) and register compensation actions for Saga rollbacks.

### 2.4 Live Execution Replay & Step Inspector
During a live or historical run:
- Completed nodes glow green; currently active nodes pulse in blue.
- Clicking any node opens the **Step Inspector**, displaying exact JSON input payloads, runtime duration (ms), external provider response codes, and console logs.

---

## 3. MOBILE APPLICATION INTERFACES (REACT NATIVE)

Enterprise executives require mobile interfaces to review and sign off on high-value business processes without being tied to their desktop.

### 3.1 Screen 1: Mobile Approval Center (`WorkflowApprovalDetailScreen.tsx`)
- Displays pending approval cards with clear visual hierarchy:
  - Workflow Name & Category.
  - Reason for Pause (e.g. *"Discount of 18% requires CFO authorization"*).
  - Contextual Deal / Ticket Data (Deal Amount, Account Name, Margin).
  - Four-Eyes Safety Badge confirming creator separation.
- **Actions:**
  - `Reject`: Requires entering a mandatory reason.
  - `Approve`: Prompts for device biometrics (FaceID / Fingerprint) and signs the decision with an immutable cryptographic token.

### 3.2 Screen 2: Workflow KPI Monitor (`WorkflowMonitoringScreen.tsx`)
- Executive scorecard displaying:
  - Active Running Executions.
  - 24-Hour Success Rate (%).
  - Average End-to-End Latency.
  - SLA Compliance Rate.
- Filterable list of workflows with quick pause/resume toggles for authorized admins.

### 3.3 Screen 3: Execution Timeline & Incident Alert (`WorkflowAlertsScreen.tsx`)
- Push-notification landing screen for SLA warnings or dead-letter failures.
- Renders vertical step timeline showing exactly where an execution stalled.
- One-tap **"Retry Step"** or **"Trigger Rollback"** button for authorized operators.

---

## 4. ACCESSIBILITY & ENTERPRISE RESPONSIVENESS

- **Keyboard Navigation:** Full canvas panning via arrow keys; node deletion via `Delete` / `Backspace`; zoom via `Ctrl + / -`.
- **WCAG 2.1 AA Compliance:** Color-blind safe palette options for Pass/Fail condition edges; high-contrast node text.
- **Responsive Layout:** Sidebars and drawers collapse gracefully on smaller laptop displays ($13''$) to preserve canvas working area.
