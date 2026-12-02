import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsObject,
  IsIn,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ApprovalAssignmentInputDto {
  @IsString()
  assignedType!: 'user' | 'role' | 'team' | 'department' | 'manager';

  @IsString()
  assignedToId!: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @IsNumber()
  orderIndex?: number;
}

export class CreateApprovalRequestDto {
  @IsString()
  executionId!: string;

  @IsString()
  nodeKey!: string;

  @IsString()
  approvalTitle!: string;

  @IsOptional()
  @IsString()
  approvalDescription?: string;

  @IsOptional()
  @IsString()
  requiredRole?: string;

  @IsOptional()
  @IsString()
  approvalType?: 'single' | 'multi_sequential' | 'multi_parallel' | 'four_eyes';

  @IsOptional()
  @IsIn(['low', 'normal', 'high', 'urgent'])
  priority?: 'low' | 'normal' | 'high' | 'urgent';

  @IsOptional()
  @IsString()
  requestingUserId?: string;

  @IsOptional()
  @IsString()
  policyId?: string;

  @IsOptional()
  @IsString()
  formId?: string;

  @IsOptional()
  @IsNumber()
  chainLevel?: number;

  @IsOptional()
  @IsNumber()
  maxChainLevels?: number;

  @IsOptional()
  @IsNumber()
  minimumApprovals?: number;

  @IsOptional()
  @IsObject()
  proposedChanges?: Record<string, any>;

  @IsOptional()
  @IsObject()
  contextSnapshot?: Record<string, any>;

  @IsOptional()
  @IsNumber()
  expiresInMinutes?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApprovalAssignmentInputDto)
  assignments?: ApprovalAssignmentInputDto[];
}

export class SubmitApprovalDecisionDto {
  @IsIn(['approved', 'rejected', 'changes_requested', 'delegated', 'abstained', 'escalated'])
  decision!: 'approved' | 'rejected' | 'changes_requested' | 'delegated' | 'abstained' | 'escalated';

  @IsOptional()
  @IsString()
  comments?: string;

  @IsOptional()
  @IsString()
  delegatedToUserId?: string;

  @IsOptional()
  @IsObject()
  formResponse?: Record<string, any>;

  @IsOptional()
  @IsArray()
  attachments?: Array<{
    fileKey: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    checksum?: string;
  }>;

  @IsOptional()
  @IsString()
  signatureHash?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateApprovalPolicyDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['ALL_APPROVE', 'ANY_APPROVE', 'MAJORITY_APPROVE', 'MINIMUM_APPROVAL_COUNT', 'FIRST_RESPONSE', 'CUSTOM_POLICY'])
  outcomeRule?: 'ALL_APPROVE' | 'ANY_APPROVE' | 'MAJORITY_APPROVE' | 'MINIMUM_APPROVAL_COUNT' | 'FIRST_RESPONSE' | 'CUSTOM_POLICY';

  @IsOptional()
  @IsNumber()
  @Min(1)
  minimumApprovalCount?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  majorityThresholdPct?: number;

  @IsOptional()
  @IsBoolean()
  allowSelfApproval?: boolean;

  @IsOptional()
  @IsBoolean()
  allowDelegation?: boolean;

  @IsOptional()
  @IsString()
  fallbackApproverRole?: string;

  @IsOptional()
  @IsString()
  fallbackApproverUserId?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, any>;
}

export class CreateApprovalDelegationDto {
  @IsOptional()
  @IsString()
  delegateeUserId?: string;

  @IsOptional()
  @IsString()
  delegateeRole?: string;

  @IsOptional()
  @IsIn(['ALL', 'WORKFLOW_SPECIFIC', 'THRESHOLD_LIMITED'])
  scope?: 'ALL' | 'WORKFLOW_SPECIFIC' | 'THRESHOLD_LIMITED';

  @IsOptional()
  @IsString()
  workflowId?: string;

  @IsOptional()
  @IsNumber()
  maxAmount?: number;

  @IsString()
  startDate!: string;

  @IsString()
  endDate!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateApprovalFormDto {
  @IsString()
  name!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  schema!: any[];

  @IsOptional()
  @IsObject()
  uiSchema?: Record<string, any>;
}

export class CreateSlaInstanceDto {
  @IsString()
  executionId!: string;

  @IsOptional()
  @IsString()
  requestId?: string;

  @IsOptional()
  @IsString()
  policyId?: string;

  @IsNumber()
  @Min(1)
  targetDurationMinutes!: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  warningThresholdPct?: number;

  @IsOptional()
  @IsString()
  businessCalendar?: string;

  @IsOptional()
  @IsString()
  timeZone?: string;
}

export class TriggerEscalationDto {
  @IsNumber()
  @Min(1)
  escalationLevel!: number;

  @IsIn(['REMINDER', 'REASSIGN_MANAGER', 'REASSIGN_ROLE', 'ADMIN_INTERVENE', 'AUTO_CANCEL'])
  escalationAction!: 'REMINDER' | 'REASSIGN_MANAGER' | 'REASSIGN_ROLE' | 'ADMIN_INTERVENE' | 'AUTO_CANCEL';

  @IsOptional()
  @IsString()
  targetUserId?: string;

  @IsOptional()
  @IsString()
  targetRole?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class GenerateApprovalTokenDto {
  @IsString()
  userId!: string;

  @IsIn(['APPROVE', 'REJECT', 'VIEW'])
  action!: 'APPROVE' | 'REJECT' | 'VIEW';

  @IsOptional()
  @IsNumber()
  expiresInMinutes?: number;
}
