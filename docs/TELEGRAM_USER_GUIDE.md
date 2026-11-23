# FlowReach AI – Telegram Business Assistant User Guide
## Omnichannel Conversational Sales & Executive CRM Companion

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Module:** Phase 4 – Telegram Bot Integration  
**Document Reference:** `CC-GUIDE-TG-001`  

---

## 1. Overview & Business Value

The **FlowReach AI Telegram Business Assistant** brings the full power of FlowReach AI's Business Discovery Engine and Enterprise CRM directly into Telegram's intuitive, high-speed mobile and desktop messaging interface.

Designed for business founders, sales directors, account executives, and field representatives, the Telegram integration enables you to:
- **Discover prospective companies worldwide** using natural language search queries (e.g., *"Find 20 logistics companies in London"*).
- **Inspect live sales pipelines** and revenue forecasts in real time.
- **Review and qualify leads** with AI qualification scores, BANT metrics, and deal estimates.
- **Manage tasks and follow-ups** with one-tap completion buttons.
- **Receive proactive notifications** for newly assigned leads, overdue tasks, and pipeline milestones.
- **Switch seamlessly between multiple organizations** with strict zero-trust tenant isolation.

---

## 2. Administrator Bot Configuration

Before team members can link their accounts, an Organization Administrator must configure a dedicated Telegram Bot.

