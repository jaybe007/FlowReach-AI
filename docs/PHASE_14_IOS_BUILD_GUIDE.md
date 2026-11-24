# FLOWREACH AI — PHASE 14: iOS BUILD & TESTFLIGHT RELEASE GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Bundle Identifier:** `com.cloudcurrent.flowreach`  
**Target Environment:** iOS 16.0+, iPadOS, TestFlight, Apple App Store  

---

## 1. iOS Configuration in `app.json`

The iOS configuration specifies hardware permissions, entitlements, and background modes:

```json
{
  "expo": {
    "name": "FlowReach AI",
    "slug": "flowreach-ai",
    "version": "1.14.0",
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.cloudcurrent.flowreach",
      "buildNumber": "140",
      "infoPlist": {
        "NSFaceIDUsageDescription": "FlowReach AI uses Face ID to enable secure, biometric-protected access to your enterprise CRM leads, deals, and AI operations.",
        "UIBackgroundModes": [
          "remote-notification",
          "fetch"
        ]
      }
    }
  }
}
```

---

## 2. Apple Developer Account Prerequisites

Before building for iOS distribution, ensure:
1. Active membership in the **Apple Developer Program** under Cloud Current International Limited.
2. An **App ID** registered with identifier `com.cloudcurrent.flowreach` with the following Capabilities:
   - **Push Notifications**
   - **Associated Domains** (for universal links: `applinks:app.flowreach.ai`)
   - **Sign In with Apple** (optional future expansion)
3. App record created in **App Store Connect** named "FlowReach AI".

---

## 3. Building for TestFlight via EAS Cloud

EAS Cloud Build automatically manages Apple distribution certificates and provisioning profiles:

```bash
# 1. Login to EAS
eas login

# 2. Trigger iOS Production Cloud Build
eas build --platform ios --profile production
```

During the initial run, EAS will prompt you to log into your Apple Developer account to generate:
- Apple Distribution Certificate
- App Store Provisioning Profile
- Apple Push Notification (APNs) Key (`.p8`)

Once the cloud build completes, you will receive a downloadable `.ipa` and a link to automatically submit to TestFlight.

---

## 4. Automatic TestFlight Submission via `eas submit`

You can submit directly to App Store Connect from the CLI:

```bash
eas submit --platform ios --profile production
```

Or configure `eas.json` to automatically submit upon successful build:

```json
{
  "build": {
    "production": {
      "autoSubmit": true
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "apple-developer@cloudcurrent.com",
        "ascAppId": "6500123456",
        "appleTeamId": "CCINTL1234"
      }
    }
  }
}
```

---

## 5. Local Native Build via Xcode

For local macOS compilation and debugging:

```bash
# 1. Generate native Xcode project
npx expo prebuild --platform ios

# 2. Install CocoaPods dependencies
cd ios && pod install

# 3. Open project in Xcode
open FlowReachAI.xcworkspace
```

In Xcode:
1. Select the `FlowReachAI` target.
2. Under **Signing & Capabilities**, select Team: `Cloud Current International Limited`.
3. Set destination to `Any iOS Device (arm64)`.
4. Choose **Product** → **Archive**.
5. When the Organizer opens, click **Distribute App** → **App Store Connect** → **Upload**.

---

## 6. TestFlight Distribution & Verification

1. In **App Store Connect**, open **TestFlight**.
2. Wait for Apple's automated processing to complete (typically 5–15 minutes).
3. If requested, answer Export Compliance (FlowReach AI utilizes standard HTTPS encryption: select "No" to non-exempt encryption).
4. Add internal testers (Product Owners, QA team, Executive Directors).
5. Testers will receive an email invitation to install FlowReach AI via the **TestFlight app** on iOS.
