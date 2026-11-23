# FLOWREACH AI — PHASE 3 IMPLEMENTATION PLAN
## INTELLIGENT LEAD GENERATION, LEAD SCORING AND ENTERPRISE CRM

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 3 – Intelligent Lead Generation and Enterprise CRM  
**Date:** November 23, 2026  
**Architect:** Principal Enterprise Software Architect & Engineering Team  
**Status:** Approved for Implementation  

---

## 1. EXECUTIVE & COMMERCIAL ARCHITECTURE

FlowReach AI Phase 3 bridges the gap between **commercial discovery** and **revenue acquisition**. While Phase 2 sourced, deduplicated, and verified businesses globally, Phase 3 provides the operational engine that transforms those accounts into organized, scored, and prioritized sales pipeline opportunities.

### Commercial Tenets
1. **Multi-Tenant Sovereign Ownership:** Every lead, contact, pipeline, task, document, and interaction timeline is strictly scoped to `organisationId` with backend-enforced RBAC.
2. **Actionable Intelligence:** Proprietary AI Lead Scoring (0–100) combining rule-based criteria, ICP matching, and LLM reasoning with full evidence auditability.
3. **High-Velocity Sales UX:** Interactive drag-and-drop Kanban pipeline, 360-degree lead touchpoint timeline, omnichannel message drafting, and follow-up alerts.
4. **Strict Compliance & Consent:** Built-in suppression lists, opt-out flags, data minimization, and audit logs respecting GDPR and Nigeria's NDPA.
5. **Phase 4 Readiness:** Clean integration hooks prepared for automated Telegram bot outreach, conversational qualification, and WhatsApp Business API without premature execution.

---

## 2. DATABASE ARCHITECTURE EXTENSION

The PostgreSQL schema (`apps/api/prisma/schema.prisma`) is extended with 13 enterprise CRM models, building seamlessly on Phase 1 (Auth/Tenancy) and Phase 2 (Discovery/Enrichment):

```
+-------------------------------------------------------------------------------------------------+
|                                     FLOWREACH AI CRM DATA MODEL                                 |
+-------------------------------------------------------------------------------------------------+
|                                                                                                 |
|   +-----------------------+               +-----------------------+                             |
|   |    BusinessProfile    |               |     Organisation      |                             |
|   |  (Phase 2 Discovery)  |               |  (Phase 1 Multi-Ten)  |                             |
|   +-----------+-----------+               +-----------+-----------+                             |
|               | 0..1                                  | 1                                       |
|               |                                       |                                         |
|               v                                       v                                         |
|   +---------------------------------------------------------------+     +-------------------+   |
|   |                             Lead                              |<--->|   SalesPipeline   |   |
|   |  - id, orgId, title, email, phone, stageId, pipelineId,       |     |  - id, orgId,     |   |
|   |    leadScore, estimatedValue, customFields, priority, status  |     |    name, isDefault|   |
|   +---+------------------+---------------+--------------------+---+     +---------+---------+   |
|       | 1                | 1             | 1                  | 1                 | 1           |
|       |                  |               |                    |                   v 1..*        |
|       v 1..*             v 0..*          v 1..*               v 0..*    +-------------------+   |
|   +-------------+  +-------------+ +---------------+ +--------------+   |   PipelineStage   |   |
|   | LeadContact |  |  SalesTask  | | Interaction   | |SalesDocument |   |  - id, name,      |   |
|   | - name,     |  | - title,    | | Timeline      | | - fileKey,   |   |    orderIndex,    |   |
|   |   email,    |  |   dueDate,  | | - type,       | |   docType,   |   |    winProbability,|   |
|   |   phone,    |  |   status,   | |   summary,    | |   fileSize   |   |    isWon, isLost  |   |
|   |   isPrimary |  |   priority  | |   outcome     | +--------------+   +-------------------+   |
|   +-------------+  +-------------+ +---------------+                                            |
|                                                                                                 |
|   +---------------------------+   +---------------------------+   +-------------------------+   |
|   |   IdealCustomerProfile    |   |  LeadQualificationAssess  |   |    SalesMessageDraft    |   |
|   |  - targetIndustries,      |   |  - overallScore, fitScore,|   |  - intro, proposal,     |   |
|   |    targetCountries,       |   |    reasoning, evidence,   |   |    follow-up, tone,     |   |
|   |    scoringWeights         |   |    suggestedQuestions     |   |    subject, bodyText    |   |
|   +---------------------------+   +---------------------------+   +-------------------------+   |
|                                                                                                 |
+-------------------------------------------------------------------------------------------------+
```

