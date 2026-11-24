# FlowReach AI – Phase 12 Integration Troubleshooting Guide
## Debugging Common Integration Issues, Error Codes, and Replay Procedures

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Common Error Codes and Resolutions

### `401 Unauthorized - Invalid API key format`
- **Cause:** Authorization header does not begin with `Bearer fr_live_` or `Bearer fr_tok_`.
- **Resolution:** Verify your request header format. Ensure there are no extra spaces or line breaks:
  `Authorization: Bearer fr_live_1a2b3c4d5e...`

### `401 Unauthorized - API key is expired`
- **Cause:** The API key passed has reached its `expiresAt` timestamp.
- **Resolution:** Navigate to `/developers`, check key expiration date, and generate a new key.

### `403 Forbidden - Insufficient scopes`
- **Cause:** The API key or OAuth token does not include the required scope for the resource (e.g. attempting to create a lead with only `leads:read`).
- **Resolution:** Re-generate the key or request re-authorization with the required write scopes (`leads:write`).

### `400 Bad Request - Target URL resolves to a protected or private destination`
- **Cause:** SSRF protection tripped during webhook endpoint registration.
- **Resolution:** Ensure destination URL is a publicly routable HTTPS address. FlowReach AI strictly blocks `localhost`, `127.0.0.1`, RFC 1918 subnets (`192.168.x.x`, `10.x.x.x`, `172.16.x.x`), and cloud metadata (`169.254.169.254`). For local development, use a tunneling tool such as ngrok or Cloudflare Tunnels.

---

## 2. Webhook Delivery Failures

If outbound webhooks are failing:
1. **Inspect Delivery Log:** Open `/webhooks` in the FlowReach dashboard. Check the HTTP response status code, latency, and response body returned by your receiver.
2. **Review Signature Code:** Ensure your receiver parses the raw request body Buffer before JSON parsing to avoid whitespace/formatting differences affecting the HMAC calculation.
3. **Verify Anti-Replay Clock Drift:** Check that your receiving server's clock is synchronized via NTP.
4. **Perform Manual Replay:** Once receiver issues are resolved, click **Replay Delivery** on any failed attempt to re-dispatch the payload immediately.

---

## 3. CRM Connection Disconnects & Expired Tokens

If an integration status switches to `DEGRADED` or `DISCONNECTED`:
1. Navigate to **Integrations** -> **Installed Apps**.
2. Click **Configure** on the affected app (e.g. HubSpot).
3. Click **Test Connection**.
4. If testing returns token expiration or invalid grant errors, click **Reconnect** to re-authorize the OAuth connection.
