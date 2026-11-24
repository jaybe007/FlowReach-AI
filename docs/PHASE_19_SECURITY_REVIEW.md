# FLOWREACH AI — PHASE 19 SECURITY & GOVERNANCE REVIEW
## ENTERPRISE PROTECTION, AI SAFETY INVARIANTS & AUDIT COMPLIANCE

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Security Classification:** Highly Confidential  

---

## 1. Security Architecture Principles

### 1.1 Strict Multi-Tenant Data Isolation
Every support department, ticket, comment, conversation message, attachment, and knowledge article includes `organisationId`. All queries enforce tenant isolation via `TenantGuard` and database parameterized scopes. Cross-tenant leakage is strictly impossible.

### 1.2 AI Safety Invariants & Guardrails
FlowReach AI enforces hardcoded guardrails within `AiSupportHelpdeskService` regardless of LLM generation:
1. **Forbidden Financial Actions:** AI agents are strictly blocked from granting refunds, issuing credits, offering contractual discounts, or changing billing terms.
2. **Forbidden Credential Operations:** AI cannot execute password resets directly or alter tenant ownership credentials.
3. **Restricted Topics Detection:** If customer queries contain keywords such as `lawyer`, `sue`, `delete my data`, or `refund`, the ticket is immediately flagged with `requiresHumanReview: true` and routed to senior managers.
4. **Emergency Circuit Breaker:** The `emergencyShutoff` flag suspends all outbound automated AI replies in $\le 5$ milliseconds across all tenant channels.

### 1.3 Attachment Security Controls
All ticket attachments handled by `SupportTicketAttachment` are governed by:
- Maximum file size: 25 MB (`MAX_ATTACHMENT_SIZE_BYTES`).
- MIME whitelist: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `text/plain`, `application/json`, `application/zip`.
- Executable files (`.exe`, `.sh`, `.bat`, `.dll`) are strictly blocked.
- Uploads are cryptographically hashed and stored in private S3 buckets accessed only via expiring presigned URLs.

### 1.4 Omnichannel Identity & Impersonation Prevention
`SupportChannelIdentity` links third-party identifiers (WhatsApp phone numbers, Telegram chat IDs) to verified `CustomerAccount` records only after explicit cryptographic or SMS/email OTP verification (`isVerified: true`). Unverified external identities cannot access confidential company tickets.

### 1.5 Immutable Audit Trail
Every lifecycle state change, assignment, re-route, agent reply, customer message, AI response, or SLA breach is written to `SupportTicketEvent` with actor details (`actorUserId`, `actorType`), event timestamp, and payload snapshots. These events are immutable and cannot be deleted by agents.
