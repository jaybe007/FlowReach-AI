# FlowReach AI – Phase 12 Webhook Architecture Guide
## Event Catalog, Transactional Outbox, BullMQ Queue, and Delivery Lifecycle

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Webhook Architecture Overview

FlowReach AI employs a decoupled, asynchronous, at-least-once delivery architecture to ensure transactional consistency and high throughput:

```
[ Domain Operation ] ---> ( Writes Entity + IntegrationEventOutbox in DB TX )
                                             |
                                             v
[ Webhook Management Service ] ---> Matches Subscriptions & Creates Deliveries
                                             |
                                             v
[ Redis / BullMQ ] ------------> [ Webhook Delivery Processor (Worker) ]
                                             |
                                             +---> Pre-flight SSRF Validation
                                             +---> Decrypts Secret & Signs HMAC
                                             +---> HTTP POST (10s Timeout)
                                             |
             +-------------------------------+-------------------------------+
             | Success (2xx)                                                 | Failure (4xx/5xx/Timeout)
             v                                                               v
  [ Mark Delivery Success ]                                     [ Exponential Backoff Retry ]
                                                                             |
                                                                (If Retries Exceeded > 5)
                                                                             v
                                                                [ Dead-Letter Queue (DLQ) ]
```

---

## 2. Supported Event Topics

FlowReach AI dispatches webhooks across all major business lifecycle stages:

### CRM & Sales Pipeline
- `lead.created`: Dispatched when a new lead is ingested or discovered.
- `lead.updated`: Dispatched when lead fields change.
- `lead.qualified`: Dispatched when an autonomous AI agent or user qualifies a lead.
- `opportunity.created`: Dispatched when a new deal opportunity is added.
- `opportunity.won`: Dispatched when an opportunity is won.
- `opportunity.lost`: Dispatched when an opportunity is lost.

### Outreach & Communications
- `campaign.started`: Dispatched when an outreach campaign launches.
- `campaign.completed`: Dispatched when all sequence steps finish.
- `message.sent`: Dispatched when an outreach email/message is sent.
- `message.delivered`: Dispatched upon verified delivery receipt.

### Customer Success & Billing
- `customer.created`: Dispatched when an account becomes an active customer.
- `customer.health_changed`: Dispatched when health scores change tiers.
- `support.ticket_created`: Dispatched when a new support case is opened.
- `subscription.created`: Dispatched upon new SaaS plan subscription.
- `payment.succeeded`: Dispatched when invoice payment completes.

---

## 3. Webhook Payload Schema

All webhook deliveries transmit a standard JSON envelope:

```json
{
  "event": "lead.created",
  "eventId": "evt_98765432-1234-abcd-ef01-23456789abcd",
  "timestamp": 1764000000,
  "organisationId": "org_55554444-3333-2222-1111-000000000000",
  "data": {
    "leadId": "lead_12345678",
    "companyName": "Acme Innovations Ltd",
    "contactName": "Amina Bello",
    "email": "amina@acmeinnovations.com",
    "countryCode": "NG",
    "leadScore": 92,
    "status": "QUALIFIED"
  }
}
```

---

## 4. Retry Schedule and Dead-Lettering

If the destination server fails to return an HTTP status code between 200 and 299:
1. **Attempt 1:** Immediate initial dispatch.
2. **Attempt 2:** Retried after 30 seconds.
3. **Attempt 3:** Retried after 2 minutes (120 seconds).
4. **Attempt 4:** Retried after 10 minutes (600 seconds).
5. **Attempt 5:** Retried after 1 hour (3600 seconds).

If all 5 attempts fail, the delivery is marked as `FAILED` and placed in the Dead-Letter Queue (DLQ). The endpoint failure count increments. When an endpoint encounters 10 consecutive delivery failures, its status transitions to `DEGRADED` and an alert is raised in the tenant dashboard.

---

## 5. Manual Replay

Any failed webhook delivery recorded in the Developer Portal can be replayed on demand:
- **API:** `POST /api/integrations/webhooks/deliveries/:id/replay`
- **UI:** Click **Replay Delivery** in the Delivery History table.
- A fresh delivery attempt is scheduled with full cryptographic signing.
