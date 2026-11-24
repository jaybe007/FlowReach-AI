# FLOWREACH AI — PHASE 14: ENTERPRISE MOBILE ARCHITECTURE
**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Architecture Classification:** Cross-Platform Decoupled Native & PWA  
**Date:** November 24, 2026  

---

## 1. System Overview

FlowReach AI's mobile architecture is designed to deliver a high-performance, resilient, and enterprise-secure client experience across native iOS, native Android, and mobile web environments.

```mermaid
flowchart TD
    subgraph Clients["Cross-Platform Client Tier"]
        iOS[Native iOS App<br/>React Native + Expo<br/>App Store / TestFlight]
        Android[Native Android App<br/>React Native + Expo<br/>Google Play AAB]
        PWA[Progressive Web App<br/>React + Vite + SW<br/>Desktop / Mobile Web]
    end

    subgraph Security["Client Security Boundary"]
        KS[iOS Keychain / Android Keystore<br/>expo-secure-store]
        Bio[Biometric Engine<br/>Face ID / Fingerprint]
        Cache[Offline Outbox Cache<br/>Local Draft Queue]
    end

    subgraph Gateway["Edge & API Gateway"]
        ALB[AWS Application Load Balancer]
        WAF[AWS WAF & DDoS Shield]
        API[NestJS API Cluster<br/>/api/v1/mobile/*]
    end

    subgraph Backend["Core Services & Persistence"]
        DevSvc[MobileDeviceService]
        PushSvc[MobilePushService]
        SyncSvc[MobileSyncService]
        DashSvc[MobileDashboardService]
        PG[(PostgreSQL Database<br/>Models 161-170)]
        Redis[(Redis Cache & Queues)]
    end

    subgraph PushGateways["External Push Providers"]
        ExpoGW[Expo Push Gateway]
        APNs[Apple Push Notification Service]
        FCM[Firebase Cloud Messaging]
    end

    iOS & Android --> Security
    Security --> Gateway
    PWA --> Gateway
    Gateway --> Backend
    PushSvc --> PushGateways
    PushGateways --> iOS & Android
```

---

## 2. Client Tier Architecture

### A. Dedicated React Native + Expo Native App (`apps/mobile`)
- **Runtime**: Expo SDK 51 + React Native 0.74 on Node 20+.
- **Language**: TypeScript with strict typing shared from `@flowreach/shared`.
- **Navigation**: Dual-stack architecture featuring an `AuthStack` (Login, MFA, Biometrics) and a persistent `MainAppStack` with 5 primary bottom tabs and contextual modal routes.
- **Hardware Integrations**:
  - `expo-secure-store`: Encrypted token and key management.
  - `expo-notifications`: Push token registration and background dispatch receivers.
  - Biometric authentication (`USE_BIOMETRIC`, `NSFaceIDUsageDescription`).
  - Native phone and email linking (`Linking.openURL`).

### B. Progressive Web App (`apps/web`)
- **Technology**: React 18/19 SPA bundled with Vite and styled with Tailwind CSS.
- **Web App Manifest**: Standalone display configuration with responsive icons, theme colors, and direct deep-link shortcuts.
- **Service Worker (`sw.js`)**:
  - Pre-caches core offline application shell (`/`, `/offline.html`, icons).
  - Implements Stale-While-Revalidate for static script and style assets.
  - Bypasses API requests (`/api/*`) with network-first timeout fallback.
  - Handles Web Push API events and notification click navigation.

---

## 3. Data Flow & Synchronization

```mermaid
sequenceDiagram
    autonumber
    actor User as Field Executive
    participant App as Mobile App (apps/mobile)
    participant Outbox as Local Draft Queue
    participant Net as Network Monitor
    participant API as MobileSyncService (/mobile/sync/batch)
    participant DB as PostgreSQL (Models 167-168)

    User->>App: Update Lead Status & Add Note (Offline)
    App->>Outbox: Enqueue MobileOfflineDraft (Client Draft UUID, clientCreatedAt)
    App-->>User: Optimistic UI Update (Draft queued indicator)
    
    Note over Net: Cellular network restored
    Net->>App: Trigger Online Event
    App->>Outbox: Drain pending drafts
    App->>API: POST /mobile/sync/batch (deviceId, drafts[])
    API->>DB: Start MobileSyncJob (draft_upload)
    
    alt Server Record Unmodified
        API->>DB: Apply Lead Update & Mark Draft SYNCED
        API-->>App: Batch Response: { syncedCount: 1, conflictCount: 0 }
        App->>Outbox: Remove draft from queue
    else Server Record Modified Concurrently
        API->>DB: Mark Draft CONFLICT (Store server conflict reason)
        API-->>App: Batch Response: { syncedCount: 0, conflictCount: 1 }
        App-->>User: Prompt Conflict Resolution (Server-Wins vs Client-Wins)
    end
```

---

## 4. Database Schema Integration (Models 161–170)

The mobile ecosystem is backed by 10 relational entities in `apps/api/prisma/schema.prisma`:

```mermaid
erDiagram
    MobileDevice ||--o{ MobileDeviceSession : has
    MobileDevice ||--o{ MobilePushToken : registers
    MobileDevice ||--o{ MobileNotificationDelivery : receives
    MobileDevice ||--o{ MobileSyncJob : runs
    MobileDevice ||--o{ MobileDeviceAuditLog : logs

    MobileNotification ||--o{ MobileNotificationDelivery : dispatches
    
    MobileDevice {
        string id PK
        string userId
        string organisationId
        string deviceId UK
        string platform
        string model
        string osVersion
        string appVersion
        boolean isActive
        datetime lastActiveAt
    }

    MobileDeviceSession {
        string id PK
        string deviceId FK
        string userId
        string tokenHash UK
        boolean isRevoked
        datetime expiresAt
        datetime lastUsedAt
    }

    MobilePushToken {
        string id PK
        string deviceId FK
        string token UK
        string provider
        boolean isValid
        datetime registeredAt
    }

    MobileNotification {
        string id PK
        string userId
        string organisationId
        string category
        string title
        string body
        json data
        string deepLink
        boolean isRead
        datetime readAt
    }

    MobileOfflineDraft {
        string id PK
        string userId
        string organisationId
        string clientDraftId UK
        string entityType
        string action
        json draftPayload
        string syncStatus
        string conflictReason
        datetime clientCreatedAt
    }
```

---

## 5. Security & Zero-Trust Governance

1. **Token Storage**: No authentication tokens, API secrets, or sensitive user credentials are saved in unencrypted `localStorage` or `AsyncStorage`. All tokens are encrypted using hardware-backed cryptographic modules.
2. **Session Scoping & Revocation**: Every mobile session is tied to a specific hardware UUID and can be remotely revoked by administrators or users via `/api/v1/mobile/devices/:deviceId`.
3. **Multi-Tenant Boundaries**: Every API request evaluates the caller's JWT claims (`activeOrganisationId`), guaranteeing absolute data isolation between customer organizations.
4. **Audit Logging**: All device registrations, biometrics enrollments, session wipes, and push registrations are immutably logged to `MobileDeviceAuditLog` (Model 170).
