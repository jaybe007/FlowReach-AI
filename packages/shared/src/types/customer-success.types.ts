/**
 * FlowReach AI - Phase 8 Customer Success, Retention, Support & Renewal Automation Types
 * Product of Cloud Current International Limited
 */

export type CustomerAccountStatus =
  | 'onboarding'
  | 'active'
  | 'needs_attention'
  | 'at_risk'
  | 'churned'
  | 'inactive';

export type CustomerClassification =
  | 'tier_1_enterprise'
  | 'tier_2_growth'
  | 'standard'
  | 'strategic';

export type HealthClassification =
  | 'excellent'
  | 'healthy'
  | 'needs_attention'
  | 'at_risk'
  | 'critical';

export type HealthTrend = 'improving' | 'stable' | 'declining';

export type CustomerOnboardingStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'blocked'
  | 'cancelled';

export type OnboardingTaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'blocked'
  | 'skipped';

export type TicketStatus =
  | 'new'
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'waiting_customer'
  | 'escalated'
  | 'resolved'
  | 'closed';

export type TicketPriority = 'critical' | 'high' | 'medium' | 'low';

export type TicketCategory =
  | 'technical_bug'
  | 'feature_request'
  | 'onboarding_issue'
  | 'billing_invoice'
  | 'product_question'
  | 'service_outage'
  | 'general_inquiry';

export type SurveyType = 'csat' | 'nps' | 'ces';

export type SurveyChannel = 'email' | 'in_app_portal' | 'telegram' | 'whatsapp';

export type SurveyStatus = 'pending' | 'completed' | 'expired';

export type SentimentCategory = 'positive' | 'neutral' | 'negative';

export type ChurnRiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export type InterventionStatus =
  | 'identified'
  | 'in_progress'
  | 'actioned'
  | 'mitigated'
  | 'unsuccessful';

export type RenewalStatus =
  | 'upcoming'
  | 'in_negotiation'
  | 'confirmed_renewed'
  | 'renewed_with_expansion'
  | 'downgraded'
  | 'churned'
  | 'lost';

export type ExpansionType =
  | 'upsell_tier'
  | 'cross_sell_addon'
  | 'seat_expansion'
  | 'usage_expansion';

export type ExpansionStatus =
  | 'identified'
  | 'recommended'
  | 'converted_to_opportunity'
  | 'declined'
  | 'expired';

