# FLOWREACH AI — PHASE 21, STAGE 12
## MOBILE UI/UX SPECIFICATION & VIEWPORT DESIGN ARCHITECTURE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Target Viewports:** iOS (iPhone 13–16 Pro Max, SE 3), Android (Pixel 7–9, Galaxy S23–S25)  
**Framework:** React Native 0.76 + Expo 52 + TypeScript  
**Status:** COMPLETE & PRODUCTION-READY  

---

## 1. EXECUTIVE SUMMARY & DESIGN PHILOSOPHY

Phase 21 Stage 12 establishes the mobile operational interface for FlowReach AI's enterprise workflow automation and orchestration runtime. The primary challenge in adapting complex enterprise DAG (Directed Acyclic Graph) workflow visualization to mobile devices is the geometric constraint of portrait touchscreens (375pt to 430pt width). Unrestricted 2D zoom/pan SVG canvases created for 4K desktop monitors degrade rapidly on mobile viewports, introducing navigational friction, accidental node drag gestures, and unreadable micro-typography.

Stage 12 addresses this through the **Vertical Hierarchical Flow Paradigm**:
1. **Vertical Hierarchical DAG Flow:** Converts complex workflow graphs into clean, vertical sequence streams with explicit branch chips (`True` / `False` / `Approved` / `Rejected`).
2. **Color-Coded Node Archetypes:** 14 distinct visual archetypes with standardized accent borders, translucent badges, and Unicode iconography for instant recognition.
3. **Bottom-Sheet Property Inspection:** Touching any node smoothly transitions an interactive bottom sheet modal displaying comprehensive node configs, timeout guardrails, and HITL gate requirements without losing scroll position in the flow.
4. **Thumb-Zone Operational Actions:** Critical decisions (Approve, Reject, Pause, Resume, Cancel, Retry) are placed within the natural ergonomic thumb reach zone (bottom 40% of screen).
5. **Zero-Trust Telemetry Display:** Real-time cluster health, pending approvals, SLA countdowns, and execution latencies rendered with high-contrast, dark-mode first design tokens (`#030712`, `#0f172a`, `#1e293b`).

---

## 2. SCREEN-BY-SCREEN SPECIFICATION

### 2.1 Workflow Dashboard Screen (`WorkflowDashboardScreen.tsx`)
- **Header:** Title "Workflow Command", subtitle "Phase 21 • Enterprise Orchestration", right button "AI Studio".
- **Urgent Approval Banner:** High-visibility amber/red alert block triggered dynamically when `pendingApprovals > 0`. Shows breach counts and 1-tap navigation to the HITL inbox.
- **Operational Telemetry Grid (2x2):**
  - *Total Workflows:* Published count vs Draft count.
  - *Running Now:* Active worker leases in cyan (`#38bdf8`).
  - *Success Rate:* Percentage with failed runs count in emerald (`#34d399`).
  - *Avg Duration:* Mean cluster execution step latency in purple (`#a78bfa`).
- **Workflow Hub Navigation Matrix:** 6 interactive cards routing to Catalog, Approvals, Execution Monitor, AI Studio, Blueprints, and SLA Analytics.
- **Recent Executions Feed:** Real-time list of latest runs with trigger type, status badge, and duration.

### 2.2 Workflow Catalog Screen (`WorkflowCatalogScreen.tsx`)
- **Search Bar:** Real-time text filtering against workflow names, descriptions, and tags.
- **Department Filter Carousel:** Horizontal chip bar supporting `ALL`, `SALES`, `FINANCE`, `CS`, `IT`, `MARKETING`, `OPERATIONS`.
- **Workflow Cards:**
  - Name, category, active version pill (`v2`).
  - Description summary.
  - Telemetry footer: Total runs, success rate %, last run relative time.
  - Action buttons: "Visual Flow" and "Details".

### 2.3 Workflow Detail Screen (`WorkflowDetailScreen.tsx`)
- **Identity Header:** Workflow title, active version, department badge, status badge (`ACTIVE` / `DRAFT`).
- **Metadata Card:** Description and tag chips (`#leads`, `#vip`, `#crm`).
- **Primary Actions:**
  - "Visual Flow Viewer" (launches hierarchical DAG diagram).
  - "Execution Monitor" (filters executions specifically for this workflow).
- **Cluster Telemetry Box:** Lifetime executions, success rate %, failed runs, average step duration.
- **Version History Preview:** Release notes for the active version with 1-tap link to the full Version Audit screen.

### 2.4 Mobile Visual Flow Viewer (`WorkflowViewerScreen.tsx`)
- **Canvas Container:** Vertical top-to-bottom layout with directional connector lines and arrowhead glyphs.
- **Node Cards:**
  - Left border color matched to node archetype (Blue for Triggers, Amber for Conditions, Orange for Approvals, Indigo for Actions, Purple for AI, Green for Conclude).
  - Icon circle with high-contrast glyph (`⚡`, `🔀`, `✓`, `⚙️`, `🧠`, `🏁`).
  - Node display name, canonical key, and archetype badge.
  - HITL warning pill (`⚠️ HITL Approval Required`) for approval gates.
