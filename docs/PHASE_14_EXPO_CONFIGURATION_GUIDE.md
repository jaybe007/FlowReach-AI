# FLOWREACH AI — PHASE 14: EXPO CONFIGURATION & ENVIRONMENT GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Expo SDK:** 51.0  
**Configuration Target:** `apps/mobile/app.json`  

---

## 1. Expo Manifest Architecture

The `app.json` configuration file controls all build behaviors, native entitlements, deep link URL schemes, and assets for both iOS and Android.

### Primary Fields in `app.json`:
- **`name`**: Display name visible beneath the app icon on device home screens (`FlowReach AI`).
- **`slug`**: URL identifier on Expo EAS services (`flowreach-ai`).
- **`version`**: Semantic release version (`1.14.0`).
- **`orientation`**: Locked to `portrait` for mobile consistency, with iPad/tablet adaptive multi-column layouts enabled.
- **`userInterfaceStyle`**: Locked to `dark` to align with the enterprise FlowReach AI design system.
- **`scheme`**: Custom URI scheme for native deep links (`flowreach://`).

---

## 2. Dynamic Environment Configuration

The `extra` dictionary provides runtime environment settings accessible across React Native components via `Constants.expoConfig.extra`:

```json
{
  "expo": {
    "extra": {
      "eas": {
        "projectId": "flowreach-enterprise-mobile"
      },
      "apiUrl": "https://api.flowreach.ai",
      "wsUrl": "wss://api.flowreach.ai",
      "environment": "production",
      "supportEmail": "support@cloudcurrent.com"
    }
  }
}
```

In source code (`apps/mobile/src/services/api.service.ts`):
```typescript
import Constants from 'expo-constants';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3000/api/v1';
```

---

## 3. Expo Config Plugins

FlowReach AI uses two mission-critical native configuration plugins:

### A. `expo-secure-store`
Enables hardware-backed encryption using iOS Keychain and Android Keystore.
- On iOS: Stores keys with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`.
- On Android: AES-256 GCM encrypted shared preferences backed by hardware Keystore.

### B. `expo-notifications`
Configures remote APNs and FCM push handling:
```json
"plugins": [
  [
    "expo-notifications",
    {
      "icon": "./assets/icon.png",
      "color": "#4f46e5",
      "sounds": ["./assets/notification.wav"]
    }
  ]
]
```

---

## 4. Universal Links & Deep Linking

FlowReach AI supports both custom schemes and HTTP universal links:

### Custom Scheme:
```
flowreach://leads/lead-101
flowreach://approvals
flowreach://pipeline
```

### Universal Link (Associated Domains):
- **Domain**: `https://app.flowreach.ai`
- **iOS Entitlement**: `applinks:app.flowreach.ai`
- **Android Intent Filter**:
```json
"intentFilters": [
  {
    "action": "VIEW",
    "data": [
      {
        "scheme": "https",
        "host": "app.flowreach.ai",
        "pathPrefix": "/mobile"
      }
    ],
    "category": ["BROWSABLE", "DEFAULT"]
  }
]
```

When users tap notification links or corporate emails, the native mobile app automatically intercepts the route without opening an external browser.
