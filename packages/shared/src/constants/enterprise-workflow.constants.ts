// ==============================================================================
// FLOWREACH AI — PHASE 21 ENTERPRISE WORKFLOW CONSTANTS
// ==============================================================================

export const ENTERPRISE_WORKFLOW_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  ARCHIVED: 'archived',
  DEPRECATED: 'deprecated',
} as const;

export type EnterpriseWorkflowStatus =
  (typeof ENTERPRISE_WORKFLOW_STATUS)[keyof typeof ENTERPRISE_WORKFLOW_STATUS];

export const ENTERPRISE_WORKFLOW_DEPARTMENT = {
  SALES: 'sales',
  MARKETING: 'marketing',
  SUPPORT: 'support',
  FINANCE: 'finance',
  HR: 'hr',
  PROCUREMENT: 'procurement',
  OPERATIONS: 'operations',
  ONBOARDING: 'onboarding',
  REVENUE: 'revenue',
  ADMIN: 'admin',
  PROJECTS: 'projects',
  INTEGRATIONS: 'integrations',
} as const;

export type EnterpriseWorkflowDepartment =
  (typeof ENTERPRISE_WORKFLOW_DEPARTMENT)[keyof typeof ENTERPRISE_WORKFLOW_DEPARTMENT];

export const ENTERPRISE_WORKFLOW_CATEGORY = {
  GENERAL: 'general',
  APPROVAL: 'approval',
  DATA_SYNC: 'data_sync',
  SLA_ESCALATION: 'sla_escalation',
  LIFECYCLE: 'lifecycle',
  REPORTING: 'reporting',
} as const;

export type EnterpriseWorkflowCategory =
  (typeof ENTERPRISE_WORKFLOW_CATEGORY)[keyof typeof ENTERPRISE_WORKFLOW_CATEGORY];

export const WORKFLOW_NODE_TYPE = {
  TRIGGER: 'trigger',
  ACTION: 'action',
  CONDITION: 'condition',
  SWITCH: 'switch',
  FORK: 'fork',
  JOIN: 'join',
  DELAY: 'delay',
  APPROVAL: 'approval',
  LOOP: 'loop',
  TRANSFORM: 'transform',
  AI: 'ai',
  WEBHOOK: 'webhook',
  SUB_WORKFLOW: 'sub_workflow',
  END: 'end',
} as const;

export type WorkflowNodeType =
  (typeof WORKFLOW_NODE_TYPE)[keyof typeof WORKFLOW_NODE_TYPE];

/**
 * Compatibility alias map for Stage 1 / Stage 3 archetype designations.
 * Ensures backward-compatible parsing while strictly persisting canonical identifiers.
 */
export const WORKFLOW_NODE_TYPE_ALIASES: Record<string, WorkflowNodeType> = {
  ai_agent: WORKFLOW_NODE_TYPE.AI,
  webhook_out: WORKFLOW_NODE_TYPE.WEBHOOK,
  subworkflow: WORKFLOW_NODE_TYPE.SUB_WORKFLOW,
};

export function canonicalizeNodeType(type: string): WorkflowNodeType | string {
  if (type in WORKFLOW_NODE_TYPE_ALIASES) {
    return WORKFLOW_NODE_TYPE_ALIASES[type];
  }
  return type;
}

export const WORKFLOW_EXECUTION_STATUS = {
  PENDING: 'pending',
  QUEUED: 'queued',
  RUNNING: 'running',
  WAITING: 'waiting',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  TIMED_OUT: 'timed_out',
  // Backward-compatible aliases
  WAITING_APPROVAL: 'waiting',
  WAITING_TIMER: 'waiting',
  COMPENSATED: 'compensated',
} as const;

export type WorkflowExecutionStatus =
  (typeof WORKFLOW_EXECUTION_STATUS)[keyof typeof WORKFLOW_EXECUTION_STATUS];

export const WORKFLOW_STEP_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  WAITING: 'waiting',
} as const;

export type WorkflowStepStatus =
  (typeof WORKFLOW_STEP_STATUS)[keyof typeof WORKFLOW_STEP_STATUS];

export const WORKFLOW_APPROVAL_TYPE = {
  SINGLE: 'single',
  MULTI_SEQUENTIAL: 'multi_sequential',
  MULTI_PARALLEL: 'multi_parallel',
  FOUR_EYES: 'four_eyes',
} as const;

export type WorkflowApprovalType =
  (typeof WORKFLOW_APPROVAL_TYPE)[keyof typeof WORKFLOW_APPROVAL_TYPE];

