/**
 * FlowReach AI - Phase 20 Enterprise Marketing Automation Types
 * Product of Cloud Current International Limited
 */

import {
  CampaignObjective,
  MarketingCampaignStatus,
  MarketingChannel,
  MarketingApprovalStatus,
  MarketingRecipientStatus,
  MarketingJourneyStatus,
  MarketingExperimentStatus,
  MarketingContentType,
  MarketingContentTone,
  MarketingAttributionModel,
  MarketingRecommendationType,
  MarketingRecommendationStatus,
} from '../constants/marketing.constants';

// ==========================================
// Marketing Campaign Interfaces
// ==========================================

export interface IMarketingCampaign {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  objective: CampaignObjective;
  category: string;
  status: MarketingCampaignStatus;
  targetAudienceId?: string | null;
  channels: MarketingChannel[];
  startDate?: Date | null;
  endDate?: Date | null;
  scheduledAt?: Date | null;
  timezone: string;
  budget?: number | null;
  actualSpend: number;
  currency: string;
  ownerUserId: string;
  requiresApproval: boolean;
  approvalStatus: MarketingApprovalStatus;
  trackingConfig: Record<string, any>;
  totalRecipientsCount: number;
  sentCount: number;
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  convertedCount: number;
  revenueAttributed: number;
  clonedFromId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingCampaignChannel {
  id: string;
  campaignId: string;
  channel: MarketingChannel;
  channelAccountId?: string | null;
  templateId?: string | null;
  senderIdentifier?: string | null;
  scheduleOffsetMinutes: number;
  dailyRateLimit: number;
  channelConfig: Record<string, any>;
  status: string;
  sentCount: number;
  deliveredCount: number;
  failedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingCampaignRecipient {
  id: string;
  campaignId: string;
  organisationId: string;
  leadId?: string | null;
  customerId?: string | null;
  contactId?: string | null;
  recipientIdentifier: string;
  recipientName?: string | null;
  channel: MarketingChannel;
  status: MarketingRecipientStatus;
  idempotencyKey?: string | null;
  providerMessageId?: string | null;
  deliveryAttempts: number;
  lastAttemptAt?: Date | null;
  deliveredAt?: Date | null;
  openedAt?: Date | null;
  clickedAt?: Date | null;
  convertedAt?: Date | null;
  errorMessage?: string | null;
  personalisationData: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingCampaignApproval {
  id: string;
  campaignId: string;
  requestedByUserId: string;
  reviewedByUserId?: string | null;
  status: MarketingApprovalStatus;
  reviewerComments?: string | null;
  requiredRole: string;
  requestedAt: Date;
  reviewedAt?: Date | null;
}

// ==========================================
// Brand Voice & AI Content Interfaces
// ==========================================

export interface IMarketingBrandProfile {
  id: string;
  organisationId: string;
  brandName: string;
  tagline?: string | null;
  brandDescription?: string | null;
  toneOfVoice: MarketingContentTone;
  preferredVocabulary: string[];
  restrictedVocabulary: string[];
  approvedSlogans: string[];
  styleGuidelines?: string | null;
  sampleContentSnippets: string[];
  targetAudiencePersona: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingGeneratedContent {
  id: string;
  organisationId: string;
  campaignId?: string | null;
  contentType: MarketingContentType;
  channel: MarketingChannel;
  prompt: string;
  generatedText: string;
  variations: string[];
  tone: MarketingContentTone;
  confidenceScore?: number | null;
  status: 'draft' | 'approved' | 'rejected' | 'in_use';
  authorUserId?: string | null;
  modelUsed: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingContentTemplate {
  id: string;
  organisationId: string;
  name: string;
  channel: MarketingChannel;
  category: string;
  subjectTemplate?: string | null;
  bodyTemplate: string;
  tokens: string[];
  tokenFallbacks: Record<string, string>;
  isHtml: boolean;
  version: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ==========================================
// Audience & Segmentation Interfaces
// ==========================================

export interface IMarketingAudienceSegment {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  segmentType: 'static' | 'dynamic';
  targetEntity: 'lead' | 'customer_account' | 'mixed';
  matchType: 'all' | 'any';
  estimatedSize: number;
  eligibleCount: number;
  suppressedCount: number;
  lastCalculatedAt?: Date | null;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingAudienceRule {
  id: string;
  segmentId: string;
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'in_list' | 'not_in_list' | 'is_empty' | 'is_not_empty';
  value: string;
  orderIndex: number;
}

export interface IAudiencePreviewResult {
  estimatedTotal: number;
  eligibleRecipients: number;
  excludedCount: number;
  suppressedCount: number;
  missingContactInfoCount: number;
  invalidAddressCount: number;
  consentVerificationRatePercent: number;
}

// ==========================================
// Journey Automation Interfaces
// ==========================================

export interface IMarketingJourney {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  entryTrigger: string;
  entryCriteria: Record<string, any>;
  exitCriteria: Record<string, any>;
  status: MarketingJourneyStatus;
  totalEnrolledCount: number;
  activeCount: number;
  completedCount: number;
  goalConversionCount: number;
  goalRevenueAttributed: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingJourneyNode {
  id: string;
  journeyId: string;
  nodeType: 'trigger' | 'delay' | 'send_email' | 'send_whatsapp' | 'send_telegram' | 'send_sms' | 'check_condition' | 'update_crm' | 'branch' | 'goal' | 'exit';
  nodeConfig: Record<string, any>;
  nextPassNodeId?: string | null;
  nextFailNodeId?: string | null;
  orderIndex: number;
}

export interface IMarketingJourneyExecution {
  id: string;
  journeyId: string;
  leadId?: string | null;
  customerId?: string | null;
  currentNodeId?: string | null;
  status: 'in_progress' | 'delayed' | 'completed' | 'exited' | 'failed';
  enrolledAt: Date;
  resumeAt?: Date | null;
  completedAt?: Date | null;
  history: Array<{ nodeId: string; timestamp: string; action: string }>;
}

// ==========================================
// A/B Experimentation Interfaces
// ==========================================

export interface IMarketingExperiment {
  id: string;
  organisationId: string;
  campaignId: string;
  name: string;
  experimentType: 'subject_line' | 'content_variation' | 'send_time' | 'cta_test' | 'audience_split';
  status: MarketingExperimentStatus;
  evaluationMetric: 'open_rate' | 'click_through_rate' | 'conversion_rate' | 'revenue';
  minSampleSize: number;
  confidenceLevel: number;
  winningVariantId?: string | null;
  startedAt?: Date | null;
  concludedAt?: Date | null;
  createdAt: Date;
}

export interface IMarketingExperimentVariant {
  id: string;
  experimentId: string;
  variantKey: string;
  name: string;
  allocationPercent: number;
  contentPayload: Record<string, any>;
  recipientsCount: number;
  openedCount: number;
  clickedCount: number;
  convertedCount: number;
  isWinner: boolean;
}

export interface IMarketingExperimentResult {
  id: string;
  experimentId: string;
  calculatedAt: Date;
  statisticalSignificance: number;
  pValue: number;
  winnerVariantKey?: string | null;
  confidenceInterval: { lower: number; upper: number };
  analysisSummary?: string | null;
  isStatisticallySignificant: boolean;
}

// ==========================================
// Attribution, Budgets & AI Recommendations
// ==========================================

export interface IMarketingAttributionEvent {
  id: string;
  organisationId: string;
  campaignId: string;
  recipientId?: string | null;
  leadId?: string | null;
  customerId?: string | null;
  opportunityId?: string | null;
  channel: MarketingChannel;
  touchpointType: 'first_touch' | 'lead_creation' | 'campaign_click' | 'opportunity_created' | 'deal_won';
  attributionModel: MarketingAttributionModel;
  attributedWeight: number;
  attributedRevenue: number;
  currency: string;
  touchpointTimestamp: Date;
}

export interface IMarketingBudgetAllocation {
  id: string;
  organisationId: string;
  campaignId?: string | null;
  period: 'monthly' | 'quarterly' | 'annual' | 'campaign';
  year: number;
  month?: number | null;
  channel?: string | null;
  allocatedAmount: number;
  spentAmount: number;
  currency: string;
  alertThresholdPercent: number;
  isAlertTriggered: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketingCostRecord {
  id: string;
  organisationId: string;
  campaignId?: string | null;
  costType: 'messaging_fee' | 'platform_compute' | 'creative_production' | 'advertising_spend' | 'agency_fee';
  amount: number;
  currency: string;
  isEstimated: boolean;
  invoiceReference?: string | null;
  recordedAt: Date;
  notes?: string | null;
}

export interface IMarketingAiRecommendation {
  id: string;
  organisationId: string;
  campaignId?: string | null;
  recommendationType: MarketingRecommendationType;
  title: string;
  rationale: string;
  expectedImpact?: string | null;
  confidenceScore: number;
  suggestedAction: Record<string, any>;
  status: MarketingRecommendationStatus;
  appliedAt?: Date | null;
  appliedByUserId?: string | null;
  createdAt: Date;
}

export interface IMarketingOverviewMetrics {
  totalCampaigns: number;
  activeCampaigns: number;
  scheduledCampaigns: number;
  completedCampaigns: number;
  draftCampaigns: number;
  awaitingApprovalCount: number;
  totalAudienceSize: number;
  messagesSent: number;
  messagesDelivered: number;
  messagesFailed: number;
  averageOpenRatePercent: number;
  averageClickThroughRatePercent: number;
  averageConversionRatePercent: number;
  unsubscribeRatePercent: number;
  totalLeadsGenerated: number;
  totalRevenueAttributed: number;
  totalMarketingSpend: number;
  returnOnMarketingInvestmentPercent: number;
}
