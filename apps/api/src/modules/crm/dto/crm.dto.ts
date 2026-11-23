import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsEnum,
  IsEmail,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePipelineDto {
  @ApiProperty({ description: 'Pipeline display name' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Pipeline unique code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Set as organization default pipeline', default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CreateStageDto {
  @ApiProperty({ description: 'Stage name' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Stage unique code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Display order index' })
  @IsOptional()
  @IsNumber()
  orderIndex?: number;

  @ApiPropertyOptional({ description: 'Hex color code', default: '#3b82f6' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ description: 'Win probability percentage (0-100)', default: 10 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  winProbability?: number;

  @ApiPropertyOptional({ description: 'Marks deal as won', default: false })
  @IsOptional()
  @IsBoolean()
  isWon?: boolean;

  @ApiPropertyOptional({ description: 'Marks deal as lost', default: false })
  @IsOptional()
  @IsBoolean()
  isLost?: boolean;
}

export class CreateLeadDto {
  @ApiProperty({ description: 'Deal title / Lead opportunity name' })
  @IsString()
  title!: string;

  @ApiProperty({ description: 'Target company / business name' })
  @IsString()
  businessName!: string;

  @ApiPropertyOptional({ description: 'Associated Phase 2 BusinessProfile ID' })
  @IsOptional()
  @IsString()
  businessProfileId?: string;

  @ApiPropertyOptional({ description: 'Pipeline ID (uses default if omitted)' })
  @IsOptional()
  @IsString()
  pipelineId?: string;

  @ApiPropertyOptional({ description: 'Pipeline Stage ID (uses first stage if omitted)' })
  @IsOptional()
  @IsString()
  stageId?: string;

  @ApiPropertyOptional({ description: 'Primary contact person full name' })
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional({ description: 'Primary business email' })
  @IsOptional()
  @IsEmail()
  businessEmail?: string;

  @ApiPropertyOptional({ description: 'Primary business phone (E.164)' })
  @IsOptional()
  @IsString()
  businessPhone?: string;

  @ApiPropertyOptional({ description: 'Website URL' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ description: 'Business industry name' })
  @IsOptional()
  @IsString()
  industry?: string;

  @ApiPropertyOptional({ description: 'Master Category Code e.g. INFORMATION_TECHNOLOGY' })
  @IsOptional()
  @IsString()
  categoryCode?: string;

  @ApiPropertyOptional({ description: 'ISO 2-letter Country code e.g. NG, GB, US', default: 'NG' })
  @IsOptional()
  @IsString()
  countryCode?: string;

  @ApiPropertyOptional({ description: 'State or region' })
  @IsOptional()
  @IsString()
  stateOrRegion?: string;

  @ApiPropertyOptional({ description: 'City name' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Physical street address' })
  @IsOptional()
  @IsString()
  physicalAddress?: string;

  @ApiPropertyOptional({ description: 'Lead source', default: 'manual' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ description: 'Priority level', enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' })
  @IsOptional()
  @IsString()
  priority?: 'low' | 'medium' | 'high' | 'urgent';

  @ApiPropertyOptional({ description: 'Estimated deal value in organization currency', default: 0 })
  @IsOptional()
  @IsNumber()
  estimatedValue?: number;

  @ApiPropertyOptional({ description: 'Currency code e.g. USD, NGN, GBP', default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Assigned sales representative User ID' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @ApiPropertyOptional({ description: 'Internal sales notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Lead categorization tags', type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional({ description: 'Custom JSON fields' })
  @IsOptional()
  customFields?: Record<string, any>;
}

export class ConvertDiscoveryLeadDto {
  @ApiProperty({ description: 'BusinessProfile ID from Phase 2 Discovery' })
  @IsString()
  businessProfileId!: string;

  @ApiPropertyOptional({ description: 'Target Pipeline ID' })
  @IsOptional()
  @IsString()
  pipelineId?: string;

  @ApiPropertyOptional({ description: 'Target Stage ID' })
  @IsOptional()
  @IsString()
  stageId?: string;

  @ApiPropertyOptional({ description: 'Assigned Sales Rep User ID' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @ApiPropertyOptional({ description: 'Estimated initial opportunity value', default: 0 })
  @IsOptional()
  @IsNumber()
  estimatedValue?: number;

  @ApiPropertyOptional({ description: 'Handover sales notes' })
  @IsOptional()
  @IsString()
  customNotes?: string;
}

export class BulkConvertDiscoveryDto {
  @ApiProperty({ description: 'Array of BusinessProfile IDs to convert', type: [String] })
  @IsArray()
  businessProfileIds!: string[];

  @ApiPropertyOptional({ description: 'Target Pipeline ID' })
  @IsOptional()
  @IsString()
  pipelineId?: string;

  @ApiPropertyOptional({ description: 'Assigned Sales Rep User ID' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;
}

export class ChangeLeadStageDto {
  @ApiProperty({ description: 'Target Pipeline Stage ID' })
  @IsString()
  toStageId!: string;

  @ApiPropertyOptional({ description: 'Reason for stage transition' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AssignLeadDto {
  @ApiPropertyOptional({ description: 'Assigned Sales Representative User ID (null to unassign)' })
  @IsOptional()
  @IsString()
  assignedUserId?: string | null;
}

export class CreateLeadContactDto {
  @ApiProperty({ description: 'First name' })
  @IsString()
  firstName!: string;

  @ApiProperty({ description: 'Last name' })
  @IsString()
  lastName!: string;

  @ApiPropertyOptional({ description: 'Job title' })
  @IsOptional()
  @IsString()
  jobTitle?: string;

  @ApiPropertyOptional({ description: 'Department' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'Direct telephone number (E.164)' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Preferred communication channel', enum: ['email', 'phone', 'whatsapp', 'telegram'], default: 'email' })
  @IsOptional()
  @IsString()
  preferredChannel?: 'email' | 'phone' | 'whatsapp' | 'telegram';

  @ApiPropertyOptional({ description: 'Primary contact marker', default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional({ description: 'Contact notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertIcpDto {
  @ApiProperty({ description: 'ICP profile name', default: 'Default Enterprise ICP' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Target industry category codes', type: [String] })
  @IsOptional()
  @IsArray()
  targetIndustries?: string[];

  @ApiPropertyOptional({ description: 'Target 2-letter ISO country codes', type: [String] })
  @IsOptional()
  @IsArray()
  targetCountries?: string[];

  @ApiPropertyOptional({ description: 'Target cities/locations', type: [String] })
  @IsOptional()
  @IsArray()
  targetLocations?: string[];

  @ApiPropertyOptional({ description: 'Target business size tiers', type: [String] })
  @IsOptional()
  @IsArray()
  businessSizes?: string[];

  @ApiPropertyOptional({ description: 'Require official website for high score', default: false })
  @IsOptional()
  @IsBoolean()
  requireWebsite?: boolean;

  @ApiPropertyOptional({ description: 'Require direct telephone for high score', default: false })
  @IsOptional()
  @IsBoolean()
  requirePhone?: boolean;

  @ApiPropertyOptional({ description: 'Excluded industry codes', type: [String] })
  @IsOptional()
  @IsArray()
  excludedIndustries?: string[];

  @ApiPropertyOptional({ description: 'Scoring factor weights JSON' })
  @IsOptional()
  scoringWeights?: Record<string, number>;
}

export class CreateSalesTaskDto {
  @ApiProperty({ description: 'Lead ID' })
  @IsString()
  leadId!: string;

  @ApiProperty({ description: 'Task title / description' })
  @IsString()
  title!: string;

  @ApiPropertyOptional({ description: 'Task description / instructions' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Task type',
    enum: ['call', 'email', 'meeting', 'proposal', 'follow_up', 'general'],
    default: 'follow_up',
  })
  @IsOptional()
  @IsString()
  taskType?: 'call' | 'email' | 'meeting' | 'proposal' | 'follow_up' | 'general';

  @ApiPropertyOptional({ description: 'Priority level', enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' })
  @IsOptional()
  @IsString()
  priority?: 'low' | 'medium' | 'high' | 'urgent';

  @ApiProperty({ description: 'Due date timestamp' })
  @IsString()
  dueDate!: string;

  @ApiPropertyOptional({ description: 'Assigned sales rep user ID' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;
}

export class LogInteractionDto {
  @ApiProperty({ description: 'Lead ID' })
  @IsString()
  leadId!: string;

  @ApiPropertyOptional({ description: 'Contact ID' })
  @IsOptional()
  @IsString()
  contactId?: string;

  @ApiProperty({
    description: 'Interaction type',
    enum: ['call', 'email', 'meeting', 'note', 'proposal', 'stage_change', 'assignment', 'ai_qualification'],
  })
  @IsString()
  interactionType!: string;

  @ApiProperty({ description: 'Summary headline of the interaction' })
  @IsString()
  summary!: string;

  @ApiPropertyOptional({ description: 'Outcome of the interaction' })
  @IsOptional()
  @IsString()
  outcome?: string;

  @ApiPropertyOptional({ description: 'Next scheduled sales action' })
  @IsOptional()
  @IsString()
  nextAction?: string;

  @ApiPropertyOptional({ description: 'Additional structured interaction details' })
  @IsOptional()
  details?: Record<string, any>;
}

export class DraftSalesMessageDto {
  @ApiProperty({ description: 'Lead ID' })
  @IsString()
  leadId!: string;

  @ApiPropertyOptional({ description: 'Contact ID' })
  @IsOptional()
  @IsString()
  contactId?: string;

  @ApiProperty({
    description: 'Message template type',
    enum: ['intro_email', 'enquiry_email', 'follow_up_email', 'meeting_request', 'proposal_cover', 're_engagement', 'custom_pitch'],
    default: 'intro_email',
  })
  @IsString()
  messageType!: 'intro_email' | 'enquiry_email' | 'follow_up_email' | 'meeting_request' | 'proposal_cover' | 're_engagement' | 'custom_pitch';

  @ApiPropertyOptional({
    description: 'Communication tone',
    enum: ['formal', 'professional', 'friendly', 'concise', 'persuasive'],
    default: 'professional',
  })
  @IsOptional()
  @IsString()
  tone?: 'formal' | 'professional' | 'friendly' | 'concise' | 'persuasive';

  @ApiPropertyOptional({ description: 'Key products/services or value proposition to highlight' })
  @IsOptional()
  @IsString()
  valueProposition?: string;
}

export class MergeLeadsDto {
  @ApiProperty({ description: 'Primary surviving Lead ID' })
  @IsString()
  primaryLeadId!: string;

  @ApiProperty({ description: 'Duplicate Lead ID to merge into primary' })
  @IsString()
  duplicateLeadId!: string;
}

export class UploadDocumentDto {
  @ApiProperty({ description: 'File name' })
  @IsString()
  fileName!: string;

  @ApiProperty({ description: 'File S3 key or reference storage key' })
  @IsString()
  fileKey!: string;

  @ApiProperty({ description: 'File URL' })
  @IsString()
  fileUrl!: string;

  @ApiProperty({ description: 'File size in bytes' })
  @IsNumber()
  fileSize!: number;

  @ApiProperty({ description: 'MIME type' })
  @IsString()
  mimeType!: string;

  @ApiPropertyOptional({
    description: 'Document category',
    enum: ['proposal', 'quotation', 'contract', 'presentation', 'supporting'],
    default: 'supporting',
  })
  @IsOptional()
  @IsString()
  documentType?: 'proposal' | 'quotation' | 'contract' | 'presentation' | 'supporting';
}
