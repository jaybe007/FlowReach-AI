// ==============================================================================
// FLOWREACH AI — PHASE 21 ENTERPRISE WORKFLOW TYPES
// ==============================================================================

import {
  EnterpriseWorkflowStatus,
  EnterpriseWorkflowDepartment,
  EnterpriseWorkflowCategory,
  WorkflowNodeType,
  WorkflowExecutionStatus,
  WorkflowStepStatus,
  WorkflowApprovalType,
  WorkflowApprovalStatus,
  WorkflowApprovalDecision,
  WorkflowCompensationStatus,
  WorkflowJoinPolicy,
  EnterpriseWorkflowTriggerType,
  WorkflowVariableDataType,
  WorkflowSlaEscalation,
  ActionErrorCode,
} from '../constants/enterprise-workflow.constants';

// ------------------------------------------------------------------------------
// Node Configuration Contracts (All 14 Archetypes)
// ------------------------------------------------------------------------------

export interface ITriggerNodeConfig {
  triggerType: EnterpriseWorkflowTriggerType;
  eventName?: string;
  filterExpression?: string;
  webhookToken?: string;
  webhookSecret?: string;
  cronExpression?: string;
  timezone?: string;
  debounceWindowMs?: number;
}

export interface IActionNodeConfig {
  domainAdapter: string; // e.g. 'sales', 'crm', 'finance', 'support', 'hr', 'marketing_journey', 'operations', 'custom_api'
  actionName: string; // e.g. 'create_invoice', 'escalate_ticket', 'enroll_recipient', 'send_sms'
  params: Record<string, any>;
  isCompensatable?: boolean;
  compensationHandler?: string;
  compensationParams?: Record<string, any>;
}

export interface IConditionNodeConfig {
  expression: string; // AST-evaluated expression (e.g. 'trigger.deal.amount > 50000 && trigger.deal.stage === "won"')
  truePort?: string;
  falsePort?: string;
}

export interface ISwitchCase {
  caseKey: string;
  matchValue: any;
  targetPort: string;
}

export interface ISwitchNodeConfig {
  expression: string;
  cases: ISwitchCase[];
  defaultPort: string;
}

export interface IForkNodeConfig {
  branchKeys: string[];
}

export interface IJoinNodeConfig {
  joinPolicy: WorkflowJoinPolicy; // 'all' | 'any' | 'n_of_m'
  requiredCount?: number; // For 'n_of_m'
  timeoutSeconds?: number;
}

export interface IDelayNodeConfig {
  delayType: 'relative' | 'absolute';
  durationSeconds?: number;
  resumeAtTimestamp?: string;
}

export interface IApprovalNodeConfig {
  approvalTitle: string;
  approvalDescription?: string;
  requiredRole: string; // e.g. 'manager', 'director', 'cfo', 'admin'
  approvalType: WorkflowApprovalType; // 'single' | 'multi_sequential' | 'multi_parallel' | 'four_eyes'
  minimumApprovals?: number;
  expiresAfterMinutes?: number;
  escalationAction?: WorkflowSlaEscalation;
}

export interface ILoopNodeConfig {
  arrayExpression: string; // e.g. 'steps.fetchOrder.items'
  itemAlias: string; // e.g. 'item'
  concurrencyLimit: number; // 1 to 20
  maxIterations: number; // 1 to 2500
}

export interface ITransformNodeConfig {
  mappingRules: Record<string, string>; // e.g. { 'invoice.clientEmail': 'trigger.customer.email' }
  targetVariable?: string;
}

export interface IAiNodeConfig {
  promptTemplate: string;
  model?: string; // e.g. 'gpt-4o', 'gpt-4o-mini'
  temperature?: number;
  maxTokens?: number;
  targetVariable?: string;
  outputFormat?: 'json' | 'text';
}

export interface IWebhookNodeConfig {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  bodyTemplate?: Record<string, any> | string;
  timeoutMs?: number;
  authConnectorId?: string;
}

export interface ISubWorkflowNodeConfig {
  subWorkflowId: string;
  version?: number;
  inputMappings?: Record<string, string>;
  waitForCompletion: boolean;
  targetVariable?: string;
}

export interface IEndNodeConfig {
  returnPayloadExpression?: string;
  executionStatus?: 'completed' | 'cancelled';
}

export type AnyNodeConfig =
  | ITriggerNodeConfig
  | IActionNodeConfig
  | IConditionNodeConfig
  | ISwitchNodeConfig
  | IForkNodeConfig
  | IJoinNodeConfig
  | IDelayNodeConfig
  | IApprovalNodeConfig
  | ILoopNodeConfig
  | ITransformNodeConfig
  | IAiNodeConfig
  | IWebhookNodeConfig
  | ISubWorkflowNodeConfig
  | IEndNodeConfig
  | Record<string, any>;

