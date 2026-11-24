# FLOWREACH AI — PHASE 14: MOBILE RELEASE MANAGEMENT & VERSIONING GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Current Release:** v1.14.0 (Build 140)  
**Release Governance:** Semantic Versioning (SemVer) + EAS Update  

---

## 1. Release Lifecycle & Release Trains

FlowReach AI mobile applications adhere to a structured three-tier release train:

```mermaid
flowchart LR
    Dev[Feature Branch & PR] --> CI[GitHub Actions Monorepo CI]
    CI --> Internal[Alpha Track<br/>Internal Staff APK & iOS Ad-Hoc]
    Internal --> Beta[Beta Track<br/>TestFlight & Google Play Closed Testing]
    Beta --> Prod[Production Release<br/>Staged Rollout 10% -> 25% -> 50% -> 100%]
```

### Staged Rollout Schedule:
- **Day 1**: 10% of production users.
- **Day 2**: 25% if crash-free sessions exceed 99.8%.
- **Day 3**: 50% rollout.
- **Day 5**: 100% full production availability.

---

## 2. Version Numbering Scheme

FlowReach AI uses two coordinated version identifiers:
1. **Semantic Version (`version`)**: `MAJOR.MINOR.PATCH` (e.g. `1.14.0`).
   - `MAJOR`: Significant platform overhaul or breaking API protocol changes.
   - `MINOR`: New functional phases, modules, and cross-platform capabilities.
   - `PATCH`: Bug fixes, security patches, and localized UI enhancements.
2. **Sequential Build Number (`buildNumber` / `versionCode`)**: Monotonically increasing integer (e.g. `140`).
   - Incremented automatically on every release build.

---

## 3. Mandatory Update Enforcement (`MobileAppVersion`, Model 169)

When critical security vulnerabilities or breaking backend API migrations occur, FlowReach AI enforces mandatory updates:

1. An administrator creates an update record in `MobileAppVersion`:
   ```sql
   INSERT INTO mobile_app_versions (id, platform, version, build_number, min_supported_version, is_mandatory_update, store_url, release_notes)
   VALUES (uuid_generate_v4(), 'ios', '1.14.0', 140, '1.14.0', true, 'https://apps.apple.com/app/flowreach-ai/id6500123456', 'Critical security and compliance upgrade.');
   ```
2. When any mobile client boots, it invokes `GET /api/v1/mobile/version-check`.
3. If `currentVersion < minSupportedVersion` or `isMandatoryUpdate === true`:
   - The app presents an un-dismissible **Update Required** modal.
   - A single button redirects the user directly to the Apple App Store or Google Play Store.

---

## 4. Over-The-Air (OTA) Hotfixes with EAS Update

For urgent JavaScript bug fixes that do not modify native code or permissions:

```bash
# Publish OTA Hotfix to production channel
eas update --channel production --message "Hotfix: resolve lead score badge rendering"
```

Users automatically download the optimized JavaScript bundle on their next app launch without requiring App Store review.

---

## 5. Mobile Rollback Procedures

If a critical issue occurs post-release:
1. **PWA Rollback**: Re-deploy previous Docker container or nginx static files in under 2 minutes.
2. **OTA JS Rollback**: Repoint EAS Update channel to previous known-good bundle:
   ```bash
   eas update:republish --group-id <PREVIOUS_GOOD_GROUP_ID>
   ```
3. **Native Binary Issue**: Halt staged rollout in Google Play Console and App Store Connect immediately.
