# FlowReach AI — Phase 19: Repository Inspection & Technical Gap Analysis
## Enterprise Customer Support, AI Helpdesk, Knowledge Management, Customer Self-Service Portal & Omnichannel Automation

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 19  
**Document Reference:** `docs/PHASE_19_GAP_ANALYSIS.md`  
**Assessment Date:** November 2026  

---

## 1. Repository Inspection Findings

A thorough inspection of the repository across Phases 1 through 18 reveals that FlowReach AI possesses substantial foundational capabilities that can be directly leveraged and extended for Phase 19:

### 1.1 Existing Foundations from Phases 1–18
1. **Multi-Tenancy & Global Hierarchies (Phases 1 & 18):** `Organisation` (Model 1), `EnterpriseGroup` (Model 216), `OrganisationHierarchy` (Model 217), and `OrganisationUnit` (Model 218). Provides multi-tier tenant isolation, data sharing policies, and department/branch structuring.
2. **Identity & RBAC (Phases 1 & 11):** `User`, `Role`, `UserRole`, `OrganisationMember`, and RFC 6238 TOTP MFA. Provides global authentication, session tokens, and permission-based access control.
3. **Customer Accounts & Basic Support (Phase 8):** `CustomerAccount` (Model 89), `CustomerContact` (Model 90), `CustomerSupportTicket` (Model 95), `CustomerSupportComment` (Model 96), `CustomerKnowledgeArticle` (Model 97), and `CustomerSurvey` (Model 98). Provides basic CS ticketing and knowledge articles.
4. **Omnichannel Messaging & Connectors (Phases 4, 6 & 17):** WhatsApp Cloud API (v20+), Telegram Bot API, SMTP/Nodemailer, and Universal Connector Framework across 9 categories (Twilio, Mailchimp, Slack, Jira, Salesforce, Shopify). Provides message dispatch and webhook receipt pipelines.
5. **AI Agents & Model Registry (Phases 5 & 15):** OpenAI function calling, task-based routing (`gpt-4o` for complex reasoning, `gpt-4o-mini` for fast classification), prompt injection defense, and server-side autonomy controls (Levels 0–4).
6. **Workflow Automation Engine (Phase 5):** `AutomationWorkflow`, DAG execution, step triggers, and approval gates.
7. **White-Label & Custom Domains (Phase 18):** `WhiteLabelAccount`, `WhiteLabelBranding`, `CustomDomain`, and dynamic CSS injection. Enables tenant-branded and white-labeled customer portals.

---

## 2. Reusable Modules & Services

| Existing Module | Reusable Service / Entity | How It Will Be Utilized in Phase 19 |
| :--- | :--- | :--- |
| **`customer-success`** | `CustomerAccount`, `CustomerContact`, `CustomerHealthHistory` | Link support tickets and conversations to existing CRM Customer 360 profiles. |
| **`communication`** | `CommunicationChannelAccount`, `CommunicationConversation` | Shared messaging infrastructure for email, WhatsApp, and Telegram threads. |
| **`integrations`** | `InboundWebhookService`, `UniversalConnectorRegistry` | Verify cryptographic inbound webhooks from external channels and route to tickets. |
| **`intelligence`** | `DynamicModelRegistryService`, `AiPromptScannerService` | AI Helpdesk classification, sentiment analysis, and prompt injection defense. |
| **`workflows`** | `WorkflowExecutionService` | Execute automated ticket routing, escalation alerts, and SLA breach actions. |
| **`global-saas`** | `WhiteLabelManagementService`, `CustomDomainEngineService` | Render branded customer self-service support portals under custom domains. |
| **`security`** | `TenantGuard`, `SecurityAuditService` | Enforce multi-tenant query boundaries and object-level authorization on tickets. |

---

## 3. Missing Functionality (Phase 19 Gaps)

1. **Enterprise Support Department Management:**
   - No dedicated support department structure with team memberships, working hours, skill tags, and department-specific SLA targets.
2. **Intelligent Workload & Skill-Based Assignment:**
   - Existing ticket assignment is manual or round-robin without evaluating agent availability, current active ticket load, language, or expertise.
3. **AI Support Assistant & Helpdesk Classification:**
   - Missing real-time AI intent recognition, confidence scoring, suggested response generation with tone adjustment (professional, technical, friendly), and conversation summarization.
4. **AI Autonomy Governance (Modes A, B, C):**
   - No structured autonomy framework allowing tenants to choose between Mode A (Assistance only), Mode B (Human-supervised automation), and Mode C (Controlled autonomous support) with emergency shutoff switches.
5. **Enterprise Knowledge Management & Semantic Search:**
   - Existing articles lack revision versioning, approval workflows (draft $\rightarrow$ review $\rightarrow$ published $\rightarrow$ archived), semantic chunking/embeddings, and helpfulness analytics.
6. **Customer Self-Service Support Portal:**
   - Missing dedicated, customer-authenticated self-service portal where end-users submit tickets, track status, view public knowledge bases, and submit CSAT reviews.
7. **Omnichannel Unified Support Inbox:**
   - Existing inboxes are fragmented by channel; agents need a single unified queue merging Web Live Chat, Email, WhatsApp, Telegram, and Portal threads with customer identity resolution.
8. **Embeddable Website Live Chat Widget:**
   - No embeddable JavaScript/React live chat widget with visitor identification, typing indicators, AI-first responses, and domain-restricted origins.
