// =================================================================================================
// FLOWREACH AI - PHASE 12 SHARED TYPES: ENTERPRISE INTEGRATIONS, OPEN API, DEVELOPER PORTAL & WEBHOOKS
// =================================================================================================

export const IntegrationCategory = {
  CRM: 'crm',
  COMMUNICATION: 'communication',
  PRODUCTIVITY: 'productivity',
  AUTOMATION: 'automation',
  ECOMMERCE: 'ecommerce',
  ANALYTICS: 'analytics',
  ACCOUNTING: 'accounting',
} as const;
export type IntegrationCategory = (typeof IntegrationCategory)[keyof typeof IntegrationCategory];

export const IntegrationAuthType = {
  OAUTH2: 'oauth2',
  API_KEY: 'api_key',
  WEBHOOK_SECRET: 'webhook_secret',
  BASIC: 'basic',
} as const;
export type IntegrationAuthType = (typeof IntegrationAuthType)[keyof typeof IntegrationAuthType];

export const IntegrationInstallationStatus = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  ERROR: 'error',
  UNINSTALLED: 'uninstalled',
} as const;
export type IntegrationInstallationStatus =
  (typeof IntegrationInstallationStatus)[keyof typeof IntegrationInstallationStatus];

export const IntegrationConnectionHealth = {
  HEALTHY: 'healthy',
  DEGRADED: 'degraded',
  EXPIRED: 'expired',
  DISCONNECTED: 'disconnected',
} as const;
export type IntegrationConnectionHealth =
  (typeof IntegrationConnectionHealth)[keyof typeof IntegrationConnectionHealth];

export const SyncDirection = {
  INBOUND: 'inbound',
  OUTBOUND: 'outbound',
  BIDIRECTIONAL: 'bidirectional',
} as const;
export type SyncDirection = (typeof SyncDirection)[keyof typeof SyncDirection];

export const ConflictPolicy = {
  EXTERNAL_WINS: 'external_wins',
  FLOWREACH_WINS: 'flowreach_wins',
  MOST_RECENT_WINS: 'most_recent_wins',
  MANUAL: 'manual',
} as const;
export type ConflictPolicy = (typeof ConflictPolicy)[keyof typeof ConflictPolicy];

export const SyncJobStatus = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
} as const;
export type SyncJobStatus = (typeof SyncJobStatus)[keyof typeof SyncJobStatus];

export const WebhookEndpointStatus = {
  ACTIVE: 'active',
  DISABLED: 'disabled',
  FAILING: 'failing',
} as const;
export type WebhookEndpointStatus =
  (typeof WebhookEndpointStatus)[keyof typeof WebhookEndpointStatus];

export const WebhookDeliveryStatus = {
  PENDING: 'pending',
  DELIVERED: 'delivered',
  RETRYING: 'retrying',
  FAILED: 'failed',
  DEAD_LETTER: 'dead_letter',
} as const;
export type WebhookDeliveryStatus =
  (typeof WebhookDeliveryStatus)[keyof typeof WebhookDeliveryStatus];

export const ApiKeyStatus = {
  ACTIVE: 'active',
  REVOKED: 'revoked',
  EXPIRED: 'expired',
} as const;
export type ApiKeyStatus = (typeof ApiKeyStatus)[keyof typeof ApiKeyStatus];

export const OAuthClientType = {
  CONFIDENTIAL: 'confidential',
  PUBLIC: 'public',
} as const;
export type OAuthClientType = (typeof OAuthClientType)[keyof typeof OAuthClientType];