export const WORKFLOW_APPROVAL_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
  ESCALATED: 'escalated',
} as const;

export type WorkflowApprovalStatus =
  (typeof WORKFLOW_APPROVAL_STATUS)[keyof typeof WORKFLOW_APPROVAL_STATUS];

export const WORKFLOW_APPROVAL_DECISION = {
  APPROVED: 'approved',
  REJECTED: 'rejected',
  DELEGATED: 'delegated',
} as const;

export type WorkflowApprovalDecision =
  (typeof WORKFLOW_APPROVAL_DECISION)[keyof typeof WORKFLOW_APPROVAL_DECISION];

export const WORKFLOW_COMPENSATION_STATUS = {
  REGISTERED: 'registered',
  PENDING: 'pending',
  EXECUTED: 'executed',
  FAILED: 'failed',
  MANUAL_INTERVENTION_REQUIRED: 'manual_intervention_required',
} as const;

export type WorkflowCompensationStatus =
  (typeof WORKFLOW_COMPENSATION_STATUS)[keyof typeof WORKFLOW_COMPENSATION_STATUS];

export const WORKFLOW_JOIN_POLICY = {
  ALL: 'all',
  ANY: 'any',
  N_OF_M: 'n_of_m',
} as const;

export type WorkflowJoinPolicy =
  (typeof WORKFLOW_JOIN_POLICY)[keyof typeof WORKFLOW_JOIN_POLICY];

export const WORKFLOW_TRIGGER_TYPE = {
  DOMAIN_EVENT: 'domain_event',
  WEBHOOK: 'webhook',
  SCHEDULE: 'schedule',
  MANUAL: 'manual',
  THRESHOLD: 'threshold',
} as const;

export type EnterpriseWorkflowTriggerType =
  (typeof WORKFLOW_TRIGGER_TYPE)[keyof typeof WORKFLOW_TRIGGER_TYPE];

export const WORKFLOW_DOMAIN_ADAPTER = {
  CRM: 'crm',
  SALES: 'sales',
  MARKETING: 'marketing',
  FINANCE: 'finance',
  SUPPORT: 'support',
  OPERATIONS: 'operations',
  CUSTOM_API: 'custom_api',
  HR: 'hr',
} as const;

export type WorkflowDomainAdapter =
  (typeof WORKFLOW_DOMAIN_ADAPTER)[keyof typeof WORKFLOW_DOMAIN_ADAPTER];

export const WORKFLOW_VARIABLE_DATA_TYPE = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  JSON: 'json',
  SECRET: 'secret',
} as const;

export type WorkflowVariableDataType =
  (typeof WORKFLOW_VARIABLE_DATA_TYPE)[keyof typeof WORKFLOW_VARIABLE_DATA_TYPE];

export const WORKFLOW_SLA_ESCALATION = {
  NOTIFY_MANAGER: 'notify_manager',
  REASSIGN: 'reassign',
  ABORT: 'abort',
} as const;

export type WorkflowSlaEscalation =
  (typeof WORKFLOW_SLA_ESCALATION)[keyof typeof WORKFLOW_SLA_ESCALATION];

// Constraints & Ceilings
export const WORKFLOW_CONSTRAINTS = {
  MAX_NODES_PER_VERSION: 100,
  MAX_EDGES_PER_VERSION: 250,
  DEFAULT_MAX_LOOP_ITERATIONS: 500,
  MAX_LOOP_ITERATIONS_CEILING: 2500,
  DEFAULT_LOOP_CONCURRENCY: 5,
  MAX_LOOP_CONCURRENCY: 20,
  DEFAULT_NODE_TIMEOUT_SECONDS: 300,
  MAX_NODE_TIMEOUT_SECONDS: 3600,
  DEFAULT_RETRY_MAX_ATTEMPTS: 3,
  MAX_RETRY_ATTEMPTS: 10,
  MAX_AST_EXPRESSION_LENGTH: 4096,
  WEBHOOK_REPLAY_WINDOW_SECONDS: 300,
} as const;

// ------------------------------------------------------------------------------
// Action Errors & Connector Constants (Stage 6)
// ------------------------------------------------------------------------------

export const ACTION_ERROR_CODE = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  EXECUTION_ERROR: 'EXECUTION_ERROR',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  SSRF_RESTRICTION: 'SSRF_RESTRICTION',
  CONNECTOR_NOT_FOUND: 'CONNECTOR_NOT_FOUND',
  DEPRECATED_ACTION: 'DEPRECATED_ACTION',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
} as const;

