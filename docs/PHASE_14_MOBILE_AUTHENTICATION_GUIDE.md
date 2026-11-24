# FLOWREACH AI — PHASE 14: MOBILE AUTHENTICATION & SECURITY GUIDE
**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Security Standard:** Enterprise Zero-Trust Mobile Identity  

---

## 1. Mobile Authentication Architecture

Mobile authentication requires balancing strict enterprise identity controls with the convenience demanded by mobile users (such as biometric Face ID unlock).

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated
    Unauthenticated --> LoggingIn: Email + Password + MFA
    LoggingIn --> Authenticated: JWT Received & Stored in SecureStore
    Authenticated --> EnrolledBiometrics: User Enrolls FaceID / Fingerprint
    
    Authenticated --> LockedApp: App Backgrounded / Idle Timeout
    LockedApp --> Authenticated: Successful Biometric Unlock
    LockedApp --> Unauthenticated: 3 Failed Biometric Attempts (Fallback to Password)
    
    Authenticated --> OrgSwitched: Select New Active Organization
    OrgSwitched --> Authenticated: Token Re-scoped
    
    Authenticated --> Unauthenticated: User Logout / Remote Session Revocation
```

---

## 2. Hardware-Backed Secure Storage

FlowReach AI strictly bans storing sensitive credentials, access tokens, or refresh tokens in unencrypted browser `localStorage`, cookie jars, or standard React Native `AsyncStorage`.

### Storage Technology:
- **iOS**: Uses the native **Keychain Services API**, backed by the hardware Secure Enclave.
- **Android**: Uses **EncryptedSharedPreferences** backed by the Android Keystore system with AES-256 GCM encryption.

### Implementation Reference (`apps/mobile/src/services/storage.service.ts`):
```typescript
import * as SecureStore from 'expo-secure-store';

export async function saveAuthToken(token: string) {
  await SecureStore.setItemAsync('flowreach_auth_tokens', token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
```

---

## 3. Biometric Unlock Flow

1. **Initial Login**: User enters corporate email, password, and optional 6-digit MFA code.
2. **Biometric Enrollment**: Upon first successful authentication, the app prompts: *"Enable Face ID / Fingerprint for quick, secure unlock?"*.
3. **Hardware Challenge**:
   - iOS: Evaluates `LocalAuthentication.authenticateAsync({ reason: 'Unlock FlowReach AI Enterprise CRM' })`.
   - Android: Uses `BiometricPrompt` with `BIOMETRIC_STRONG` cipher hardware confirmation.
4. **Subsequent App Opens**: Instead of typing passwords on every app foreground event, biometrics release the encrypted master token from hardware storage.

---

## 4. Multi-Tenant Organization Context Switching

Enterprise executives often oversee multiple organizational units (e.g. "Global HQ" vs. "West Africa Operations").

1. User opens the **Settings / Workspace** tab (`ProfileOrgScreen`).
2. Tapping an alternate organization triggers `switchOrganisation(orgId)`.
3. The client updates `activeOrganisationId` in context and sends `X-Organisation-Id` or calls the backend session re-scoping endpoint.
4. The backend verifies membership in the target organization and returns re-scoped permissions and roles without requiring a full logout.

---

## 5. Remote Session Revocation

Administrators or employees who lose their mobile device can immediately terminate access:
1. User logs into the Web Dashboard (`/settings/security`) or another authorized mobile device.
2. Under **Active Mobile Devices**, finds the lost phone (e.g. "iPhone 15 Pro").
3. Clicks **Revoke Device**.
4. The backend (`MobileDeviceService.revokeDevice`) immediately:
   - Sets `isRevoked: true` on all active sessions in `MobileDeviceSession` (Model 162).
   - Inactivates all push notification tokens in `MobilePushToken` (Model 163).
   - Logs the revocation to `MobileDeviceAuditLog` (Model 170).
5. The next request from the lost device returns `401 Unauthorized`, triggering an immediate local storage wipe and redirection to `LoginScreen`.