### Step 2.1: Create Your Telegram Bot via BotFather
1. Open Telegram and search for the official [@BotFather](https://t.me/BotFather).
2. Send the command `/newbot`.
3. Follow the prompts to assign a display name (e.g., `FlowReach AI Assistant`) and a unique bot username ending in `bot` (e.g., `FlowReachAIBot`).
4. BotFather will provide an **HTTP API Token** formatted as:
   ```
   123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ_1234567
   ```
5. **Security Notice:** Treat this token as a high-security credential. Never share it in public channels or commit it to version control.

### Step 2.2: Register the Bot in the FlowReach AI Admin Workspace
1. Log in to the FlowReach AI Web Dashboard as an `admin` or `owner`.
2. In the navigation sidebar, navigate to **Telegram Assistant** -> **Bot Administration** (`/admin/telegram`).
3. Click **Configure Bot**.
4. Enter:
   - **Bot Display Name:** E.g., `FlowReach AI Official Bot`
   - **Bot Username:** E.g., `FlowReachAIBot`
   - **Bot Token:** Paste the HTTP API Token from BotFather.
   - **Webhook URL:** Your production or ngrok webhook URL (e.g., `https://api.flowreach.ai/api/v1/telegram/webhook/YOUR_BOT_ID`).
5. Click **Save & Activate Bot**.
6. FlowReach AI will:
   - Encrypt the token using military-grade **AES-256-GCM** encryption.
   - Automatically register the official Telegram webhook with a cryptographically generated secret token (`X-Telegram-Bot-Api-Secret-Token`).
   - Register the 16 standard slash commands with Telegram's global autocomplete menu.

---

## 3. User Account Linking & Authentication

To protect sensitive corporate CRM data, Telegram accounts must be cryptographically bound to an authorized FlowReach AI user profile before any business commands can be executed.

### Method 1: Instant Deep Linking (Recommended)
1. In the Web Dashboard, navigate to **Telegram Assistant** -> **My Telegram Link** (`/settings/telegram`).
2. Click **Generate Connection Link**.
3. A short-lived, cryptographically secure 5-minute linking token is created.
4. Click the **Open Telegram & Connect** button (or scan the displayed QR code on your mobile device).
5. Telegram will launch the bot with a one-time start payload:
   ```
   https://t.me/FlowReachAIBot?start=link_a1b2c3d4e5f6...
   ```
6. Tap **Start**. The bot will immediately bind your numeric Telegram ID to your FlowReach user account, set your active organization context, and present your executive welcome message.

### Method 2: Manual Slash Command Verification
1. Open the bot in Telegram.
2. Send `/start`.
3. If unlinked, the bot will display your numeric Telegram User ID and direct you to enter your linking token.
4. Obtain the 32-character token from the Web Settings page and reply:
   ```
   /start link_YOUR_TOKEN_HERE
   ```
5. The bot verifies the token's validity, ensures it has not expired (>5 minutes) or been consumed, and activates your session.

---

## 4. Multi-Organization Switching

FlowReach AI enforces strict multi-tenant data boundaries. If you belong to multiple organizations (e.g. parent company, regional subsidiaries, or client agencies), you can switch contexts without re-authenticating.

1. Send `/switchorg` in chat.
2. The bot displays an interactive inline keyboard listing all organizations you have active memberships in.
3. Tap the desired organization name.
4. The bot switches your active context, updates your session record, and confirms:
   > 🏢 Active organisation switched to: **Cloud Current International**
5. All subsequent commands, searches, leads, and pipeline queries immediately scope to the selected organization.

---

## 5. Complete Command Reference Directory

| Command | Description & Operational Behavior |
|---|---|
| `/start` | Initializes conversation, processes linking tokens, or displays current user and organization status. |
| `/help` | Displays the complete directory of slash commands and conversational AI capabilities. |
| `/dashboard` | Displays executive sales summary: Total leads, pipeline value, closed revenue, win rate, and overdue tasks, with interactive quick-action buttons. |
| `/leads` | Displays a paginated list of the 5 most recent CRM leads with status, scores, and values. Supports `◀️ Prev` and `Next ▶️` inline navigation. |
| `/lead [id]` | Displays full 360° lead details: Contact info, deal value, AI score, BANT qualification, priority, and upcoming tasks. |
| `/pipeline` | Displays active sales pipeline stages, deal volume per stage, and stage win probabilities. |
| `/tasks` | Lists pending sales follow-ups and due dates with 1-tap `Mark Done` callback buttons. |
| `/followups` | Displays upcoming schedule of sales check-ins and client meetings for the next 7 days. |
| `/notifications` | Displays recent system alerts, lead assignments, and status updates. |
| `/search [term]` | Searches CRM leads by company name, contact person, or email address across your active organization. |
| `/discover` | Launches the interactive Business Discovery prompt to find verified companies in target markets. |
| `/organisation` | Displays details of the currently active organization context, including your assigned RBAC role and tier. |
| `/switchorg` | Displays inline keyboard buttons to toggle between your authorized organizations. |
| `/profile` | Shows your linked user identity, email, Telegram numeric ID, and link timestamp. |
| `/settings` | Displays notification preference toggles and quiet hours settings. |
| `/unlink` | Provides a confirmation prompt to safely sever the connection between your Telegram ID and FlowReach account. |

---

## 6. Conversational AI Assistant & Natural Language Discovery

In addition to slash commands, FlowReach AI features a natural language sales copilot powered by OpenAI GPT-4o-mini tool-calling and deterministic fallback heuristics.

### Natural Language Examples:
- **Lead Discovery:**
  - *"Find 50 commercial solar contractors in California"*
  - *"Discover restaurants and cafes in Lagos with high ratings"*
  - *"Search for accounting firms in Manchester UK"*
  *(The bot will present the search parameters with an interactive **Confirm Discovery** button before initiating billing-metered discovery).*
- **Pipeline & Sales Intelligence:**
  - *"What is our total pipeline value this quarter?"*
  - *"How many qualified deals do we have in proposal stage?"*
  - *"Summarize my overdue sales tasks"*
- **Lead Lookups:**
  - *"Look up lead Apex Technologies"*
  - *"Show me contact details for Acme Global Corp"*

---

## 7. Proactive Notifications & Quiet Hours

FlowReach AI can alert you immediately when critical sales events occur:
1. **New Lead Assignments:** Get notified the moment an inbound or discovered lead is routed to your name.
2. **Task Reminders:** Receive timely alerts 1 hour before scheduled customer calls or meetings.
3. **Pipeline Progressions:** Get celebratory alerts when high-value opportunities move to *Closed Won*.
4. **Discovery Job Completions:** Be alerted when background prospect harvesting jobs finish with verified leads.

### Managing Quiet Hours:
To prevent late-night disturbances:
1. Open the Web Dashboard -> **Telegram Assistant** -> **Notification Settings**.
2. Toggle **Enable Quiet Hours**.
3. Select your local timezone and preferred quiet window (e.g., `22:00` to `08:00`).
4. Non-urgent background notifications generated during this window are suppressed until normal business hours resume.

---

## 8. Unlinking & Security Best Practices

If your device is lost or you wish to disconnect your Telegram account:
1. Send `/unlink` in Telegram, and confirm by tapping **Sever Connection**.
2. Alternatively, visit the Web Dashboard at `/settings/telegram` and click **Unlink Telegram Account**.
3. The cryptographic binding is immediately destroyed, and any future messages from that Telegram user ID will be rejected until re-linked.
