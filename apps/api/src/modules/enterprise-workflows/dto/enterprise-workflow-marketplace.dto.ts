// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE DTOs
// Phase 21, Stage 13: Request Validation Schemas for Template Discovery, Publishing,
// Import, Versioning, Sharing, Reviews & Moderation.
// ==============================================================================

import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsIn,
} from 'class-validator';
import {
  MARKETPLACE_VISIBILITY,
  MARKETPLACE_LICENSE,
  MARKETPLACE_PERMISSION,
  MARKETPLACE_MODERATION_ACTION,
  MARKETPLACE_REPORT_REASON,
} from '@flowreach/shared';

export class PublishMarketplaceTemplateDto {
  @IsString()
  @IsNotEmpty()
  sourceWorkflowId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(500)
  summary!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  description!: string;

  @IsString()
  @IsNotEmpty()
  department!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsString()
  @IsOptional()
  industry?: string;

  @IsString()
  @IsOptional()
  @IsIn(Object.values(MARKETPLACE_VISIBILITY))
  visibility?: string;

  @IsString()
  @IsOptional()
  @IsIn(Object.values(MARKETPLACE_LICENSE))
  licenseType?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsString()
  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'ENTERPRISE'])
  estimatedComplexity?: string;

  @IsString()
  @IsOptional()
  iconUrl?: string;

  @IsString()
  @IsOptional()
  bannerUrl?: string;
}

export class PublishNewVersionDto {
  @IsString()
  @IsNotEmpty()
  version!: string; // e.g. '1.1.0'

  @IsString()
  @IsOptional()
  changelog?: string;

  @IsString()
  @IsOptional()
  releaseNotes?: string;

  @IsString()
  @IsOptional()
  sourceWorkflowId?: string; // Optional if updating from an existing workflow
}

export class SearchMarketplaceDto {
  @IsString()
  @IsOptional()
  query?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  industry?: string;

  @IsString()
  @IsOptional()
  tag?: string;

  @IsString()
  @IsOptional()
  @IsIn(['POPULAR', 'RATING', 'RECENT', 'FEATURED', 'NAME'])
  sortBy?: string;

  @IsNumber()
  @IsOptional()
  @Min(1)
  page?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsBoolean()
  @IsOptional()
  verifiedOnly?: boolean;

  @IsBoolean()
  @IsOptional()
  communityOnly?: boolean;
}

export class ImportMarketplaceTemplateDto {
  @IsString()
  @IsOptional()
  customName?: string;

  @IsString()
  @IsOptional()
  version?: string; // If omitted, defaults to activeVersion
}

export class ShareMarketplaceTemplateDto {
  @IsString()
  @IsOptional()
  targetOrgId?: string;

  @IsString()
  @IsOptional()
  targetUserId?: string;

  @IsString()
  @IsOptional()
  @IsIn(Object.values(MARKETPLACE_PERMISSION))
  permissionLevel?: string;

  @IsString()
  @IsOptional()
  expiresAt?: string; // ISO DateTime string
}

export class SubmitMarketplaceReviewDto {
  @IsNumber()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  title?: string;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  comment?: string;
}

export class VoteReviewHelpfulDto {
  @IsBoolean()
  isHelpful!: boolean;
}

export class ReportMarketplaceTemplateDto {
  @IsString()
  @IsIn(Object.values(MARKETPLACE_REPORT_REASON))
  reason!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(2000)
  details!: string;
}

export class ModerationDecisionDto {
  @IsString()
  @IsIn(Object.values(MARKETPLACE_MODERATION_ACTION))
  action!: string;

  @IsString()
  @IsOptional()
  comments?: string;
}
