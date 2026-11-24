# FLOWREACH AI — PHASE 14: ANDROID BUILD & GOOGLE PLAY RELEASE GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Package Name:** `com.cloudcurrent.flowreach`  
**Build Target:** Android App Bundle (AAB) & Release APK  

---

## 1. Android Package Configuration

The Android native build profile is defined in `apps/mobile/app.json`:

```json
{
  "expo": {
    "name": "FlowReach AI",
    "slug": "flowreach-ai",
    "version": "1.14.0",
    "android": {
      "package": "com.cloudcurrent.flowreach",
      "versionCode": 140,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#030712"
      },
      "permissions": [
        "USE_BIOMETRIC",
        "USE_FINGERPRINT",
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE",
        "INTERNET",
        "ACCESS_NETWORK_STATE"
      ]
    }
  }
}
```

---

## 2. Production Build via EAS Cloud (Recommended)

Expo Application Services (EAS) provides automated, deterministic cloud builds without requiring a local Android SDK setup.

### Step 1: Configure `eas.json`
Create or verify `apps/mobile/eas.json`:

```json
{
  "cli": {
    "version": ">= 9.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "internal"
      }
    }
  }
}
```

### Step 2: Authenticate with EAS
```bash
eas login
```

### Step 3: Trigger Cloud Build
```bash
# Internal Testing APK (Direct installation on Android devices)
eas build --platform android --profile preview

# Production Google Play App Bundle (AAB)
eas build --platform android --profile production
```

EAS automatically manages keystore generation, storage, and release signing keys securely in AWS KMS.

---

## 3. Local Native Build via Gradle (Offline / CI/CD)

If you prefer building locally on an Android build agent:

```bash
# 1. Eject into bare Android project
npx expo prebuild --platform android

# 2. Navigate to generated android directory
cd android

# 3. Build release APK
./gradlew assembleRelease

# 4. Build Google Play Store AAB
./gradlew bundleRelease
```

Generated artifacts:
- Release APK: `android/app/build/outputs/apk/release/app-release.apk`
- Release AAB: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 4. Keystore Signing Security

For manual signing, create an RSA 4096-bit keystore:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore flowreach-release.keystore \
  -alias flowreach-key -keyalg RSA -keysize 4096 -validity 10000
```

> [!CAUTION]
> Never commit `flowreach-release.keystore` or keystore passwords to git. Store release keystores in AWS Secrets Manager or Cloud Current's encrypted 1Password Vault.

---

## 5. Google Play Console Submission

1. Log into **Google Play Console** using the Cloud Current International Limited developer account.
2. Select **FlowReach AI** (`com.cloudcurrent.flowreach`).
3. Under **Testing**, select **Internal Testing** or **Closed Testing**.
4. Create a new release and upload the signed `app-release.aab`.
5. Enter Release Notes:
   ```text
   FlowReach AI 1.14.0 Enterprise Mobile Release:
   - Full CRM Lead Management & Global Search
   - Real-time Autonomous AI Agent Proposal Approvals
   - Multichannel Omnichannel Inbox (Telegram, WhatsApp, Email)
   - Offline-First Draft Sync with Conflict Resolution
   - Hardware Biometric Unlock & Remote Device Session Controls
   ```
6. Save and rollout release to internal testing group.
