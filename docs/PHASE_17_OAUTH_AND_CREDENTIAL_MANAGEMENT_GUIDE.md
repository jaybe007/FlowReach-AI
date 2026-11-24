# Phase 17: OAuth 2.0 PKCE & Credential Management Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** OAuth Client Manager (`OAuthClientManagerService`)  

---

## 1. OAuth 2.0 with PKCE (Proof Key for Code Exchange)

FlowReach AI enforces RFC 7636 (PKCE) for all third-party OAuth 2.0 integrations to protect against authorization code interception attacks.

```
FlowReach Backend                Browser Client               Third-Party Provider (e.g. Salesforce)
       │                                │                                    │
       ├─ Generate PKCE & State ───────>│                                    │
       │  (code_verifier, S256 challenge)│                                   │
       │                                ├─ Redirect with code_challenge ────>│
       │                                │                                    │
       │                                │<─ User Consents & Redirects back ──┤
       │                                │   with auth code & state           │
       │<─ Submit auth code & state ────┤                                    │
       │                                                                     │
       ├─ Token Exchange (auth code + code_verifier) ───────────────────────>│
       │                                                                     │
       │<─ Encrypted Access Token & Refresh Token Returned ──────────────────┤
       │
       └─ Store in AES-256-GCM Vault
```

---

## 2. PKCE Parameters & Generation

1. **Code Verifier:** Cryptographically random 32-byte string encoded in base64url format:
   ```typescript
   const codeVerifier = crypto.randomBytes(32).toString('base64url');
   ```
2. **Code Challenge:** SHA-256 hash of the code verifier, base64url-encoded:
   ```typescript
   const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
   ```
3. **State Parameter:** Cryptographic nonce preventing Cross-Site Request Forgery (CSRF).

---

## 3. Automated Token Refresh Rotation

- The system continuously evaluates `tokenExpiresAt` on active accounts.
- When an access token is within 15 minutes of expiration, the background worker invokes `refreshAccessToken(accountId)`.
- The refresh token is presented to the provider token endpoint, a new access token is received, and the record is re-encrypted with an updated expiration timestamp.

---

## 4. Hardware-Backed AES-256-GCM Vaulting

- Encryption uses AES-256-GCM with a 16-byte random Initialization Vector (IV) and a 16-byte authentication tag.
- Serialized storage format: `ivHex:authTagHex:encryptedPayloadHex`.
- Any tampering with the ciphertext causes authentication tag mismatch and immediate decryption failure.
