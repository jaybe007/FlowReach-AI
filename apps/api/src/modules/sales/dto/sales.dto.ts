import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsArray,
  IsObject,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  OpportunityStatus,
  OpportunityPriority,
  ProposalStatus,
  QuotationStatus,
  ContractStatus,
  OnboardingStatus,
} from '@flowreach/shared';

// ----------------------------------------------------
// OPPORTUNITY DTOs
// ----------------------------------------------------
export class CreateOpportunityDto {
  @IsString()
  leadId!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  pipelineId?: string;

  @IsOptional()
  @IsString()
  stageId?: string;

  @IsNumber()
  @Min(0)
  estimatedValue!: number;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  winProbability?: number;

  @IsOptional()
  @IsEnum(OpportunityPriority)
  priority?: OpportunityPriority = OpportunityPriority.MEDIUM;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  expectedCloseDate?: string;

  @IsOptional()
  @IsArray()
  requirements?: string[];

  @IsOptional()
  @IsNumber()
  budget?: number;

  @IsOptional()
  @IsArray()
  competitors?: string[];

  @IsOptional()
  @IsString()
  nextAction?: string;
}

export class UpdateOpportunityDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedValue?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  winProbability?: number;

  @IsOptional()
  @IsEnum(OpportunityPriority)
  priority?: OpportunityPriority;

  @IsOptional()
  @IsEnum(OpportunityStatus)
  status?: OpportunityStatus;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  expectedCloseDate?: string;

  @IsOptional()
  @IsArray()
  requirements?: string[];

  @IsOptional()
  @IsNumber()
  budget?: number;

  @IsOptional()
  @IsArray()
  competitors?: string[];

  @IsOptional()
  @IsString()
  nextAction?: string;

  @IsOptional()
  @IsString()
  nextFollowUpDate?: string;
}

