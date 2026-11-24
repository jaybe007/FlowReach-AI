import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  Min,
  Max,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  SecuritySeverity,
  SecurityAlertStatus,
  SecurityIncidentCategory,
  SecurityIncidentStatus,
  DataClassification,
  DsrType,
  DsrStatus,
  ComplianceFramework,
  ControlStatus,
  VendorRiskLevel,
  PolicyCategory,
  PolicyStatus,
  AiModelStatus,
} from '@flowreach/shared';

// ==================== MFA & SESSION DTOS ====================

export class VerifyMfaDto {
  @ApiProperty({ description: '6-digit TOTP code from Authenticator App or 8-character recovery code' })
  @IsString()
  code!: string;
}

export class DisableMfaDto {
  @ApiProperty({ description: 'Current password to verify identity before disabling MFA' })
  @IsString()
  password!: string;

  @ApiProperty({ description: 'Current 6-digit TOTP code' })
  @IsString()
  code!: string;
}

export class RevokeSessionDto {
  @ApiProperty({ description: 'Session ID to revoke' })
  @IsString()
  sessionId!: string;
}

// ==================== SECURITY EVENT & ALERT DTOS ====================

export class QuerySecurityEventsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  eventType?: string;

  @ApiPropertyOptional({ enum: ['info', 'low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsString()
  severity?: SecuritySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 50;
}

export class CreateSecurityEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty()
  @IsString()
  eventType!: string;

  @ApiPropertyOptional({ enum: ['info', 'low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsString()
  severity?: SecuritySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}

export class CreateSecurityAlertDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsString()
  severity!: SecuritySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string = 'admin';

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}

export class UpdateSecurityAlertDto {
  @ApiProperty({ enum: ['open', 'investigating', 'resolved', 'dismissed'] })
  @IsString()
  status!: SecurityAlertStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}

export class QuerySecurityAlertsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: SecurityAlertStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  severity?: SecuritySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 25;
}

export class ResolveSecurityAlertDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @ApiProperty({ enum: ['resolved', 'dismissed'] })
  @IsString()
  status: 'resolved' | 'dismissed' = 'resolved';
}

// ==================== INCIDENT MANAGEMENT DTOS ====================

export class CreateSecurityIncidentDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiProperty({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsString()
  severity!: SecuritySeverity;

  @ApiProperty({ enum: [
    'account_compromise',
    'data_exposure',
    'unauthorised_access',
    'ai_abuse',
    'api_abuse',
    'infrastructure',
    'privacy',
    'payment_security',
  ] })
  @IsString()
  category!: SecurityIncidentCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  containmentStrategy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedInvestigatorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedToUserId?: string;
}

export class UpdateSecurityIncidentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsString()
  severity?: SecuritySeverity;

  @ApiPropertyOptional({ enum: [
    'detection',
    'triage',
    'investigation',
    'containment',
    'eradication',
    'recovery',
    'closed',
  ] })
  @IsOptional()
  @IsString()
  status?: SecurityIncidentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedInvestigatorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedToUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  containmentNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  containmentStrategy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  recoveryPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lessonsLearned?: string;
}

export class QuerySecurityIncidentsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: SecurityIncidentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  severity?: SecuritySeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: SecurityIncidentCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedToUserId?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 25;
}

export class CreateIncidentActionDto {
  @ApiProperty()
  @IsString()
  actionType!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class RecordIncidentActionDto {
  @ApiProperty({ enum: [
    'session_revocation',
    'password_reset_forced',
    'ip_blocked',
    'credential_rotated',
    'tenant_restricted',
    'audit_evidence_captured',
    'containment_applied',
  ] })
  @IsString()
  actionType!: string;

  @ApiProperty()
  @IsString()
  description!: string;
}

// ==================== PRIVACY DSR DTOS ====================

export class CreateDataSubjectRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organisationId?: string;

  @ApiProperty()
  @IsString()
  subjectEmail!: string;

  @ApiProperty({ enum: ['access', 'rectification', 'deletion', 'restriction', 'export', 'objection'] })
  @IsString()
  requestType!: DsrType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateDataSubjectRequestDto {
  @ApiProperty({ enum: ['pending', 'verifying', 'processing', 'completed', 'rejected'] })
  @IsString()
  status!: DsrStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  exportDataUrl?: string;
}

export class QueryDataSubjectRequestsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: DsrStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  requestType?: DsrType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subjectEmail?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  limit?: number = 25;
}

export class CreateDsrDto {
  @ApiProperty({ enum: ['access', 'rectification', 'deletion', 'restriction', 'export', 'objection'] })
  @IsString()
  requestType!: DsrType;

  @ApiProperty()
  @IsString()
  requesterEmail!: string;

  @ApiPropertyOptional({ default: 'GDPR_NDPA' })
  @IsOptional()
  @IsString()
  regulation?: string = 'GDPR_NDPA';

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}

export class UpdateDsrDto {
  @ApiProperty({ enum: ['verifying', 'processing', 'completed', 'rejected'] })
  @IsString()
  status!: DsrStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

// ==================== COMPLIANCE & VENDOR DTOS ====================

export class CreateComplianceControlDto {
  @ApiProperty({ enum: ['ISO_27001', 'SOC_2', 'GDPR', 'NDPA', 'CCPA'] })
  @IsString()
  framework!: ComplianceFramework;

