# FLOWREACH AI — PHASE 14: MOBILE TESTING & QUALITY ASSURANCE GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Quality Standards:** 100% Automated Unit Test Pass Rate  

---

## 1. Quality Assurance Strategy

FlowReach AI employs a multi-layered testing pyramid covering:
1. **Backend Mobile Unit Testing**: Validating device registration, session security, push token lifecycle, and batch synchronization in `apps/api`.
2. **Client Unit & Logic Testing**: Testing `SecureStorageService`, `OfflineSyncEngine`, and `MobileApiClient`.
3. **Cross-Platform Visual QA**: Verifying responsive UI scaling on iOS simulators, Android emulators, and PWA browsers.
4. **Offline Resilience & Conflict Testing**: Simulating network disconnects, concurrent updates, and timestamp conflict resolution.

---

## 2. Running Automated Unit Tests

Execute the automated test suite targeting the mobile backend services:

```bash
# Run mobile unit tests
npm test --workspace=@flowreach/api -- --testPathPattern="mobile"
```

### Verified Test Suites:
- `apps/api/src/modules/mobile/services/mobile-device.service.spec.ts`:
  - `registerDevice`: Device upsert, session generation, push token linking, audit logging.
  - `listUserDevices`: Query filtering by user and organization.
  - `revokeDevice`: Session revocation, push token invalidation, inactive device marking, 404 handling.
- `apps/api/src/modules/mobile/services/mobile-push.service.spec.ts`:
  - `registerToken`: Upserting Expo/APNs/FCM tokens for valid devices.
  - `canReceivePush`: Category evaluation and quiet hours filtering.
  - `dispatchPush`: Multi-device delivery generation and preference suppression.
- `apps/api/src/modules/mobile/services/mobile-sync.service.spec.ts`:
  - `processBatch`: Transactional sync job creation and offline lead creation.
  - `conflictDetection`: Catching concurrent updates where server `updatedAt > clientCreatedAt`.
  - `resolveConflict`: Validating `server_wins` and `client_wins` resolution paths.

---

## 3. Simulating Offline Sync & Conflict Scenarios

### Test Scenario A: Offline Lead Creation
1. Set network status to offline: `mobileApi.setOnlineStatus(false)`.
2. Call `syncEngine.enqueueDraft('lead', 'create', { businessName: 'Test Offline Lead' })`.
3. Verify `syncEngine.getPendingCount() === 1`.
4. Restore network: `mobileApi.setOnlineStatus(true)`.
5. Call `syncEngine.syncNow()`.
6. Verify backend received draft, created lead in PostgreSQL, and purged draft from outbox.

### Test Scenario B: Concurrent Edit Conflict
1. Client creates an update draft for Lead A with timestamp `T1`.
2. Another user on the web dashboard updates Lead A at timestamp `T2` (`T2 > T1`).
3. Client syncs draft at timestamp `T3`.
4. Backend detects `existingLead.updatedAt > clientCreatedAt`.
5. Verify draft response status is `conflict` and record is NOT overwritten.
6. Trigger `POST /mobile/sync/resolve-conflict/:draftId` with `server_wins` or `client_wins`.

---

## 4. Push Notification Verification

To test push notification dispatch without a physical phone:

```bash
curl -X POST http://localhost:3000/api/v1/mobile/push/test \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "QA Test Alert",
    "body": "Verifying push delivery pipeline",
    "category": "system_alerts",
    "deepLink": "flowreach://dashboard"
  }'
```

Verify in server logs:
`[Push Dispatcher] Sending push via EXPO to token ExponentPushToken[...]... Title: "QA Test Alert"`
