import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';

// ============================================================================
// CUSTOMER 360 & CONTACT DTOs
// ============================================================================

export class CreateCustomerAccountDto {
  @IsOptional()
  @IsString()
  leadId?: string;

  @IsString()
  companyName!: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  countryCode?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  classification?: string; // 'tier_1_enterprise', 'tier_2_growth', 'standard', 'strategic'

  @IsOptional()
  @IsString()
  assignedAccountManagerId?: string;

  @IsOptional()
  @IsString()
  assignedCsmId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  mrr?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  arr?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  contractRenewalDate?: string;
}

export class UpdateCustomerAccountDto {
  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  countryCode?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  customerStatus?: string; // 'onboarding', 'active', 'needs_attention', 'at_risk', 'churned', 'inactive'

  @IsOptional()
  @IsString()
  classification?: string;

  @IsOptional()
  @IsString()
  assignedAccountManagerId?: string;

  @IsOptional()
  @IsString()
  assignedCsmId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  mrr?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  arr?: number;

  @IsOptional()
  @IsString()
  contractRenewalDate?: string;
}

export class CreateCustomerContactDto {
  @IsString()
  firstName!: string;

  @IsString()
  lastName!: string;

  @IsString()
  email!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsString()
  portalRole?: string; // 'admin', 'billing', 'technical', 'viewer'
}

export class UpdateCustomerContactDto {
  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsString()
  portalRole?: string;
}

// ============================================================================
// ONBOARDING DTOs
// ============================================================================

export class StartOnboardingDto {
  @IsString()
  customerId!: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsString()
  targetCompletionDate?: string;
}

export class CreateOnboardingTaskDto {
  @IsString()
  onboardingRecordId!: string;

  @IsNumber()
  stageIndex!: number;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isMilestone?: boolean;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;
}

export class UpdateOnboardingTaskDto {
  @IsOptional()
  @IsString()
  status?: string; // 'pending', 'in_progress', 'completed', 'skipped', 'blocked'

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;
}

// ============================================================================
// SUPPORT TICKETING DTOs
// ============================================================================

export class CreateSupportTicketDto {
  @IsString()
  customerId!: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsString()
  subject!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  category?: string; // 'technical_support', 'billing_enquiry', 'account_assistance', 'product_enquiry', 'service_complaint', 'feature_request'

  @IsOptional()
  @IsString()
  priority?: string; // 'low', 'medium', 'high', 'urgent'

  @IsOptional()
  @IsString()
  channel?: string;

  @IsOptional()
  @IsString()
  assignedAgentId?: string;
}

export class UpdateSupportTicketDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  status?: string; // 'new', 'open', 'assigned', 'in_progress', 'waiting_customer', 'escalated', 'resolved', 'closed'

  @IsOptional()
  @IsString()
  assignedAgentId?: string;

  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}

export class AddTicketCommentDto {
  @IsString()
  content!: string;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;

  @IsOptional()
  @IsString()
  authorName?: string;
}

// ============================================================================
// KNOWLEDGE BASE DTOs
// ============================================================================

export class CreateKnowledgeArticleDto {
  @IsString()
  title!: string;

  @IsString()
  content!: string;

  @IsString()
  category!: string;

  @IsOptional()
  @IsArray()
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsBoolean()
  isCustomerVisible?: boolean;
}

export class UpdateKnowledgeArticleDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsArray()
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsBoolean()
  isCustomerVisible?: boolean;
}

// ============================================================================
// SURVEY & FEEDBACK DTOs
// ============================================================================

export class CreateSurveyDto {
  @IsString()
  title!: string;

  @IsString()
  surveyType!: string; // 'csat', 'nps', 'ces', 'product_feedback'

  @IsOptional()
  @IsArray()
  questions?: any[];
}

export class SubmitFeedbackDto {
  @IsString()
  surveyId!: string;

  @IsString()
  customerId!: string;

  @IsOptional()
  @IsString()
  contactEmail?: string;

  @IsNumber()
  @Min(0)
  @Max(10)
  score!: number;

  @IsOptional()
  @IsString()
  feedbackText?: string;
}

// ============================================================================
// RENEWAL & EXPANSION DTOs
// ============================================================================

export class CreateRenewalDto {
  @IsString()
  customerId!: string;

  @IsString()
  renewalDate!: string;

  @IsNumber()
  @Min(0)
  renewalAmount!: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;
}

export class UpdateRenewalDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  renewalAmount?: number;

  @IsOptional()
  @IsString()
  renewalStatus?: string; // 'upcoming', 'in_negotiation', 'renewed', 'churned', 'cancelled'

  @IsOptional()
  @IsString()
  assignedUserId?: string;
}

export class CreateExpansionOpportunityDto {
  @IsString()
  customerId!: string;

  @IsString()
  expansionType!: string; // 'cross_sell', 'upsell', 'support_upgrade', 'capacity_expansion'

  @IsString()
  productName!: string;

  @IsNumber()
  @Min(0)
  estimatedValue!: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsString()
  rationale!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  confidence?: number;
}

// ============================================================================
// PORTAL AUTH DTOs
// ============================================================================

export class RequestPortalAccessDto {
  @IsString()
  email!: string;

  @IsString()
  customerNumber!: string;
}

export class PortalSubmitTicketDto {
  @IsString()
  subject!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  priority?: string;
}