// ------------------------------------------------------------------------------
// Node, Port & Edge Graph Specifications
// ------------------------------------------------------------------------------

export interface IWorkflowNodePort {
  id: string;
  name: string;
  type: 'input' | 'output';
  dataType?: string;
}

export interface IWorkflowRetryPolicy {
  maxAttempts: number;
  backoff: 'exponential' | 'linear' | 'fixed';
  initialDelayMs?: number;
  maxDelayMs?: number;
}

export interface IEnterpriseWorkflowNodeDefinition {
  nodeKey: string;
  nodeType: WorkflowNodeType;
  label: string;
  description?: string;
  positionX: number;
  positionY: number;
  domainAdapter?: string;
  actionName?: string;
  config: AnyNodeConfig;
  inputSchema?: Record<string, any>;
  outputSchema?: Record<string, any>;
  retryPolicy?: IWorkflowRetryPolicy;
  timeoutSeconds?: number;
  isCompensation?: boolean;
}

export interface IEnterpriseWorkflowEdgeDefinition {
  edgeKey: string;
  sourceNodeKey: string;
  targetNodeKey: string;
  sourcePort: string;
  targetPort: string;
  conditionExpression?: string;
  label?: string;
}

export interface ICanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface IEnterpriseWorkflowGraphSnapshot {
  nodes: IEnterpriseWorkflowNodeDefinition[];
  edges: IEnterpriseWorkflowEdgeDefinition[];
  viewport?: ICanvasViewport;
}

// ------------------------------------------------------------------------------
// Entity Interfaces (Models 276–295)
// ------------------------------------------------------------------------------

export interface IEnterpriseWorkflow {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  department: EnterpriseWorkflowDepartment;
  category: EnterpriseWorkflowCategory;
  status: EnterpriseWorkflowStatus;
  activeVersion: number;
  isLocked: boolean;
  lockedByUserId?: string | null;
  tags: string[];
  slaPolicyId?: string | null;
  legacyWorkflowId?: string | null;
  createdById: string;
  updatedById?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEnterpriseWorkflowVersion {
  id: string;
  workflowId: string;
  organisationId: string;
  version: number;
  definitionHash: string;
  changeSummary?: string | null;
  canvasViewport: ICanvasViewport;
  isPublished: boolean;
  publishedAt?: Date | null;
  publishedByUserId?: string | null;
  createdAt: Date;
  nodes?: IEnterpriseWorkflowNodeDefinition[];
  edges?: IEnterpriseWorkflowEdgeDefinition[];
}

export interface IEnterpriseWorkflowExecution {
  id: string;
  workflowId: string;
  versionId: string;
  organisationId: string;
  correlationId: string;
  idempotencyKey?: string | null;
  status: WorkflowExecutionStatus;
  triggerType: string;
  triggerPayload: Record<string, any>;
  contextData: Record<string, any>;
  currentNodeKeys: string[];
  legacyExecutionId?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  durationMs: number;
  errorMessage?: string | null;
  errorStack?: string | null;
  failedNodeKey?: string | null;
  isCompensated: boolean;
  createdAt: Date;
}

export interface IEnterpriseWorkflowStepExecution {
  id: string;
  executionId: string;
  nodeKey: string;
  nodeType: string;
  status: WorkflowStepStatus;
  attemptNumber: number;
  inputData: Record<string, any>;
  outputData?: Record<string, any> | null;
  errorMessage?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  durationMs: number;
}

export interface IEnterpriseWorkflowApprovalRequest {
  id: string;
  executionId: string;
  organisationId: string;
  nodeKey: string;
  approvalTitle: string;
  approvalDescription?: string | null;
  requiredRole: string;
  approvalType: WorkflowApprovalType;
  minimumApprovals: number;
  status: WorkflowApprovalStatus;
  proposedChanges: Record<string, any>;
  contextSnapshot: Record<string, any>;
  legacyApprovalId?: string | null;
  expiresAt?: Date | null;
  createdAt: Date;
}

export interface IEnterpriseWorkflowApprovalDecision {
  id: string;
  requestId: string;
  approverUserId: string;
  decision: WorkflowApprovalDecision;
  comments?: string | null;
  signatureHash: string;
  delegatedToUserId?: string | null;
  decidedAt: Date;
}

export interface IEnterpriseWorkflowCompensationAction {
  id: string;
  executionId: string;
  nodeKey: string;
  compensationHandler: string;
  payload: Record<string, any>;
  status: WorkflowCompensationStatus;
  isCompensatable: boolean;
  attemptCount: number;
  failureReason?: string | null;
  executedAt?: Date | null;
}

export interface IEnterpriseWorkflowSlaPolicy {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  targetDurationMinutes: number;
  warningThresholdPct: number;
  escalationAction: WorkflowSlaEscalation;
  createdAt: Date;
}

export interface IEnterpriseWorkflowSlaViolation {
  id: string;
  slaPolicyId: string;
  executionId: string;
  organisationId: string;
  actualDurationMs: number;
  targetDurationMs: number;
  breachedAt: Date;
  actionTaken?: string | null;
}

export interface IEnterpriseWorkflowVariable {
  id: string;
  workflowId: string;
  organisationId: string;
  variableKey: string;
  dataType: WorkflowVariableDataType;
  defaultValue?: string | null;
  isEncrypted: boolean;
  isRequired: boolean;
  description?: string | null;
}

export interface IEnterpriseWorkflowQuota {
  id: string;
  organisationId: string;
  monthlyExecutionLimit: number;
  executionsThisMonth: number;
  maxConcurrentRuns: number;
  aiTokensBudgetMonthly: number;
  aiTokensUsedMonthly: number;
  periodStart: Date;
  periodEnd?: Date | null;
}

export interface IEnterpriseWorkflowAuditLog {
  id: string;
  organisationId: string;
  workflowId?: string | null;
  executionId?: string | null;
  actorUserId?: string | null;
  actorType: 'user' | 'system' | 'ai_assistant' | 'worker';
  action: string;
  details: Record<string, any>;
  ipAddress?: string | null;
  timestamp: Date;
}

// ------------------------------------------------------------------------------
// Domain Adapter & Action Execution Types (Stage 5)
// ------------------------------------------------------------------------------

export interface IDomainActionParamSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  required: boolean;
  defaultValue?: any;
  options?: Array<{ label: string; value: any }>;
}