### Detailed Relational Specifications
1. **`SalesPipeline` & `PipelineStage`**: Multi-pipeline engine supporting custom stages, color coding, probability weighting, and win/loss markers.
2. **`Lead`**: The core CRM entity consolidating company attributes, primary contact, stage position, lead score, financial estimates, and suppression status.
3. **`LeadContact`**: Supports 1-to-N contacts per company with job title, direct email, phone, and communication channel preferences.
4. **`LeadStageHistory`**: Immutable audit trail recording every stage movement, duration in stage, user responsible, and transition notes.
5. **`IdealCustomerProfile` (ICP)**: Organization-specific scoring rules, target sectors, target geographies, and company size preferences.
6. **`LeadQualificationAssessment`**: Detailed AI and rule-based evaluation breakdown with score classifications (`high`, `good`, `moderate`, `low`), supporting evidence, and suggested discovery questions.
7. **`SalesTask`**: Task management with types (`call`, `email`, `meeting`, `follow_up`), priorities, due dates, and completion status.
8. **`CustomerInteraction`**: Omnichannel timeline capturing meetings, notes, calls, emails, status changes, and future bot conversations.
9. **`SalesMessageDraft`**: AI sales assistant communication generator producing introductory, proposal, and follow-up templates across 5 configurable tones.
10. **`CrmDuplicateMatch`**: Intelligent duplicate identification evaluating cross-lead similarity scores with merge audit history.
11. **`SalesDocument`**: Secure sales document repository tracking proposals, contracts, and presentations with tenant-isolated access.
12. **`CrmNotification`**: Internal alert bus for task reminders, assignment alerts, and high-priority lead notifications.

---

## 3. CORE MODULE ARCHITECTURE & REST APIS

Phase 3 is organized into clean NestJS modules within `apps/api/src/modules/crm`:

### 3.1 Pipelines Module (`modules/crm/pipelines`)
- `GET /crm/pipelines`: List all organization sales pipelines with ordered stages.
- `POST /crm/pipelines`: Create custom sales pipeline.
- `GET /crm/pipelines/:id`: Get pipeline details and stage metrics.
- `PATCH /crm/pipelines/:id`: Update pipeline metadata and default status.
- `POST /crm/pipelines/:id/stages`: Add custom stage to pipeline.
- `PATCH /crm/pipelines/stages/:stageId`: Update stage name, color, probability, order index.
- `DELETE /crm/pipelines/stages/:stageId`: Remove stage with lead reassignment guard.

### 3.2 Leads Module (`modules/crm/leads`)
- `POST /crm/leads`: Create new lead manually or from external source.
- `POST /crm/leads/convert-discovery`: Single or bulk conversion of Phase 2 discovered businesses into CRM leads with deduplication protection.
- `POST /crm/leads/import-csv`: Bulk import with column mapping, validation report, and duplicate checking.
- `GET /crm/leads`: Paginated, filtered search (by stage, pipeline, rep, score, tags, country, search query).
- `GET /crm/leads/:id`: Complete 360-degree lead profile (contacts, stage history, tasks, interactions, documents).
- `PATCH /crm/leads/:id`: Update lead attributes, value, priority, or tags.
- `PATCH /crm/leads/:id/stage`: Move lead across pipeline stages, recording stage transition history.
- `PATCH /crm/leads/:id/assign`: Assign or reassign lead to sales rep with notification trigger.
- `POST /crm/leads/:id/suppress`: Mark lead as suppressed (opt-out / do not contact) with compliance reason.
- `DELETE /crm/leads/:id`: Soft delete lead.

### 3.3 Contacts Module (`modules/crm/contacts`)
- `GET /crm/leads/:leadId/contacts`: List all associated contacts.
- `POST /crm/leads/:leadId/contacts`: Create new contact under a lead.
- `PATCH /crm/contacts/:id`: Update contact details or toggle primary status.
- `DELETE /crm/contacts/:id`: Remove contact record.

