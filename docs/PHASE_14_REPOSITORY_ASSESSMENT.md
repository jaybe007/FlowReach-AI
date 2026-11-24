# FLOWREACH AI — PHASE 14: REPOSITORY ASSESSMENT & MOBILE ARCHITECTURE PLAN
**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Architecture:** Multi-Tenant Modular Monolith with Asynchronous Workers  
**Target Environments:** Web Dashboard (PWA), Android (APK/AAB), iOS (IPA/TestFlight), Backend API  
**Date:** November 24, 2026  
**Status:** Approved for Implementation  

---

## 1. Executive Summary

FlowReach AI has established an enterprise-grade SaaS foundation across Phases 1 through 13, covering core business discovery, autonomous AI agents, sales engagement, pipeline opportunities, customer success, analytics, billing, multi-tenant security, public APIs, and production DevOps infrastructure.

Phase 14 extends FlowReach AI into a comprehensive **cross-platform mobile and progressive web application ecosystem**. This architecture enables revenue teams, field executives, and operational managers to seamlessly manage leads, review AI agent proposals, approve high-stakes business operations, respond to multichannel communications, and monitor KPI health directly from their smartphones, tablets, and mobile browsers.

The cross-platform strategy incorporates two core pillars:
1. **Progressive Web App (PWA)** integrated into `apps/web`: Providing zero-friction browser-based installation, asset pre-caching, offline fallbacks, and mobile-optimized responsive views.
2. **Dedicated Native Mobile Application** in `apps/mobile`: Engineered with **React Native + Expo + TypeScript**, featuring hardware-backed secure storage, biometric authentication, push notification delivery (via APNs, FCM, and Expo), offline draft management with conflict detection, and native mobile gestures.

---

## 2. Current Monorepo Architecture & Mobile Integration

The repository uses npm workspaces configured in the root `package.json`:
```json
{
  "workspaces": [
    "packages/*",
    "apps/*",
    "tests"
  ]
}
```

### Existing Workspaces:
- `packages/shared`: Shared TypeScript types, enums, constants, and utilities consumed across all apps.
- `apps/api`: NestJS backend providing REST APIs, authentication guards, multi-tenant isolation, and database access via Prisma ORM.
- `apps/web`: React 18/19 SPA powered by Vite, Tailwind CSS, and Lucide icons.
- `apps/worker`: BullMQ asynchronous workers processing high-throughput jobs and scheduled automations.
- `tests`: End-to-end integration test suite.

### Phase 14 Additions:
- `apps/mobile`: Dedicated React Native + Expo workspace sharing `@flowreach/shared` and connecting to `apps/api` endpoints.
- `apps/api/src/modules/mobile/`: Mobile-specific API endpoints optimized for cellular data, low latency, batching, push notifications, and sync.
- `apps/web/public/` & PWA manifests: Web application manifest, background service worker, and offline cache routing.

---

## 3. Mobile API Optimization Strategy

Mobile network environments introduce latency jitter, connection drops, and bandwidth constraints. Standard desktop REST endpoints frequently over-fetch data. Phase 14 introduces dedicated `/api/v1/mobile/*` controllers and services:

1. **Dashboard Aggregation (`/api/v1/mobile/dashboard/summary`)**:
   - Single round-trip aggregation combining unread notification badges, pending agent approvals, pipeline deal highlights, active outreach campaigns, and critical system alerts.
   - Reduces mobile round-trips from 6 calls to 1.
2. **Lightweight Data Transfer Objects (DTOs)**:
   - Strip unnecessary relational metadata from list queries.
   - Paging with cursor-based or limit/offset navigation optimized for infinite scroll and pull-to-refresh.
3. **Bandwidth Conservation & Header Caching**:
   - ETag support and conditional `If-None-Match` queries.
   - Gzip/Brotli payload compression enabled.
4. **Push Token Lifecycle Management (`/api/v1/mobile/devices/*`)**:
   - Multi-device registration per user, tracking device platform (`ios`, `android`, `web`), push provider (`expo`, `apns`, `fcm`), hardware model, OS version, and active session tokens.

---

## 4. Mobile Device Identity & Authentication Flow

Mobile authentication demands both strict enterprise zero-trust controls and seamless user experience (biometrics):

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Mobile Client
    participant App as React Native Mobile App
    participant SecureStore as Hardware SecureStore
    participant API as NestJS API (/mobile/auth)
    participant DB as PostgreSQL (Models 161-163)

    User->>App: Input Credentials + MFA
    App->>API: POST /api/v1/auth/login
    API->>DB: Validate user, tenant, password & MFA
    API-->>App: Return JWT Access + Refresh Tokens
    App->>SecureStore: Store Refresh Token securely
    App->>API: POST /api/v1/mobile/devices/register (Device ID, Platform, OS, Push Token)
    API->>DB: Upsert MobileDevice & MobileDeviceSession
    App->>User: Prompt Biometric Unlock Enrollment (FaceID / Fingerprint)
    Note over App,SecureStore: Subsequent unlocks use Biometrics to decrypt stored session
```

### Security Guardrails:
- **Zero LocalStorage on Mobile**: Mobile tokens must reside in iOS Keychain or Android Keystore via `expo-secure-store`.
- **Remote Device Revocation**: Administrators and users can immediately revoke any mobile session or wipe remote device registration upon device loss or employee exit.
- **Organization Switching**: Multi-tenant users can switch active organizations with immediate token re-scoping without requiring full logout.

---

## 5. Push Notification Infrastructure

Push notifications are critical for prompt lead engagement, time-sensitive deal approvals, and urgent system alerts:

```mermaid
flowchart LR
    A[Business Event: Lead Action / Approval / Alert] --> B[Notification Service]
    B --> C{Delivery Channels}
    C -->|Mobile Push| D[MobilePushService]
    C -->|Web / In-App| E[Web Inbox & WebSocket]
    C -->|Email / Telegram| F[Multichannel Queue]
    
    D --> G{Target Provider}
    G -->|Expo Service| H[Expo Push Gateway]
    G -->|Direct APNs| I[Apple Push Notification Service]
    G -->|Direct FCM| J[Firebase Cloud Messaging]
    
    H & I & J --> K[User Mobile Device]
    K --> L[Delivery & Click Logging -> Model 166]
