# FLOWREACH AI — PHASE 14: PROGRESSIVE WEB APP (PWA) INSTALLATION & USER GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Web Client:** `apps/web` (React + Vite + Tailwind CSS)  
**Distribution:** Installable Web Application (Zero App Store Dependency)  

---

## 1. What is the FlowReach AI PWA?

The Progressive Web App (PWA) enables authorized users to install FlowReach AI directly from their web browser onto iOS, Android, macOS, Windows, and Linux devices.

### Key Benefits:
- **Zero App Store Lag**: Instant updates on every page reload without waiting for App Store or Google Play review queues.
- **Standalone Native Experience**: Runs in its own dedicated, chromeless window without browser address bars, navigation buttons, or tabs.
- **Offline Resilience**: Automatically pre-caches the application shell and serves a responsive offline fallback page (`offline.html`) when network connectivity drops.
- **Fast Launching**: Desktop and mobile home screen icons with direct shortcuts to Leads, Pipeline, Approvals, and Analytics.

---

## 2. Installation Instructions by Platform

### A. iOS / iPadOS (Apple Safari)
1. Open **Safari** on your iPhone or iPad and navigate to `https://app.flowreach.ai`.
2. Tap the **Share** button (the square icon with an upward arrow at the bottom of the screen).
3. Scroll down and tap **Add to Home Screen**.
4. Confirm the application name (**FlowReach**) and tap **Add** in the top-right corner.
5. The FlowReach AI icon will appear on your iOS Home Screen. Tap it to launch the app in standalone mode.

### B. Android (Google Chrome / Samsung Internet)
1. Open **Chrome** on your Android smartphone and navigate to `https://app.flowreach.ai`.
2. Chrome will automatically present an **Install FlowReach AI** banner at the bottom of the screen.
3. Tap **Install** (or tap the three-dot menu icon in the top-right and select **Install app**).
4. Tap **Install** on the system confirmation dialog.
5. FlowReach AI will be installed as an APK-equivalent native web app in your Android App Drawer and Home Screen.

### C. Desktop (Google Chrome, Microsoft Edge, Brave)
1. Open Chrome or Edge and navigate to `https://app.flowreach.ai`.
2. Look for the **Install App icon** (a computer monitor with an arrow) on the right side of the address bar.
3. Click **Install**.
4. FlowReach AI launches in a dedicated desktop window and can be pinned to the Windows Taskbar or macOS Dock.

---

## 3. PWA Manifest & Service Worker Architecture

### Manifest Specification (`apps/web/public/manifest.json`):
- `display`: `standalone`
- `background_color`: `#030712` (Surface-950)
- `theme_color`: `#4f46e5` (Brand Indigo)
- `icons`: Scalable SVG maskable icons (`/icons/icon-192.svg` and `/icons/icon-512.svg`).
- `shortcuts`: One-click actions to `/pipeline`, `/leads`, `/agents`, and `/analytics`.

### Service Worker Caching Policy (`apps/web/public/sw.js`):
1. **Pre-Cache Assets**: Precaches `/`, `/offline.html`, `/manifest.json`, and SVG icons on service worker install.
2. **HTML Navigation**: Network-First strategy. If network fails or times out, immediately serves the styled `offline.html` page.
3. **Static Scripts & Styles**: Stale-While-Revalidate caching strategy ensures instantaneous loading while updating bundles in the background.
4. **API Requests**: Network-Only policy to prevent stale enterprise transactional and CRM data.

---

## 4. Testing Offline Capabilities

1. Open FlowReach AI PWA in Chrome.
2. Open DevTools (`F12`), go to the **Network** tab, and select **Offline** from the throttling dropdown.
3. Refresh the page: the application displays the dark-themed **Offline Reconnection Screen**.
4. Uncheck **Offline**: the page automatically detects network restoration and reloads the authenticated dashboard.
