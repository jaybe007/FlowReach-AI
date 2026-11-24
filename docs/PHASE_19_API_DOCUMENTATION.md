# FLOWREACH AI — PHASE 19 API SPECIFICATION
## ENTERPRISE CUSTOMER SUPPORT & AI HELPDESK REST ENDPOINTS

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Base Path:** `/api/v1/support`  
**Authentication:** Bearer JWT + Tenant Header (`x-tenant-id`)  

---

## 1. Endpoints Overview

### Overview & Metrics
- `GET /api/v1/support/metrics/overview`: Returns helpdesk volume, CSAT score, deflection rate, and SLA performance.

### Department & Agent Management
- `POST /api/v1/support/departments`: Create new functional support unit.
- `GET /api/v1/support/departments`: List active or all support departments.
- `GET /api/v1/support/departments/:id`: Retrieve department details and member matrix.
- `PATCH /api/v1/support/departments/:id`: Update department properties.
- `DELETE /api/v1/support/departments/:id`: Remove or deactivate support department.
- `POST /api/v1/support/departments/:id/members`: Add agent with skill tags and concurrency limit.
- `DELETE /api/v1/support/departments/:id/members/:userId`: Remove agent from department.
- `PUT /api/v1/support/agents/availability`: Update agent shift status (`online`, `busy`, `away`, `offline`).
- `GET /api/v1/support/agents/available`: List available agents with capacity.

### Business Operating Hours & Holidays
- `POST /api/v1/support/business-hours`: Register weekly shift hours and timezone.
- `GET /api/v1/support/business-hours`: Retrieve business hour configurations.
- `POST /api/v1/support/holidays`: Register national or regional holiday calendar.
- `GET /api/v1/support/holidays`: List holiday calendars.

### Support Ticket Operations
- `POST /api/v1/support/tickets`: Create enterprise support ticket (`TICK-XXXX`).
- `GET /api/v1/support/tickets`: Query ticket queue with pagination and multi-attribute filters.
- `GET /api/v1/support/tickets/:id`: Fetch ticket details, comments, attachments, and timeline events.
- `PATCH /api/v1/support/tickets/:id`: Update status, priority, or resolution notes.
- `POST /api/v1/support/tickets/:id/comments`: Post agent reply or private internal note.
- `POST /api/v1/support/tickets/:id/attachments`: Upload verified ticket attachment.
- `POST /api/v1/support/tickets/:id/assign`: Assign ticket to an agent.
- `POST /api/v1/support/tickets/:id/auto-assign`: Trigger workload- and skill-based auto-routing.
- `POST /api/v1/support/tickets/:id/escalate`: Escalate ticket priority and assign to higher tier.
- `POST /api/v1/support/tickets/merge`: Merge duplicate source ticket into target ticket.

### AI Customer Support & Autonomy Engine
- `GET /api/v1/support/ai/config`: Retrieve tenant AI autonomy mode, tone, and guardrails.
- `PATCH /api/v1/support/ai/config`: Update autonomy mode (A/B/C) and confidence threshold.
- `POST /api/v1/support/ai/emergency-shutoff`: Instantly disable or resume autonomous AI customer operations.
- `POST /api/v1/support/ai/classify`: Classify ticket category, priority, sentiment, and intent.
- `POST /api/v1/support/ai/draft-response`: Generate knowledge-grounded AI reply draft.
- `POST /api/v1/support/ai/triage/:ticketId`: Execute end-to-end classification and autonomous reply pipeline.

### Knowledge Base Management
- `POST /api/v1/support/knowledge/categories`: Create category in KB taxonomy.
- `GET /api/v1/support/knowledge/categories`: List category hierarchy.
- `POST /api/v1/support/knowledge/articles`: Publish article with version 1 audit.
- `PATCH /api/v1/support/knowledge/articles/:id`: Update article content and increment version number.
- `GET /api/v1/support/knowledge/articles/:slug`: Retrieve article with full revision history.
- `GET /api/v1/support/knowledge/search`: Full-text/semantic query against knowledge articles.
- `POST /api/v1/support/knowledge/feedback`: Cast helpfulness vote and deflection feedback.
- `GET /api/v1/support/knowledge/deflection-analytics`: Calculate deflection rate and view telemetry.

### Omnichannel & Live Chat
- `POST /api/v1/support/omnichannel/conversations`: Start or lookup conversation thread.
- `GET /api/v1/support/omnichannel/conversations`: List active unified inbox threads.
- `POST /api/v1/support/omnichannel/messages`: Send agent/customer message across any channel.
- `POST /api/v1/support/omnichannel/identities`: Link customer identity across WhatsApp, Telegram, Email, Livechat.
- `POST /api/v1/support/livechat/session`: Initiate visitor session token for website widget.
- `POST /api/v1/support/livechat/message`: Post visitor message.
- `GET /api/v1/support/livechat/:sessionToken/messages`: Retrieve livechat transcript.
- `POST /api/v1/support/livechat/escalate`: Convert livechat conversation into formal support ticket.

### SLA & Customer Satisfaction (CSAT)
- `POST /api/v1/support/sla/policies`: Configure SLA deadline policy.
- `GET /api/v1/support/sla/policies`: List tenant SLA policies.
- `GET /api/v1/support/sla/evaluate/:ticketId`: Evaluate elapsed working hours and breach status.
- `POST /api/v1/support/csat/feedback`: Customer submits 1–5 star rating and comment.
- `POST /api/v1/support/csat/investigate`: Log management investigation notes on a low CSAT score.
- `GET /api/v1/support/csat/metrics`: Retrieve CSAT average, breakdown, and complaint metrics.

### Customer Self-Service Portal
- `POST /api/v1/support/portal/tickets`: Customer creates self-service support ticket.
- `GET /api/v1/support/portal/tickets`: List customer's own tickets.
- `GET /api/v1/support/portal/tickets/:ticketId`: View ticket details and public discussion.
- `POST /api/v1/support/portal/tickets/:ticketId/reply`: Customer replies to open or waiting ticket.
- `GET /api/v1/support/portal/branding`: Retrieve tenant portal branding (integrating Phase 18 White-Label).
