# FLOWREACH AI — PHASE 14: MOBILE TROUBLESHOOTING & RUNTIME DIAGNOSTICS
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Target Environments:** React Native, Expo, PWA, NestJS API  

---

## 1. Common Runtime Issues & Resolutions

### A. "Network request failed" in Mobile App
- **Symptom**: App displays offline banner or cannot authenticate on launch.
- **Root Causes**:
  1. Testing on Android Emulator using `http://localhost:3000` instead of `http://10.0.2.2:3000`.
  2. Physical device not on the same Wi-Fi subnet as development machine.
  3. API server not listening on `0.0.0.0` or Windows Firewall blocking port 3000.
- **Resolution**:
  - In `apps/mobile/src/services/api.service.ts`, verify the configured base URL matches your platform.
  - Allow Node.js through Windows Defender Firewall.

---

### B. Biometric Authentication Fails Immediately
- **Symptom**: Tapping "Unlock with Face ID" fails or shows "Biometrics not available".
- **Root Causes**:
  1. Simulator does not have enrolled biometrics enabled.
  2. Android device has no lock screen PIN or fingerprint enrolled in OS Settings.
- **Resolution**:
  - In iOS Simulator: Select **Features** → **Face ID** → **Enrolled**, then **Features** → **Face ID** → **Matching Face**.
  - In Android Emulator: Go to **Settings** → **Security** → **Fingerprint** and complete the enrollment wizard.

---

### C. Push Notifications Not Received
- **Symptom**: User registers device, but test push notifications never appear on device.
- **Checklist**:
  1. **Notification Permissions**: Has the user allowed notifications in OS settings? Check `NotificationSettings.authorizationStatus`.
  2. **Device Push Token Validity**: Query `mobile_push_tokens` in PostgreSQL:
     ```sql
     SELECT id, device_id, provider, is_valid, registered_at FROM mobile_push_tokens WHERE device_id = 'YOUR_DEVICE_ID';
     ```
  3. **Quiet Hours**: Is the user currently in quiet hours? Check `mobile_notification_preferences`.
  4. **Delivery Telemetry**: Query `mobile_notification_deliveries` to view the provider error response code:
     ```sql
     SELECT id, status, response_code, error FROM mobile_notification_deliveries ORDER BY created_at DESC LIMIT 5;
     ```

---

### D. Offline Draft Shows "Conflict" Status
- **Symptom**: Staged lead note or status change does not apply and remains in the outbox.
- **Root Cause**: Another user modified the same record on the web dashboard while the mobile user was offline.
- **Resolution**:
  - Open **Notifications** or the lead profile.
  - Choose **Accept Server Version** to discard local draft, or **Force Client Version** to overwrite.
  - Alternatively call API:
    ```bash
    curl -X POST http://localhost:3000/api/v1/mobile/sync/resolve-conflict/:draftId \
      -H "Authorization: Bearer <TOKEN>" \
      -H "Content-Type: application/json" \
      -d '{"strategy": "client_wins"}'
    ```

---

### E. PWA Serving Stale Assets or Not Updating
- **Symptom**: Web client shows old UI after deployment.
- **Root Cause**: Service worker runtime cache holding older bundle versions.
- **Resolution**:
  - The service worker (`sw.js`) increments cache version on new releases: `flowreach-cache-v1.14.0`.
  - In Chrome: Open DevTools → **Application** → **Service Workers** → Click **Update** or **Unregister**.
  - In Safari (iOS): Settings → Safari → Advanced → Website Data → Remove data for `app.flowreach.ai`.

---

## 2. Emergency Operational Runbooks

### Emergency Token Revocation via SQL:
If an administrative account is compromised and the web dashboard is unreachable:
```sql
-- Revoke all active sessions for user immediately
UPDATE mobile_device_sessions 
SET is_revoked = true 
WHERE user_id = 'COMPROMISED_USER_ID';

-- Invalidate all push tokens
UPDATE mobile_push_tokens 
SET is_valid = false 
WHERE device_id IN (
    SELECT id FROM mobile_devices WHERE user_id = 'COMPROMISED_USER_ID'
);
```
