// =================================================================================================
// FLOWREACH AI - PHASE 12 CONSTANTS: ENTERPRISE INTEGRATIONS, OPEN API, DEVELOPER PORTAL & WEBHOOKS
// =================================================================================================

export const STANDARD_API_SCOPES = [
  // Leads & CRM Scopes
  'leads:read',
  'leads:write',
  'contacts:read',
  'contacts:write',
  'opportunities:read',
  'opportunities:write',
  // Campaigns & Outreach Scopes
  'campaigns:read',
  'campaigns:write',
  'messages:send',
  // Customer Success Scopes
  'customers:read',
  'customers:write',
  'tickets:read',
  'tickets:write',
  // Analytics & Webhooks Scopes
  'analytics:read',
  'webhooks:manage',
  'integrations:manage',
] as const;

export const STANDARD_WEBHOOK_TOPICS = {
  // CRM Events
  LEAD_CREATED: 'lead.created',
  LEAD_UPDATED: 'lead.updated',
  LEAD_QUALIFIED: 'lead.qualified',
  CONTACT_CREATED: 'contact.created',
  CONTACT_UPDATED: 'contact.updated',
  OPPORTUNITY_CREATED: 'opportunity.created',
  OPPORTUNITY_UPDATED: 'opportunity.updated',
  OPPORTUNITY_WON: 'opportunity.won',
  OPPORTUNITY_LOST: 'opportunity.lost',
  // Campaign Events
  CAMPAIGN_CREATED: 'campaign.created',
  CAMPAIGN_STARTED: 'campaign.started',
  CAMPAIGN_COMPLETED: 'campaign.completed',
  MESSAGE_SENT: 'message.sent',
  MESSAGE_FAILED: 'message.failed',
  MESSAGE_DELIVERED: 'message.delivered',
  // Customer Success Events
  CUSTOMER_CREATED: 'customer.created',
  CUSTOMER_ONBOARDED: 'customer.onboarded',
  CUSTOMER_HEALTH_CHANGED: 'customer.health_changed',
  SUPPORT_TICKET_CREATED: 'support.ticket_created',
  SUPPORT_TICKET_RESOLVED: 'support.ticket_resolved',
  RENEWAL_UPCOMING: 'renewal.upcoming',
  // Billing Events
  SUBSCRIPTION_CREATED: 'subscription.created',
  SUBSCRIPTION_UPDATED: 'subscription.updated',
  SUBSCRIPTION_CANCELLED: 'subscription.cancelled',
  INVOICE_CREATED: 'invoice.created',
  PAYMENT_SUCCEEDED: 'payment.succeeded',
  PAYMENT_FAILED: 'payment.failed',
} as const;

export const DEFAULT_INTEGRATION_PROVIDERS = [
  {
    providerKey: 'hubspot',
    name: 'HubSpot',
    category: 'crm',
    authType: 'oauth2',
    isOfficial: true,
    websiteUrl: 'https://www.hubspot.com',
    documentationUrl: 'https://developers.hubspot.com',
    oauthConfig: {
      authUrl: 'https://app.hubspot.com/oauth/authorize',
      tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
      defaultScopes: ['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read'],
    },
  },
  {
    providerKey: 'slack',
    name: 'Slack',
    category: 'communication',
    authType: 'oauth2',
    isOfficial: true,
    websiteUrl: 'https://slack.com',
    documentationUrl: 'https://api.slack.com',
    oauthConfig: {
      authUrl: 'https://slack.com/oauth/v2/authorize',
      tokenUrl: 'https://slack.com/api/oauth.v2.access',
      defaultScopes: ['chat:write', 'channels:read', 'incoming-webhook'],
    },
  },
  {
    providerKey: 'google_workspace',
    name: 'Google Workspace',
    category: 'productivity',
    authType: 'oauth2',
    isOfficial: true,
    websiteUrl: 'https://workspace.google.com',
    documentationUrl: 'https://developers.google.com/workspace',
    oauthConfig: {
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      defaultScopes: ['https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/gmail.send'],
    },
  },
  {
    providerKey: 'salesforce',
    name: 'Salesforce',
    category: 'crm',
    authType: 'oauth2',
    isOfficial: true,
    websiteUrl: 'https://www.salesforce.com',
    documentationUrl: 'https://developer.salesforce.com',
    oauthConfig: {
      authUrl: 'https://login.salesforce.com/services/oauth2/authorize',
      tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
      defaultScopes: ['api', 'refresh_token', 'offline_access'],
    },
  },
  {
    providerKey: 'generic_webhook',
    name: 'Custom Webhooks & Automation',
    category: 'automation',
    authType: 'webhook_secret',
    isOfficial: true,
    websiteUrl: 'https://flowreach.ai/docs/webhooks',
    documentationUrl: 'https://flowreach.ai/docs/webhooks',
    oauthConfig: {},
  },
  {
    providerKey: 'zapier',
    name: 'Zapier',
    category: 'automation',
    authType: 'api_key',
    isOfficial: true,
    websiteUrl: 'https://zapier.com',
    documentationUrl: 'https://zapier.com/developer',
    oauthConfig: {},
  },
] as const;