export class TransitionOpportunityStageDto {
  @IsString()
  toStageId!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CloseDealDto {
  @IsEnum(OpportunityStatus)
  status!: OpportunityStatus; // WON or LOST

  @IsOptional()
  @IsString()
  lossReason?: string;

  @IsOptional()
  @IsString()
  lossCompetitor?: string;

  @IsOptional()
  @IsString()
  lossFeedback?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

// ----------------------------------------------------
// PRODUCT & SERVICE CATALOGUE DTOs
// ----------------------------------------------------
export class CreateProductDto {
  @IsString()
  name!: string;

  @IsString()
  code!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  category!: string; // 'software', 'service', 'consulting', 'hardware', 'subscription'

  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsNumber()
  @Min(0)
  taxRate?: number = 0.0;

  @IsOptional()
  @IsString()
  billingFrequency?: string = 'one_off';
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @IsOptional()
  @IsNumber()
  taxRate?: number;

  @IsOptional()
  @IsString()
  billingFrequency?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ----------------------------------------------------
// PROPOSAL DTOs
// ----------------------------------------------------
export class CreateProposalDto {
  @IsString()
  opportunityId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsNumber()
  totalValue?: number;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsString()
  executiveSummary?: string;

  @IsOptional()
  @IsString()
  scopeOfWork?: string;

  @IsOptional()
  @IsArray()
  deliverables?: any[];

  @IsOptional()
  @IsString()
  timeline?: string;

  @IsOptional()
  @IsString()
  termsAndConditions?: string;

  @IsOptional()
  @IsArray()
  sections?: any[];

  @IsOptional()
  @IsBoolean()
  generateWithAi?: boolean;
}

export class UpdateProposalDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(ProposalStatus)
  status?: ProposalStatus;

  @IsOptional()
  @IsNumber()
  totalValue?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  executiveSummary?: string;

  @IsOptional()
  @IsString()
  scopeOfWork?: string;

  @IsOptional()
  @IsArray()
  deliverables?: any[];

  @IsOptional()
  @IsString()
  timeline?: string;

  @IsOptional()
  @IsString()
  termsAndConditions?: string;

  @IsOptional()
  @IsArray()
  sections?: any[];
}

// ----------------------------------------------------
// QUOTATION DTOs
// ----------------------------------------------------
export class QuotationItemDto {
  @IsOptional()
  @IsString()
  productId?: string;

  @IsString()
  description!: string;

  @IsNumber()
  @Min(0.01)
  quantity!: number;

  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  taxRate?: number = 0;
}

export class CreateQuotationDto {
  @IsString()
  opportunityId!: string;

  @IsOptional()
  @IsString()
  proposalId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items!: QuotationItemDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number = 0;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsString()
  validUntil?: string;

  @IsOptional()
  @IsString()
  paymentTerms?: string = '30_days_net';

  @IsOptional()
  @IsString()
  deliveryTerms?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateQuotationDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items?: QuotationItemDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @IsOptional()
  @IsEnum(QuotationStatus)
  status?: QuotationStatus;

  @IsOptional()
  @IsString()
  validUntil?: string;

  @IsOptional()
  @IsString()
  paymentTerms?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

// ----------------------------------------------------
// DISCOUNT APPROVAL DTOs
// ----------------------------------------------------
export class CreateDiscountRequestDto {
  @IsString()
  quotationId!: string;

  @IsNumber()
  @Min(0)
  proposedPrice!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent!: number;

  @IsString()
  reason!: string;
}

export class ReviewDiscountRequestDto {
  @IsBoolean()
  approved!: boolean;

  @IsOptional()
  @IsString()
  decisionNotes?: string;
}

// ----------------------------------------------------
// NEGOTIATION DTOs
// ----------------------------------------------------
export class CreateNegotiationActivityDto {
  @IsString()
  opportunityId!: string;

  @IsString()
  activityType!: string; // 'meeting', 'call', 'objection', 'concession', 'pricing_counter', 'feedback'

  @IsString()
  summary!: string;

  @IsOptional()
  @IsObject()
  details?: Record<string, any>;

  @IsOptional()
  @IsArray()
  customerObjections?: string[];

  @IsOptional()
  @IsArray()
  talkingPoints?: string[];

  @IsOptional()
  @IsString()
  nextActionDate?: string;
}

// ----------------------------------------------------
// CONTRACT DTOs
// ----------------------------------------------------
export class CreateContractDto {
  @IsString()
  opportunityId!: string;

  @IsOptional()
  @IsString()
  proposalId?: string;

  @IsOptional()
  @IsString()
  contractType?: string = 'service_agreement';

  @IsNumber()
  @Min(0)
  contractValue!: number;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  renewalDate?: string;

  @IsOptional()
  @IsString()
  paymentTerms?: string = '30_days_net';

  @IsOptional()
  @IsString()
  signProvider?: string = 'flowreach_internal';
}

export class UpdateContractDto {
  @IsOptional()
  @IsString()
  contractType?: string;

  @IsOptional()
  @IsEnum(ContractStatus)
  status?: ContractStatus;

  @IsOptional()
  @IsNumber()
  contractValue?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  renewalDate?: string;

  @IsOptional()
  @IsString()
  paymentTerms?: string;

  @IsOptional()
  @IsString()
  signProvider?: string;

  @IsOptional()
  @IsString()
  responsibleUserId?: string;

  @IsOptional()
  @IsString()
  signedAt?: string;
}

// ----------------------------------------------------
// ONBOARDING HANDOVER DTOs
// ----------------------------------------------------
export class CreateOnboardingRecordDto {
  @IsString()
  opportunityId!: string;

  @IsOptional()
  @IsString()
  contractId?: string;

  @IsOptional()
  @IsString()
  assignedAccountManagerId?: string;

  @IsOptional()
  @IsArray()
  deliverables?: any[];

  @IsOptional()
  @IsArray()
  paymentMilestones?: any[];

  @IsOptional()
  @IsString()
  specialRequirements?: string;

  @IsOptional()
  @IsString()
  kickoffDate?: string;

  @IsOptional()
  @IsString()
  targetCompletionDate?: string;
}

export class UpdateOnboardingRecordDto {
  @IsOptional()
  @IsEnum(OnboardingStatus)
  status?: OnboardingStatus;

  @IsOptional()
  @IsString()
  assignedAccountManagerId?: string;

  @IsOptional()
  @IsArray()
  deliverables?: any[];

  @IsOptional()
  @IsArray()
  paymentMilestones?: any[];

  @IsOptional()
  @IsString()
  specialRequirements?: string;

  @IsOptional()
  @IsString()
  kickoffDate?: string;

  @IsOptional()
  @IsString()
  targetCompletionDate?: string;

  @IsOptional()
  @IsString()
  completedAt?: string;
}

// ----------------------------------------------------
// QUERY DTOs
// ----------------------------------------------------
export class QueryOpportunitiesDto {
  @IsOptional()
  @IsEnum(OpportunityStatus)
  status?: OpportunityStatus;

  @IsOptional()
  @IsString()
  pipelineId?: string;

  @IsOptional()
  @IsString()
  stageId?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 50;
}

export class QuerySalesAnalyticsDto {
  @IsOptional()
  @IsString()
  period?: string; // 'YYYY-MM'

  @IsOptional()
  @IsString()
  pipelineId?: string;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';
}

export class SalesAssistantQueryDto {
  @IsString()
  query!: string;

  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;
}

export class QueryProposalsDto {
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 20;
}

export class CreateProposalTemplateDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  objective!: string;

  @IsOptional()
  @IsArray()
  defaultSections?: any[];

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean = false;
}

export class QueryQuotationsDto {
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 20;
}

export class QueryContractsDto {
  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 20;
}

export class QueryOnboardingsDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  assignedAccountManagerId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 20;
}

export class CreateSalesTargetDto {
  @IsString()
  userId!: string;

  @IsString()
  period!: string; // 'monthly', 'quarterly', 'annual'

  @IsString()
  periodDate!: string; // 'YYYY-MM'

  @IsNumber()
  @Min(0)
  targetRevenue!: number;

  @IsOptional()
  @IsNumber()
  targetDeals?: number = 0;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';
}

// Aliases for compatibility
export type CreateQuotationItemDto = QuotationItemDto;
export const CreateQuotationItemDto = QuotationItemDto;

export type RequestDiscountApprovalDto = CreateDiscountRequestDto;
export const RequestDiscountApprovalDto = CreateDiscountRequestDto;

export type LogNegotiationActivityDto = CreateNegotiationActivityDto;
export const LogNegotiationActivityDto = CreateNegotiationActivityDto;

export type UpdateOnboardingDto = UpdateOnboardingRecordDto;
export const UpdateOnboardingDto = UpdateOnboardingRecordDto;
