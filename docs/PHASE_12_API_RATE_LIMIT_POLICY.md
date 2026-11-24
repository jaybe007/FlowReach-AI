# FlowReach AI – Phase 12 API Rate Limit Policy
## Rate Limiting Tiers, Quota Headers, and 429 Handling

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Rate Limiting Architecture

FlowReach AI enforces multi-layered rate limiting to protect platform availability, prevent abuse, and ensure predictable performance across all tenants. Rate limits are evaluated using a **sliding window counter** backed by Redis.

---

## 2. Default Rate Limit Tiers

Rate limits vary according to tenant subscription plan and key configuration:

| Tier | Plan Name | Default Rate Limit | Burst Allowance |
| :--- | :--- | :--- | :--- |
| **Starter** | Growth Tier | 60 requests / minute | 100 requests |
| **Professional** | Scale Tier | 300 requests / minute | 500 requests |
| **Enterprise** | Enterprise Dedicated | 1,200 requests / minute | 2,000 requests |
| **Custom** | Partner / High Volume | Negotiated (up to 10k/min) | Configurable |

Individual API keys can also have custom limits assigned (e.g. `rateLimitPerMinute: 120`). The lower of the tenant plan limit and the key limit is enforced.

---

## 3. Rate Limit Response Headers

Every Open API response includes standard rate limit headers:

```http
HTTP/1.1 200 OK
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 114
X-RateLimit-Reset: 1764000060
```

- `X-RateLimit-Limit`: Maximum requests permitted within the 60-second window.
- `X-RateLimit-Remaining`: Number of requests remaining in current window.
- `X-RateLimit-Reset`: Unix timestamp when current window resets.

---

## 4. Handling HTTP 429 (Too Many Requests)

When a client exceeds its rate limit, FlowReach AI responds with HTTP status 429:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 42
Content-Type: application/json

{
  "statusCode": 429,
  "message": "API rate limit exceeded. Please retry after 42 seconds.",
  "error": "Too Many Requests"
}
```

### Client Implementation Recommendation
Clients should implement **exponential backoff with jitter** or directly honor the `Retry-After` header value:

```typescript
if (response.status === 429) {
  const retryAfterSeconds = parseInt(response.headers.get('Retry-After') || '5', 10);
  await new Promise(resolve => setTimeout(resolve, retryAfterSeconds * 1000));
  return retryRequest();
}
```
