import { IntegrationCategoryId } from '../constants/integration-hub.constants';

export interface EnterpriseIntegrationAccountDto {
  id: string;
  organisationId: string;
  providerKey: string;
  accountIdentifier: string;
  accountDisplayName: string;
  authType: string;
  status: 'active' | 'reconnect_required' | 'disabled' | 'revoked';
  scopes: string[];
  externalAccountId?: string;
  externalTenantId?: string;
  tokenExpiresAt?: string;
  lastValidatedAt?: string;
  healthStatus?: 'healthy' | 'degraded' | 'offline' | 'rate_limited';
  latencyMs?: number;
  successRatePercent?: number;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectIntegrationAccountDto {
  providerKey: string;
  accountIdentifier: string;
  accountDisplayName: string;
  authType: 'oauth2_pkce' | 'oauth2' | 'api_key' | 'service_token';
  credentials: Record<string, any>;
  scopes?: string[];
  externalAccountId?: string;
  externalTenantId?: string;
  metadata?: Record<string, any>;
}

export interface IntegrationHealthMetricDto {
  id: string;
  organisationId: string;
  accountId: string;
  providerKey: string;
  healthStatus: 'healthy' | 'degraded' | 'offline' | 'rate_limited';
  latencyMs: number;
  successRatePercent: number;
  consecutiveFailures: number;
  lastCheckedAt: string;
  lastErrorDetails?: string;
  rateLimitRemaining?: number;
  rateLimitResetAt?: string;
}

export interface InboundWebhookReceiptDto {
  id: string;
  organisationId: string;
  providerKey: string;
  eventIdentifier: string;
  eventType: string;
  signatureHeader?: string;
  isSignatureVerified: boolean;
  payloadHash: string;
  payload: Record<string, any>;
  processingStatus: 'received' | 'processed' | 'failed' | 'ignored';
  processingError?: string;
  receivedAt: string;
  processedAt?: string;
}

export interface IntegrationTransformationRuleDto {
  id: string;
  organisationId: string;
  providerKey: string;
  sourceEntity: string;
  targetEntity: string;
  sourceField: string;
  targetField: string;
  transformationType: 'direct' | 'type_cast' | 'date_iso' | 'currency_convert' | 'enum_map' | 'expression';
  transformationParams?: Record<string, any>;
  defaultValue?: string;
  isRequired: boolean;
  isActive: boolean;
}

export interface IntegrationSyncConflictDto {
  id: string;
  organisationId: string;
  accountId: string;
  entityType: string;
  entityId: string;
  sourceValue: Record<string, any>;
  targetValue: Record<string, any>;
  conflictReason: string;
  appliedPolicy: 'source_wins' | 'target_wins' | 'latest_timestamp_wins' | 'manual_review';
  resolutionStatus: 'pending' | 'resolved' | 'ignored';
  resolvedValue?: Record<string, any>;
  resolvedById?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface AiIntegrationSessionDto {
  id: string;
  organisationId: string;
  userId: string;
  targetProviderKey?: string;
  sessionTitle: string;
  status: 'in_progress' | 'completed' | 'cancelled';
  conversationHistory: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: string;
    metadata?: Record<string, any>;
  }>;
  recommendedConfig?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface AiIntegrationAgentActionDto {
  id: string;
  organisationId: string;
  agentCode: string;
  accountId: string;
  providerKey: string;
  actionName: string;
  requestPayload: Record<string, any>;
  responsePayload?: Record<string, any>;
  executionStatus: 'success' | 'failed' | 'blocked_permission';
  errorMessage?: string;
  durationMs: number;
  executedAt: string;
}

export interface IntegrationWorkflowNodeDto {
  id: string;
  organisationId: string;
  workflowDefinitionId: string;
  nodeKey: string;
  providerKey: string;
  nodeType: 'app_trigger' | 'app_action' | 'data_transformer' | 'approval_gate';
  actionName: string;
  inputMapping: Record<string, any>;
  outputMapping: Record<string, any>;
  config: Record<string, any>;
  stepOrder: number;
  isEnabled: boolean;
}

export interface IntegrationGovernancePolicyDto {
  id: string;
  organisationId: string;
  isAllowlistStrict: boolean;
  allowedProviderKeys: string[];
  restrictedScopes: string[];
  requiresAdminApproval: boolean;
  maxConnectionsPerOrg: number;
  autoCredentialRotationDays: number;
}

export interface IntegrationApprovalRequestDto {
  id: string;
  organisationId: string;
  providerKey: string;
  requestedByUserId: string;
  businessJustification: string;
  requestedScopes: string[];
  status: 'pending' | 'approved' | 'rejected';
  reviewedByUserId?: string;
  reviewNotes?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface DeveloperPartnerProfileDto {
  id: string;
  organisationId: string;
  developerName: string;
  companyName?: string;
  websiteUrl?: string;
  supportEmail: string;
  isVerifiedPartner: boolean;
  partnerTier: 'community' | 'certified' | 'premier';
  sandboxApiKeyPrefix: string;
  createdAt: string;
}

export interface DeveloperAppSubmissionDto {
  id: string;
  developerProfileId: string;
  appKey: string;
  displayName: string;
  category: IntegrationCategoryId;
  shortDescription: string;
  fullDescription: string;
  logoUrl?: string;
  manifestConfig: Record<string, any>;
  submissionStatus: 'submitted' | 'in_review' | 'approved' | 'rejected' | 'published';
  reviewFeedback?: string;
  submittedAt: string;
  publishedAt?: string;
}

export interface IntegrationUsageMeterDto {
  organisationId: string;
  providerKey: string;
  operationType: string;
  operationsCount: number;
  bytesProcessed: number;
  billedUnits: number;
  meteredDate: string;
}

export interface UniversalSyncResultDto {
  success: boolean;
  recordsSynced: number;
  recordsFailed: number;
  conflictsDetected: number;
  cursor?: string;
  details?: string;
}