  @ApiProperty()
  @IsString()
  controlId!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ enum: ['implemented', 'partially_implemented', 'planned', 'not_applicable'] })
  @IsOptional()
  @IsString()
  status?: ControlStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  evidenceUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextReviewAt?: string;
}

export class UpdateComplianceControlDto {
  @ApiProperty({ enum: ['implemented', 'partially_implemented', 'planned', 'not_applicable'] })
  @IsString()
  status!: ControlStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  evidenceNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  evidenceUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextReviewAt?: string;
}

export class CreateVendorRecordDto {
  @ApiProperty()
  @IsString()
  vendorName!: string;

  @ApiProperty()
  @IsString()
  serviceCategory!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dataShared?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  dpaSigned?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextReviewAt?: string;

  @ApiProperty({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsString()
  riskLevel: VendorRiskLevel = 'medium';

  @ApiProperty({ enum: ['public', 'internal', 'confidential', 'restricted'] })
  @IsString()
  dataClassInvolved: DataClassification = 'confidential';

  @ApiPropertyOptional({ default: 'US' })
  @IsOptional()
  @IsString()
  hostingLocation?: string = 'US';

  @ApiProperty({ enum: ['executed', 'under_review', 'not_required'] })
  @IsString()
  dpaStatus: 'executed' | 'under_review' | 'not_required' = 'executed';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateVendorRecordDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  vendorName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceCategory?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dataShared?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  dpaSigned?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextReviewAt?: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high', 'critical'] })
  @IsOptional()
  @IsString()
  riskLevel?: VendorRiskLevel;

  @ApiPropertyOptional({ enum: ['executed', 'under_review', 'not_required'] })
  @IsOptional()
  @IsString()
  dpaStatus?: 'executed' | 'under_review' | 'not_required';

  @ApiPropertyOptional({ enum: ['approved', 'conditional', 'rejected', 'under_assessment'] })
  @IsOptional()
  @IsString()
  status?: 'approved' | 'conditional' | 'rejected' | 'under_assessment';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

// ==================== AI GOVERNANCE DTOS ====================

export class UpdateAiModelDto {
  @ApiProperty({ enum: ['approved', 'restricted', 'deprecated', 'disabled'] })
  @IsString()
  status!: AiModelStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  promptInjectionDefenseLevel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RegisterAiModelDto {
  @ApiProperty()
  @IsString()
  modelId!: string;

  @ApiPropertyOptional({ default: 'openai' })
  @IsOptional()
  @IsString()
  provider?: string = 'openai';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  version?: string;

  @ApiProperty()
  @IsString()
  purpose!: string;

  @ApiPropertyOptional({ enum: ['approved', 'restricted', 'deprecated', 'disabled'] })
  @IsOptional()
  @IsString()
  status?: AiModelStatus;

  @ApiPropertyOptional({ default: 128000 })
  @IsOptional()
  @IsNumber()
  maxContextTokens?: number = 128000;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  pricingPer1kPrompt?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  pricingPer1kCompletion?: number;
}

export class ConfigureAiToolPermissionDto {
  @ApiProperty()
  @IsString()
  toolName!: string;

  @ApiPropertyOptional({ default: 'general' })
  @IsOptional()
  @IsString()
  agentRole?: string = 'general';

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isAllowed?: boolean = true;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean = false;
}

export class ValidatePromptDto {
  @ApiProperty()
  @IsString()
  prompt!: string;
}

export class UpdateAiToolPermissionDto {
  @ApiProperty()
  @IsString()
  agentRole!: string;

  @ApiProperty()
  @IsString()
  toolName!: string;

  @ApiProperty()
  @IsBoolean()
  isEnabled: boolean = true;

  @ApiProperty()
  @IsBoolean()
  requiresApproval: boolean = false;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @IsNumber()
  maxExecutionsPerHour?: number = 100;
}

export class SanitizePromptDto {
  @ApiProperty()
  @IsString()
  text!: string;
}

// ==================== SECURITY POLICY DTOS ====================

export class CreateSecurityPolicyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty({ enum: [
    'information_security',
    'access_control',
    'mfa',
    'data_protection',
    'incident_response',
    'ai_governance',
    'vendor_risk',
    'business_continuity',
    'encryption',
  ] })
  @IsString()
  category!: PolicyCategory;

  @ApiProperty()
  @IsString()
  content!: string;

  @ApiPropertyOptional({ default: '1.0' })
  @IsOptional()
  @IsString()
  version?: string = '1.0';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  owner?: string = 'Chief Information Security Officer';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  approvedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: PolicyStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewDueAt?: string;
}

export class UpdateSecurityPolicyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ enum: [
    'information_security',
    'access_control',
    'mfa',
    'data_protection',
    'incident_response',
    'ai_governance',
    'vendor_risk',
    'business_continuity',
    'encryption',
  ] })
  @IsOptional()
  @IsString()
  category?: PolicyCategory;

  @ApiPropertyOptional({ enum: ['draft', 'review', 'approved', 'published', 'archived'] })
  @IsOptional()
  @IsString()
  status?: PolicyStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  approvedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewDueAt?: string;
}
