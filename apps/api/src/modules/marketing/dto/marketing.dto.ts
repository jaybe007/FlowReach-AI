import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsEnum,
  IsDateString,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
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
} from '@flowreach/shared';

// ==========================================
// Campaign DTOs
// ==========================================

export class CreateMarketingCampaignDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  objective!: CampaignObjective;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  targetAudienceId?: string;

  @IsArray()
  @IsString({ each: true })
  channels!: MarketingChannel[];

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean;

  @IsOptional()
  trackingConfig?: Record<string, any>;
}

export class UpdateMarketingCampaignDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  objective?: CampaignObjective;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  targetAudienceId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channels?: MarketingChannel[];

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean;

  @IsOptional()
  trackingConfig?: Record<string, any>;
}

export class FilterMarketingCampaignsDto {
  @IsOptional()
  @IsString()
  status?: MarketingCampaignStatus;

  @IsOptional()
  @IsString()
  objective?: CampaignObjective;

  @IsOptional()
  @IsString()
  channel?: MarketingChannel;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class ScheduleCampaignDto {
  @IsDateString()
  scheduledAt!: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}

export class DuplicateCampaignDto {
  @IsOptional()
  @IsString()
  newName?: string;

  @IsOptional()
  @IsBoolean()
  includeChannelConfigs?: boolean;
}

// ==========================================
// Approval DTOs
// ==========================================

export class SubmitCampaignApprovalDto {
  @IsOptional()
  @IsString()
  assignedToUserId?: string;

  @IsOptional()
  @IsString()
  submissionNotes?: string;
}

export class ReviewCampaignApprovalDto {
  @IsString()
  decision!: 'approve' | 'reject' | 'request_changes';

  @IsOptional()
  @IsString()
  reviewComments?: string;
}

// ==========================================
// Brand Profile DTOs
// ==========================================

export class CreateBrandProfileDto {
  @IsString()
  brandName!: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  toneOfVoice?: MarketingContentTone;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandValues?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  prohibitedWords?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  approvedSlogans?: string[];

  @IsOptional()
  brandIdentity?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateBrandProfileDto {
  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  toneOfVoice?: MarketingContentTone;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandValues?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  prohibitedWords?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  approvedSlogans?: string[];

  @IsOptional()
  brandIdentity?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

// ==========================================
// AI Strategy & Content DTOs
// ==========================================

export class GenerateAiStrategyDto {
  @IsString()
  objective!: CampaignObjective;

  @IsString()
  productOrService!: string;

  @IsOptional()
  @IsString()
  targetAudienceDescription?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  availableChannels?: MarketingChannel[];

  @IsOptional()
  @IsNumber()
  budget?: number;

  @IsOptional()
  @IsString()
  durationWeeks?: number;

  @IsOptional()
  @IsString()
  brandProfileId?: string;
}

export class GenerateAiContentDto {
  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  brandProfileId?: string;

  @IsString()
  channel!: MarketingChannel;

  @IsString()
  contentType!: MarketingContentType;

  @IsString()
  topicOrBrief!: string;

  @IsOptional()
  @IsString()
  tone?: MarketingContentTone;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywordsToInclude?: string[];

  @IsOptional()
  @IsString()
  callToAction?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  numberOfVariations?: number;
}

export class RewriteContentDto {
  @IsString()
  originalContent!: string;

  @IsString()
  action!: 'shorten' | 'expand' | 'improve_tone' | 'rephrase' | 'make_persuasive';

  @IsOptional()
  @IsString()
  targetTone?: MarketingContentTone;

  @IsOptional()
  @IsString()
  brandProfileId?: string;
}

export class ApproveContentDto {
  @IsString()
  status!: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  reviewerComments?: string;
}

// ==========================================
// Audience Segment & Rule DTOs
// ==========================================

export class AudienceRuleDto {
  @IsString()
  field!: string;

  @IsString()
  operator!: 'equals' | 'not_equals' | 'contains' | 'in' | 'not_in' | 'greater_than' | 'less_than' | 'is_null' | 'is_not_null';

  value!: any;

  @IsOptional()
  @IsString()
  logicalGate?: 'AND' | 'OR';
}

export class CreateAudienceSegmentDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  segmentType?: 'dynamic' | 'static';

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AudienceRuleDto)
  rules!: AudienceRuleDto[];
}

export class UpdateAudienceSegmentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  segmentType?: 'dynamic' | 'static';

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AudienceRuleDto)
  rules?: AudienceRuleDto[];
}

export class PreviewAudienceSegmentDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AudienceRuleDto)
  rules!: AudienceRuleDto[];

  @IsOptional()
  @IsString()
  targetChannel?: MarketingChannel;
}

// ==========================================
// Template DTOs
// ==========================================