export type ActionErrorCode = (typeof ACTION_ERROR_CODE)[keyof typeof ACTION_ERROR_CODE];

export const WORKFLOW_CONNECTOR_TYPE = {
  REST_API: 'rest_api',
  SALESFORCE: 'salesforce',
  HUBSPOT: 'hubspot',
  STRIPE: 'stripe',
  SENDGRID: 'sendgrid',
  SLACK: 'slack',
  JIRA: 'jira',
  SAP_ERP: 'sap_erp',
  CUSTOM: 'custom',
} as const;

export type WorkflowConnectorType = (typeof WORKFLOW_CONNECTOR_TYPE)[keyof typeof WORKFLOW_CONNECTOR_TYPE];

export const WORKFLOW_CONNECTOR_AUTH_TYPE = {
  NONE: 'none',
  API_KEY: 'api_key',
  BEARER_TOKEN: 'bearer_token',
  OAUTH2: 'oauth2',
  BASIC: 'basic',
} as const;

export type WorkflowConnectorAuthType = (typeof WORKFLOW_CONNECTOR_AUTH_TYPE)[keyof typeof WORKFLOW_CONNECTOR_AUTH_TYPE];

// ==========================================
// PHASE 21 STAGE 7: ADVANCED AST RULES & DECISION ENGINE CONSTANTS
// ==========================================

export const RULE_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  DISABLED: 'DISABLED',
  ARCHIVED: 'ARCHIVED',
  DEPRECATED: 'DEPRECATED',
} as const;

export type RuleStatus = (typeof RULE_STATUS)[keyof typeof RULE_STATUS];

export const RULE_CATEGORY = {
  GENERAL: 'general',
  FINANCE: 'finance',
  RISK: 'risk',
  COMPLIANCE: 'compliance',
  ROUTING: 'routing',
  DISCOUNT: 'discount',
  VALIDATION: 'validation',
  NOTIFICATION: 'notification',
  SCORING: 'scoring',
} as const;

export type RuleCategory = (typeof RULE_CATEGORY)[keyof typeof RULE_CATEGORY];

export const DECISION_TABLE_HIT_POLICY = {
  FIRST: 'FIRST',
  ALL: 'ALL',
  PRIORITY: 'PRIORITY',
  UNIQUE: 'UNIQUE',
} as const;

export type DecisionTableHitPolicy = (typeof DECISION_TABLE_HIT_POLICY)[keyof typeof DECISION_TABLE_HIT_POLICY];

export const CONDITION_TYPE = {
  EXPRESSION: 'EXPRESSION',
  DECISION_TREE: 'DECISION_TREE',
  DECISION_TABLE: 'DECISION_TABLE',
} as const;

export type ConditionType = (typeof CONDITION_TYPE)[keyof typeof CONDITION_TYPE];

export const AST_NODE_TYPE = {
  LITERAL: 'LITERAL',
  IDENTIFIER: 'IDENTIFIER',
  MEMBER_EXPRESSION: 'MEMBER_EXPRESSION',
  UNARY_EXPRESSION: 'UNARY_EXPRESSION',
  BINARY_EXPRESSION: 'BINARY_EXPRESSION',
  LOGICAL_EXPRESSION: 'LOGICAL_EXPRESSION',
  CALL_EXPRESSION: 'CALL_EXPRESSION',
  CONDITIONAL_EXPRESSION: 'CONDITIONAL_EXPRESSION',
  ARRAY_EXPRESSION: 'ARRAY_EXPRESSION',
} as const;

export type AstNodeType = (typeof AST_NODE_TYPE)[keyof typeof AST_NODE_TYPE];

export const RULE_ERROR_CODE = {
  SYNTAX_ERROR: 'SYNTAX_ERROR',
  TYPE_ERROR: 'TYPE_ERROR',
  EVALUATION_ERROR: 'EVALUATION_ERROR',
  COMPLEXITY_LIMIT_EXCEEDED: 'COMPLEXITY_LIMIT_EXCEEDED',
  DEPTH_LIMIT_EXCEEDED: 'DEPTH_LIMIT_EXCEEDED',
  TIMEOUT_EXCEEDED: 'TIMEOUT_EXCEEDED',
  CONFLICT_DETECTED: 'CONFLICT_DETECTED',
  RULE_NOT_FOUND: 'RULE_NOT_FOUND',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  IMMUTABLE_VERSION_VIOLATION: 'IMMUTABLE_VERSION_VIOLATION',
} as const;

