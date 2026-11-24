# FlowReach AI – Phase 12 OAuth 2.0 Integration Guide
## RFC 6749 Authorization Server, PKCE (RFC 7636), and Token Management

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. OAuth 2.0 Endpoints Overview

FlowReach AI provides a full RFC 6749 compliant OAuth 2.0 Authorization Server supporting the following endpoints:

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/oauth/authorize` | `GET` | User authorization endpoint (initiates consent & returns auth code). |
| `/oauth/token` | `POST` | Token exchange endpoint (`authorization_code`, `client_credentials`, `refresh_token`). |
| `/oauth/revoke` | `POST` | Revokes an issued access or refresh token (RFC 7009). |
| `/oauth/introspect` | `POST` | Inspects token metadata and active status (RFC 7662). |

---

## 2. Registering an OAuth Application

1. In the FlowReach AI dashboard, navigate to **Enterprise Integrations** -> **Developer Portal** -> **OAuth Apps**.
2. Click **Register Application**.
3. Provide application details:
   - **Client Name:** e.g. `Zapier FlowReach Connector`
   - **Redirect URIs:** e.g. `https://zapier.com/dashboard/auth/oauth/return/App12345/`
   - **Allowed Scopes:** e.g. `leads:read leads:write opportunities:read`
   - **Client Type:** `confidential` (for backend servers) or `public` (for SPAs / mobile apps).
4. Save the generated `clientId` (`fr_app_...`) and `clientSecret` (`fr_sec_...`).

---

## 3. Authorization Code Grant Flow with PKCE

For public clients (or enhanced security on confidential clients), PKCE with `S256` is strictly supported:

### Step 1: Redirect User to Consent Screen
Direct the user's browser to `/oauth/authorize`:
```http
GET /oauth/authorize?response_type=code
  &client_id=fr_app_1a2b3c4d5e6f
  &redirect_uri=https%3A%2F%2Fyourapp.com%2Fcallback
  &scope=leads%3Aread%20opportunities%3Aread
  &state=xyz987
  &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
  &code_challenge_method=S256 HTTP/1.1
Host: api.flowreach.ai
```

### Step 2: Receive Authorization Code
Upon user approval, FlowReach AI redirects to your registered callback URL with a single-use, 10-minute code:
```
https://yourapp.com/callback?code=fr_code_abc123456789&state=xyz987
```

### Step 3: Exchange Code for Access & Refresh Tokens
POST to `/oauth/token`:
```http
POST /oauth/token HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code=fr_code_abc123456789
&client_id=fr_app_1a2b3c4d5e6f
&client_secret=fr_sec_987654321fedcba
&redirect_uri=https%3A%2F%2Fyourapp.com%2Fcallback
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

**Token Response:**
```json
{
  "access_token": "fr_tok_4e5d6c7b8a...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "fr_ref_1a2b3c4d5e...",
  "scope": "leads:read opportunities:read"
}
```

---

## 4. Refresh Token Rotation

When the access token expires after 1 hour (3600s), exchange the refresh token:
```http
POST /oauth/token HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token
&refresh_token=fr_ref_1a2b3c4d5e...
&client_id=fr_app_1a2b3c4d5e6f
&client_secret=fr_sec_987654321fedcba
```

FlowReach AI rotates both the access token and the refresh token upon every refresh operation. The old refresh token is immediately invalidated.

---

## 5. Token Revocation & Introspection

### Revoking a Token
```http
POST /oauth/revoke HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/x-www-form-urlencoded

token=fr_tok_4e5d6c7b8a...
```

### Introspecting a Token
```http
POST /oauth/introspect HTTP/1.1
Host: api.flowreach.ai
Content-Type: application/x-www-form-urlencoded

token=fr_tok_4e5d6c7b8a...
```
**Response:**
```json
{
  "active": true,
  "scope": "leads:read opportunities:read",
  "client_id": "fr_app_1a2b3c4d5e6f",
  "sub": "user-uuid-1234",
  "organisation_id": "org-uuid-5678"
}
```