export class CreateContentTemplateDto {
  @IsString()
  name!: string;

  @IsString()
  channel!: MarketingChannel;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsString()
  bodyContent!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  variables?: string[];

  @IsOptional()
  fallbackValues?: Record<string, string>;

  @IsOptional()
  @IsBoolean()
  isShared?: boolean;
}

export class UpdateContentTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  bodyContent?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  variables?: string[];

  @IsOptional()
  fallbackValues?: Record<string, string>;

  @IsOptional()
  @IsBoolean()
  isShared?: boolean;
}

// ==========================================
// Journey DTOs
// ==========================================

export class JourneyNodeDto {
  @IsString()
  nodeKey!: string;

  @IsString()
  nodeType!: 'trigger' | 'delay' | 'action' | 'condition' | 'branch' | 'exit' | 'goal';

  @IsOptional()
  @IsString()
  label?: string;

  config!: Record<string, any>;

  @IsOptional()
  @IsString()
  nextNodeKey?: string;

  @IsOptional()
  branches?: Record<string, string>;
}

export class CreateMarketingJourneyDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  triggerEvent!: string;

  @IsOptional()
  @IsString()
  entryAudienceId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JourneyNodeDto)
  nodes!: JourneyNodeDto[];
}

export class UpdateMarketingJourneyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  triggerEvent?: string;

  @IsOptional()
  @IsString()
  entryAudienceId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JourneyNodeDto)
  nodes?: JourneyNodeDto[];
}

export class ExecuteJourneyDto {
  @IsString()
  journeyId!: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  initialData?: Record<string, any>;
}

// ==========================================
// A/B Experiment DTOs
// ==========================================

export class ExperimentVariantDto {
  @IsString()
  name!: string;

  @IsString()
  variantKey!: string; // 'A', 'B', 'C'

  @IsNumber()
  @Min(1)
  @Max(100)
  trafficPercentage!: number;

  configuration!: Record<string, any>;
}

export class CreateMarketingExperimentDto {
  @IsString()
  campaignId!: string;

  @IsString()
  name!: string;

  @IsString()
  hypothesis!: string;

  @IsString()
  testType!: 'subject_line' | 'content_copy' | 'send_time' | 'call_to_action' | 'channel_mix';

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExperimentVariantDto)
  variants!: ExperimentVariantDto[];

  @IsOptional()
  @IsNumber()
  @Min(10)
  minSampleSize?: number;
}

export class ConcludeExperimentDto {
  @IsOptional()
  @IsString()
  winningVariantId?: string;

  @IsOptional()
  @IsBoolean()
  applyWinnerToCampaign?: boolean;
}

// ==========================================
// Attribution & Financial DTOs
// ==========================================

export class RecordAttributionEventDto {
  @IsString()
  campaignId!: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsString()
  touchpointType!: 'first_touch' | 'intermediate_touch' | 'last_touch' | 'deal_closed';

  @IsString()
  channel!: MarketingChannel;

  @IsOptional()
  @IsNumber()
  @Min(0)
  attributedRevenue?: number;

  @IsOptional()
  touchpointMetadata?: Record<string, any>;
}

export class CreateBudgetAllocationDto {
  @IsString()
  fiscalPeriod!: string; // e.g. "2026-Q4", "2026-11"

  @IsNumber()
  @Min(0)
  allocatedAmount!: number;

  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  channel?: MarketingChannel;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  alertThresholdPercent?: number;
}

export class RecordMarketingCostDto {
  @IsString()
  campaignId!: string;

  @IsString()
  costCategory!: 'ad_spend' | 'message_delivery' | 'ai_generation' | 'creative_production' | 'tool_license';

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsString()
  channel?: MarketingChannel;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  vendorOrProvider?: string;

  @IsOptional()
  @IsString()
  invoiceReference?: string;
}

// ==========================================
// AI Recommendations DTOs
// ==========================================

export class GenerateAiRecommendationDto {
  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  focusArea?: MarketingRecommendationType;
}

export class ApplyAiRecommendationDto {
  @IsString()
  action!: 'apply' | 'dismiss';

  @IsOptional()
  @IsString()
  notes?: string;
}

// ==========================================
// Webhook & Dispatch Event DTOs
// ==========================================

export class ProcessWebhookEventDto {
  @IsString()
  provider!: 'sendgrid' | 'twilio' | 'meta_whatsapp' | 'telegram' | 'generic';

  @IsString()
  eventType!: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'failed' | 'unsubscribed';

  @IsString()
  providerMessageId!: string;

  @IsOptional()
  @IsString()
  recipientIdentifier?: string;

  @IsOptional()
  @IsDateString()
  timestamp?: string;

  @IsOptional()
  rawPayload?: Record<string, any>;
}
