# FLOWREACH AI — PHASE 21, STAGE 12
## MOBILE NOTIFICATION ARCHITECTURE & DEEP LINKING SPECIFICATION

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 21 — Enterprise Workflow Automation & Orchestration Engine  
**Stage:** 12 of 14 — Enterprise Mobile Workflow Application & Cross-Platform Orchestration  
**Status:** COMPLETE & PRODUCTION-READY  

---

## 1. PUSH NOTIFICATION SYSTEM ARCHITECTURE

FlowReach AI incorporates a multi-channel notification engine that bridges backend workflow events (HITL approval requests, SLA countdown warnings, workflow execution failures, AI synthesis completions) to enterprise mobile devices in real time.

```
+-------------------------------------------------------------------------------+
|                        FLOWREACH AI NOTIFICATION PIPELINE                     |
+-------------------------------------------------------------------------------+
|                                                                               |
|  [ Backend Workflow Engine (Stages 5, 8, 9, 10) ]                            |
|       │                                                                       |
|       ├── Event: WorkflowApprovalRequested (Model 310)                        |
|       ├── Event: WorkflowSlaBreachWarning (Model 313)                         |
|       ├── Event: WorkflowExecutionFailed (Model 283)                          |
|       └── Event: WorkflowAiSynthesisCompleted (Model 315)                     |
|       │                                                                       |
|       ▼                                                                       |
|  [ NestJS Push Dispatcher Service ]                                           |
|       │                                                                       |
|       ├── Resolves Target User Devices & Push Tokens (Model 201)              |
|       ├── Formats Deep Links: `flowreach://approvals/:id`                     |
|       ├── Sets Urgency Priority (CRITICAL / HIGH / NORMAL)                    |
|       └── Dispatches via Expo Server SDK / APNs / FCM                         |
|       │                                                                       |
|       ▼                                                                       |
|  [ Mobile Client App (React Native + Expo) ]                                  |
|       │                                                                       |
|       ├── Background: OS Native Push Notification Banner & Haptics           |
|       ├── Foreground: In-App Notification Center & Badge Increment            |
|       └── Deep Link Interceptor (`mobilePush.handleDeepLink`)                |
|             │                                                                 |
|             └── Routes Directly to Target Screen (e.g. `WorkflowApprovalCenter`)|
+-------------------------------------------------------------------------------+
```

---

## 2. DEEP LINK SCHEMES & INTENT ROUTING

The FlowReach mobile application registers the custom scheme `flowreach://` on iOS (Info.plist `CFBundleURLSchemes`) and Android (AndroidManifest.xml `intent-filter`).

| Scheme URI | Target Screen | Screen Parameters | Use Case |
|---|---|---|---|
| `flowreach://workflows` | `WorkflowCatalog` | None | Open workflow library catalog |
| `flowreach://workflows/:id` | `WorkflowDetail` | `{ workflowId: string }` | Open specific workflow detail & graph |
| `flowreach://workflows/ai` | `AiWorkflow` | None | Open AI Workflow Studio for DAG synthesis |
| `flowreach://approvals` | `WorkflowApprovalCenter` | None | Open full HITL approval inbox |
| `flowreach://approvals/:id` | `WorkflowApprovalCenter` | `{ approvalId: string }` | Direct focus on specific urgent approval request |
| `flowreach://executions/:id` | `WorkflowExecutionMonitor` | `{ initialExecutionId: string }` | Direct focus on failed or running execution trace |

### Deep Link Parsing Logic (`push.service.ts`)
```typescript
handleDeepLink(url: string, navigateCallback: (route: string, params?: any) => void) {
  if (!url) return;
  const cleanUrl = url.replace('flowreach://', '');
  const parts = cleanUrl.split('/');
  const screen = parts[0];
  const param = parts[1];

  if (screen === 'workflows') {
    if (param === 'ai') {
      navigateCallback('AiWorkflow');
    } else if (param) {
      navigateCallback('WorkflowDetail', { workflowId: param });
    } else {
      navigateCallback('WorkflowCatalog');
    }
  } else if (screen === 'executions' && param) {
    navigateCallback('WorkflowExecutionMonitor', { initialExecutionId: param });
  } else if (screen === 'approvals') {
    navigateCallback('WorkflowApprovalCenter', param ? { approvalId: param } : undefined);
  }
}
```

---

## 3. PUSH PAYLOAD SPECIFICATION

### 3.1 Urgent HITL Approval Notification
```json
{
  "to": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
  "title": "⚠️ Action Required: Enterprise Approval",
  "body": "Approve $1,850 Refund to FinTech Global Ltd (SLA: 45m remaining)",
  "data": {
    "url": "flowreach://approvals/req_appr_001",
    "type": "WORKFLOW_APPROVAL",
    "approvalId": "req_appr_001",
    "priority": "URGENT",
    "slaDeadline": "2026-11-27T09:45:00.000Z"
  },
  "sound": "critical_alert.wav",
  "priority": "high",
  "channelId": "workflow-urgent-approvals"
}
```

### 3.2 SLA Breach Alert Notification
```json
{
  "to": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
  "title": "🚨 SLA BREACH: Customer Refund Clearance",
  "body": "Workflow execution exec_mob_02 has breached its 2-hour SLA window. Escalated to VP Operations.",
  "data": {
    "url": "flowreach://executions/exec_mob_02",
    "type": "WORKFLOW_SLA_BREACH",
    "executionId": "exec_mob_02"
  },
  "priority": "high",
  "channelId": "workflow-sla-breaches"
}
```

### 3.3 Workflow Execution Failure Notification
```json
{
  "to": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
  "title": "❌ Workflow Execution Failed",
  "body": "Run exec_mob_03 failed at step 'dispatch_crm': Downstream CRM Rate Limit Exceeded.",
  "data": {
    "url": "flowreach://executions/exec_mob_03",
    "type": "WORKFLOW_EXECUTION_FAILURE",
    "executionId": "exec_mob_03"
  },
  "priority": "normal",
  "channelId": "workflow-execution-alerts"
}
```

---

## 4. NOTIFICATION CHANNELS & OS PERMISSION HANDLING

### Android Notification Channels
1. `workflow-urgent-approvals`: Importance HIGH, bypass Do Not Disturb for critical executive sign-offs, custom alert sound.
2. `workflow-sla-breaches`: Importance HIGH, vibration enabled, high priority heads-up notification.
3. `workflow-execution-alerts`: Importance DEFAULT, standard notification sound.

### iOS Permissions & Entitlements
1. `UNAuthorizationOptionAlert | UNAuthorizationOptionBadge | UNAuthorizationOptionSound`.
2. Critical Alerts entitlement (`com.apple.developer.usernotifications.critical-alerts`) for tier-1 security and multi-million dollar transaction escalations.

---

**Certified by:** Cloud Current International Limited  
**Mobile Notification Architect:** FlowReach AI Core Team