export type RuleErrorCode = (typeof RULE_ERROR_CODE)[keyof typeof RULE_ERROR_CODE];

// --- Phase 21, Stage 8 Distributed Execution & Saga Constants ---

export const WORKER_ROLE = {
  ORCHESTRATOR: 'orchestrator',
  EXECUTOR: 'executor',
  SCHEDULER: 'scheduler',
  WATCHDOG: 'watchdog',
  COMPENSATOR: 'compensator',
} as const;

export type WorkerRole = (typeof WORKER_ROLE)[keyof typeof WORKER_ROLE];

export const WORKER_STATUS = {
  ACTIVE: 'ACTIVE',
  DRAINING: 'DRAINING',
  STOPPED: 'STOPPED',
  DEAD: 'DEAD',
} as const;

export type WorkerStatus = (typeof WORKER_STATUS)[keyof typeof WORKER_STATUS];

export const SAGA_STATUS = {
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  COMPENSATING: 'COMPENSATING',
  COMPENSATED: 'COMPENSATED',
  PARTIALLY_COMPENSATED: 'PARTIALLY_COMPENSATED',
  REQUIRES_INTERVENTION: 'REQUIRES_INTERVENTION',
  CANCELLED: 'CANCELLED',
  TIMED_OUT: 'TIMED_OUT',
} as const;

export type SagaStatus = (typeof SAGA_STATUS)[keyof typeof SAGA_STATUS];

export const SAGA_COMPENSATION_STRATEGY = {
  BACKWARD_SEQUENTIAL: 'BACKWARD_SEQUENTIAL',
  PARALLEL: 'PARALLEL',
} as const;

export type SagaCompensationStrategy =
  (typeof SAGA_COMPENSATION_STRATEGY)[keyof typeof SAGA_COMPENSATION_STRATEGY];

export const OUTBOX_STATUS = {
  PENDING: 'PENDING',
  PUBLISHED: 'PUBLISHED',
  FAILED: 'FAILED',
  RETRYING: 'RETRYING',
} as const;

export type OutboxStatus = (typeof OUTBOX_STATUS)[keyof typeof OUTBOX_STATUS];

export const DEAD_LETTER_STATUS = {
  DEAD_LETTERED: 'DEAD_LETTERED',
  REPLAYED: 'REPLAYED',
  DISCARDED: 'DISCARDED',
} as const;

export type DeadLetterStatus = (typeof DEAD_LETTER_STATUS)[keyof typeof DEAD_LETTER_STATUS];

export const DEAD_LETTER_CLASSIFICATION = {
  UNHANDLED_EXCEPTION: 'UNHANDLED_EXCEPTION',
  TIMEOUT: 'TIMEOUT',
  CRASH: 'CRASH',
  RATE_LIMITED: 'RATE_LIMITED',
  SECURITY_BREACH: 'SECURITY_BREACH',
  COMPENSATION_FAILURE: 'COMPENSATION_FAILURE',
} as const;

export type DeadLetterClassification =
  (typeof DEAD_LETTER_CLASSIFICATION)[keyof typeof DEAD_LETTER_CLASSIFICATION];

// Phase 21 Stage 9: Human Approvals, Interactive Steps & SLA Escalation Constants
export const APPROVAL_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CHANGES_REQUESTED: 'changes_requested',
  DELEGATED: 'delegated',
  ESCALATED: 'escalated',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  WITHDRAWN: 'withdrawn',
} as const;

export type EnterpriseApprovalStatus =
  (typeof APPROVAL_STATUS)[keyof typeof APPROVAL_STATUS];

export const APPROVAL_PRIORITY = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;

export type ApprovalPriority = (typeof APPROVAL_PRIORITY)[keyof typeof APPROVAL_PRIORITY];

export const APPROVAL_DECISION = {
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CHANGES_REQUESTED: 'changes_requested',
  DELEGATED: 'delegated',
  ABSTAINED: 'abstained',
  ESCALATED: 'escalated',
} as const;

export type ApprovalDecision = (typeof APPROVAL_DECISION)[keyof typeof APPROVAL_DECISION];

