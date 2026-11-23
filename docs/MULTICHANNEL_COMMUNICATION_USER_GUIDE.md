# FLOWREACH AI – USER GUIDE: MULTICHANNEL SALES ENGAGEMENT & OUTREACH
## OPERATIONAL GUIDE FOR SALES TEAMS, MANAGERS & ADMINISTRATORS

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Version:** 1.0 (Phase 6 Release)  

---

## 1. INTRODUCTION

FlowReach AI's Multichannel Engagement Engine empowers B2B sales teams, agencies, and enterprise sales departments to engage prospective clients across their preferred communication channels: **Email**, **WhatsApp Business (Official Meta Cloud API v20+)**, and **Telegram**.

All messaging is tied directly to verified CRM lead records, ensuring complete history tracking, automated follow-up sequences, and AI-powered reply management.

---

## 2. SETTING UP COMMUNICATION CHANNELS

Navigate to **Channel Integrations** (`/communication/channels`) in the left sidebar.

### A. Meta WhatsApp Business Cloud API (v20+)
FlowReach AI connects exclusively to the official Meta Cloud API, eliminating account ban risks associated with unofficial scraping tools.

1. **Meta Developer Setup:**
   - Log into [developers.facebook.com](https://developers.facebook.com) and create or select your WhatsApp Business App.
   - Obtain your **Phone Number ID**, **WhatsApp Business Account (WABA) ID**, and **System User Access Token**.
2. **Webhook Configuration:**
   - In Meta Dashboard, navigate to **WhatsApp > Configuration > Webhook**.
   - Copy the Callback URL provided in FlowReach AI:
     `https://<your-flowreach-domain>/api/communication/webhooks/whatsapp`
   - Set the Verify Token to: `flowreach_wa_webhook_token` (or your organization's configured secret).
   - Under Webhook Fields, subscribe to **`messages`**.
3. **24-Hour Messaging Policy:**
   - *Inside 24-Hour Window:* When a prospect replies to your message, you have a 24-hour window where freeform messages can be sent.
   - *Outside 24-Hour Window:* Initiating cold outreach or re-engaging after 24 hours strictly requires a pre-approved Meta Message Template.

### B. Email (SMTP / Managed Provider)
1. Navigate to **Channel Integrations > Configured Channels > Add Channel**.
2. Enter your SMTP Host, Port (587 / 465), Username, Password, and Default Sender Address (e.g. `outreach@yourcompany.com`).
3. Set your daily sending limits (e.g. 50–200 emails per day) to preserve sender reputation.

### C. Telegram Bot
1. Connect via **Telegram Connect** in the sidebar.
2. Enter your Bot Token obtained from `@BotFather`.
3. Leads with verified phone numbers or Telegram handles will receive structured messages directly in Telegram.

---

## 3. CREATING & RUNNING MULTICHANNEL CAMPAIGNS

Navigate to **Outreach Campaigns** (`/campaigns`) and click **Create Campaign**.

### Step 1: Campaign Scoping
- **Name:** Meaningful identifier (e.g., *East Africa Manufacturing ERP Outreach*).
- **Primary Channel:** Select Email, WhatsApp, or Telegram.
- **Service Objective:** Choose the relevant solution offering (e.g., Enterprise Software, Cloud Infrastructure, Business Automation).
- **Daily Sending Limit:** Define maximum messages dispatched per day.

### Step 2: Configuring the 6-Step Sequence
Click **Configure Sequence** to access the Sequence Builder (`/campaigns/builder/:id`):
1. **Step 1 (Immediate):** Introduction and personalized hook.
2. **Step 2 (+2 Days):** Pain point exploration and operational challenges.
3. **Step 3 (+3 Days):** Social proof and anonymous industry performance benchmarks.
4. **Step 4 (+3 Days):** Direct diagnostic consultation offer.
5. **Step 5 (+4 Days):** Channel pivot (e.g. switching from Email to WhatsApp).
6. **Step 6 (+5 Days):** Graceful breakup message.

### Step 3: Enrolling Leads
- Click **Enroll Leads** to automatically pull all leads matching your industry, location, and minimum viability score criteria (e.g. Score >= 75).
- Each lead is initialized at Step 1 of the sequence.

### Step 4: Mandatory Human Approval
To prevent unintended outbound messaging, clicking **Launch Campaign** submits an approval card to the **Approval Inbox** (`/approvals`). Once approved by an administrator, the campaign transitions to `Active`.

---

## 4. THE UNIFIED OMNICHANNEL INBOX

Navigate to **Unified Inbox** (`/inbox`).

The Unified Inbox centralizes all prospect communication into a single, high-efficiency interface:
- **Conversation Directory (Left Pane):** Filter by channel (Email, WhatsApp, Telegram), unread status, or search by company name and phone/email.
- **Message Feed (Center Pane):** Chronological timeline of customer messages, outbound responses, and delivery status badges (`sent`, `delivered`, `read`).
- **AI Suggested Reply (Center Pane):** Inbound messages are automatically analyzed by the 11-Intent AI Classifier. If a suggested reply is generated, click **Insert Draft** to populate the composer with one click.
- **Internal Collaboration Notes:** Switch the composer tab to **Internal Note** to leave private team annotations that are never visible to the customer.
- **Lead 360 Context (Right Pane):** Immediate access to the prospect's company details, viability score, location, and a 1-click link to the full CRM profile.

---

## 5. AUTOMATED SEQUENCE TERMINATION & PAUSING

FlowReach AI prevents awkward or spammy follow-ups through automatic sequence termination:
1. **When a Prospect Replies:** The sequence is immediately marked as `'replied'`. No further automated drip steps are sent. The thread appears in the Unified Inbox with the tag `waiting_team`.
2. **When a Prospect Opts Out:** If the prospect replies with "STOP", "UNSUBSCRIBE", or clicks the one-click unsubscribe link in an email, the sequence transitions to `'unsubscribed'`.
3. **When a Deal Progresses:** Once a lead advances in the CRM pipeline, active campaigns are automatically marked as `'converted'`.

---

## 6. COMPLIANCE & DO-NOT-CONTACT MANAGEMENT

FlowReach AI strictly adheres to international privacy regulations (NDPA, GDPR, CAN-SPAM):
- **Suppression Registry:** Accessible in **Channel Integrations > Do-Not-Contact List**.
- **Automated Keywords:** Inbound messages containing `STOP`, `UNSUBSCRIBE`, `CANCEL`, `REMOVE ME`, or `OPT OUT` automatically create a suppression record.
- **One-Click Unsubscribe:** Every email includes a compliant `List-Unsubscribe` header and footer link (`/api/communication/unsubscribe?target=...`).
- Any address on the suppression list is permanently blocked from automated outbound campaigns across the organization.
