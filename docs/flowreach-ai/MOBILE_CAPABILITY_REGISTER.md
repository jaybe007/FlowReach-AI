# FlowReach AI — Mobile & PWA Capability Register

> **Document Reference:** `FR-DOC-S1-009` | **Version:** `1.0.0-stage1` | **Status:** `Draft — Stage 1 Foundation Baseline`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Scope:** `apps/mobile` (`@flowreach/mobile` v1.14.0) and `apps/web` PWA (`manifest.json`, `sw.js`, `offline.html`)  
> **Last Updated:** 2026-12-03

---

## Table of Contents

1. [Executive Readiness Verdict](#1-executive-readiness-verdict)
2. [`apps/mobile` Configuration, Tooling & Build Gap Audit](#2-appsmobile-configuration-tooling--build-gap-audit)
3. [Mobile Navigation Architecture (`AppNavigator.tsx`)](#3-mobile-navigation-architecture-appnavigatortsx)
4. [Complete Inventory of All 37 Mobile Screens (`apps/mobile/src/screens/`)](#4-complete-inventory-of-all-37-mobile-screens-appsmobilesrcscreens)
5. [Mobile Services Audit (Storage, Auth/Biometrics, Offline Sync, Push)](#5-mobile-services-audit-storage-authbiometrics-offline-sync-push)
6. [Web Progressive Web App (PWA) Audit (`apps/web/public/`)](#6-web-progressive-web-app-pwa-audit-appswebpublic)

---

## 1. Executive Readiness Verdict

| Surface | Code Status | Real Production / Store Readiness | Classification |
| :--- | :--- | :--- | :---: |
| **`apps/mobile` (React Native / Expo)** | Rich UI prototype covering 37 screen files, custom 6-tab navigator, offline seed fallbacks, and TypeScript passes cleanly (`strict: false` + `react-native.d.ts` ambient stub). | **NOT Store/Production Ready.** Missing native Expo SDK dependencies (`expo-secure-store`, `expo-local-authentication`, `expo-notifications`), missing `@react-navigation/*`, no `eas.json`, placeholder 70-byte assets & `notification.wav` missing, in-memory token/outbox storage, mock login fallback, and backend push dispatcher is a log-only stub. | **C / E** |
| **`apps/web` PWA** | `sw.js` (v1.14.0), `manifest.json`, `offline.html`, and SVG icons (`192`, `512`) exist and register in production builds (`main.tsx`). | Functional offline fallback & installable shell, **with defects:** `manifest.json` shortcuts point to 4 unmapped URLs and `index.html` references missing `/vite.svg`. | **C** |

---

## 2. `apps/mobile` Configuration, Tooling & Build Gap Audit

- **Package Manifest (`apps/mobile/package.json`):** `@flowreach/mobile` v`1.14.0` declares **only** `@flowreach/shared`, `expo` (`~51.0.0`), `react` (`18.2.0`), and `react-native` (`0.74.5`).
  - **Missing Required Native Dependencies:** `@react-navigation/*`, `expo-secure-store`, `expo-local-authentication`, `expo-notifications`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`.
- **TypeScript & Tests:** `tsconfig.json` uses `"strict": false` alongside ambient stub `src/react-native.d.ts` mapping `react-native` and `expo` as `any`; `cd apps/mobile && tsc --noEmit` exits `0` solely against those stubs. **Zero Jest/React Native unit tests exist (`0` `*.spec.*`).**
- **Expo App Config (`apps/mobile/app.json`):**
  - Bundle ID / Android Package: `com.cloudcurrent.flowreach` (`buildNumber: "140"`, `versionCode: 140`, `scheme: "flowreach"`).
  - `extra.eas.projectId`: placeholder string `"flowreach-enterprise-mobile"` (not a real EAS UUID); **no `eas.json` file exists**.
  - `plugins`: declares `expo-notifications` pointing to `./assets/notification.wav`, which **does not exist on disk**.
  - `apps/mobile/assets/`: All 4 PNG assets (`adaptive-icon.png`, `favicon.png`, `icon.png`, `splash.png`) are `70`-byte placeholders.

---

## 3. Mobile Navigation Architecture (`AppNavigator.tsx`)

Uses a custom React state navigator (`currentScreen` string + `history` array) gated by `isAuthenticated`:
- **6 Bottom Tabs:** `Dashboard` ("Overview"), `WorkflowDashboard` ("Workflows"), `ApprovalCenter` ("Approvals" -> renders `WorkflowApprovalCenterScreen`), `Intelligence` ("AI Brain"), `CrmLeads` ("Leads"), `ProfileOrg` ("Settings").
- **35 Stack Route Cases:** Covers dashboard, CRM leads/detail, 11 workflow views, sales pipeline, intelligence, revenue command, integration hub, tenant switcher, support helpdesk, marketing views, campaigns, inbox, CS, analytics, notifications, search, and profile/org.

---

## 4. Complete Inventory of All 37 Mobile Screens (`apps/mobile/src/screens/`)

### Group A — Live API-Calling Screens with Offline Fallback Seed Data (15 Screens)
1. `LoginScreen.tsx` — Calls `useMobileAuth().login()` and `biometricLogin()`.
2. `DashboardScreen.tsx` — Calls `GET /mobile/dashboard/summary` + `syncEngine.syncNow()`; falls back to mock KPIs.
3. `CrmLeadsScreen.tsx` — Calls `GET /crm/leads` + enqueues new leads into `syncEngine`; falls back to 3 mock leads.
4. `MarketingCommandScreen.tsx` (2,569 lines) — Full multi-tab Phase 20 UI backed by `marketing.service.ts` + offline mock seeds.
5. `WorkflowDashboardScreen.tsx`, `WorkflowCatalogScreen.tsx`, `WorkflowDetailScreen.tsx`, `WorkflowViewerScreen.tsx`, `WorkflowExecutionMonitorScreen.tsx`, `WorkflowApprovalCenterScreen.tsx`, `WorkflowTemplatesScreen.tsx`, `WorkflowMarketplaceScreen.tsx`, `WorkflowMarketplaceDetailScreen.tsx`, `WorkflowAnalyticsScreen.tsx`, `WorkflowVersionsScreen.tsx` (11 screens) — Interactive workflow/approval UIs backed by `workflow.service.ts` (`/enterprise-workflows/*`) with offline seed fallback on API error.

### Group B — Thin Route-Tab Wrapper Screens (6 Screens)
`CampaignsScreen.tsx`, `MarketingOverviewScreen.tsx`, `MarketingCampaignsScreen.tsx`, `MarketingApprovalsScreen.tsx`, `MarketingAiContentScreen.tsx`, `MarketingNotificationCenterScreen.tsx` (all delegate directly to `<MarketingCommandScreen initialTab="..." />`).

### Group C — Local / Hardcoded-State Prototype Screens (16 Screens — No Live GET/POST APIs)
- **Outbox-only or hardcoded state:** `LeadDetailScreen.tsx` (uses passed `lead` param or mock + `tel:`/`mailto:` `Linking` + enqueues `deal_note`), `ApprovalCenterScreen.tsx` (orphaned in `AppNavigator`; `ApprovalCenter` tab mounts `WorkflowApprovalCenterScreen` instead).
- **100% Static / Hardcoded Local State:** `SalesPipelineScreen.tsx`, `AiAgentsScreen.tsx`, `AiWorkflowScreen.tsx` (`setTimeout` simulated NL synthesis), `UnifiedInboxScreen.tsx`, `CustomerSuccessScreen.tsx`, `AnalyticsScreen.tsx`, `NotificationsScreen.tsx` (triggers local `handleDeepLink`), `SearchScreen.tsx`, `ProfileOrgScreen.tsx` (uses `switchOrganisation`), `IntelligenceScreen.tsx` (`if/else` local chat), `RevenueCommandScreen.tsx`, `IntegrationHubScreen.tsx`, `TenantSwitcherScreen.tsx` (sets `activeOrgId`), `SupportHelpdeskScreen.tsx`.

---

## 5. Mobile Services Audit (Storage, Auth/Biometrics, Offline Sync, Push)

| Service File | Intended Capability | Verified Implementation Reality |
| :--- | :--- | :--- |
| `src/services/api.service.ts` | Authenticated HTTP transport | Hardcodes `DEFAULT_API_URL = 'http://localhost:3000/api/v1'` (ignores `app.json` `extra.apiUrl`); attaches `X-Client-Platform: mobile`, `Bearer`, `X-Tenant-Id`. |
| `src/services/storage.service.ts` | Hardware Keychain / Keystore (`SecureStore`) | **In-memory JS `Map` only.** `expo-secure-store` calls are commented out; tokens vanish on app termination. |
| `src/context/AuthContext.tsx` | Login & Biometric Unlock | **Critical Caveat:** On network/login error, `login()` **silently falls back** to `'offline_session_token'` + mock admin user. `biometricLogin()` is not connected to `expo-local-authentication` (`isBiometricAvailable` hardcoded `true`). |
| `src/services/sync.service.ts` | Persistent Offline Outbox & Sync | Uses an **in-memory array (`draftsQueue`)** with no SQLite/AsyncStorage persistence; dispatches batch items to `POST /mobile/sync/batch`. |
| `src/services/push.service.ts` | Push Token Registration & Deep Links | `flowreach://` deep-link handler works in JS, **but `registerPushToken()` is never called**, and `expo-notifications` is not installed. Backend `MobilePushService.sendToProvider()` also logs `200_OK` without sending to Expo/APNs/FCM. |

---

## 6. Web Progressive Web App (PWA) Audit (`apps/web/public/`)

- **Assets Present:** `manifest.json`, `sw.js` (cache `v1.14.0`), `offline.html`, `/icons/icon-192.svg`, `/icons/icon-512.svg`.
- **Service Worker Behavior (`sw.js`):** Registered only in production mode (`main.tsx`). Implements network-first HTML navigation with `/offline.html` fallback, network-only `/api*` with JSON `503` offline response, stale-while-revalidate static assets, and Web Push notification click listeners.
- **Verified Manifest / HTML Mismatches:**
  1. `manifest.json` defines 4 shortcuts (`/pipeline`, `/leads`, `/agents`, `/analytics`) that do **not** match `App.tsx` routes (`/crm/pipelines`, `/crm/leads`, `/ai/agents`, `/analytics/executive`) — clicking them falls through to `DashboardPage`.
  2. `apps/web/index.html` references `<link rel="icon" href="/vite.svg" />`, which is absent from `apps/web/public/`.

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
