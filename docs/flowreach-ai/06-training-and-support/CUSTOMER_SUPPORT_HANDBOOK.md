# FlowReach AI — Customer Support Handbook

> **Document Reference:** `FR-DOC-SUP-002` | **Version:** `1.0.0-stage7` | **Status:** `Draft — Stage 7 Review Edition`  
> **Product:** FlowReach AI — *Discover. Connect. Automate. Grow.*  
> **Owner & Intellectual Property Holder:** Cloud Current International Limited  
> **Audience:** Customer Support Agents, Support Leads, Customer Success Managers, Cloud Current Tier 2/3 Escalation Engineers  
> **Canonical Source:** `docs/flowreach-ai/06-training-and-support/CUSTOMER_SUPPORT_HANDBOOK.md`  
> **Last Updated:** 2026-12-04

---

## Table of Contents

1. [Document Metadata & Revision History](#1-document-metadata--revision-history)
2. [Support Workspaces Overview (`/cs/support` vs. `/support`)](#2-support-workspaces-overview-cssupport-vs-support)
3. [Ticket Triage, SLA Business Hours & Escalation Workflow](#3-ticket-triage-sla-business-hours--escalation-workflow)
4. [Operating Support AI Safely (Modes A, B, C & Emergency Shutoff)](#4-operating-support-ai-safely-modes-a-b-c--emergency-shutoff)
5. [Knowledge Base Management & Deflection Tracking](#5-knowledge-base-management--deflection-tracking)
6. [Audited Cross-Tenant Support & Impersonation Governance](#6-audited-cross-tenant-support--impersonation-governance)
7. [Handling High-Priority Security, Account & Privacy Tickets](#7-handling-high-priority-security-account--privacy-tickets)
8. [Tier 1–3 Support Escalation Matrix](#8-tier-13-support-escalation-matrix)

---

## 1. Document Metadata & Revision History

| Field | Value |
| :--- | :--- |
| Document ID | `FR-DOC-SUP-002` |
| Publication Track | `06-training-and-support/` (Stage 7 Deliverable 2 of 4) |
| Companion Guides | [Troubleshooting & FAQ Guide](./TROUBLESHOOTING_AND_FAQ_GUIDE.md) (`FR-DOC-SUP-003`), [Platform Admin Manual](../03-administrator-guides/PLATFORM_ADMINISTRATOR_MANUAL.md) |

| Version | Date | Author / Role | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0-stage7` | 2026-12-04 | Support Operations & Audit | Initial Stage 7 Customer Support Handbook grounded in Phase 8, Phase 19, and Phase 22 support/impersonation services. |

---

## 2. Support Workspaces Overview (`/cs/support` vs. `/support`)

FlowReach AI provides two complementary support surfaces in the Web Workspace:

| Workspace | Route | Sidebar Location | Key Implemented Capabilities |
| :--- | :--- | :--- | :--- |
| **Customer Success Support & SLAs** (Phase 8) | `/cs/support` & `/cs/knowledge` | `Customer Success & Retention` -> `Support & SLAs` / `Knowledge Base` | Customer account-linked support tickets (`CustomerSupportTicket`), comments, SLA tracking, customer surveys, knowledge articles, and public token portal (`/portal`). |
| **Enterprise Support Command Centre** (Phase 19) | `/support` *(also `/helpdesk`, `/support-centre`)* | Direct URL *(not currently listed in Sidebar)* | Support Departments (`SupportDepartment`), agent availability & workload/skill routing, Business Hours & Holiday Calendars (pausing SLA clocks off-hours), Omnichannel Unified Inbox (`SupportConversation`: LiveChat, Email, WhatsApp, Telegram, Portal), LiveChat widget sessions (`SupportLivechatSession`), Support AI Modes A/B/C with emergency shutoff, and CSAT feedback (`SupportCustomerFeedback`). |
| **Commercial Portal Support Queue** (Phase 22) | `/self-service` (customer) & `/admin/console` -> `Support SLA Queue` (`SUPER_ADMIN`) | Direct URL / `SaaS Admin Console` | Commercial billing/subscription tickets (`CustomerCommercialTicket`) with `portal:support:manage`. *(Subject to `LIM-API-01` prefix remediation.)* |

---

## 3. Ticket Triage, SLA Business Hours & Escalation Workflow

### Procedure 3.1 — Triage, Respond & Resolve a Customer Support Ticket
1. **Who Can Perform:** Support Agents (`SupportDepartmentMember`), `MANAGER`, `ORG_ADMIN`, `ORG_OWNER` (or custom support roles).
2. **Required Permissions:** Active tenant membership (`SupportController` / `CustomerSuccessController`); `portal:support:manage` for commercial portal tickets.
3. **Prerequisites:** Support departments, business hours, holiday calendars, and `SupportSlaPolicy` targets configured.
4. **Exact Navigation:** Sidebar -> **Customer Success & Retention** -> **Support & SLAs** (`/cs/support`) or direct URL `/support`.
5. **Step-by-Step Instructions:**
   1. Open incoming tickets ordered by SLA breach proximity and priority (`P1/Critical` through `P4/Low`).
   2. Verify the customer's organisation context (`Customer 360` at `/cs/customers`) and recent `AuditLog` / billing status.
   3. Classify the ticket category, apply relevant `SupportTicketTag` labels, and attach diagnostic files if needed (`SupportTicketAttachment`).
   4. Draft and send a clear, accurate response (or review an AI-suggested draft in Mode A before clicking Send).
   5. Update ticket status (`waiting_customer`, `escalated`, or `resolved`) — SLA timers automatically pause outside configured `SupportBusinessHours` and `SupportHolidayCalendar` dates.
   6. Upon resolution, trigger CSAT survey collection (`SupportCustomerFeedback`, 1–5 rating) and link/update a Knowledge Base article if the issue is repeatable.
6. **Expected Result:** Full `SupportTicketEvent` and `SupportSlaEvent` audit trail recorded cleanly with zero missed SLA escalations.
7. **Possible Errors:** Ticket belongs to a different tenant or requires billing refund/override authority outside Support's role.
8. **Resolution Procedures:** Never share data across tenants; route financial adjustments to `FINANCE_ADMIN` or Cloud Current `SUPER_ADMIN` Maker-Checker queue.

---

## 4. Operating Support AI Safely (Modes A, B, C & Emergency Shutoff)

Controlled via `SupportAiConfig` inside `/support`:
- **Recommended Operating Mode — Mode A (Human-Reviewed Drafts Only):** Forces `requiresHumanReview = true` on every response. Agents verify factual accuracy before sending.
- **Mode B / Mode C (Auto-Reply):** Permitted only for explicitly allowlisted low-risk categories meeting `confidenceThreshold` with zero restricted keywords.
- **Emergency Shutoff Procedure:** If AI responses ever misclassify an outage or sensitive customer complaint, toggle **Emergency Shutoff** immediately in `/support`. `AiSupportHelpdeskService` instantly halts all automated replies across the tenant.
- *(Accuracy Reminder: `AiSupportHelpdeskService` currently operates via deterministic keyword classification and structured templates rather than live LLM generation — agents should always personalise Mode A drafts before sending.)*

---

## 5. Knowledge Base Management & Deflection Tracking

- **Navigation:** Sidebar -> **Customer Success & Retention** -> **Knowledge Base** (`/cs/knowledge`) and `/support` Knowledge tab.
- **Best Practices:** Maintain versioned articles (`SupportKnowledgeArticleVersion`) organised by `SupportKnowledgeCategory`, track helpfulness votes (`SupportKnowledgeFeedback`), and link articles to frequently logged issues from [`TROUBLESHOOTING_AND_FAQ_GUIDE.md`](./TROUBLESHOOTING_AND_FAQ_GUIDE.md).

---

## 6. Audited Cross-Tenant Support & Impersonation Governance

When Cloud Current Support (`SUPER_ADMIN`) must investigate an issue inside a customer's workspace:
1. Obtain documented customer consent linked to a support ticket number.
2. Open **SaaS Admin Console** (`/admin/console`) -> **Impersonation & Audit** (`AdminImpersonationService`) and start a time-bounded session (**5–60 minutes**, defaulting to **30 minutes**, preferring `READ_ONLY` over `ASSISTED_SUPPORT`).
3. Record exact reason and terminate the session immediately after diagnosis.
4. For any commercial mutation (credit note, subscription override, licence revocation), submit a **Maker-Checker** request (`/admin/console` -> **Maker-Checker**) requiring sign-off from a second distinct `SUPER_ADMIN`.
5. *(Current Limitation `LIM-SEC-03`: Impersonation sessions create the required audit ledger record, while auth JWT token swapping is not yet wired.)*

---

## 7. Handling High-Priority Security, Account & Privacy Tickets

| Ticket Type | First-Line Support Action | Escalation Path |
| :--- | :--- | :--- |
| **Account Locked (Brute Force)** | Confirm 5 failed login attempts triggered the automatic 15-minute lock (`AuthService`). Advise user to wait 15 minutes or use `/forgot-password`. | Escalate to `ORG_ADMIN` / SecOps if unauthorized credential-stuffing is suspected (`/security` -> `Threat Alerts`). |
| **Lost TOTP MFA Device** | Instruct user to sign in with one of their **8 saved single-use recovery codes**. | If all recovery codes are lost, verify identity out-of-band before escalating to Platform Admin. |
| **NDPA / GDPR Data Export or Erasure Request** | Direct `ORG_OWNER`/`ORG_ADMIN` to `/security` -> **Privacy & DSR** to log the statutory 30-day request (`DataPrivacyDsrService`). | Track completion strictly within the 30-day `dueAt` SLA. |
| **Suspected Prompt Injection or Webhook SSRF Block** | Inspect `/security` -> `Threat Alerts` (`AI_PROMPT_INJECTION_DETECTED`) or verify webhook target is a public HTTPS URL (not localhost/RFC 1918). | Escalate confirmed abuse to Cloud Current SecOps. |

---

## 8. Tier 1–3 Support Escalation Matrix

| Tier | Team | Scope of Ownership |
| :---: | :--- | :--- |
| **Tier 1** | Frontline Support / Helpdesk | Login help, workspace navigation, role questions, Discovery/CRM usage, Knowledge Base deflection, basic ticket triage. |
| **Tier 2** | Customer Success / Solutions Engineering | Channel setup (Telegram BotFather, SMTP SPF/DKIM/DMARC, Meta WhatsApp v20), payment gateway keys (Paystack/Stripe/Flutterwave), Workflow Visual Designer, Billing/Tax rules (`MANUAL_ENGINE`). |
| **Tier 3** | Cloud Current Core Engineering & SRE | Code defects & platform backlog items (`LIM-API-01` double `/api/v1` prefixes, `LIM-WEB-01` AI Studio auth headers, `LIM-WEB-02` `/portal` route shadow, `LIM-WRK-01` BullMQ workers, `LIM-INF-02` AWS Terraform, native mobile builds). |

---
*Copyright © Cloud Current International Limited. All rights reserved. FlowReach AI — Discover. Connect. Automate. Grow.*
