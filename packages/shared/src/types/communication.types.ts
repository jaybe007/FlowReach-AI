export enum CommunicationChannel {
  EMAIL = 'email',
  WHATSAPP = 'whatsapp',
  TELEGRAM = 'telegram',
}

export enum MessageDirection {
  OUTBOUND = 'outbound',
  INBOUND = 'inbound',
  INTERNAL_NOTE = 'internal_note',
}

export enum MessageDeliveryStatus {
  QUEUED = 'queued',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
  BOUNCED = 'bounced',
}

export enum ReplyClassification {
  INTERESTED = 'interested',
  NOT_INTERESTED = 'not_interested',
  REQUESTING_MORE_INFO = 'requesting_more_info',
  REQUESTING_QUOTATION = 'requesting_quotation',
  REQUESTING_MEETING = 'requesting_meeting',
  NEGOTIATING = 'negotiating',
  FOLLOW_UP_REQUIRED = 'follow_up_required',
  OUT_OF_OFFICE = 'out_of_office',
  COMPLAINT = 'complaint',
  UNSUBSCRIBE = 'unsubscribe',
  UNKNOWN = 'unknown',
}

export enum ConversationStatus {
  NEW = 'new',
  OPEN = 'open',
  PENDING = 'pending',
  WAITING_CUSTOMER = 'waiting_customer',
  WAITING_TEAM = 'waiting_team',
  RESOLVED = 'resolved',
  ARCHIVED = 'archived',
}

export enum CampaignStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  WAITING_APPROVAL = 'waiting_approval',
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum OutreachTone {
  FORMAL = 'formal',
  PROFESSIONAL = 'professional',
  CONVERSATIONAL = 'conversational',
  EXECUTIVE = 'executive',
  CONSULTATIVE = 'consultative',
}

export interface ICommunicationChannelAccount {
  id: string;
  organisationId: string;
  channel: CommunicationChannel;
  provider: string;
  accountName: string;
  senderIdentifier: string;
  isVerified: boolean;
  isActive: boolean;
  dailySendingLimit: number;
  sentTodayCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommunicationCampaign {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  objective: string;
  targetCriteria: Record<string, any>;
  channels: CommunicationChannel[];
  status: CampaignStatus;
  dailySendingLimit: number;
  timezone: string;
  sendingWindowStart: string;
  sendingWindowEnd: string;
  startDate?: Date | null;
  endDate?: Date | null;
  approvalId?: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommunicationCampaignStep {
  id: string;
  campaignId: string;
  stepNumber: number;
  channel: CommunicationChannel;
  delayDays: number;
  subjectTemplate?: string | null;
  bodyTemplate: string;
  tone: OutreachTone;
  conditions: Record<string, any>;
}

export interface ICommunicationConversation {
  id: string;
  organisationId: string;
  leadId?: string | null;
  contactId?: string | null;
  primaryChannel: CommunicationChannel;
  channelSessionId: string;
  status: ConversationStatus;
  assignedUserId?: string | null;
  lastMessageAt: Date;
  lastMessagePreview?: string | null;
  lastReplyClassification?: ReplyClassification | null;
  unreadCount: number;
}

export interface ICommunicationMessage {
  id: string;
  conversationId: string;
  organisationId: string;
  leadId?: string | null;
  channel: CommunicationChannel;
  direction: MessageDirection;
  senderIdentifier: string;
  recipientIdentifier: string;
  subject?: string | null;
  contentText: string;
  contentHtml?: string | null;
  mediaUrls: string[];
  status: MessageDeliveryStatus;
  providerMessageId?: string | null;
  campaignId?: string | null;
  replyClassification?: ReplyClassification | null;
  errorMessage?: string | null;
  sentAt: Date;
  deliveredAt?: Date | null;
  readAt?: Date | null;
}

export interface ICommunicationTemplate {
  id: string;
  organisationId: string;
  name: string;
  channel: CommunicationChannel;
  category: string;
  subject?: string | null;
  content: string;
  variableTokens: string[];
  isApprovedForWhatsApp: boolean;
  whatsAppTemplateName?: string | null;
}

export interface ICommunicationSuppression {
  id: string;
  organisationId: string;
  identifier: string;
  channel: string;
  reason: string;
  createdAt: Date;
}

export interface ICommunicationConsent {
  id: string;
  organisationId: string;
  leadId?: string | null;
  identifier: string;
  channel: CommunicationChannel;
  optInStatus: 'opted_in' | 'opted_out';
  consentSource: string;
  consentedAt: Date;
}

export interface ICommunicationAnalytics {
  date: string;
  channel: string;
  attemptedCount: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  replyCount: number;
  positiveReplyCount: number;
  bounceCount: number;
  unsubscribeCount: number;
}
