# FlowReachAI - CRM & Lead Management Architecture

**Document Reference:** CC-CRM-008  
**Project Owner:** Cloud Current International Limited  
**Status:** Approved for Architectural Baseline  

---

## 1. CRM Lifecycle & Core Value Architecture

FlowReachAI's embedded CRM is designed specifically for high-velocity conversational sales. Unlike bloated legacy CRMs, it tightly couples **lead discovery**, **Telegram chat histories**, **AI engagement logs**, and **sales follow-up tasks** into an intuitive, responsive interface.

```mermaid
stateDiagram-v2
    [*] --> NEW : Discovery Import / Inbound Telegram Chat
    
    NEW --> CONTACTED : Outbound Message / Automated Greeting Sent
    
    CONTACTED --> QUALIFIED : AI / Sales Rep Identifies Budget & Need
    CONTACTED --> DO_NOT_CONTACT : Customer Requests Opt-out / Suppression
    
    QUALIFIED --> PROPOSAL : Quote / Consultation Delivered
    
    PROPOSAL --> WON : Contract Signed / Deal Closed
    PROPOSAL --> LOST : Budget Miss / Churn / Competitor
    
    WON --> [*]
    LOST --> [*]
    DO_NOT_CONTACT --> [*]
```

---

## 2. Lead 360-Degree Profile Architecture

The Lead 360 Profile consolidates all customer touchpoints into a unified screen with zero data fragmentation:

```
+---------------------------------------------------------------------------------------+
|  [Back to Leads]   ACME SOLAR INSTALLERS LTD   [Stage: QUALIFIED v]   [Score: 85/100]  |
+------------------------------------+--------------------------------------------------+
| LEFT PANE: LEAD ATTRIBUTES         | RIGHT PANE: OMNICHANNEL ACTIVITY & TIMELINE      |
|                                    |                                                  |
| * Contact: Tunde Adeleke           | [Tabs: All | Telegram | Notes | System Logs]    |
| * Phone: +234 803 123 4567         |                                                  |
| * Email: tunde@acmesolar.com       | 2026-11-21 14:15 - [Telegram Chat]               |
| * Location: Ikeja, Lagos, Nigeria  | Customer: "Need a quote for 50kVA inverter"      |
| * Website: https://acmesolar.com   | AI Bot: "I can help with that. What is your..."  |
| * Assigned To: Sarah Jenkins       |                                                  |
|                                    | 2026-11-21 14:18 - [AI Tool Execution]           |
| CUSTOM FIELDS                      | AI executed `update_lead_qualification`          |
| * Target Capacity: 50 kVA          | Budget: $15,000 | Urgency: Immediate             |
| * Roof Type: Corrugated Iron       |                                                  |
|                                    | 2026-11-21 14:22 - [Internal Note by Sarah J.]   |
| ACTIONS                            | "Spoke with client on phone. Site inspection     |
| [Send Telegram] [Schedule Task]    |  scheduled for next Tuesday."                    |
| [Sync to Airtable] [Suppress Lead] |                                                  |
|                                    | 2026-11-21 14:25 - [Follow-Up Task Created]      |
|                                    | Due: Nov 25, 2026 @ 10:00 AM (Assigned: Sarah J)|
+------------------------------------+--------------------------------------------------+
```

---

## 3. Lead Assignment & Workload Distribution Engine

To prevent lead stagnation and ensure equitable team distribution, FlowReachAI provides three automated assignment models:

### 3.1 Supported Assignment Strategies
1. **Round-Robin Assignment:**
   - Rotates new leads sequentially among active team members possessing the `leads:receive` permission.
   - Preserves state in Redis (`crm:round_robin:{orgId}`) using atomic `INCR` operations.
2. **Workload-Balanced Assignment:**
   - Evaluates the current count of open leads (`stage NOT IN ('won', 'lost', 'do_not_contact')`) per agent.
   - Routes the incoming lead to the agent with the lowest active workload.
3. **Territory / Tag-Based Routing:**
   - Assigns leads matching specific country codes, cities, or custom tags to specialized regional sales reps.

---

## 4. Dynamic Custom Fields Engine

Organizations can customize their CRM schema without requiring database migrations:

### 4.1 Schema Definition Structure
```json
{
  "fieldKey": "commercial_inverter_kva",
  "label": "Inverter Capacity (kVA)",
  "fieldType": "number", // text, number, date, select, multiselect, boolean
  "options": [10, 20, 50, 100],
  "isRequired": false,
  "showInTable": true
}
```

### 4.2 Storage & Indexing
- Values are stored in `leads.custom_fields` as a structured JSONB object.
- A PostgreSQL Generalized Inverted Index (`GIN`) enables instant filtering and sorting across custom fields:
```sql
CREATE INDEX idx_leads_custom_fields_gin ON leads USING GIN (custom_fields);
```

---

## 5. Follow-Up Task Management & Push Reminders

1. **Scheduling:** Sales reps schedule follow-up actions (e.g. "Send Proposal", "Follow up on contract", "Site Inspection").
2. **Automated Reminders:**
   - An internal cron job scans `follow_ups` every 60 seconds for tasks where `scheduled_at <= NOW()` and `is_completed = FALSE`.
   - Dispatches real-time web push notifications to the user's browser via SSE / WebSockets.
   - If configured, sends an instant alert to the sales rep's personal Telegram account via FlowReachAI's Internal Notification Bot.

---

## 6. High-Performance Bulk Import & Export

- **Bulk CSV Import:** Handles up to 50,000 rows per batch. Parsed via streaming Node.js `csv-parser`, validated against E.164 phone formats, deduplicated in memory against existing tenant records, and batch-inserted via PostgreSQL `COPY` or chunked multi-row `INSERT` statements (1,000 rows/batch).
- **Asynchronous CSV Export:** For large exports, the request is offloaded to BullMQ. The worker streams records directly to an AWS S3 pre-signed URL and delivers a secure, expiring download link via email and dashboard notification.
