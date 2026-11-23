export type LeadStatus = 'open' | 'in_progress' | 'won' | 'lost' | 'suppressed';
export type LeadPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ScoreClassification = 'high' | 'good' | 'moderate' | 'low';
export type TaskType = 'call' | 'email' | 'meeting' | 'proposal' | 'follow_up' | 'general';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'overdue';
export type PreferredChannel = 'email' | 'phone' | 'whatsapp' | 'telegram';
export type MessageDraftTone = 'formal' | 'professional' | 'friendly' | 'concise' | 'persuasive';
export type MessageDraftType =
  | 'intro_email'
  | 'enquiry_email'
  | 'follow_up_email'
  | 'meeting_request'
  | 'proposal_cover'
  | 're_engagement'
  | 'custom_pitch';

export interface IPipelineStage {
  id: string;
  pipelineId: string;
  name: string;
  code: string;
  orderIndex: number;
  color: string;
  winProbability: number;
  isWon: boolean;
  isLost: boolean;
  requirements?: any;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  leadsCount?: number;
  leadsValue?: number;
}

export interface ISalesPipeline {
  id: string;
  organisationId: string;
  name: string;
  code: string;
  isDefault: boolean;
  isActive: boolean;
  stages: IPipelineStage[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface ILeadContact {
  id: string;
  organisationId: string;
  leadId: string;
  firstName: string;
  lastName: string;
  jobTitle?: string | null;
  department?: string | null;
  email?: string | null;
  phone?: string | null;
  preferredChannel: PreferredChannel;
  isPrimary: boolean;
  consentStatus: 'explicit' | 'implied' | 'opted_out';
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ILeadStageHistory {
  id: string;
  leadId: string;
  fromStageId?: string | null;
  fromStage?: IPipelineStage | null;
  toStageId: string;
  toStage: IPipelineStage;
  changedById: string;
  changedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  reason?: string | null;
  durationSeconds: number;
  createdAt: Date | string;
}

export interface ILead {
  id: string;
  organisationId: string;
  businessProfileId?: string | null;
  pipelineId: string;
  pipeline?: ISalesPipeline;
  stageId: string;
  stage?: IPipelineStage;
  title: string;
  businessName: string;
  contactName?: string | null;
  businessEmail?: string | null;
  businessPhone?: string | null;
  website?: string | null;
  industry?: string | null;
  categoryCode?: string | null;
  countryCode: string;
  stateOrRegion?: string | null;
  city?: string | null;
  physicalAddress?: string | null;
  source: string;
  status: LeadStatus;
  priority: LeadPriority;
  leadScore: number;
  scoreClassification: ScoreClassification;
  scoreReasoning?: string | null;
  estimatedValue: number;
  currency: string;
  assignedUserId?: string | null;
  assignedUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdById: string;
  expectedCloseDate?: Date | string | null;
  lastInteractionAt?: Date | string | null;
  nextFollowUpAt?: Date | string | null;
  notes?: string | null;
  tags: string[];
  customFields: Record<string, any>;
  isSuppressed: boolean;
  suppressionReason?: string | null;
  contacts?: ILeadContact[];
  tasks?: ISalesTask[];
  timeline?: ICustomerInteraction[];
  stageHistory?: ILeadStageHistory[];
  documents?: ISalesDocument[];
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface IIdealCustomerProfile {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  targetIndustries: string[];
  targetCountries: string[];
  targetLocations: string[];
  businessSizes: string[];
  minRevenue?: number | null;
  maxRevenue?: number | null;
  requireWebsite: boolean;
  requirePhone: boolean;
  excludedIndustries: string[];
  excludedLocations: string[];
  scoringWeights: {
    industryFit?: number;
    geographicFit?: number;
    websiteOnline?: number;
    decisionMakerContact?: number;
    companySize?: number;
  };
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface ILeadQualificationAssessment {
  id: string;
  organisationId: string;
  leadId: string;
  icpId?: string | null;
  overallScore: number;
  scoreClassification: ScoreClassification;
  fitScore: number;
  engagementScore: number;
  readinessScore: number;
  reasoningSummary: string;
  supportingEvidence: string[];
  suggestedQuestions: string[];
  recommendedNextAction?: string | null;
  evaluatedAt: Date | string;
  evaluatedById?: string | null;
}

export interface ISalesTask {
  id: string;
  organisationId: string;
  leadId: string;
  lead?: {
    id: string;
    businessName: string;
    title: string;
  };
  assignedUserId?: string | null;
  assignedUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdById: string;
  title: string;
  description?: string | null;
  taskType: TaskType;
  priority: LeadPriority;
  dueDate: Date | string;
  status: TaskStatus;
  completedAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ICustomerInteraction {
  id: string;
  organisationId: string;
  leadId: string;
  contactId?: string | null;
  userId?: string | null;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  interactionType:
    | 'call'
    | 'email'
    | 'meeting'
    | 'note'
    | 'proposal'
    | 'stage_change'
    | 'assignment'
    | 'ai_qualification'
    | 'telegram_message'
    | 'whatsapp_message';
  summary: string;
  details: Record<string, any>;
  outcome?: string | null;
  nextAction?: string | null;
  createdAt: Date | string;
}

export interface ISalesMessageDraft {
  id: string;
  organisationId: string;
  leadId: string;
  contactId?: string | null;
  createdById: string;
  messageType: MessageDraftType;
  tone: MessageDraftTone;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  status: 'draft' | 'approved' | 'sent' | 'discarded';
  sentAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ICrmDuplicateMatch {
  id: string;
  organisationId: string;
  primaryLeadId: string;
  primaryLead?: ILead;
  duplicateLeadId: string;
  duplicateLead?: ILead;
  matchScore: number;
  matchReasons: string[];
  status: 'pending_review' | 'merged' | 'dismissed';
  reviewedById?: string | null;
  reviewedAt?: Date | string | null;
  createdAt: Date | string;
}

export interface ISalesDocument {
  id: string;
  organisationId: string;
  leadId: string;
  uploadedById: string;
  fileName: string;
  fileKey: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  documentType: 'proposal' | 'quotation' | 'contract' | 'presentation' | 'supporting';
  createdAt: Date | string;
}

export interface ICrmNotification {
  id: string;
  organisationId: string;
  userId: string;
  leadId?: string | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: Date | string;
}

export interface ICrmAnalyticsMetrics {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  wonOpportunities: number;
  lostOpportunities: number;
  totalPipelineValue: number;
  closedRevenue: number;
  averageLeadScore: number;
  conversionRatePercent: number;
  leadsByStage: { stageId: string; stageName: string; color: string; count: number; value: number }[];
  leadsByIndustry: { industry: string; count: number }[];
  leadsBySource: { source: string; count: number }[];
  leadsByRep: { repId: string; repName: string; count: number; wonCount: number; pipelineValue: number }[];
  overdueTasksCount: number;
}