export const APPROVAL_POLICY_OUTCOME = {
  ALL_APPROVE: 'ALL_APPROVE',
  ANY_APPROVE: 'ANY_APPROVE',
  MAJORITY_APPROVE: 'MAJORITY_APPROVE',
  MINIMUM_APPROVAL_COUNT: 'MINIMUM_APPROVAL_COUNT',
  FIRST_RESPONSE: 'FIRST_RESPONSE',
  CUSTOM_POLICY: 'CUSTOM_POLICY',
} as const;

export type ApprovalPolicyOutcome =
  (typeof APPROVAL_POLICY_OUTCOME)[keyof typeof APPROVAL_POLICY_OUTCOME];

export const ASSIGNMENT_TARGET_TYPE = {
  USER: 'user',
  ROLE: 'role',
  TEAM: 'team',
  DEPARTMENT: 'department',
  MANAGER: 'manager',
} as const;

export type AssignmentTargetType =
  (typeof ASSIGNMENT_TARGET_TYPE)[keyof typeof ASSIGNMENT_TARGET_TYPE];

export const SLA_STATUS = {
  RUNNING: 'RUNNING',
  WARNING: 'WARNING',
  BREACHED: 'BREACHED',
  COMPLETED: 'COMPLETED',
  PAUSED: 'PAUSED',
} as const;

export type SlaStatus = (typeof SLA_STATUS)[keyof typeof SLA_STATUS];

export const ESCALATION_ACTION = {
  REMINDER: 'REMINDER',
  REASSIGN_MANAGER: 'REASSIGN_MANAGER',
  REASSIGN_ROLE: 'REASSIGN_ROLE',
  ADMIN_INTERVENE: 'ADMIN_INTERVENE',
  AUTO_CANCEL: 'AUTO_CANCEL',
} as const;

export type EscalationAction = (typeof ESCALATION_ACTION)[keyof typeof ESCALATION_ACTION];

export const APPROVAL_TOKEN_ACTION = {
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  VIEW: 'VIEW',
} as const;

export type ApprovalTokenAction =
  (typeof APPROVAL_TOKEN_ACTION)[keyof typeof APPROVAL_TOKEN_ACTION];

export const APPROVAL_AUDIT_ACTION = {
  CREATED: 'CREATED',
  ASSIGNED: 'ASSIGNED',
  REASSIGNED: 'REASSIGNED',
  DELEGATED: 'DELEGATED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  REMINDER_SENT: 'REMINDER_SENT',
  ESCALATED: 'ESCALATED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  WITHDRAWN: 'WITHDRAWN',
  RESUMED: 'RESUMED',
} as const;

export type ApprovalAuditAction =
  (typeof APPROVAL_AUDIT_ACTION)[keyof typeof APPROVAL_AUDIT_ACTION];

// ==============================================================================
// PHASE 21, STAGE 10: AI WORKFLOW INTELLIGENCE CONSTANTS
// ==============================================================================

export const AI_SESSION_STATUS = {
  IN_PROGRESS: 'IN_PROGRESS',
  CLARIFICATION_REQUIRED: 'CLARIFICATION_REQUIRED',
  SYNTHESIZED: 'SYNTHESIZED',
  VALIDATED: 'VALIDATED',
  SIMULATED: 'SIMULATED',
  APPLIED: 'APPLIED',
  FAILED: 'FAILED',
} as const;

export type AiSessionStatus =
  (typeof AI_SESSION_STATUS)[keyof typeof AI_SESSION_STATUS];

export const AI_PROVIDER_NAME = {
  OPENAI: 'openai',
  GEMINI: 'gemini',
  ANTHROPIC: 'anthropic',
  MOCK: 'mock',
} as const;

export type AiProviderName =
  (typeof AI_PROVIDER_NAME)[keyof typeof AI_PROVIDER_NAME];

export const AI_OPTIMIZATION_TYPE = {
  PARALLELIZATION: 'PARALLELIZATION',
  BATCHING: 'BATCHING',
  TIMEOUT_TUNING: 'TIMEOUT_TUNING',
  SLA_PROTECTION: 'SLA_PROTECTION',
  REDUNDANCY: 'REDUNDANCY',
} as const;

export type AiOptimizationType =
  (typeof AI_OPTIMIZATION_TYPE)[keyof typeof AI_OPTIMIZATION_TYPE];

export const AI_OPTIMIZATION_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  APPLIED: 'APPLIED',
} as const;

export type AiOptimizationStatus =
  (typeof AI_OPTIMIZATION_STATUS)[keyof typeof AI_OPTIMIZATION_STATUS];