### 3.4 ICP & Lead Scoring Module (`modules/crm/scoring`)
- `GET /crm/icp`: List organization ICP definitions.
- `POST /crm/icp`: Create or update default ICP profile.
- `POST /crm/leads/:id/score`: Calculate hybrid AI + rule-based lead score (0-100) with detailed reasoning and evidence.
- `POST /crm/leads/:id/qualify`: Generate comprehensive AI qualification assessment (BANT-inspired evaluation with confidence metrics).

### 3.5 Tasks & Follow-Ups Module (`modules/crm/tasks`)
- `GET /crm/tasks`: List user or team tasks filtered by status, priority, due date.
- `POST /crm/tasks`: Create follow-up task or reminder linked to lead.
- `PATCH /crm/tasks/:id`: Update task details, reschedule, or mark completed.
- `DELETE /crm/tasks/:id`: Cancel task.

### 3.6 Interaction Timeline Module (`modules/crm/timeline`)
- `GET /crm/leads/:leadId/timeline`: Paginated interaction history.
- `POST /crm/leads/:leadId/timeline`: Log manual note, call, meeting, or activity.

### 3.7 AI Sales Assistant & Message Drafter (`modules/crm/ai-assistant`)
- `POST /crm/ai-assistant/summarize-lead`: Generate executive briefing note for a lead.
- `POST /crm/ai-assistant/draft-message`: Generate personalized introduction, follow-up, or proposal email across 5 tones.
- `POST /crm/ai-assistant/recommend-actions`: Predict optimal next sales action and timing.

### 3.8 Deduplication & Merging Module (`modules/crm/deduplication`)
- `GET /crm/duplicates`: Detect potential duplicate leads across name, domain, email, and phone.
- `POST /crm/duplicates/merge`: Merge duplicate leads into primary record, combining contact timelines without data loss.

### 3.9 Sales Analytics & Document Management (`modules/crm/analytics` & `modules/crm/documents`)
- `GET /crm/analytics/dashboard`: Real-time pipeline health, stage distribution, conversion rates, and revenue forecasting.
- `POST /crm/leads/:id/documents`: Upload sales proposal, quote, or contract with MIME validation.

---

## 4. FRONTEND ENTERPRISE WORKSPACE (`apps/web`)

The React/Tailwind frontend will be expanded with four enterprise CRM views:
1. **Sales Pipeline Kanban (`/crm/pipeline`)**: Drag-and-drop board organized by pipeline stages, with lead cards showing score badges, deal values, rep avatars, overdue warnings, and stage metrics.
2. **Lead 360 Degree View (`/crm/leads/:id`)**: Split-pane view with left attribute editor (company, contacts, ICP fit, deal value) and right interactive timeline (activities, AI assessment, message drafts, tasks).
3. **Leads Management Table (`/crm/leads`)**: High-density data grid with batch conversion, bulk assignment, advanced multi-column filtering, and CSV import.
4. **Sales Tasks & Follow-Up Calendar (`/crm/tasks`)**: Operational dashboard showing upcoming meetings, calls, and overdue follow-up alerts.
5. **CRM Analytics Dashboard (`/crm/analytics`)**: Visual metrics displaying pipeline conversion rates, rep activity, revenue forecasts, and ICP alignment.

---

## 5. VERIFICATION, QUALITY ASSURANCE & BOUNDARY ENFORCEMENT

1. **Automated Unit & Integration Testing**:
   - Lead creation, business conversion, and duplicate rejection.
   - Dynamic pipeline transitions and stage history tracking.
   - Hybrid lead scoring (rule-based + AI fallback).
   - Task completion and reminder calculation.
   - Backend tenant isolation: verifying that organization B cannot access or modify organization A's leads or contacts.
2. **Strict Development Boundary**:
   - Zero Telegram bot messaging or conversational state machines built (reserved for Phase 4).
   - Zero bulk unsolicited email spamming enabled; all drafts require human review and approval.
   - Stop and wait for explicit Cloud Current approval at Phase 3 conclusion.