export const DEFAULT_INTEGRATION_APPS = [
  {
    appKey: 'hubspot-crm-sync',
    providerKey: 'hubspot',
    title: 'HubSpot Two-Way Sync',
    shortDescription: 'Synchronise FlowReach AI qualified leads and opportunities into HubSpot CRM in real-time.',
    fullDescription: 'Connect FlowReach AI with your HubSpot portal. Automatically create and update HubSpot contacts, companies, and deals as prospects are discovered, qualified, and engaged through FlowReach AI omnichannel agents.',
    category: 'crm',
    version: '1.2.0',
    isPopular: true,
    features: [
      'Two-way synchronization of contacts and leads',
      'Automated deal creation when opportunity is qualified',
      'Conflict resolution policies (HubSpot wins / FlowReach wins / Most Recent)',
      'Custom field mappings for lead scores and intent data',
    ],
    supportedScopes: ['leads:read', 'leads:write', 'contacts:read', 'contacts:write', 'opportunities:read'],
    requiredPermissions: ['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read'],
  },
  {
    appKey: 'slack-deal-alerts',
    providerKey: 'slack',
    title: 'Slack Deal & Lead Alerts',
    shortDescription: 'Broadcast real-time notifications for qualified leads, deal wins, and critical alerts directly to Slack channels.',
    fullDescription: 'Keep your sales and executive teams in sync. Receive immediate notifications when high-intent prospects are discovered, when deals advance stages, or when human-in-the-loop approvals are requested by autonomous AI agents.',
    category: 'communication',
    version: '1.1.0',
    isPopular: true,
    features: [
      'Instant notifications for qualified leads',
      'Won deal celebrations with revenue metrics',
      'Direct one-click approval buttons for agent tool calls',
      'Configurable channel routing per pipeline or alert type',
    ],
    supportedScopes: ['leads:read', 'opportunities:read', 'messages:send'],
    requiredPermissions: ['chat:write', 'channels:read', 'incoming-webhook'],
  },
  {
    appKey: 'google-workspace-calendar',
    providerKey: 'google_workspace',
    title: 'Google Calendar & Gmail Assistant',
    shortDescription: 'Sync discovery meeting bookings and send authenticated outreach via Google Workspace.',
    fullDescription: 'Integrate FlowReach AI sales agents with Google Calendar and Gmail. Automatically check rep availability, schedule qualification calls with interested prospects, and dispatch outreach directly from corporate Google Workspace accounts.',
    category: 'productivity',
    version: '1.0.0',
    isPopular: true,
    features: [
      'Bidirectional Google Calendar availability checking',
      'Automated meeting link generation (Google Meet)',
      'Direct Gmail delivery for personalized agent sequences',
      'Calendar event conflict prevention',
    ],
    supportedScopes: ['leads:read', 'contacts:read', 'campaigns:write'],
    requiredPermissions: ['https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/gmail.send'],
  },
  {
    appKey: 'generic-webhook-connector',
    providerKey: 'generic_webhook',
    title: 'Universal Outbound Webhook',
    shortDescription: 'Stream real-time FlowReach AI event payloads to your custom endpoints, Zapier, Make, or n8n.',
    fullDescription: 'Build custom business logic and event-driven automation. Every lead created, message delivered, opportunity won, or subscription modified dispatches a signed, verifiable HMAC-SHA256 webhook with guaranteed delivery and retry backoffs.',
    category: 'automation',
    version: '2.0.0',
    isPopular: true,
    features: [
      'HMAC-SHA256 payload cryptographic signing (X-FlowReach-Signature)',
      'Sub-second delivery with exponential backoff retries',
      'Per-topic event filtering and payload customization',
      'Dead-letter queue with manual event replay',
    ],
    supportedScopes: ['webhooks:manage'],
    requiredPermissions: [],
  },
] as const;

export const DEFAULT_WEBHOOK_RETRY_CONFIG = {
  maxAttempts: 5,
  initialIntervalSeconds: 15,
  backoffMultiplier: 2,
  requestTimeoutMs: 10000,
  maxBackoffSeconds: 3600,
} as const;