export interface IDomainActionMetadata {
  name: string;
  displayName: string;
  description: string;
  parameters: IDomainActionParamSchema[];
  outputSchema?: Record<string, any>;
  isCompensatable?: boolean;
  compensationHandler?: string;
  version?: string;
  deprecated?: boolean;
  deprecationReason?: string;
  supportedUntil?: string;
  requiredPermissions?: string[];
  rateLimit?: { points: number; durationSeconds: number };
}

export interface IDomainAdapterMetadata {
  key: string;
  displayName: string;
  department: string;
  description: string;
  version?: string;
  supportedConnectorTypes?: string[];
  actions: IDomainActionMetadata[];
}

export interface IActionExecutionContext {
  organisationId: string;
  executionId: string;
  nodeKey: string;
  contextData: Record<string, any>;
  stepExecutionId?: string;
  userId?: string;
  connectorId?: string;
}

export interface IActionResult {
  success: boolean;
  data?: Record<string, any> | null;
  error?: string | null;
  errorCode?: ActionErrorCode;
  logs?: Array<{ level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any }>;
  retryable?: boolean;
  executionDurationMs?: number;
  outputSanitized?: boolean;
}

export interface ICompensationResult {
  success: boolean;
  data?: Record<string, any> | null;
  error?: string | null;
  retryable?: boolean;
}

// ------------------------------------------------------------------------------
// Enterprise Connector & Credential Types (Stage 6)
// ------------------------------------------------------------------------------

