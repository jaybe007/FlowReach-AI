# FlowReach AI – Phase 12 API Versioning Policy
## Lifecycle, Deprecation Windows, and Breaking Change Management

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Versioning Strategy

FlowReach AI employs **URI Path Versioning** for all public developer APIs:

```
https://api.flowreach.ai/api/v1/leads
```

- Major versions are represented directly in the path (`/v1/`, `/v2/`).
- Minor, non-breaking enhancements and backwards-compatible additions do not alter the URI.

---

## 2. Breaking vs Non-Breaking Changes

### Non-Breaking Changes (Released without version bump)
- Adding new endpoints (e.g. `POST /api/v1/proposals`).
- Adding new optional query parameters.
- Adding new fields to response JSON payloads.
- Adding new event topics to the webhook catalog.
- Modifying rate limit ceilings upwards (more generous limits).

### Breaking Changes (Requires new major version e.g. `/v2/`)
- Renaming or deleting an existing endpoint.
- Renaming or removing a field from request or response bodies.
- Changing the HTTP status code of an existing response.
- Changing required authentication types or scopes for an existing endpoint.
- Changing URL parameter formats.

---

## 3. Deprecation Policy & SLA

When a major API version is slated for deprecation:
1. **Notice Period:** Minimum of **12 months** written advance notice before any major API version is sunset.
2. **Deprecation Headers:** The sunsetting version will return standard HTTP deprecation headers:
   ```http
   Deprecation: @1764000000
   Sunset: Wed, 24 Nov 2027 00:00:00 GMT
   Link: <https://docs.flowreach.ai/api/migration-v2>; rel="sunset"
   ```
3. **Developer Communication:** Automated notifications are dispatched to registered developer portal contacts and tenant administrators whose applications actively invoke the deprecated version.