export interface IIntegrationProvider {
  id: string;
  providerKey: string;
  name: string;
  category: string;
  authType: string;
  isOfficial: boolean;
  isActive: boolean;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  documentationUrl?: string | null;
  oauthConfig?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface IIntegrationApp {
  id: string;
  providerId: string;
  appKey: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  category: string;
  version: string;
  status: string;
  features: string[];
  supportedScopes: string[];
  requiredPermissions: string[];
  setupGuide?: string | null;
  isPopular: boolean;
  iconUrl?: string | null;
  provider?: IIntegrationProvider;
  createdAt: string;
  updatedAt: string;
}

export interface IIntegrationInstallation {
  id: string;
  organisationId: string;
  appId: string;
  installedByUserId?: string | null;
  status: string;
  settings: Record<string, any>;
  grantedScopes: string[];
  installedAt: string;
  uninstalledAt?: string | null;
  lastSyncAt?: string | null;
  app?: IIntegrationApp;
  connection?: IIntegrationConnection | null;
}

export interface IIntegrationConnection {
  id: string;
  installationId: string;
  authType: string;
  externalAccountId?: string | null;
  externalAccountName?: string | null;
  healthStatus: string;
  lastHealthCheckAt: string;
  lastError?: string | null;
  tokenExpiresAt?: string | null;
}

export interface IIntegrationFieldMapping {
  id: string;
  installationId: string;
  sourceEntity: string;
  targetEntity: string;
  direction: string;
  conflictPolicy: string;
  mappingRules: Array<{
    flowreachField: string;
    externalField: string;
    transformType?: string;
    isRequired?: boolean;
  }>;
  isActive: boolean;
}

export interface IIntegrationSyncJob {
  id: string;
  installationId: string;
  entityType: string;
  direction: string;
  syncType: string;
  status: string;
  recordsProcessed: number;
  recordsSuccess: number;
  recordsFailed: number;
  cursor?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface IIntegrationWebhookEndpoint {
  id: string;
  organisationId: string;
  name: string;
  targetUrl: string;
  secretPrefix: string;
  status: string;
  consecutiveFailures: number;
  rateLimitPerSecond: number;
  apiVersion: string;
  filterMetadata?: Record<string, any>;
  subscriptions?: IIntegrationWebhookSubscription[];
  createdAt: string;
  updatedAt: string;
}

export interface IIntegrationWebhookSubscription {
  id: string;
  endpointId: string;
  eventTopic: string;
  isActive: boolean;
  createdAt: string;
}

export interface IIntegrationWebhookEvent {
  id: string;
  organisationId: string;
  eventTopic: string;
  payload: Record<string, any>;
  sourceModule: string;
  occurredAt: string;
  createdAt: string;
}

export interface IIntegrationWebhookDelivery {
  id: string;
  endpointId: string;
  eventId: string;
  attemptNumber: number;
  httpStatus?: number | null;
  responseDurationMs?: number | null;
  responseBody?: string | null;
  status: string;
  nextRetryAt?: string | null;
  errorMessage?: string | null;
  dispatchedAt: string;
  event?: IIntegrationWebhookEvent;
}

export interface IIntegrationApiKey {
  id: string;
  organisationId: string;
  createdById?: string | null;
  name: string;
  keyPrefix: string;
  scopes: string[];
  rateLimitPerMinute: number;
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  lastUsedIp?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface IIntegrationOAuthClient {
  id: string;
  organisationId: string;
  createdById?: string | null;
  clientName: string;
  clientId: string;
  clientSecretPrefix: string;
  redirectUris: string[];
  allowedScopes: string[];
  grantTypes: string[];
  clientType: string;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IIntegrationApiUsage {
  id: string;
  organisationId: string;
  apiKeyId?: string | null;
  oauthClientId?: string | null;
  endpoint: string;
  httpMethod: string;
  statusCode: number;
  latencyMs: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface IConnectorExecutionResult {
  success: boolean;
  externalId?: string;
  message?: string;
  data?: any;
  error?: string;
}

export interface IConnectorSyncResult {
  recordsProcessed: number;
  recordsSuccess: number;
  recordsFailed: number;
  cursor?: string;
  errors?: Array<{ recordId?: string; reason: string }>;
}
