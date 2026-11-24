# FlowReach AI – Phase 12 Integration Marketplace Guide
## Application Directory, Installation Lifecycle, and Consent Scopes

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 12 – Enterprise Integrations & Open API Platform  

---

## 1. Marketplace Directory Overview

The FlowReach AI Integration Marketplace (`/integrations`) allows tenant administrators to discover, install, configure, and monitor external connectors and business automation tools.

### Categories
- **CRM:** HubSpot, Salesforce, Pipedrive, Zoho CRM.
- **Communication:** Slack, Microsoft Teams, WhatsApp Business, Telegram.
- **Productivity:** Google Workspace, Microsoft 365, Notion, Asana.
- **Automation:** Zapier, Make.com, n8n, Custom Webhooks.
- **Ecommerce & Payments:** Stripe, Paystack, Shopify, WooCommerce.
- **Analytics:** Segment, Mixpanel, Google Analytics 4.

---

## 2. Installation Lifecycle

1. **Discovery & Selection:** User browses directory, filters by category, and selects an application.
2. **Permission Consent:** FlowReach AI presents the exact scopes and data permissions required (e.g. read contacts, update deals).
3. **Installation (`POST /api/integrations/marketplace/install`):** Creates an `IntegrationInstallation` record with `status: ACTIVE`.
4. **Authentication / Connection:**
   - **OAuth2:** User is redirected to provider consent screen (e.g. HubSpot OAuth) and returned with code.
   - **API Key / Secret:** User submits API credentials, which are validated live via `testConnection()` and encrypted with AES-256-GCM.
5. **Field Mapping & Configuration:** User reviews default field transformations and sets sync frequencies.
6. **Active Synchronization:** Continuous automated background sync and real-time event triggers.
7. **Disconnection / Uninstall:** Immediately revokes connection, flushes credentials, and halts background jobs.

---

## 3. Marketplace Seeding & Extensibility

The platform pre-seeds official enterprise connectors on startup via `IntegrationMarketplaceService`:
- **HubSpot CRM:** Two-way contact synchronization, deal pipeline sync, score syncing.
- **Slack:** Real-time channel notifications, deal win alerts, interactive approval requests.
- **Google Workspace:** Google Calendar meeting booking and Gmail communication logging.
- **Universal Webhook:** Generic outgoing HMAC-signed webhooks for Zapier, Make, and n8n.
