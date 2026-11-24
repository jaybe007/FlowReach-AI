# FLOWREACH AI — PHASE 14: MOBILE SETUP & DEVELOPER GUIDE
**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Target Environments:** macOS, Linux, Windows  
**Framework:** React Native, Expo, TypeScript  

---

## 1. Prerequisites

Before setting up the mobile workspace, ensure your developer workstation has the following installed:

| Tool | Recommended Version | Purpose |
|---|---|---|
| **Node.js** | 20.x or 22.x LTS | Monorepo runtime |
| **npm** | 10.x+ | Workspaces package manager |
| **Expo CLI** | ~51.0.0 (`npm i -g expo-cli`) | Local development server |
| **EAS CLI** | Latest (`npm i -g eas-cli`) | Native cloud builds & releases |
| **Xcode** (macOS only) | 15.x+ | iOS simulator & native toolchain |
| **Android Studio** | Hedgehog / Iguana / Koala | Android SDK & emulator |
| **Git** | 2.40+ | Version control |

---

## 2. Monorepo Installation

From the root directory of the repository:

```bash
# 1. Install root dependencies and link workspaces
npm install

# 2. Build shared TypeScript package
npm run build:shared

# 3. Generate Prisma client with Models 161-170
npm run prisma:generate --workspace=@flowreach/api

# 4. Build API to ensure schema and types are compiled
npm run build --workspace=apps/api
```

---

## 3. Starting the Backend API

The mobile application requires the NestJS backend to be running locally or pointed to a staging server.

```bash
# Start backend API on http://localhost:3000
npm run dev:api
```

Ensure the following environment variables are present in `apps/api/.env`:
```ini
JWT_ACCESS_SECRET=flowreach_jwt_access_super_secret_key_change_in_production_2026
JWT_REFRESH_SECRET=flowreach_jwt_refresh_super_secret_key_change_in_production_2026
DATABASE_URL=postgresql://flowreach_user:password@localhost:5432/flowreach_ai_prod?schema=public
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 4. Running the Mobile Application (`apps/mobile`)

Navigate to the `apps/mobile` directory:

```bash
cd apps/mobile

# Start Expo development server
npm run start
```

### Running on Physical Device via Expo Go:
1. Install **Expo Go** from the Apple App Store (iOS) or Google Play Store (Android).
2. Scan the QR code displayed in the terminal with your phone camera (iOS) or the Expo Go app (Android).
3. Ensure your phone and development computer are on the same local Wi-Fi network.

### Running on iOS Simulator (macOS):
```bash
npm run ios
```
*Note: Press `i` in the Expo terminal to launch the default iOS Simulator.*

### Running on Android Emulator:
```bash
npm run android
```
*Note: Press `a` in the Expo terminal to launch the active Android Virtual Device (AVD).*

---

## 5. Configuring Local API Base URL

When testing mobile apps on emulators, `localhost` has specific routing requirements:
- **iOS Simulator**: `http://localhost:3000/api/v1` routes directly to host machine.
- **Android Emulator**: Use `http://10.0.2.2:3000/api/v1` to bridge to the host machine.
- **Physical Device**: Use your local machine's LAN IP address (e.g. `http://192.168.1.100:3000/api/v1`).

You can override the API URL dynamically in `apps/mobile/src/services/api.service.ts` or via `extra.apiUrl` in `app.json`.

---

## 6. Running the Progressive Web App (PWA)

To run and test the PWA in mobile responsive browser view:

```bash
# Start web client in dev mode
npm run dev:web
```

Open `http://localhost:5173` in Google Chrome or Safari:
1. Open Chrome DevTools (`F12` or `Cmd+Option+I`).
2. Toggle Device Toolbar (`Cmd+Shift+M` / `Ctrl+Shift+M`) and select **iPhone 15 Pro** or **Pixel 7**.
3. Inspect the **Application** tab:
   - Verify `Manifest` is loaded from `/manifest.json`.
   - Verify `Service Workers` shows `/sw.js` activated and running.
   - Test offline mode by toggling "Offline" checkbox and refreshing to see `offline.html`.