export const AI_SIMULATION_STATUS = {
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type AiSimulationStatus =
  (typeof AI_SIMULATION_STATUS)[keyof typeof AI_SIMULATION_STATUS];

export const AI_REPAIR_STATUS = {
  PROPOSED: 'PROPOSED',
  APPROVED: 'APPROVED',
  APPLIED: 'APPLIED',
  REJECTED: 'REJECTED',
} as const;

export type AiRepairStatus =
  (typeof AI_REPAIR_STATUS)[keyof typeof AI_REPAIR_STATUS];

export const AI_ERROR_CATEGORY = {
  RATE_LIMIT: 'RATE_LIMIT',
  CREDENTIAL: 'CREDENTIAL',
  VALIDATION: 'VALIDATION',
  TIMEOUT: 'TIMEOUT',
  DEPENDENCY: 'DEPENDENCY',
  UNHANDLED: 'UNHANDLED',
} as const;

export type AiErrorCategory =
  (typeof AI_ERROR_CATEGORY)[keyof typeof AI_ERROR_CATEGORY];

export const AI_FEATURE_TYPE = {
  SYNTHESIS: 'SYNTHESIS',
  INTERPRETATION: 'INTERPRETATION',
  OPTIMIZATION: 'OPTIMIZATION',
  SIMULATION: 'SIMULATION',
  EXPLANATION: 'EXPLANATION',
  REPAIR: 'REPAIR',
} as const;

export type AiFeatureType =
  (typeof AI_FEATURE_TYPE)[keyof typeof AI_FEATURE_TYPE];

export const AI_CLARIFICATION_CATEGORY = {
  TRIGGER: 'trigger',
  CONDITION: 'condition',
  APPROVAL: 'approval',
  CREDENTIAL: 'credential',
  SLA: 'sla',
  GENERAL: 'general',
} as const;

export type AiClarificationCategory =
  (typeof AI_CLARIFICATION_CATEGORY)[keyof typeof AI_CLARIFICATION_CATEGORY];

// ==============================================================================
// STAGE 13 — WORKFLOW MARKETPLACE CONSTANTS
// ==============================================================================

export const MARKETPLACE_VISIBILITY = {
  PUBLIC: 'PUBLIC',
  ORGANISATION: 'ORGANISATION',
  RESTRICTED: 'RESTRICTED',
  PRIVATE: 'PRIVATE',
} as const;

export type MarketplaceVisibility =
  (typeof MARKETPLACE_VISIBILITY)[keyof typeof MARKETPLACE_VISIBILITY];

export const MARKETPLACE_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type MarketplaceStatus =
  (typeof MARKETPLACE_STATUS)[keyof typeof MARKETPLACE_STATUS];

export const MARKETPLACE_LICENSE = {
  MIT_REUSABLE: 'MIT_REUSABLE',
  INTERNAL_ENTERPRISE: 'INTERNAL_ENTERPRISE',
  ATTRIBUTION_REQUIRED: 'ATTRIBUTION_REQUIRED',
  CUSTOM: 'CUSTOM',
} as const;

export type MarketplaceLicense =
  (typeof MARKETPLACE_LICENSE)[keyof typeof MARKETPLACE_LICENSE];

export const MARKETPLACE_PERMISSION = {
  VIEW: 'VIEW',
  IMPORT: 'IMPORT',
  REVIEW: 'REVIEW',
  MANAGE: 'MANAGE',
} as const;

export type MarketplacePermission =
  (typeof MARKETPLACE_PERMISSION)[keyof typeof MARKETPLACE_PERMISSION];

export const MARKETPLACE_MODERATION_ACTION = {
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  SUSPENDED: 'SUSPENDED',
  RESTORED: 'RESTORED',
} as const;

export type MarketplaceModerationAction =
  (typeof MARKETPLACE_MODERATION_ACTION)[keyof typeof MARKETPLACE_MODERATION_ACTION];

export const MARKETPLACE_REPORT_REASON = {
  SECURITY_VULNERABILITY: 'SECURITY_VULNERABILITY',
  SPAM: 'SPAM',
  MALICIOUS_LOGIC: 'MALICIOUS_LOGIC',
  COPYRIGHT_INFRINGEMENT: 'COPYRIGHT_INFRINGEMENT',
  MISLEADING_DESCRIPTION: 'MISLEADING_DESCRIPTION',
  OTHER: 'OTHER',
} as const;

export type MarketplaceReportReason =
  (typeof MARKETPLACE_REPORT_REASON)[keyof typeof MARKETPLACE_REPORT_REASON];