export interface IEnterpriseWorkflowConnector {
  id: string;
  organisationId: string;
  connectorType: string;
  name: string;
  baseUrl?: string | null;
  authType: string;
  encryptedCredentials: string;
  iv: string;
  integrationAccountId?: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface IConnectorCredentials {
  apiKey?: string;
  headerName?: string;
  token?: string;
  username?: string;
  password?: string;
  clientId?: string;
  clientSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  scopes?: string[];
  customHeaders?: Record<string, string>;
}

export interface IConnectorCatalogItem {
  connectorType: string;
  displayName: string;
  category: string;
  description: string;
  supportedAuthTypes: string[];
  defaultBaseUrl?: string;
  docUrl?: string;
}

// ==========================================
// PHASE 21 STAGE 7: ADVANCED AST RULES & DECISION ENGINE TYPES
// ==========================================

export interface IAstNodeLocation {
  start: { line: number; column: number };
  end: { line: number; column: number };
}

export interface IAstNode {
  type: string;
  loc?: IAstNodeLocation;
}

export interface ILiteralNode extends IAstNode {
  type: 'LITERAL';
  value: string | number | boolean | null;
  raw?: string;
}

export interface IIdentifierNode extends IAstNode {
  type: 'IDENTIFIER';
  name: string;
}

export interface IMemberExpressionNode extends IAstNode {
  type: 'MEMBER_EXPRESSION';
  object: AstExpressionNode;
  property: AstExpressionNode;
  computed: boolean; // e.g. foo.bar (false) vs foo[bar] (true)
}

export interface IUnaryExpressionNode extends IAstNode {
  type: 'UNARY_EXPRESSION';
  operator: '!' | 'NOT' | '-' | '+';
  argument: AstExpressionNode;
}

export interface IBinaryExpressionNode extends IAstNode {
  type: 'BINARY_EXPRESSION';
  operator:
    | '==='
    | '=='
    | '!=='
    | '!='
    | '>'
    | '>='
    | '<'
    | '<='
    | '+'
    | '-'
    | '*'
    | '/'
    | '%'
    | 'in'
    | 'not in'
    | 'contains'
    | 'startsWith'
    | 'endsWith'
    | 'matches';
  left: AstExpressionNode;
  right: AstExpressionNode;
}

export interface ILogicalExpressionNode extends IAstNode {
  type: 'LOGICAL_EXPRESSION';
  operator: 'AND' | 'OR' | '&&' | '||';
  left: AstExpressionNode;
  right: AstExpressionNode;
}

export interface ICallExpressionNode extends IAstNode {
  type: 'CALL_EXPRESSION';
  callee: string;
  arguments: AstExpressionNode[];
}

export interface IConditionalExpressionNode extends IAstNode {
  type: 'CONDITIONAL_EXPRESSION';
  test: AstExpressionNode;
  consequent: AstExpressionNode;
  alternate: AstExpressionNode;
}

export interface IArrayExpressionNode extends IAstNode {
  type: 'ARRAY_EXPRESSION';
  elements: AstExpressionNode[];
}

export type AstExpressionNode =
  | ILiteralNode
  | IIdentifierNode
  | IMemberExpressionNode
  | IUnaryExpressionNode
  | IBinaryExpressionNode
  | ILogicalExpressionNode
  | ICallExpressionNode
  | IConditionalExpressionNode
  | IArrayExpressionNode;

export interface IRuleActionConfig {
  outcome?: string;
  returnValues?: Record<string, any>;
  branch?: string;
  metadata?: Record<string, any>;
}

export interface IRuleEvaluationResult {
  ruleId: string;
  version: number;
  ruleKey: string;
  matched: boolean;
  outcome?: string;
  returnValues?: Record<string, any>;
  branch?: string;
  durationMs: number;
  explanation?: string;
  error?: string;
}

export interface IDecisionTableInputColumn {
  columnKey: string;
  label: string;
  expression: string;
  dataType: 'string' | 'number' | 'boolean' | 'date';
}

export interface IDecisionTableOutputColumn {
  columnKey: string;
  label: string;
  dataType: 'string' | 'number' | 'boolean' | 'object';
  defaultValue?: any;
}

export interface IDecisionTableRow {
  rowId: string;
  priority: number;
  conditionCells: Record<string, string>; // columnKey -> operator expression, e.g. ">= 50000", "'enterprise'", "10000..50000"
  outputCells: Record<string, any>; // columnKey -> value
  description?: string;
}

export interface IDecisionTableEvaluationResult {
  tableId: string;
  version: number;
  hitPolicy: string;
  matchedRows: Array<{
    rowId: string;
    priority: number;
    description?: string;
    outputCells: Record<string, any>;
  }>;
  output: Record<string, any>;
  durationMs: number;
  explanation: string;
  conflicts?: string[];
}

export interface IDecisionTreeNode {
  id: string;
  name?: string;
  condition?: string;
  trueBranch?: IDecisionTreeNode;
  falseBranch?: IDecisionTreeNode;
  children?: Array<{
    id: string;
    condition: string;
    node: IDecisionTreeNode;
    isDefault?: boolean;
  }>;
  outcome?: string;
  returnValues?: Record<string, any>;
  isDefault?: boolean;
}

export interface IDecisionTreeEvaluationResult {
  selectedNodeId: string;
  outcome?: string;
  returnValues?: Record<string, any>;
  pathTaken: string[];
  durationMs: number;
  explanation: string;
}

export interface IRuleSimulationRequest {
  targetType: 'RULE' | 'DECISION_TABLE' | 'EXPRESSION';
  expression?: string;
  ruleId?: string;
  version?: number;
  tableId?: string;
  inputContext: Record<string, any>;
}

export interface IRuleSimulationResponse {
  success: boolean;
  result: any;
  durationMs: number;
  explanation: string;
  astSummary?: {
    depth: number;
    nodeCount: number;
  };
  conflicts?: string[];
  error?: string;
}

// ==========================================
// PHASE 21 STAGE 8: DISTRIBUTED ORCHESTRATION & SAGA TYPES
// ==========================================

export interface IWorkflowWorker {
  id: string;
  workerId: string;
  hostname: string;
  pid: number;
  roles: string[];
  status: string;
  maxConcurrency: number;
  activeJobsCount: number;
  pollIntervalMs: number;
  startedAt: Date;
  lastHeartbeatAt: Date;
  metadata?: Record<string, any>;
  organisationId?: string | null;
}

export interface IRegisterWorkerDto {
  workerId: string;
  hostname: string;
  pid: number;
  roles?: string[];
  maxConcurrency?: number;
  pollIntervalMs?: number;
  metadata?: Record<string, any>;
  organisationId?: string;
}

export interface IWorkerHeartbeatDto {
  activeJobsCount: number;
  cpuUsagePct?: number;
  memoryUsageMb?: number;
  metadata?: Record<string, any>;
}

export interface IExecutionLease {
  id: string;
  lockKey: string;
  executionId?: string | null;
  workerId: string;
  fencingToken: string | number | bigint;
  token: string;
  leaseDurationMs: number;
  acquiredAt: Date;
  expiresAt: Date;
  renewCount: number;
}

export interface ILeaseAcquisitionResult {
  acquired: boolean;
  token?: string;
  fencingToken?: string | number | bigint;
  expiresAt?: Date;
  currentHolderWorkerId?: string;
}

export interface IOutboxEvent {
  id: string;
  organisationId: string;
  topic: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, any>;
  status: string;
  retryCount: number;
  maxRetries: number;
  errorMessage?: string | null;
  createdAt: Date;
  scheduledFor: Date;
  publishedAt?: Date | null;
}

export interface ICreateOutboxEventDto {
  topic: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, any>;
  scheduledFor?: Date;
}

export interface ISagaInstance {
  id: string;
  sagaId: string;
  executionId: string;
  organisationId: string;
  status: string;
  compensationStrategy: string;
  totalSteps: number;
  completedStepsCount: number;
  compensatedStepsCount: number;
  failedStepsCount: number;
  failureReason?: string | null;
  manualInterventionNote?: string | null;
  startedAt: Date;
  completedAt?: Date | null;
  compensationStartedAt?: Date | null;
  compensationCompletedAt?: Date | null;
  details?: Record<string, any>;
}

export interface ISagaStep {
  stepId: string;
  nodeKey: string;
  actionId: string;
  status: string;
  compensationHandler?: string;
  compensationPayload?: Record<string, any>;
  isCompensatable: boolean;
  executedAt?: Date;
  compensatedAt?: Date;
  error?: string;
}

export interface ISagaCompensationResult {
  sagaId: string;
  executionId: string;
  status: string;
  totalCompensations: number;
  executedCount: number;
  failedCount: number;
  requiresIntervention: boolean;
  details: Array<{
    nodeKey: string;
    handler: string;
    status: string;
    error?: string;
  }>;
}

export interface IDeadLetterRecord {
  id: string;
  organisationId: string;
  executionId?: string | null;
  originalQueue: string;
  jobId?: string | null;
  jobPayload: Record<string, any>;
  errorClassification: string;
  errorMessage: string;
  errorStack?: string | null;
  retryCount: number;
  status: string;
  replayedAt?: Date | null;
  replayedByUserId?: string | null;
  discardedAt?: Date | null;
  discardedByUserId?: string | null;
  discardReason?: string | null;
  createdAt: Date;
}

export interface IReplayDeadLetterDto {
  targetQueue?: string;
  overridePayload?: Record<string, any>;
  reason?: string;
}

export interface IDistributedTraceContext {
  traceId: string;
  correlationId: string;
  parentExecutionId?: string;
  executionId: string;
  workerId?: string;
  sagaId?: string;
  nodeKey?: string;
}

// Stage 9: Human Approvals, Interactive Steps & SLA Escalation Interfaces

export interface IApprovalRequest {
  id: string;
  executionId: string;
  organisationId: string;
  nodeKey: string;
  approvalTitle: string;
  approvalDescription?: string | null;
  requiredRole: string;
  approvalType: string;
  priority: string;
  requestingUserId?: string | null;
  policyId?: string | null;
  formId?: string | null;
  chainLevel: number;
  maxChainLevels: number;
  minimumApprovals: number;
  status: string;
  proposedChanges: Record<string, any>;
  contextSnapshot: Record<string, any>;
  resolutionDetails: Record<string, any>;
  resolvedAt?: Date | null;
  expiresAt?: Date | null;
  createdAt: Date;
  decisions?: IApprovalDecision[];
  assignments?: IApprovalAssignment[];
  policy?: IApprovalPolicy | null;
  form?: IApprovalForm | null;
}

export interface ICreateApprovalRequestDto {
  executionId: string;
  organisationId: string;
  nodeKey: string;
  approvalTitle: string;
  approvalDescription?: string;
  requiredRole?: string;
  approvalType?: string;
  priority?: string;
  requestingUserId?: string;
  policyId?: string;
  formId?: string;
  chainLevel?: number;
  maxChainLevels?: number;
  minimumApprovals?: number;
  proposedChanges?: Record<string, any>;
  contextSnapshot?: Record<string, any>;
  expiresInMinutes?: number;
  assignments?: Array<{
    assignedType: string;
    assignedToId: string;
    assignedUserId?: string;
    isMandatory?: boolean;
    orderIndex?: number;
  }>;
}

export interface IApprovalAssignment {
  id: string;
  requestId: string;
  organisationId: string;
  assignedType: string;
  assignedToId: string;
  assignedUserId?: string | null;
  status: string;
  isMandatory: boolean;
  orderIndex: number;
  assignedAt: Date;
  completedAt?: Date | null;
}

export interface IApprovalDecision {
  id: string;
  requestId: string;
  approverUserId: string;
  decision: string;
  comments?: string | null;
  signatureHash: string;
  delegatedToUserId?: string | null;
  metadata: Record<string, any>;
  decidedAt: Date;
}

export interface ISubmitApprovalDecisionDto {
  decision: string;
  comments?: string;
  delegatedToUserId?: string;
  formResponse?: Record<string, any>;
  attachments?: Array<{
    fileKey: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    checksum?: string;
  }>;
  signatureHash?: string;
  metadata?: Record<string, any>;
}

export interface IApprovalPolicy {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  outcomeRule: string;
  minimumApprovalCount: number;
  majorityThresholdPct: number;
  allowSelfApproval: boolean;
  allowDelegation: boolean;
  fallbackApproverRole?: string | null;
  fallbackApproverUserId?: string | null;
  config: Record<string, any>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateApprovalPolicyDto {
  name: string;
  description?: string;
  outcomeRule?: string;
  minimumApprovalCount?: number;
  majorityThresholdPct?: number;
  allowSelfApproval?: boolean;
  allowDelegation?: boolean;
  fallbackApproverRole?: string;
  fallbackApproverUserId?: string;
  config?: Record<string, any>;
}

export interface IApprovalDelegation {
  id: string;
  organisationId: string;
  delegatorUserId: string;
  delegateeUserId?: string | null;
  delegateeRole?: string | null;
  scope: string;
  workflowId?: string | null;
  maxAmount?: number | null;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  reason?: string | null;
  createdAt: Date;
}

export interface ICreateApprovalDelegationDto {
  delegateeUserId?: string;
  delegateeRole?: string;
  scope?: string;
  workflowId?: string;
  maxAmount?: number;
  startDate: string | Date;
  endDate: string | Date;
  reason?: string;
}

export interface IApprovalFormField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'checkbox' | 'textarea' | 'file';
  required?: boolean;
  options?: Array<{ label: string; value: string }>;
  defaultValue?: any;
  placeholder?: string;
  validationRules?: Record<string, any>;
  conditionalOn?: {
    fieldKey: string;
    equals: any;
  };
}

export interface IApprovalForm {
  id: string;
  organisationId: string;
  name: string;
  title: string;
  description?: string | null;
  version: number;
  schema: IApprovalFormField[];
  uiSchema: Record<string, any>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateApprovalFormDto {
  name: string;
  title: string;
  description?: string;
  schema: IApprovalFormField[];
  uiSchema?: Record<string, any>;
}

export interface IApprovalFormResponse {
  id: string;
  formId: string;
  requestId: string;
  organisationId: string;
  submittedByUserId: string;
  responseData: Record<string, any>;
  attachments: Array<Record<string, any>>;
  submittedAt: Date;
}

export interface ISlaInstance {
  id: string;
  organisationId: string;
  executionId: string;
  requestId?: string | null;
  policyId?: string | null;
  status: string;
  deadlineAt: Date;
  warningAt?: Date | null;
  targetDurationMinutes: number;
  businessCalendar: string;
  timeZone: string;
  pausedAt?: Date | null;
  totalPausedDurationMs: number;
  breachedAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
}

export interface ICreateSlaInstanceDto {
  executionId: string;
  requestId?: string;
  policyId?: string;
  targetDurationMinutes: number;
  warningThresholdPct?: number;
  businessCalendar?: string;
  timeZone?: string;
}

export interface IEscalationRecord {
  id: string;
  organisationId: string;
  requestId: string;
  slaInstanceId?: string | null;
  escalationLevel: number;
  escalationAction: string;
  triggeredAt: Date;
  targetUserId?: string | null;
  targetRole?: string | null;
  status: string;
  notes?: string | null;
}

export interface IApprovalToken {
  id: string;
  organisationId: string;
  requestId: string;
  tokenHash: string;
  userId: string;
  action: string;
  expiresAt: Date;
  isUsed: boolean;
  usedAt?: Date | null;
}

export interface IApprovalAuditRecord {
  id: string;
  organisationId: string;
  requestId: string;
  executionId?: string | null;
  actorUserId?: string | null;
  actorType: string;
  action: string;
  details: Record<string, any>;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}

// ==============================================================================
// PHASE 21, STAGE 10: AI WORKFLOW INTELLIGENCE TYPES & CONTRACTS
// ==============================================================================

export interface IWorkflowIntermediateRepresentation {
  businessObjective: string;
  trigger: {
    type: string;
    sourceDomain: string;
    eventFilter?: Record<string, any>;
    description: string;
  };
  actions: Array<{
    actionKey: string;
    domainAdapter: string;
    actionName: string;
    description: string;
    requiredInputs: Record<string, any>;
    dependsOn?: string[];
  }>;
  conditions: Array<{
    conditionKey: string;
    expression: string;
    trueBranchNext: string;
    falseBranchNext?: string;
  }>;
  delays: Array<{
    delayKey: string;
    durationMinutes: number;
    businessCalendar?: string;
  }>;
  approvals: Array<{
    approvalKey: string;
    title: string;
    requiredRole?: string;
    consensusPolicy?: string;
    timeoutHours?: number;
  }>;
  escalations: Array<{
    escalationKey: string;
    triggerCondition: string;
    action: string;
    targetRole?: string;
  }>;
  integrations: string[];
  completionCondition: string;
  failureCondition: string;
  confidenceScore: number;
}

export interface IAiWorkflowSession {
  id: string;
  organisationId: string;
  userId: string;
  workflowId?: string | null;
  title: string;
  status: string;
  initialPrompt: string;
  refinedPrompt?: string | null;
  provider: string;
  model: string;
  contextMetadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  requirements?: IAiWorkflowRequirement[];
  clarifications?: IAiWorkflowClarification[];
  syntheses?: IAiWorkflowSynthesis[];
}

export interface ICreateAiSessionDto {
  initialPrompt: string;
  workflowId?: string;
  provider?: string;
  model?: string;
  title?: string;
  contextMetadata?: Record<string, any>;
}

export interface IInterpretPromptDto {
  prompt: string;
  contextMetadata?: Record<string, any>;
}

export interface IAiWorkflowRequirement {
  id: string;
  sessionId: string;
  organisationId: string;
  businessObjective: string;
  triggerDefinition: Record<string, any>;
  actionsDefinition: any[];
  conditionsDefinition: any[];
  delaysDefinition: any[];
  approvalsDefinition: any[];
  escalationsDefinition: any[];
  integrationsNeeded: string[];
  completionCondition?: string | null;
  failureCondition?: string | null;
  isComplete: boolean;
  confidenceScore: number;
  rawInterpretation: Record<string, any>;
  createdAt: Date;
}

export interface IAiWorkflowClarification {
  id: string;
  sessionId: string;
  organisationId: string;
  questionKey: string;
  questionText: string;
  category: string;
  options: string[] | any[];
  allowsCustomInput: boolean;
  selectedAnswer?: string | null;
  isAnswered: boolean;
  answeredAt?: Date | null;
  createdAt: Date;
}

export interface ISubmitClarificationAnswerDto {
  answer: string;
}

export interface IAiWorkflowSynthesis {
  id: string;
  sessionId: string;
  organisationId: string;
  synthesisVersion: number;
  workflowName: string;
  department: string;
  category: string;
  nodes: any[];
  edges: any[];
  viewport: Record<string, any>;
  definitionHash: string;
  isValid: boolean;
  validationErrors: any[];
  validationWarnings: any[];
  rationale?: string | null;
  appliedToDraftId?: string | null;
  isApplied: boolean;
  createdAt: Date;
}

export interface ISynthesizeWorkflowDto {
  workflowName?: string;
  department?: string;
  category?: string;
}

export interface IAiWorkflowOptimization {
  id: string;
  organisationId: string;
  workflowId: string;
  versionNumber: number;
  optimizationType: string;
  title: string;
  affectedNodeKeys: string[];
  currentConfig: Record<string, any>;
  proposedConfig: Record<string, any>;
  reason: string;
  expectedBenefit: string;
  potentialRisk?: string | null;
  confidenceScore: number;
  status: string;
  reviewedByUserId?: string | null;
  reviewedAt?: Date | null;
  createdAt: Date;
}

export interface IRequestOptimizationDto {
  versionNumber?: number;
  focusArea?: string; // 'efficiency', 'concurrency', 'latency', 'all'
}

export interface IAiSimulationReport {
  id: string;
  organisationId: string;
  workflowId?: string | null;
  sessionId?: string | null;
  scenarioName: string;
  inputPayload: Record<string, any>;
  simulatedPath: any[];
  estimatedDurationMs: number;
  identifiedBottlenecks: any[];
  slaBreachRiskPct: number;
  branchEvaluationTrace: any[];
  compensationSimulated: boolean;
  status: string;
  createdAt: Date;
}

export interface IRunAiSimulationDto {
  scenarioName?: string;
  inputPayload?: Record<string, any>;
  versionNumber?: number;
}

export interface IAiWorkflowExplanation {
  id: string;
  organisationId: string;
  workflowId?: string | null;
  executionId?: string | null;
  userId: string;
  question: string;
  explanationType: string;
  answerText: string;
  referencedNodeKeys: string[];
  metadata: Record<string, any>;
  createdAt: Date;
}

export interface IAskWorkflowQuestionDto {
  question: string;
  executionId?: string;
  versionNumber?: number;
}

export interface IAiRepairProposal {
  id: string;
  organisationId: string;
  workflowId: string;
  executionId: string;
  failedNodeKey: string;
  errorCategory: string;
  rootCauseAnalysis: string;
  suggestedCorrection: string;
  patchConfig: Record<string, any>;
  requiresApproval: boolean;
  status: string;
  reviewedByUserId?: string | null;
  reviewedAt?: Date | null;
  appliedAt?: Date | null;
  createdAt: Date;
}

export interface IDiagnoseExecutionDto {
  additionalContext?: string;
}

export interface IApplyRepairPatchDto {
  approved: boolean;
  reviewNotes?: string;
}

export interface IEnterpriseWorkflowAiUsageRecord {
  id: string;
  organisationId: string;
  userId?: string | null;
  sessionId?: string | null;
  feature: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  durationMs: number;
  statusCode: number;
  createdAt: Date;
}

export interface IAiCompletionRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface IAiCompletionResponse {
  content: string;
  parsedJson?: any;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  provider: string;
  model: string;
}

// ==============================================================================
// STAGE 13 — WORKFLOW MARKETPLACE TYPES
// ==============================================================================

export interface IMarketplaceTemplateSummary {
  id: string;
  templateKey: string;
  name: string;
  slug: string;
  summary: string;
  department: string;
  category: string;
  industry: string;
  visibility: string;
  status: string;
  licenseType: string;
  authorName: string;
  isVerified: boolean;
  isFeatured: boolean;
  activeVersion: string;
  totalImports: number;
  ratingAverage: number;
  reviewCount: number;
  estimatedComplexity: string;
  iconUrl?: string;
  tags: string[];
  createdAt: string;
  publishedAt?: string;
}

export interface IMarketplaceTemplateDetail extends IMarketplaceTemplateSummary {
  description: string;
  requiredIntegrations: string[];
  requiredPermissions: string[];
  bannerUrl?: string;
  activeVersionSnapshot?: {
    version: string;
    nodeCount: number;
    triggerType: string;
    releaseNotes?: string;
    graph: {
      nodes: any[];
      edges: any[];
    };
  };
}

export interface IMarketplaceVersionItem {
  id: string;
  templateId: string;
  version: string;
  versionCode: number;
  changelog?: string;
  releaseNotes?: string;
  nodeCount: number;
  triggerType: string;
  isDeprecated: boolean;
  createdAt: string;
}

export interface IMarketplaceImportResult {
  importId: string;
  templateId: string;
  templateName: string;
  generatedWorkflowId: string;
  appliedVersion: string;
  requiredIntegrations: string[];
  placeholdersToConfigure: string[];
  createdAt: string;
}

export interface IMarketplaceReviewItem {
  id: string;
  templateId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerifiedImport: boolean;
  helpfulCount: number;
  createdAt: string;
}

export interface IMarketplacePublishDto {
  sourceWorkflowId: string;
  name: string;
  summary: string;
  description: string;
  department: string;
  category: string;
  industry?: string;
  visibility?: 'PUBLIC' | 'ORGANISATION' | 'RESTRICTED' | 'PRIVATE';
  licenseType?: string;
  tags?: string[];
  estimatedComplexity?: string;
}

export interface IMarketplaceSanitizationResult {
  isValid: boolean;
  sanitizedGraph: {
    nodes: any[];
    edges: any[];
  };
  scrubbedSecretsCount: number;
  detectedIntegrations: string[];
  placeholdersInserted: string[];
  validationWarnings: string[];
  validationErrors: string[];
}






