# FLOWREACH AI — PHASE 14: MOBILE API INTEGRATION GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Base Path:** `/api/v1/mobile`  
**Authentication:** Bearer JWT Token (`JwtAuthGuard`)  

---

## 1. Overview & Mobile Optimization Principles

The Mobile API endpoints are designed with three core optimizations:
1. **Aggregated Round-Trips**: Reducing network chatter over cellular connections by combining multi-table dashboard metrics into single unified queries.
2. **Lightweight Payloads**: Filtering heavy relational metadata to reduce cellular data consumption.
3. **Offline Sync Support**: Transactional draft synchronization supporting delayed uploads and conflict detection.

---

## 2. API Endpoint Reference

### A. Mobile Dashboard Summary
- **Endpoint**: `GET /api/v1/mobile/dashboard/summary`
- **Description**: Single round-trip dashboard payload aggregating active workspace, notifications, pending approvals, leads, and pipeline metrics.
- **Headers**: `Authorization: Bearer <token>`
- **Response Example (200 OK)**:
```json
{
  "activeOrgId": "org_enterprise_primary",
  "activeOrgName": "Cloud Current Global",
  "userRole": "admin",
  "unreadNotificationsCount": 3,
  "pendingApprovalsCount": 2,
  "totalLeadsCount": 1420,
  "activeOpportunitiesValue": 2450000,
  "openConversationsCount": 18,
  "recentNotifications": [
    {
      "id": "notif-001",
      "category": "approvals",
      "title": "High-Value Proposal Approval Requested",
      "body": "Apex Logistics Global contract ($180k ARR) awaiting authorization.",
      "isRead": false,
      "createdAt": "2026-11-24T10:14:00Z"
    }
  ],
  "quickActions": [
    { "id": "action-approve", "title": "Review Approvals", "action": "navigate_approvals", "icon": "check-circle" },
    { "id": "action-leads", "title": "Search Leads", "action": "navigate_leads", "icon": "users" }
  ],
  "offlineSyncStatus": {
    "pendingDraftsCount": 0,
    "lastSyncedAt": "2026-11-24T10:15:00Z"
  }
}
```

---

### B. Device Registration & Heartbeat
- **Endpoint**: `POST /api/v1/mobile/devices/register`
- **Description**: Registers or refreshes mobile device hardware info, active sessions, and push tokens.
- **Request Body**:
```json
{
  "deviceId": "hardware-uuid-a1b2c3d4",
  "platform": "ios",
  "model": "iPhone 15 Pro",
  "osVersion": "iOS 18.1",
  "appVersion": "1.14.0",
  "pushToken": "ExponentPushToken[AbCdEf123456]",
  "pushProvider": "expo"
}
```
- **Response Example (201 Created)**:
```json
{
  "device": {
    "id": "dev-rec-12345",
    "deviceId": "hardware-uuid-a1b2c3d4",
    "platform": "ios",
    "isActive": true
  },
  "session": {
    "id": "sess-rec-67890",
    "token": "a1b2c3d4e5f6...",
    "expiresAt": "2026-12-24T10:00:00Z"
  }
}
```

---

### C. Remote Device Revocation
- **Endpoint**: `DELETE /api/v1/mobile/devices/:deviceId`
- **Description**: Remotely invalidates sessions, deactivates push tokens, and marks device inactive (e.g. employee exit or lost device).
- **Response Example (200 OK)**:
```json
{
  "success": true,
  "message": "Device iPhone 15 Pro has been deactivated and all sessions revoked."
}
```

---

### D. Offline Batch Draft Synchronization
- **Endpoint**: `POST /api/v1/mobile/sync/batch`
- **Description**: Receives array of locally queued drafts, creates transactional sync job, detects server conflicts, and applies changes.
- **Request Body**:
```json
{
  "deviceId": "hardware-uuid-a1b2c3d4",
  "drafts": [
    {
      "clientDraftId": "draft_1700829102_xyz",
      "entityType": "lead",
      "action": "create",
      "draftPayload": {
        "businessName": "Savannah Renewable Energies",
        "contactName": "Amina Bello",
        "email": "amina@savannahre.com",
        "score": 88
      },
      "clientCreatedAt": "2026-11-24T09:45:00Z"
    }
  ]
}
```
- **Response Example (201 Created)**:
```json
{
  "jobId": "sync-job-9988",
  "syncedCount": 1,
  "conflictCount": 0,
  "failedCount": 0,
  "results": [
    {
      "clientDraftId": "draft_1700829102_xyz",
      "serverEntityId": "lead-uuid-new-1234",
      "syncStatus": "synced"
    }
  ]
}
```

---

### E. App Version Verification (Public)
- **Endpoint**: `GET /api/v1/mobile/version-check?platform=ios&version=1.14.0`
- **Description**: Public endpoint allowing mobile clients on launch to verify compatibility against minimum supported versions.
- **Response Example (200 OK)**:
```json
{
  "platform": "ios",
  "currentVersion": "1.14.0",
  "isSupported": true,
  "isMandatoryUpdate": false,
  "latestVersion": "1.14.0",
  "releaseNotes": "Continuous performance enhancements and security fixes."
}
```
