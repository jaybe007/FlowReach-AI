import {
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsNumber,
  IsArray,
  IsObject,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  CommunicationChannel,
  CampaignStatus,
  ConversationStatus,
  MessageDirection,
  OutreachTone,
  ReplyClassification,
} from '@flowreach/shared';

export class CreateChannelAccountDto {
  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @IsString()
  provider!: string; // 'smtp', 'meta_whatsapp', 'telegram_bot'

  @IsString()
  accountName!: string;

  @IsOptional()
  @IsString()
  senderIdentity?: string; // e.g. "sales@flowreach.ai" or "+14155552671"

  @IsOptional()
  @IsObject()
  credentials?: Record<string, any>;

  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;

  @IsOptional()
  @IsNumber()
  dailyLimit?: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateChannelAccountDto {
  @IsOptional()
  @IsString()
  accountName?: string;

  @IsOptional()
  @IsString()
  senderIdentity?: string;

  @IsOptional()
  @IsObject()
  credentials?: Record<string, any>;

  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;

  @IsOptional()
  @IsNumber()
  dailyLimit?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CreateCampaignDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsEnum(CommunicationChannel)
  primaryChannel!: CommunicationChannel;

  @IsOptional()
  @IsArray()
  @IsEnum(CommunicationChannel, { each: true })
  fallbackChannels?: CommunicationChannel[];

  @IsOptional()
  @IsObject()
  targetCriteria?: {
    industries?: string[];
    countries?: string[];
    cities?: string[];
    minScore?: number;
    maxScore?: number;
    pipelineStageIds?: string[];
    tags?: string[];
  };

  @IsOptional()
  @IsObject()
  sendingWindow?: {
    startTime: string; // "09:00"
    endTime: string;   // "17:00"
    timezone: string;  // "UTC"
    daysOfWeek: number[]; // [1, 2, 3, 4, 5]
  };

  @IsOptional()
  @IsNumber()
  dailyLimit?: number;

  @IsOptional()
  @IsNumber()
  rateLimitPerMin?: number;

  @IsOptional()
  @IsString()
  channelAccountId?: string;
}

export class UpdateCampaignDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsOptional()
  @IsEnum(CommunicationChannel)
  primaryChannel?: CommunicationChannel;

  @IsOptional()
  @IsArray()
  @IsEnum(CommunicationChannel, { each: true })
  fallbackChannels?: CommunicationChannel[];

  @IsOptional()
  @IsObject()
  targetCriteria?: any;

  @IsOptional()
  @IsObject()
  sendingWindow?: any;

  @IsOptional()
  @IsNumber()
  dailyLimit?: number;

  @IsOptional()
  @IsNumber()
  rateLimitPerMin?: number;

  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;
}

export class CreateCampaignStepDto {
  @IsNumber()
  @Min(1)
  @Max(10)
  stepOrder!: number;

  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @IsNumber()
  @Min(0)
  delayHours!: number;

  @IsOptional()
  @IsString()
  subjectTemplate?: string;

  @IsString()
  bodyTemplate!: string;

  @IsOptional()
  @IsString()
  templateName?: string; // Meta WhatsApp template name if applicable

  @IsOptional()
  @IsObject()
  templateVariables?: Record<string, any>;

  @IsOptional()
  @IsString()
  fallbackChannel?: string;
}

export class EnrollCampaignLeadsDto {
  @IsArray()
  @IsString({ each: true })
  leadIds!: string[];
}

export class SendMessageDto {
  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @IsOptional()
  @IsString()
  channelAccountId?: string;

  @IsString()
  recipientAddress!: string; // email address, phone number E.164, or telegram chat ID

  @IsOptional()
  @IsString()
  subject?: string;

  @IsString()
  bodyText!: string;

  @IsOptional()
  @IsString()
  bodyHtml?: string;

  @IsOptional()
  @IsString()
  campaignId?: string;

  @IsOptional()
  @IsString()
  campaignStepId?: string;

  @IsOptional()
  @IsString()
  approvalId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateInternalNoteDto {
  @IsString()
  noteText!: string;
}

export class UpdateConversationStatusDto {
  @IsEnum(ConversationStatus)
  status!: ConversationStatus;

  @IsOptional()
  @IsString()
  assignedToUserId?: string;
}

export class CreateSuppressionDto {
  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @IsString()
  targetAddress!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  source?: string;
}

export class RecordConsentDto {
  @IsOptional()
  @IsString()
  leadId?: string;

  @IsEnum(CommunicationChannel)
  channel!: CommunicationChannel;

  @IsString()
  targetAddress!: string;

  @IsBoolean()
  optedIn!: boolean;

  @IsOptional()
  @IsString()
  consentType?: string; // 'explicit', 'soft_opt_in', 'unsubscribed'

  @IsOptional()
  @IsString()
  source?: string;
}

export class OutreachAgentGenerateDto {
  @IsString()
  leadId!: string;

  @IsOptional()
  @IsEnum(CommunicationChannel)
  channel?: CommunicationChannel;

  @IsOptional()
  @IsEnum(OutreachTone)
  tone?: OutreachTone;

  @IsOptional()
  @IsString()
  campaignObjective?: string;

  @IsOptional()
  @IsString()
  offeringDescription?: string;
}

export class ReplyClassifyDto {
  @IsString()
  replyText!: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  channel?: string;
}

export class QueryMessagesDto {
  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsEnum(CommunicationChannel)
  channel?: CommunicationChannel;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 50;
}

export class QueryInboxDto {
  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;

  @IsOptional()
  @IsEnum(CommunicationChannel)
  channel?: CommunicationChannel;

  @IsOptional()
  @IsString()
  assignedToUserId?: string;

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
  limit?: number = 30;
}
