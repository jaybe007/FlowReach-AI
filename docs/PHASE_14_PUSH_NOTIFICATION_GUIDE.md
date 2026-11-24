# FLOWREACH AI — PHASE 14: PUSH NOTIFICATION INFRASTRUCTURE GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Providers Supported:** Expo Push Service, Apple Push Notification Service (APNs), Firebase Cloud Messaging (FCM)  

---

## 1. Push Notification Architecture

FlowReach AI leverages a multi-provider push architecture to ensure high deliverability across both native mobile operating systems and web browsers:

```mermaid
flowchart TD
    A[Business Event Trigger<br/>Proposal Generated / Lead Qualified] --> B[MobileNotificationService.createNotification]
    B --> C[(PostgreSQL<br/>Model 165: MobileNotification)]
    B --> D[MobilePushService.dispatchPush]
    
    D --> E{Check User Preferences & Quiet Hours}
    E -->|Suppressed| F[Log Suppression Reason]
    E -->|Allowed| G[Find Active Device Push Tokens]
    
    G --> H[(PostgreSQL<br/>Model 166: MobileNotificationDelivery)]
    G --> I{Token Provider}
    
    I -->|Expo Token| J[Expo Push Gateway API<br/>https://exp.host/--/api/v2/push/send]
    I -->|APNs Direct| K[Apple APNs HTTP/2 Gateway]
    I -->|FCM Direct| L[Firebase Cloud Messaging v1 API]
    
    J & K & L --> M[User Smartphone]
    M --> N[User Taps Push Notification]
    N --> O[Deep Link Routing: flowreach://approvals]
```

---

## 2. Notification Categories & Quiet Hours

FlowReach AI categorizes all notifications into 6 distinct functional categories (`NotificationCategory`):

| Category Code | Description | Default Push | Default Email |
|---|---|---|---|
| `approvals` | Urgent AI Agent operation proposals (e.g. high discounts, contracts) | **Enabled** | Enabled |
| `leads` | High-scoring ICP lead matches from autonomous discovery | **Enabled** | Disabled |
| `deals` | Sales pipeline movements, quotation signatures, deal wins | **Enabled** | Disabled |
| `messages` | Inbound replies from prospects on Telegram, WhatsApp, Email | **Enabled** | Disabled |
| `system_alerts` | Security alerts, infrastructure backup completions, system incidents | **Enabled** | Enabled |
| `general` | Product updates, monthly billing receipts, platform announcements | Disabled | Enabled |

### Quiet Hours Evaluation:
Users can define quiet hours (e.g. `22:00` to `07:00`) in their mobile preferences (`MobileNotificationPreference`, Model 164).
Before dispatching any push notification, `MobilePushService.canReceivePush` evaluates the recipient's timezone and current wall-clock time. If quiet hours are active, non-critical push notifications are held until morning.

---

## 3. Deep Linking & Action Payloads

Push notifications carry structured JSON payloads enabling one-tap contextual navigation:

```json
{
  "to": "ExponentPushToken[AbCdEf123456]",
  "title": "High-Value Proposal Approval Requested",
  "body": "Apex Logistics Global contract ($180,000 ARR) requires your authorization.",
  "sound": "default",
  "badge": 1,
  "data": {
    "notificationId": "notif-uuid-001",
    "deepLink": "flowreach://approvals",
    "entityId": "appr-001",
    "entityType": "approval_response"
  }
}
```

When tapped, `MobilePushClient.handleDeepLink` routes the user directly to `ApprovalCenterScreen` without requiring manual navigation through menus.

---

## 4. Delivery Telemetry & Auditing (Model 166)

Every push attempt generates a delivery record in `mobile_notification_deliveries`:
- `notificationId`: Parent notification UUID.
- `deviceId`: Target mobile device hardware record.
- `status`: `pending` → `delivered` or `failed`.
- `responseCode`: HTTP response or provider ticket status (`200_OK`, `DeviceNotRegistered`).
- `error`: Error message in case of rejection (used for automatic bad token invalidation).

If a provider returns `DeviceNotRegistered` or `InvalidCredentials`, `MobilePushService.invalidateToken` automatically marks the token `isValid = false` to eliminate future failed delivery attempts.