```

### Models Involved:
- `MobilePushToken`: Token string, device link, validity flag, and token provider.
- `MobileNotificationPreference`: Granular per-category user preferences (Approvals, Leads, Deals, Marketing, Security).
- `MobileNotification`: In-app and push notification record.
- `MobileNotificationDelivery`: Audit trail of dispatch attempts, provider response codes, and errors.

---

## 6. Offline Synchronization & Conflict Resolution

Field agents frequently enter low-connectivity areas (e.g., transit, elevators, enterprise basements). The mobile application must provide reliable offline operation for critical tasks:

1. **Local SQLite / Persistent Cache**:
   - Cache recent leads, active pipeline deals, and notification history for instant offline browsing.
2. **Offline Draft Outbox (`MobileOfflineDraft`)**:
   - When offline, lead updates, stage movements, and deal notes are enqueued locally with a client timestamp and UUID.
3. **Background Sync Engine**:
   - Upon network restoration (detected via NetInfo), drafts are dispatched in chronological sequence to `/api/v1/mobile/sync/drafts`.
4. **Conflict Resolution Strategy**:
   - Server-wins timestamp comparison with automatic notification when a conflict occurs.
   - Non-destructive updates: conflicting drafts are stored as reviewable versions rather than silently dropped.

---

## 7. Progressive Web App (PWA) Architecture

For users accessing FlowReach AI on tablets, laptops, and mobile browsers without native app store installation:
- **`manifest.json`**:
  - `name`: "FlowReach AI — Enterprise Business Automation"
  - `short_name`: "FlowReach"
  - `display`: "standalone"
  - `background_color`: "#030712" (surface-950)
  - `theme_color`: "#4f46e5" (brand-600)
  - Responsive icons: 192x192, 512x512, SVG maskable icons.
- **Service Worker (`public/sw.js`)**:
  - **Static Assets**: Cache-First strategy with stale-while-revalidate for script bundles and styles.
  - **API Calls**: Network-First strategy with timeout fallback.
  - **Offline Fallback Page (`public/offline.html`)**: Beautiful, brand-aligned offline notification with automatic reconnection retry.

---

## 8. Database Schema Extensions (Models 161–170)

The Prisma schema (`apps/api/prisma/schema.prisma`) is extended with 10 dedicated models:

| Model # | Model Name | Description & Key Attributes |
|---|---|---|
| **161** | `MobileDevice` | Device registry: `deviceId`, `platform` (`ios`/`android`/`web`), `model`, `osVersion`, `appVersion`, `isActive`, `lastActiveAt`. |
| **162** | `MobileDeviceSession` | Hardware-bound sessions: `tokenHash`, `ipAddress`, `userAgent`, `expiresAt`, `isRevoked`. |
| **163** | `MobilePushToken` | Push notification endpoints: `token`, `provider` (`expo`/`apns`/`fcm`), `isValid`, `registeredAt`. |
| **164** | `MobileNotificationPreference` | User notification controls per category: `category`, `pushEnabled`, `emailEnabled`, `inAppEnabled`. |
| **165** | `MobileNotification` | In-app/mobile notification log: `category`, `title`, `body`, `data`, `isRead`, `readAt`, `deepLink`. |
| **166** | `MobileNotificationDelivery` | Push delivery telemetry: `status` (`sent`/`delivered`/`failed`), `responseCode`, `error`. |
| **167** | `MobileOfflineDraft` | Staged offline changes: `entityType`, `draftPayload`, `syncStatus`, `clientCreatedAt`. |
| **168** | `MobileSyncJob` | Sync transaction logs: `syncType`, `recordsCount`, `status`, `startedAt`, `completedAt`. |
| **169** | `MobileAppVersion` | App store version enforcement: `platform`, `version`, `buildNumber`, `minSupportedVersion`, `isMandatoryUpdate`. |
| **170** | `MobileDeviceAuditLog` | Security & compliance audit trail: `action`, `ipAddress`, `userAgent`, `metadata`. |

---

## 9. Implementation Roadmap & Verification

1. **Stage 1**: Publish Initial Repository Assessment Report (`docs/PHASE_14_REPOSITORY_ASSESSMENT.md`).
2. **Stage 2**: Implement Prisma Models 161–170 in `apps/api/prisma/schema.prisma` and generate Prisma Client.
3. **Stage 3**: Define shared types and constants in `packages/shared` and compile.
4. **Stage 4**: Author PWA manifest, service worker, offline fallback, and register in `apps/web`.
5. **Stage 5**: Build backend mobile module in `apps/api/src/modules/mobile/` (devices, push, notifications, sync, dashboard).
6. **Stage 6**: Scaffold and build React Native + Expo mobile application in `apps/mobile/` with full functional screens and services.
7. **Stage 7**: Author automated unit tests in `apps/api/src/modules/mobile/` and verify pass rate.
8. **Stage 8**: Generate complete Phase 14 technical documentation suite (17 comprehensive guides).
9. **Stage 9**: Update `README.md` with cross-platform mobile specifications.
10. **Stage 10**: Verify workspace builds, execute tests, and commit to `main`.
