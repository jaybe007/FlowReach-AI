export const SecuritySeverity = {
  INFO: 'info' as const,
  LOW: 'low' as const,
  MEDIUM: 'medium' as const,
  HIGH: 'high' as const,
  CRITICAL: 'critical' as const,
};
export type SecuritySeverity = (typeof SecuritySeverity)[keyof typeof SecuritySeverity];

export const SecurityAlertStatus = {
  OPEN: 'open' as const,
  NEW: 'open' as const,
  INVESTIGATING: 'investigating' as const,
  RESOLVED: 'resolved' as const,
  DISMISSED: 'dismissed' as const,
  FALSE_POSITIVE: 'dismissed' as const,
};
export type SecurityAlertStatus = (typeof SecurityAlertStatus)[keyof typeof SecurityAlertStatus];

export type SecurityIncidentCategory =
  | 'account_compromise'
  | 'data_exposure'
  | 'unauthorised_access'
  | 'unauthorized_access'
  | 'ai_abuse'
  | 'api_abuse'
  | 'infrastructure'
  | 'privacy'
  | 'payment_security';

export const SecurityIncidentStatus = {
  DETECTION: 'detection' as const,
  TRIAGE: 'triage' as const,
  INVESTIGATION: 'investigation' as const,
  CONTAINMENT: 'containment' as const,
  ERADICATION: 'eradication' as const,
  RECOVERY: 'recovery' as const,
  CLOSED: 'closed' as const,
};
export type SecurityIncidentStatus = (typeof SecurityIncidentStatus)[keyof typeof SecurityIncidentStatus];

export type DataClassification = 'public' | 'internal' | 'confidential' | 'restricted';

export const DsrType = {
  ACCESS: 'access' as const,
  RECTIFICATION: 'rectification' as const,
  DELETION: 'deletion' as const,
  ERASURE: 'deletion' as const,
  RESTRICTION: 'restriction' as const,
  EXPORT: 'export' as const,
  OBJECTION: 'objection' as const,
};
export type DsrType = (typeof DsrType)[keyof typeof DsrType];

export const DsrStatus = {
  PENDING: 'pending' as const,
  RECEIVED: 'pending' as const,
  VERIFYING: 'verifying' as const,
  IDENTITY_VERIFIED: 'verifying' as const,
  PROCESSING: 'processing' as const,
  IN_PROGRESS: 'processing' as const,
  COMPLETED: 'completed' as const,
  REJECTED: 'rejected' as const,
};
export type DsrStatus = (typeof DsrStatus)[keyof typeof DsrStatus];

export type ComplianceFramework = 'ISO_27001' | 'SOC_2' | 'GDPR' | 'NDPA' | 'CCPA';

export const ControlStatus = {
  IMPLEMENTED: 'implemented' as const,
  PARTIALLY_IMPLEMENTED: 'partially_implemented' as const,
  IN_PROGRESS: 'partially_implemented' as const,
  PLANNED: 'planned' as const,
  NOT_APPLICABLE: 'not_applicable' as const,
};
export type ControlStatus = (typeof ControlStatus)[keyof typeof ControlStatus];

export const VendorRiskLevel = {
  LOW: 'low' as const,
  MEDIUM: 'medium' as const,
  HIGH: 'high' as const,
  CRITICAL: 'critical' as const,
};
export type VendorRiskLevel = (typeof VendorRiskLevel)[keyof typeof VendorRiskLevel];

export type PolicyCategory =
  | 'information_security'
  | 'access_control'
  | 'mfa'
  | 'data_protection'
  | 'incident_response'
  | 'ai_governance'
  | 'vendor_risk'
  | 'business_continuity'
  | 'encryption';

export const PolicyStatus = {
  DRAFT: 'draft' as const,
  REVIEW: 'review' as const,
  APPROVED: 'approved' as const,
  PUBLISHED: 'published' as const,
  ARCHIVED: 'archived' as const,
};
export type PolicyStatus = (typeof PolicyStatus)[keyof typeof PolicyStatus];

