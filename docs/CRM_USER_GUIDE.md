# FLOWREACH AI – ENTERPRISE CRM USER GUIDE
## Comprehensive Guide to Lead Generation, Sales Pipelines, and AI-Powered CRM Operations

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Audience:** Sales Representatives, Account Executives, Sales Managers, Operations Administrators  

---

## 1. INTRODUCTION

Welcome to the FlowReach AI Enterprise CRM Workspace. The FlowReach AI CRM bridges prospective businesses discovered across global markets (Phase 2) with structured, qualified, and automated sales execution (Phase 3).

Whether you are targeting international enterprise accounts or regional commercial services, FlowReach AI provides an omnichannel customer platform designed to maximize closing velocity and reduce administrative burden through artificial intelligence.

---

## 2. NAVIGATION & WORKSPACE LAYOUT

From the left sidebar, navigate to the **Sales & CRM** section:

1. **Sales Pipelines (`/crm/pipelines`):** Visual drag-and-drop Kanban board representing your team's deal flow.
2. **Lead Management (`/crm/leads`):** High-density table view with search, filtering, priority badges, deal values, and bulk actions.
3. **Follow-ups & Tasks (`/crm/tasks`):** Unified activity roster showing pending, in-progress, and overdue client tasks.
4. **CRM Analytics (`/crm/analytics`):** Real-time pipeline performance, conversion rates, and sales rep leaderboards.
5. **Deduplication (`/crm/deduplication`):** Detection and non-destructive merging of duplicate business records.

---

## 3. CONVERTING DISCOVERED PROSPECTS INTO CRM LEADS

FlowReach AI allows you to convert business profiles discovered in the **Discovery Studio** (`/discovery`) or saved in **Saved Leads** (`/discovery/saved`) directly into CRM opportunities:

### Single Lead Conversion
1. Open any business profile in Discovery Studio.
2. Click the **"Convert to CRM Lead"** button in the header.
3. FlowReach AI automatically:
   - Links the discovered `BusinessProfile` to a new `Lead` entity.
   - Assigns the initial stage in your default Sales Pipeline (e.g. *New Lead*).
   - Inherits verified website, contact telephone, email, and geographic location.
   - Calculates the initial AI Heuristic Score (0–100) based on your Ideal Customer Profile.
   - Logs an audit entry in the activity timeline.

### Duplicate Prevention
If a business profile has already been converted into a CRM lead by any team member in your organisation, the system will prevent duplicate creation and automatically direct you to the existing active record.

---

## 4. MANAGING SALES PIPELINES (KANBAN BOARD)

The **Sales Pipelines** view (`/crm/pipelines`) displays deals across customizable stages:

### Default Pipeline Stages:
- **New Lead:** Initial unqualified prospect (Win Probability: 10%).
- **Contacted:** Initial outreach delivered (Win Probability: 20%).
- **Qualified:** Budget, authority, and need verified (Win Probability: 40%).
- **Meeting Scheduled:** Discovery demo or strategy session booked (Win Probability: 50%).
- **Proposal Sent:** Commercial proposal or quotation delivered (Win Probability: 70%).
- **Negotiation:** Contract terms under commercial review (Win Probability: 85%).
- **Closed Won:** Contract signed, revenue realized (Win Probability: 100%).
- **Closed Lost:** Deal discontinued or lost to competitor (Win Probability: 0%).

### Moving Leads Between Stages:
- Click **"Next &rarr;"** or **"&larr; Prev"** on any lead card to advance or return a lead.
- The system automatically captures stage transitions in `LeadStageHistory`, logging the timestamp, transition duration, and performer.

---

## 5. 360-DEGREE LEAD VIEW & CONTACT MANAGEMENT

Clicking any lead in the Kanban board or Leads table opens the **Lead Detail Workspace** (`/crm/leads/:id`):

### 5.1 Left Column: Company & Multi-Contact Details
- **Contact Details:** One-click links for verified business phone, email, website, and physical address.
- **Multiple Contacts:** A lead can have multiple linked individuals (Managing Director, Head of Procurement, Technical Lead). The primary decision-maker is clearly badged.
- **AI Score Breakdown:** View the exact factors contributing to the 0–100 score (Industry Fit, Geographic Fit, Verified MX Records, Phone Accessibility).

### 5.2 Right Column: Interactive Tabs

#### Tab 1: Activity Timeline
Log client touchpoints across channels:
- **Call:** Record outcome of phone consultations.
- **Email:** Log outbound email discussions.
- **Meeting:** Record strategy demos or board meetings.
- **Note:** Internal collaboration notes for colleagues.

#### Tab 2: AI Sales Assistant
- **AI Executive Briefing:** Instant 3-sentence summary of the company, deal size, priority, and recommended next action.
- **AI Sales Pitch Generator:** Automatically generate personalized copy:
  - **Message Types:** Cold Introductory Email, Follow-up Note, Proposal Cover Letter.
  - **Tones:** Professional, Formal, Friendly, Concise, Persuasive.
  - One-click copy to clipboard for immediate sending.

#### Tab 3: AI Lead Qualification (BANT)
- Run heuristic or GPT-4o-mini qualification assessing:
  - **Budget:** Does estimated deal value align with industry standards?
  - **Authority:** Are decision-makers identified?
  - **Need:** Do business attributes match automation offerings?
  - **Timeline:** Expected closing dates and sales cycle urgency.

#### Tab 4: Tasks & Follow-ups
- Schedule phone calls, contract follow-ups, or demo meetings with specific due dates.
- Overdue tasks trigger visual alerts and notification warnings.
- Check the box next to any task to immediately mark it completed.

#### Tab 5: Sales Documents Repository
- Attach proposals, formal quotations, implementation roadmaps, or MSA agreements.
- Supports PDF, Microsoft Word, Excel, PowerPoint, Text, and image assets.
- Automatically audits file size, upload user, and timestamps.

---

## 6. DUPLICATE DETECTION AND MERGING

Duplicate records inflate pipeline values and cause conflicting sales outreach. The FlowReach AI **Deduplication Engine** (`/crm/deduplication`) provides automated hygiene:

1. Click **"Run Duplicate Scan"** to evaluate your database.
2. The engine analyzes:
   - Exact and normalized website domain matches (`flowreach.ai` vs `www.flowreach.ai`).
   - Cleaned international phone number matches.
   - Direct business email address matches.
   - Normalized company name strings.
3. Review detected pairs side-by-side with match confidence scores.
4. Click **"Merge Records"**:
   - The primary record is preserved.
   - All contacts, tasks, interaction history, documents, and missing profile attributes are transferred into the primary record.
   - The duplicate lead is safely purged from the database.
   - An audit interaction is logged in the primary lead's timeline.

---

## 7. REAL-TIME CRM ANALYTICS

Access the **CRM Analytics** dashboard (`/crm/analytics`) for executive visibility:

- **Key Metrics:** Total active leads, qualified percentage, total pipeline value, closed revenue, and win rate.
- **Stage Distribution Funnel:** Visual breakdown of leads and revenue across every stage in your pipeline.
- **Industry Breakdown:** Identify top-performing business sectors.
- **Sales Rep Leaderboard:** Track leads assigned, won deals, and revenue generated per team member.

---

## 8. SECURITY AND TENANT PRIVACY

- FlowReach AI strictly isolates all CRM data per organisation.
- Members cannot see, search, or access leads, pipelines, contacts, or documents belonging to other tenant organisations.
- Permissions are enforced on all actions: only members with `LEADS_WRITE` can create or merge leads, and only `PIPELINES_MANAGE` can configure stage rules.
