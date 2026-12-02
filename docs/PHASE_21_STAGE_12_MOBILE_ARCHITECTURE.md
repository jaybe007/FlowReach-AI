# FLOWREACH AI — PHASE 21, STAGE 12 MOBILE ARCHITECTURE
## ENTERPRISE MOBILE WORKFLOW APPLICATION & CROSS-PLATFORM ORCHESTRATION ARCHITECTURAL SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Date:** 27 November 2026  
**Status:** ARCHITECTURALLY CERTIFIED  

---

## 1. ARCHITECTURAL OVERVIEW & DESIGN PRINCIPLES

The **FlowReach Mobile Workflow Application** extends enterprise orchestration to mobile devices (iOS & Android) using React Native + Expo. It is designed to provide mobile executives, operations managers, and on-call engineers with secure, high-density access to workflow dashboards, real-time execution monitoring, Human-in-the-Loop approvals, and natural-language AI synthesis.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        MOBILE WORKFLOW APPLICATION ARCHITECTURE                        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                NAVIGATION BAR                                          │
│   [Back / Menu]        [Tenant Selector: Acme Corp]         [Active Alert Pill]        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                               ACTIVE SCREEN VIEW                                       │
│  ┌──────────────────────────────────────────────────────────────────────────────────┐  │
│  │                                                                                  │  │
│  │                     MOBILE WORKFLOW INTERFACE                                    │  │
│  │  • Workflow Dashboard (Overview Telemetry & Running Execution Counters)          │  │
│  │  • Workflow Catalog & Detail (Search, Department Filters, Draft Creation)       │  │
│  │  • Mobile Flow Viewer (Hierarchical Node Flowchart, Node Bottom Sheet)           │  │
│  │  • Approval Center (HITL Inbox, SLA Countdown, Decision Action Modals)           │  │
│  │  • Execution Monitor (Live Telemetry, Step Runs Progress, Control Actions)       │  │
│  │  • AI Workflow Studio (Prompt Synthesis, Clarifications, Diagnostics)           │  │
│  │  • Templates & Analytics (Curated Blueprints, SLA Compliance Trends)             │  │
│  │                                                                                  │  │
│  └──────────────────────────────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                          PERSISTENT BOTTOM TAB BAR                                     │
│     [⚡ Overview]   [🔄 Workflows]   [✓ Approvals]   [🧠 AI Studio]   [📊 Activity]    │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Core Architecture Principles:
1. **Single Source of Truth (Backend Authority):** Mobile clients never evaluate execution rules, consensus policies, or authoritative SLA deadlines independently. All state transitions, lease acquisitions, and approvals route through the NestJS backend.
2. **Offline-Resilient Viewing:** Workflows, templates, and dashboard metrics are cached locally for offline inspection. When network connectivity drops, the user is notified with an `OfflineBanner`.
3. **Strict Approval Commitment Rule:** Approval and rejection actions cannot be queued for silent, unconfirmed offline execution. An approval is only committed once the backend receives the request, enforces self-approval prohibitions, and returns a verified decision receipt.
4. **Mobile-First Hierarchical Visual Viewer:** Rather than attempting to render a desktop canvas on a phone screen, the mobile viewer renders a clean, vertical hierarchical flowchart with tap-to-inspect bottom sheets.
5. **Zero-Trust Multi-Tenancy:** The mobile client automatically passes `Authorization: Bearer <token>` and `X-Tenant-Id: <organisationId>` with every request, stored securely in hardware-backed storage.

---

## 2. NAVIGATION & SCREEN HIERARCHY

The mobile application utilizes a persistent bottom tab bar coupled with a modular stack navigation model:

```
AppNavigator (Root)
├── LoginScreen (Unauthenticated)
├── TenantSwitcherScreen (Multi-Tenant Org Switcher)
└── Authenticated Shell (Persistent Bottom Tabs)
    ├── Tab 1: Overview (DashboardScreen / WorkflowDashboardScreen)
    ├── Tab 2: Workflows (WorkflowCatalogScreen)
    │   ├── Stack: WorkflowDetailScreen
    │   ├── Stack: WorkflowViewerScreen (Hierarchical Flow Diagram)
    │   ├── Stack: WorkflowTemplatesScreen
    │   └── Stack: WorkflowVersionsScreen
    ├── Tab 3: Approvals (WorkflowApprovalCenterScreen)
    │   └── Stack: ApprovalDetailScreen (Interactive Form & Decision Modal)
    ├── Tab 4: AI Studio (AiWorkflowScreen)
    ├── Tab 5: Activity (WorkflowExecutionMonitorScreen)
    │   └── Stack: ExecutionDetailScreen (Step Timeline & Log Console)
    └── Tab 6: More
        ├── Stack: WorkflowAnalyticsScreen
        ├── Stack: NotificationsScreen
        └── Stack: ProfileOrgScreen
```

---

## 3. SERVICE LAYER ARCHITECTURE

The mobile data layer is structured into modular singleton services:

```
                                [ NestJS Backend APIs ]
                                          │
                                          ▼
                       [ MobileApiClient (api.service.ts) ]
                                          │
                  ┌───────────────────────┼───────────────────────┐
                  ▼                       ▼                       ▼
      [ mobileWorkflowService ] [ mobilePushService ]   [ secureStorage ]
      - getStats()              - registerPushToken()   - getAuthToken()
      - listWorkflows()         - handleDeepLink()      - getActiveOrgId()
      - getWorkflowGraph()      - onNotification()      - cachedOfflineData
      - listExecutions()                                (Keychain/Keystore)
      - listPendingApprovals()
      - submitApprovalDecision()
      - controlExecution()
```

### Service Responsibilities:
- **`mobileWorkflowService` (`workflow.service.ts`):** Encapsulates all Phase 21 REST calls, data normalization, local caching for offline browsing, and error normalization.
- **`mobilePushService` (`push.service.ts`):** Registers device push tokens with the backend and handles incoming deep links (`flowreach://approvals/:id`, `flowreach://workflows/:id`, `flowreach://executions/:id`).
- **`secureStorage` (`storage.service.ts`):** Manages access tokens and cached organization identifiers in hardware-backed secure storage.

---

## 4. MOBILE VISUAL FLOW VIEWER DESIGN

The mobile graph viewer (`WorkflowViewerScreen.tsx`) solves the mobile viewport constraint through a structured, vertical step-by-step flowchart:

```
[ Inbound Lead Webhook (Trigger) ] ── (Cyan badge, Zap icon)
                │
                ▼
[ Verify ICP Fit (Condition) ] ───── (Amber badge, GitBranch icon)
        ├────────────────────────┐
   True │                   False│
        ▼                        ▼
[ Manager Approval ]     [ 7-Day Nurture Delay ]
(Orange badge, Shield)   (Violet badge, Clock)
        │                        │
        ▼                        ▼
[ Conclude Pipeline ] ◄──────────┘
(Slate badge, Terminal)
```

- Each node displays its archetype icon, name, status, and port connectivity.
- Tapping any node opens a **Node Properties Bottom Sheet** showing parameters, retry configurations, timeout limits, and supervisor clearance requirements.

---

## 5. CROSS-PLATFORM COMPATIBILITY & PERFORMANCE

- **Platform Target:** iOS 14+ and Android 10+ (API Level 29+).
- **List Virtualization:** Large execution histories and workflow lists render via `FlatList` with `initialNumToRender={10}` and `maxToRenderPerBatch={10}`, maintaining smooth 60 FPS scrolling on mid-range devices.
- **Memory Footprint:** Optimized to operate within standard mobile memory ceilings (<60 MB total RSS).
