import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';

// ==========================================
// Department & Agent DTOs
// ==========================================

export class CreateDepartmentDto {
  @IsString()
  name!: string;

  @IsString()
  code!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  managerUserId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  workingHoursId?: string;

  @IsOptional()
  @IsString()
  defaultSlaPolicyId?: string;
}

export class UpdateDepartmentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  managerUserId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  workingHoursId?: string;

  @IsOptional()
  @IsString()
  defaultSlaPolicyId?: string;
}

export class AddDepartmentMemberDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  role?: string; // 'agent', 'senior_agent', 'team_lead', 'manager'

  @IsOptional()
  @IsArray()
  skills?: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  maxConcurrentTickets?: number;
}

export class SetAgentAvailabilityDto {
  @IsString()
  status!: string; // 'online', 'busy', 'away', 'offline'
}

export class CreateBusinessHoursDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  schedule?: Record<string, { start: string; end: string; enabled: boolean }>;

  @IsOptional()
  @IsBoolean()
  is24x7?: boolean;
}

export class CreateHolidayCalendarDto {
  @IsString()
  name!: string;

  @IsString()
  countryCode!: string;

  @IsArray()
  holidayDates!: string[];
}

// ==========================================
// SLA Policy DTOs
// ==========================================

export class CreateSlaPolicyDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(1)
  firstResponseMinutes!: number;

  @IsNumber()
  @Min(5)
  resolutionMinutes!: number;

  @IsOptional()
  priorityOverrides?: Record<string, { firstResponseMinutes: number; resolutionMinutes: number }>;

  @IsOptional()
  @IsString()
  escalationEmail?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSlaPolicyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  firstResponseMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(5)
  resolutionMinutes?: number;

  @IsOptional()
  priorityOverrides?: Record<string, { firstResponseMinutes: number; resolutionMinutes: number }>;

  @IsOptional()
  @IsString()
  escalationEmail?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// ==========================================
// Ticket Management DTOs
// ==========================================

export class CreateEnterpriseTicketDto {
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
  category?: string;

  @IsOptional()
  @IsString()
  priority?: string; // 'low', 'medium', 'high', 'urgent'

  @IsOptional()
  @IsString()
  channel?: string; // 'web', 'portal', 'email', 'telegram', 'whatsapp', 'livechat'

  @IsOptional()
  @IsString()
  assignedAgentId?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  slaPolicyId?: string;

  @IsOptional()
  @IsArray()
  tags?: string[];
}

export class UpdateEnterpriseTicketDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  assignedAgentId?: string;

  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}

export class AssignTicketDto {
  @IsString()
  assignedAgentId!: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AddTicketAttachmentDto {
  @IsString()
  fileName!: string;

  @IsNumber()
  fileSize!: number;

  @IsString()
  mimeType!: string;

  @IsString()
  storageUrl!: string;

  @IsOptional()
  @IsString()
  commentId?: string;
}

export class MergeTicketsDto {
  @IsString()
  targetTicketId!: string;

  @IsString()
  sourceTicketId!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

// ==========================================
// AI Helpdesk DTOs
// ==========================================

export class UpdateSupportAiConfigDto {
  @IsOptional()
  @IsString()
  autonomyMode?: string; // 'ASSISTANCE', 'SUPERVISED', 'AUTONOMOUS'

  @IsOptional()
  @IsString()
  responseTone?: string; // 'professional', 'friendly', 'technical', 'concise'

  @IsOptional()
  @IsNumber()
  confidenceThreshold?: number;

  @IsOptional()
  @IsBoolean()
  autoEscalateUrgent?: boolean;

  @IsOptional()
  @IsBoolean()
  emergencyShutoff?: boolean;

  @IsOptional()
  @IsArray()
  allowedCategories?: string[];

  @IsOptional()
  @IsArray()
  restrictedKeywords?: string[];
}

export class GenerateAiClassificationDto {
  @IsString()
  subject!: string;

  @IsString()
  description!: string;
}

export class GenerateAiResponseDraftDto {
  @IsString()
  ticketId!: string;

  @IsOptional()
  @IsString()
  tone?: string;
}

// ==========================================
// Knowledge Base DTOs
// ==========================================

export class CreateKnowledgeCategoryDto {
  @IsString()
  name!: string;

  @IsString()
  slug!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  parentCategoryId?: string;

  @IsOptional()
  @IsNumber()
  orderIndex?: number;
}

export class CreateKnowledgeArticleDto {
  @IsString()
  title!: string;

  @IsString()
  content!: string;

  @IsString()
  categorySlug!: string;

  @IsOptional()
  @IsArray()
  tags?: string[];

  @IsOptional()
  @IsString()
  changeSummary?: string;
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
  categorySlug?: string;

  @IsOptional()
  @IsString()
  changeSummary?: string;
}

export class RecordKnowledgeFeedbackDto {
  @IsString()
  articleId!: string;

  @IsBoolean()
  isHelpful!: boolean;

  @IsOptional()
  @IsString()
  feedbackComment?: string;

  @IsOptional()
  @IsString()
  visitorToken?: string;
}

export class SearchKnowledgeBaseDto {
  @IsString()
  query!: string;

  @IsOptional()
  @IsString()
  categorySlug?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}

// ==========================================
// Omnichannel & Livechat DTOs
// ==========================================

export class CreateOmnichannelConversationDto {
  @IsString()
  channel!: string; // 'livechat', 'email', 'whatsapp', 'telegram', 'portal'

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  externalThreadId?: string;

  @IsOptional()
  @IsString()
  ticketId?: string;
}

export class SendConversationMessageDto {
  @IsString()
  conversationId!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  senderType?: string; // 'agent', 'customer', 'ai_assistant', 'system'

  @IsOptional()
  @IsString()
  senderName?: string;

  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;

  @IsOptional()
  @IsArray()
  attachments?: string[];
}

export class LinkChannelIdentityDto {
  @IsString()
  customerId!: string;

  @IsString()
  channel!: string;

  @IsString()
  channelIdentifier!: string;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;
}

export class StartLivechatSessionDto {
  @IsOptional()
  @IsString()
  visitorName?: string;

  @IsOptional()
  @IsString()
  visitorEmail?: string;

  @IsOptional()
  @IsString()
  pageUrl?: string;

  @IsOptional()
  @IsString()
  initialMessage?: string;
}

// ==========================================
// CSAT Feedback DTOs
// ==========================================

export class SubmitCsatFeedbackDto {
  @IsString()
  ticketId!: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  satisfactionScore!: number;

  @IsOptional()
  @IsString()
  feedbackComment?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  agentScore?: number;

  @IsOptional()
  @IsString()
  resolutionQuality?: string;
}

export class InvestigateComplaintDto {
  @IsString()
  ticketId!: string;

  @IsString()
  investigationNotes!: string;
}