- **Connecting Edges:** Centered vertical paths with branch labels (`True`, `False`, `Approved`).
- **Node Inspector Modal:** Half-height bottom sheet presenting JSON configuration parameters, timeout seconds, and DAG coordinates.

### 2.5 Enterprise HITL Approval Center (`WorkflowApprovalCenterScreen.tsx`)
- **Priority Filter Bar:** Tabs for `ALL`, `URGENT`, `HIGH`, `MEDIUM`.
- **Request Cards:**
  - Workflow origin tag, approval title, priority pill.
  - Context summary describing business rationale.
  - Metadata block: Requester name, approval chain tier (`Tier 1 of 2`), and real-time SLA countdown.
  - SLA countdown color states: Green (`>60m`), Warning Yellow (`<60m`), Pulsing Red (`BREACHED` / `<=0m`).
- **Action Buttons:**
  - `✓ Approve` (Green, prominent).
  - `✕ Reject` (Red, prominent).
  - `Delegate` (Dark slate, opens delegate modal).
  - `Clarify` (Dark slate, opens questionnaire modal).
- **Decision Modal:** Action modal for rationale input with server confirmation.

### 2.6 Execution Monitor Screen (`WorkflowExecutionMonitorScreen.tsx`)
- **Status Filter Tabs:** `ALL`, `RUNNING`, `WAITING`, `FAILED`, `COMPLETED`.
- **Execution Cards:**
  - Workflow name, run ID, version, status badge.
  - Trigger origin, duration, formatted error message banner if failed.
- **Trace Inspector Modal:**
  - Header with run ID and status.
  - Lifecycle controls: `⏸ Pause`, `▶ Resume`, `⏹ Cancel`, `🔄 Retry From Error`.
  - Step Execution Timeline: Vertical progress line with colored milestone dots (`Green` = completed, `Red` = failed, `Yellow` = waiting).
  - Embedded Log Console: Monospace terminal log output with timestamp, level (`INFO`, `WARN`, `ERROR`), and strictly sanitized credentials.

### 2.7 Domain Blueprints Screen (`WorkflowTemplatesScreen.tsx`)
- **Department Filters:** Horizontal filter chips.
- **Blueprint Cards:**
  - Blueprint icon, title, department tag, step count badge.
  - Business purpose description.
  - Tag chips.
  - `⚡ Use Blueprint` button that instantiates a draft DAG with 1 tap and navigates directly to Workflow Detail.

### 2.8 Workflow Analytics Screen (`WorkflowAnalyticsScreen.tsx`)
- **Timeframe Selector:** `24H`, `7D`, `30D`, `90D`.
- **KPI Summary Cards:** Total Executions, Success Rate %, MTTE Latency, SLA Compliance %.
- **Daily Volume Bar Chart:** Scaled vertical bar chart showing total runs and failure portions with day labels.
- **Cluster Status Breakdown:** Grid displaying Completed, Failed, Waiting, and Running totals.

### 2.9 Version History Screen (`WorkflowVersionsScreen.tsx`)
- **Version List:** Cards for each immutable version snapshot (`v2`, `v1`) with status (`PUBLISHED`, `DRAFT`, `ARCHIVED`).
- **Snapshot Audit Diff Card:** Selected version node count, release notes, snapshot ID, and 1-tap button to view historical flowchart graph.

---

## 3. COLOR TOKENS & TYPOGRAPHY SYSTEM

| Token Name | Hex Code | Purpose / Usage |
|---|---|---|
| Background Canvas | `#030712` | Dark-mode root viewport container |
| Surface Card | `#0f172a` | Elevated card surfaces and panels |
| Elevated Surface | `#1e293b` | Buttons, filter chips, secondary inputs |
| Border Standard | `rgba(255,255,255,0.08)` | Subtle card dividers and borders |
| Primary Brand | `#4f46e5` / `#6366f1` | Brand actions, active tab pills, primary buttons |
| Primary Accent | `#818cf8` / `#a5b4fc` | Informational subtitles, link text, code highlight |
| Success Emerald | `#16a34a` / `#34d399` | Approved state, completed runs, healthy SLAs |
| Warning Amber | `#d97706` / `#fbbf24` | Waiting approval, impending SLA warning (<60m) |
| Danger Red | `#dc2626` / `#ef4444` | Rejections, failed runs, breached SLAs |
| Info Cyan | `#0284c7` / `#38bdf8` | Running executions, active worker leases |

---

## 4. ACCESSIBILITY & TOUCH ERGONOMICS

1. **Minimum Touch Target:** All buttons and interactive cards adhere to iOS/Android Human Interface Guidelines (minimum 44x44pt touch bounding box).
2. **Dynamic Typography Scaling:** Uses React Native standard text scaling with high contrast text colors (`#f8fafc` on `#0f172a` yields 13.8:1 contrast ratio, exceeding WCAG AAA standards).
3. **Ergonomic Reach:** Frequent actions placed in bottom 40% of viewport; modal sheets animate from the bottom edge.
4. **Haptic Feedback:** Native tactile response mapped to approval submissions, pause/resume dispatches, and error states.

---

**Certified by:** Cloud Current International Limited  
**Lead UI/UX Architect:** FlowReach AI Core Team