export const AiModelStatus = {
  APPROVED: 'approved' as const,
  RESTRICTED: 'restricted' as const,
  DEPRECATED: 'deprecated' as const,
  DISABLED: 'disabled' as const,
};
export type AiModelStatus = (typeof AiModelStatus)[keyof typeof AiModelStatus];

export interface ISecurityEvent {
  id: string;
  organisationId?: string;
  userId?: string;
  eventType: string;
  severity: SecuritySeverity;
  ipAddress?: string;
  userAgent?: string;
  resource?: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface ISecurityAlert {
  id: string;
  organisationId?: string;
  title: string;
  description: string;
  severity: SecuritySeverity;
  status: SecurityAlertStatus;
  source: string;
  metadata?: Record<string, any>;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
}

export interface ISecurityIncidentAction {
  id: string;
  incidentId: string;
  actionType: string;
  description: string;
  performedById?: string;
  createdAt: string;
}

export interface ISecurityIncident {
  id: string;
  referenceNumber: string;
  organisationId?: string;
  title: string;
  description: string;
  severity: SecuritySeverity;
  category: SecurityIncidentCategory;
  status: SecurityIncidentStatus;
  assignedInvestigatorId?: string;
  assignedInvestigatorName?: string;
  containmentNotes?: string;
  resolutionNotes?: string;
  closedAt?: string;
  actions?: ISecurityIncidentAction[];
  createdAt: string;
  updatedAt: string;
}

export interface ISecurityPolicy {
  id: string;
  code: string;
  title: string;
  category: PolicyCategory;
  version: string;
  status: PolicyStatus;
  content: string;
  owner: string;
  effectiveDate: string;
  reviewDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISecurityComplianceControl {
  id: string;
  framework: ComplianceFramework;
  controlId: string;
  title: string;
  description: string;
  status: ControlStatus;
  owner: string;
  evidenceNotes?: string;
  lastReviewedAt: string;
  nextReviewAt: string;
}

export interface ISecurityVendorRecord {
  id: string;
  vendorName: string;
  serviceCategory: string;
  riskLevel: VendorRiskLevel;
  dataClassInvolved: DataClassification;
  hostingLocation: string;
  dpaStatus: 'executed' | 'under_review' | 'not_required';
  status: 'approved' | 'conditional' | 'rejected' | 'under_assessment';
  lastAssessmentDate: string;
  nextReviewDate: string;
  notes?: string;
}

export interface ISecurityDsr {
  id: string;
  organisationId?: string;
  requestType: DsrType;
  requesterEmail: string;
  status: DsrStatus;
  regulation: string;
  details: Record<string, any>;
  rejectionReason?: string;
  dueAt: string;
  completedAt?: string;
  createdAt: string;
}

export interface ISecurityAiModel {
  id: string;
  modelId: string;
  provider: string;
  version?: string;
  intendedPurpose: string;
  status: AiModelStatus;
  isFineTuned: boolean;
  maxContextTokens: number;
  promptInjectionDefenseLevel: string;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
  notes?: string;
}

export interface ISecurityAiToolPermission {
  id: string;
  agentRole: string;
  toolName: string;
  isEnabled: boolean;
  requiresApproval: boolean;
  maxExecutionsPerHour: number;
  sensitiveResource?: string;
}

export interface IMfaSetupResponse {
  secret: string;
  qrCodeUrl: string;
  otpauthUrl: string;
  recoveryCodes: string[];
}

export interface IActiveSession {
  id: string;
  userId: string;
  ipAddress?: string;
  userAgent?: string;
  isCurrent: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface ISessionInfo {
  id: string;
  userId: string;
  ipAddress: string;
  userAgent: string;
  device: string;
  browser: string;
  os: string;
  isCurrent: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface ISecurityOverview {
  securityScore: number; // 0 - 100
  mfaAdoptionRatePercentage: number;
  openAlertsCount: number;
  activeIncidentsCount: number;
  criticalFindingsCount: number;
  implementedControlsCount: number;
  totalControlsCount: number;
  pendingDsrRequestsCount: number;
  approvedAiModelsCount: number;
  recentSecurityEvents: ISecurityEvent[];
  recentAlerts: ISecurityAlert[];
}