export interface CustomerAccountDto {
  id: string;
  organisationId: string;
  leadId?: string | null;
  customerNumber: string;
  companyName: string;
  industry?: string | null;
  website?: string | null;
  countryCode: string;
  city?: string | null;
  customerStatus: CustomerAccountStatus;
  classification: CustomerClassification;
  healthScore: number;
  healthClassification: HealthClassification;
  assignedAccountManagerId?: string | null;
  assignedCsmId?: string | null;
  onboardingStatus: CustomerOnboardingStatus;
  contractValue: number;
  currency: string;
  contractStartDate?: Date | string | null;
  contractRenewalDate?: Date | string | null;
  tags: string[];
  metadata?: Record<string, any>;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CustomerContactDto {
  id: string;
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  jobTitle?: string | null;
  isPrimary: boolean;
  portalAccessEnabled: boolean;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CustomerOnboardingTaskDto {
  id: string;
  recordId: string;
  stageName: string;
  taskTitle: string;
  taskDescription?: string | null;
  taskStatus: OnboardingTaskStatus;
  taskOrder: number;
  isMilestone: boolean;
  assignedToUserId?: string | null;
  dueDate?: Date | string | null;
  completedAt?: Date | string | null;
  completedByUserId?: string | null;
  notes?: string | null;
  createdAt: Date | string;
}

export interface CustomerHealthHistoryDto {
  id: string;
  customerId: string;
  healthScore: number;
  healthClassification: HealthClassification;
  trend: HealthTrend;
  usageScore: number;
  communicationScore: number;
  ticketScore: number;
  sentimentScore: number;
  contractScore: number;
  reasons: string[];
  assessedAt: Date | string;
}

export interface CustomerSupportTicketDto {
  id: string;
  organisationId: string;
  customerId: string;
  contactId?: string | null;
  ticketNumber: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assignedToUserId?: string | null;
  aiClassified: boolean;
  aiSuggestedCategory?: string | null;
  aiConfidence?: number | null;
  aiSuggestedSolution?: string | null;
  slaResponseDeadline?: Date | string | null;
  slaResolutionDeadline?: Date | string | null;
  firstResponseAt?: Date | string | null;
  resolvedAt?: Date | string | null;
  slaResponseBreached: boolean;
  slaResolutionBreached: boolean;
  tags: string[];
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CustomerSupportCommentDto {
  id: string;
  ticketId: string;
  authorUserId?: string | null;
  portalContactId?: string | null;
  isInternal: boolean;
  isAiGenerated: boolean;
  commentBody: string;
  createdAt: Date | string;
}

export interface CustomerKnowledgeArticleDto {
  id: string;
  organisationId: string;
  title: string;
  slug: string;
  summary?: string | null;
  content: string;
  category: string;
  tags: string[];
  isPublished: boolean;
  isCustomerVisible: boolean;
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  authorUserId?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CustomerSurveyDto {
  id: string;
  organisationId: string;
  customerId: string;
  contactId?: string | null;
  ticketId?: string | null;
  surveyType: SurveyType;
  surveyTitle: string;
  score?: number | null;
  feedbackText?: string | null;
  sentiment?: SentimentCategory | null;
  aiAnalysisSummary?: string | null;
  channel: SurveyChannel;
  status: SurveyStatus;
  sentAt: Date | string;
  completedAt?: Date | string | null;
}

export interface CustomerRetentionAssessmentDto {
  id: string;
  organisationId: string;
  customerId: string;
  churnRiskScore: number;
  churnRiskLevel: ChurnRiskLevel;
  primaryRiskDrivers: string[];
  recommendedInterventions: string[];
  interventionStatus: InterventionStatus;
  retentionActionPlan?: string | null;
  actionAssignedToUserId?: string | null;
  targetResolutionDate?: Date | string | null;
  resolvedAt?: Date | string | null;
  assessedAt: Date | string;
}

export interface CustomerRenewalDto {
  id: string;
  organisationId: string;
  customerId: string;
  contractNumber: string;
  currentValue: number;
  targetRenewalValue: number;
  currency: string;
  contractStartDate: Date | string;
  expirationDate: Date | string;
  daysToExpiration: number;
  renewalStatus: RenewalStatus;
  renewalLikelihoodScore: number;
  riskFactors: string[];
  renewalOpportunityId?: string | null;
  reminderSchedule: Record<string, boolean>;
  assignedOwnerId?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface CustomerExpansionOpportunityDto {
  id: string;
  customerId: string;
  expansionType: ExpansionType;
  recommendedProduct: string;
  estimatedAdditionalValue: number;
  currency: string;
  rationale: string;
  confidenceScore: number;
  status: ExpansionStatus;
  convertedOpportunityId?: string | null;
  createdAt: Date | string;
}

export interface CustomerPortalSessionDto {
  id: string;
  customerId: string;
  token: string;
  contactEmail: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  expiresAt: Date | string;
  createdAt: Date | string;
}

export interface CustomerSuccessOverviewMetrics {
  totalCustomers: number;
  activeCustomers: number;
  onboardingCustomers: number;
  atRiskCustomers: number;
  averageHealthScore: number;
  healthDistribution: {
    excellent: number;
    healthy: number;
    needsAttention: number;
    atRisk: number;
    critical: number;
  };
  openTickets: number;
  criticalTickets: number;
  slaBreachRate: number;
  averageCsat: number;
  averageNps: number;
  upcomingRenewals30d: number;
  upcomingRenewals90d: number;
  totalExpansionPipeline: number;
}