9. **Configurable SLA Engine & Business Calendars:**
   - Existing tickets have a static `slaHours` integer. Phase 19 requires working hours, holiday calendar awareness, priority-based first-response/resolution deadlines, and multi-tier breach escalation.
10. **Customer Satisfaction (CSAT) & Experience Feedback:**
    - Missing post-resolution satisfaction surveys, 1–5 star ratings, feedback comments, and recurring complaint topic extraction.

---

## 4. Potential Conflicts & Mitigation Strategies

| Potential Conflict | Risk Description | Architectural Mitigation |
| :--- | :--- | :--- |
| **Dual Ticketing Systems** | Confusion between Phase 8 `CustomerSupportTicket` and new support tickets | Extend and preserve `CustomerSupportTicket` as the core entity, augmenting it with department links, SLA policy relations, and conversation references. Do not create a competing disconnected ticket table. |
| **Channel Duplication** | Overlapping with Phase 6 & 17 communication channels | Route incoming channel webhooks through existing channel accounts into a unified `SupportConversation` entity. |
| **AI Over-Autonomy & Hallucination** | AI promising unauthorized refunds or violating policies | Hardcode server-side safety guardrails: AI is strictly blocked from financial commitments, refund promises, or account ownership changes. |
| **Cross-Tenant Data Exposure** | Knowledge base or customer ticket leakage | Enforce tenant scoping at database, API, Redis cache, and vector retrieval layers. |

---

## 5. Proposed Database Schema Changes (Models 236–255)

The database schema will be extended with 20 dedicated models:
1. `SupportDepartment` (Model 236) — Support functional units (Technical, Billing, Sales, Enterprise).
2. `SupportDepartmentMember` (Model 237) — Agent assignments to departments with roles and skills.
3. `SupportAgentAvailability` (Model 238) — Real-time agent status (`online`, `busy`, `away`, `offline`) and active capacity.
4. `SupportBusinessHours` (Model 239) — Working hours per day of week per department/tenant.
5. `SupportHolidayCalendar` (Model 240) — Non-working holiday dates pausing SLA countdowns.
6. `SupportSlaPolicy` (Model 241) — Multi-tier response and resolution target definitions.
7. `SupportSlaEvent` (Model 242) — Audited SLA milestones (first response, resolution, breach, escalation).
8. `SupportTicketEvent` (Model 243) — Immutable ticket activity timeline (status changes, assignments, edits).
9. `SupportTicketAttachment` (Model 244) — Secure file attachments with MIME validation and size limits.
10. `SupportTicketTag` (Model 245) — Categorical metadata tags for routing and analytics.
11. `SupportTicketTagAssignment` (Model 246) — Pivot table linking tags to tickets.
12. `SupportConversation` (Model 247) — Unified omnichannel conversation thread container.
13. `SupportConversationMessage` (Model 248) — Threaded messages across Live Chat, WhatsApp, Telegram, Email, Portal.
14. `SupportChannelIdentity` (Model 249) — Customer identity mapping across disparate communication channels.
15. `SupportLivechatSession` (Model 250) — Active website live chat sessions, visitor tokens, and browser metadata.
16. `SupportKnowledgeCategory` (Model 251) — Hierarchical knowledge base taxonomy.
17. `SupportKnowledgeArticleVersion` (Model 252) — Historical article revisions and approval audit trail.
18. `SupportKnowledgeFeedback` (Model 253) — Customer helpful/unhelpful votes and search failure logs.
19. `SupportAiConfig` (Model 254) — Tenant AI Helpdesk settings (Autonomy Modes A/B/C, tone, confidence thresholds).
20. `SupportCustomerFeedback` (Model 255) — Post-resolution CSAT surveys, ratings (1–5), and qualitative feedback.

---

## 6. Staged Implementation Plan

- **Stage 1:** Repository inspection and gap analysis (`docs/PHASE_19_GAP_ANALYSIS.md`). *(Completed)*
- **Stage 2:** Database schema expansion (Models 236–255), shared types/constants, and Prisma client generation.
- **Stage 3:** Support departments, business hours, holiday calendars, and ticket assignment engine.
- **Stage 4:** Advanced support ticket lifecycle, activity timeline events, attachments, and tag management.
- **Stage 5:** AI Customer Support Engine (AI Assistant, classification, response generation, autonomy controls A/B/C).
- **Stage 6:** Enterprise Knowledge Base Management (categories, versioning, semantic retrieval, helpfulness tracking).
- **Stage 7:** Customer Self-Service Portal (authenticated ticket tracking, knowledge browsing, white-label branding).
- **Stage 8:** Omnichannel Customer Support & Unified Inbox (Email, WhatsApp, Telegram, Portal, identity resolution).
- **Stage 9:** Website Live Chat Widget system (visitor sessions, typing indicators, embeddable script).
- **Stage 10:** Service Level Agreement (SLA) Engine & automated escalation actions.
- **Stage 11:** Customer Satisfaction (CSAT) feedback and support analytics dashboard.
- **Stage 12:** Frontend Enterprise Support Command Centre (`apps/web/src/pages/EnterpriseSupportPage.tsx`).
- **Stage 13:** Mobile Support Agent integration (`apps/mobile/src/screens/SupportHelpdeskScreen.tsx`).
- **Stage 14:** Comprehensive automated testing suite (unit tests, tenant isolation, SLA math, AI guardrails).
- **Stage 15:** Technical documentation suite in `docs/`, `README.md` update, and git commit.
