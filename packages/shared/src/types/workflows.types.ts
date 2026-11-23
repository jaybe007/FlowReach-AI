export type WorkflowTriggerType =
  | 'manual'
  | 'lead_created'
  | 'business_discovered'
  | 'discovery_completed'
  | 'lead_score_threshold'
  | 'lead_stage_changed'
  | 'task_created'
  | 'task_due'
  | 'task_overdue'
  | 'telegram_message_received'
  | 'scheduled_cron'
  | 'inactivity_detected';

export type WorkflowActionType =
  | 'search_businesses'
  | 'score_lead'
  | 'assign_lead'
  | 'update_lead'
  | 'create_task'
  | 'generate_draft'
  | 'generate_proposal'
  | 'send_notification'
  | 'request_approval'
  | 'send_telegram_alert'
  | 'delay';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface IWorkflowStepDefinition {
  id: string;
  name: string;
  actionType: WorkflowActionType;
  params: Record<string, any>;
  nextStepId?: string | null;
  conditions?: Array<{
    field: string;
    operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'is_true';
    value: any;
  }>;
}

export interface IAutomationWorkflow {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  triggerType: WorkflowTriggerType;
  triggerConfig: Record<string, any>;
  stepsDefinition: IWorkflowStepDefinition[];
  isActive: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAutomationWorkflowVersion {
  id: string;
  workflowId: string;
  version: number;
  definitionSnapshot: any;
  publishedBy?: string | null;
  createdAt: Date;
}

export interface IAutomationExecution {
  id: string;
  workflowId: string;
  organisationId: string;
  triggerType: string;
  triggerPayload: Record<string, any>;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'waiting_approval' | 'cancelled';
  startedAt?: Date | null;
  completedAt?: Date | null;
  durationMs: number;
  errorMessage?: string | null;
  createdAt: Date;
}

export interface IAutomationExecutionStep {
  id: string;
  executionId: string;
  stepKey: string;
  actionType: WorkflowActionType;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  inputPayload: Record<string, any>;
  outputPayload?: Record<string, any> | null;
  errorMessage?: string | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  durationMs: number;
}

export interface IAutomationApproval {
  id: string;
  organisationId: string;
  requestedById?: string | null;
  assignedApproverRole: string;
  actionType: string;
  riskCategory: string;
  targetEntity: string;
  targetEntityId?: string | null;
  proposedPayload: Record<string, any>;
  agentExecutionId?: string | null;
  workflowExecutionId?: string | null;
  stepKey?: string | null;
  status: ApprovalStatus;
  reviewedById?: string | null;
  reviewNotes?: string | null;
  reviewedAt?: Date | null;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAutomationTemplate {
  id: string;
  key: string;
  name: string;
  description: string;
  category: string;
  triggerType: WorkflowTriggerType;
  triggerConfig: Record<string, any>;
  stepsDefinition: IWorkflowStepDefinition[];
  isRecommended: boolean;
}
