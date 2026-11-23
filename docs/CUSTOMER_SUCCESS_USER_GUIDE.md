# FLOWREACH AI – CUSTOMER SUCCESS & SUPPORT USER GUIDE
## Comprehensive Operations Manual for Customer Success Managers, Support Agents & Clients

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Classification:** Enterprise User & Operations Manual  
**Document:** CUSTOMER_SUCCESS_USER_GUIDE.md  
**Date:** November 23, 2026  

---

## 1. Overview & Architecture

FlowReach AI's Customer Success suite manages the end-to-end post-sale client journey. It ensures that every customer who signs an agreement or wins an opportunity in Phase 7 achieves measurable business value through guided onboarding, continuous health diagnostics, SLA-enforced technical support, and timely contract renewals.

---

## 2. Customer 360 Workspace (`/cs/customers`)

### 2.1 Viewing Customer Profiles
1. Navigate to **Customer Success > Customer 360** in the sidebar.
2. The main directory displays all customer accounts with company name, unique customer number (`CUST-XXXXXXXX`), assigned Customer Success Manager (CSM), current status, and real-time health score.
3. Click any row to open the **Customer 360 Drawer**, showing:
   - **Executive Health Score & Trend:** Categorized as *Excellent*, *Healthy*, *Needs Attention*, *At Risk*, or *Critical*.
   - **Authorized Contacts:** Multiple representatives with assigned portal roles (*admin*, *billing*, *technical*, *viewer*).
   - **10-Stage Onboarding Progress:** Current active stage and percentage completion.
   - **Support History:** Recent open and resolved support tickets.
   - **Contract Renewals & Expansion Pipeline:** Upcoming renewal dates and identified add-on opportunities.

### 2.2 Adding Contacts & Enabling Portal Access
1. Within the customer drawer, navigate to the **Authorized Contacts** section.
2. Click **Add Contact** and provide First Name, Last Name, Email Address, and Phone.
3. Select their **Portal Role**:
   - `admin`: Can submit tickets, view onboarding deliverables, and manage portal contacts.
   - `technical`: Can submit technical bug reports and access troubleshooting guides.
   - `billing`: Can view invoice and contract renewal information.
   - `viewer`: Read-only access to published knowledge articles and ticket updates.

---

## 3. The 10-Stage Enterprise Onboarding Engine

FlowReach AI standardizes enterprise customer onboarding into 10 sequential stages:
1. **Kickoff & Executive Alignment (Milestone):** Introduce CSM, align on business goals, and confirm executive sponsors.
2. **Architecture & Workspace Provisioning:** Configure isolated tenant database schemas, security parameters, and regional hosting.
3. **Security & SSO Configuration:** Establish SAML/OIDC Single Sign-On and Role-Based Access Control rules.
4. **Data Migration & CRM Import (Milestone):** Import legacy leads, contacts, and historical deals without duplication.
5. **Integration & Channel Setup:** Connect Telegram Bot tokens, WhatsApp Business API credentials, and SMTP email gateways.
6. **Core Team Admin Training:** Train system administrators on workflows, user provisioning, and approval inbox cards.
7. **Sales & Marketing User Enablement (Milestone):** Train SDRs and sales reps on discovery, pipeline tracking, and outreach campaigns.
8. **Pilot Testing & Validation:** Conduct end-to-end test sequences and verify lead qualification accuracy.
9. **Full Operational Go-Live (Milestone):** Enable live outbound engagement and production customer communication.
10. **30-Day Value Review & Handover to CSM (Milestone):** Review initial ROI metrics and transition account to recurring CSM stewardship.

---

## 4. Support Desk & SLA Management (`/cs/support`)

### 4.1 SLA Targets by Priority
| Priority | Guaranteed Response Time | Guaranteed Resolution Time |
|---|---|---|
| **Urgent** | Under 30 minutes | 4 hours |
| **High** | Under 2 hours | 12 hours |
| **Medium** | Under 8 hours | 24 hours |
| **Low** | Under 24 hours | 72 hours |

### 4.2 Handling Support Tickets
1. Navigate to **Customer Success > Support & SLAs**.
2. Select a ticket to view the conversation timeline.
3. **AI Triage & Draft:** Click the `AI Triage & Draft` button to automatically:
   - Classify the issue category.
   - Retrieve relevant internal knowledge base articles.
   - Generate technical troubleshooting checklists.
   - Draft a polite, grounded response ready for agent approval.
4. **Internal Notes vs Public Replies:**
   - Check the **Post as Internal Note** box to record private staff notes. Internal notes are **never visible to the client**.
   - Leave the box unchecked to send an official response directly to the client's portal.

---

## 5. Knowledge Base Publisher (`/cs/knowledge`)

1. Navigate to **Customer Success > Knowledge Base**.
2. Click **New Article** to draft documentation in Markdown.
3. Set the appropriate category (*FAQ*, *Troubleshooting*, *Onboarding Guide*, *Product Docs*, *Policy*).
4. Set **Visibility Settings**:
   - `isCustomerVisible: true` makes the article available on the client self-service portal.
   - `isCustomerVisible: false` restricts the article strictly to internal staff.

---

## 6. Retention, Renewals & Expansions

### 6.1 Churn Risk Radar (`/cs/retention`)
- The retention radar automatically identifies accounts experiencing engagement decay (declining health scores, unresolved urgent tickets, negative feedback).
- Each assessment generates an actionable **Recommended Intervention Playbook** (e.g. executive sponsorship check-in, priority engineering fast-track).

### 6.2 Expansion & Upsell Intelligence
- Based on account health and feature usage, the system generates expansion recommendations (*Tier Upgrades*, *Add-on Outbound Packages*).
- Click **Convert to Sales Opportunity** to automatically provision a new opportunity in the Phase 7 sales pipeline.

### 6.3 Contract Renewal Management (`/cs/renewals`)
- Contracts are monitored across 90-day, 60-day, 30-day, 14-day, and 7-day milestones.
- Click **Create Deal Opp** to start renewal discussions in the sales pipeline.
- **Rule of Safety:** The system never automatically renews contracts or bills payment methods without authorized human consent.

---

## 7. Customer Portal Access (`/portal`)

Clients access their secure self-service portal without needing a FlowReach AI staff account:
1. Navigate to `/portal`.
2. Enter the **Customer Number** (`CUST-XXXXXXXX`) and **Authorized Contact Email**.
3. A secure 32-byte cryptographic session token is validated.
4. Clients can:
   - View their live onboarding checklist and completion percentage.
   - Submit support tickets and track responses.
   - Browse published knowledge articles and FAQs.
   - Submit 5-star CSAT and NPS satisfaction feedback.
