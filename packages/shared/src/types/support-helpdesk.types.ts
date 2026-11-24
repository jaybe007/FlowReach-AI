/**
 * FlowReach AI - Phase 19 Enterprise Support & AI Helpdesk Types
 * Product of Cloud Current International Limited
 */

import {
  SupportTicketStatus,
  SupportTicketPriority,
  SupportTicketCategory,
  SupportChannel,
  SupportAiAutonomyMode,
  SupportAiTone,
  SupportAgentStatus,
  KnowledgeArticleStatus,
  SupportEventType,
} from '../constants/support-helpdesk.constants';

// ==========================================
// Department & Agent Interfaces
// ==========================================

export interface ISupportDepartment {
  id: string;
  organisationId: string;
  name: string;
  code: string;
  description?: string | null;
  skills: string[];
  isDefault: boolean;
  routingWeight: number;
  isActive: boolean;
  businessHoursId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportDepartmentMember {
  id: string;
  departmentId: string;
  userId: string;
  role: 'member' | 'lead' | 'manager';
  tierLevel: number;
  maxActiveTickets: number;
  skills: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportAgentAvailability {
  id: string;
  userId: string;
  organisationId: string;
  status: SupportAgentStatus;
  currentTicketCount: number;
  maxConcurrency: number;
  lastActiveAt: Date;
  autoAccept: boolean;
}

export interface ISupportBusinessHours {
  id: string;
  organisationId: string;
  name: string;
  timezone: string;
  weeklySchedule: Record<string, { start: string; end: string; enabled: boolean }>;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportHolidayCalendar {
  id: string;
  organisationId: string;
  name: string;
  date: Date;
  pausesSla: boolean;
  notes?: string | null;
}

// ==========================================
// SLA & Ticket Interfaces
// ==========================================

export interface ISupportSlaPolicy {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  tier: string;
  firstResponseTimeMinutes: number;
  resolutionTimeMinutes: number;
  escalationRules: Array<{ thresholdPercent: number; action: string; notifyRole: string }>;
  isDefault: boolean;
  isActive: boolean;
}

export interface ISupportSlaEvent {
  id: string;
  ticketId: string;
  policyId: string;
  eventType: 'first_response_breached' | 'resolution_breached' | 'warning_first_response' | 'warning_resolution' | 'sla_paused';
  targetTimestamp: Date;
  actualTimestamp?: Date | null;
  varianceMinutes?: number | null;
  resolved: boolean;
}

export interface ISupportTicketItem {
  id: string;
  organisationId: string;
  customerId: string;
  ticketNumber: string;
  title: string;
  description: string;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  category: SupportTicketCategory;
  channel: SupportChannel;
  assignedToUserId?: string | null;
  departmentId?: string | null;
  slaPolicyId?: string | null;
  aiSentiment?: string | null;
  aiSuggestedCategory?: string | null;
  firstResponseAt?: Date | null;
  resolvedAt?: Date | null;
  closedAt?: Date | null;
  firstResponseDeadline?: Date | null;
  resolutionDeadline?: Date | null;
  slaBreached: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportTicketEvent {
  id: string;
  ticketId: string;
  userId?: string | null;
  eventType: SupportEventType;
  description: string;
  metadata?: Record<string, any> | null;
  createdAt: Date;
}

export interface ISupportTicketAttachment {
  id: string;
  ticketId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileUrl: string;
  uploadedByUserId?: string | null;
  createdAt: Date;
}

// ==========================================
// AI Helpdesk Interfaces
// ==========================================

export interface ISupportAiConfig {
  id: string;
  organisationId: string;
  autonomyMode: SupportAiAutonomyMode;
  defaultTone: SupportAiTone;
  allowedCategories: string[];
  restrictedTopics: string[];
  confidenceThreshold: number;
  emergencyShutoff: boolean;
  model: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportAiClassificationResult {
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  sentiment: 'positive' | 'neutral' | 'negative' | 'frustrated';
  confidenceScore: number;
  suggestedTags: string[];
  summary: string;
}

export interface ISupportAiSuggestionResult {
  draftResponse: string;
  tone: SupportAiTone;
  confidenceScore: number;
  retrievedArticleIds: string[];
  suggestedNextSteps: string[];
  requiresHumanReview: boolean;
  reasonForReview?: string;
}

// ==========================================
// Knowledge Base Interfaces
// ==========================================

export interface ISupportKnowledgeCategory {
  id: string;
  organisationId: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  icon?: string | null;
  orderIndex: number;
  isPublic: boolean;
}

export interface ISupportKnowledgeArticle {
  id: string;
  organisationId: string;
  categoryId: string;
  title: string;
  slug: string;
  content: string;
  status: KnowledgeArticleStatus;
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  authorId: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportKnowledgeArticleVersion {
  id: string;
  articleId: string;
  versionNumber: number;
  title: string;
  content: string;
  changeSummary?: string | null;
  authorId: string;
  createdAt: Date;
}

export interface ISupportKnowledgeFeedback {
  id: string;
  articleId: string;
  isHelpful: boolean;
  feedbackText?: string | null;
  sessionId?: string | null;
  createdAt: Date;
}

// ==========================================
// Omnichannel & Livechat Interfaces
// ==========================================

export interface ISupportConversation {
  id: string;
  organisationId: string;
  channel: SupportChannel;
  externalConversationId: string;
  customerContactId?: string | null;
  ticketId?: string | null;
  status: 'active' | 'waiting_agent' | 'waiting_customer' | 'closed';
  lastMessageSnippet?: string | null;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportConversationMessage {
  id: string;
  conversationId: string;
  senderType: 'customer' | 'agent' | 'ai_bot' | 'system';
  senderId?: string | null;
  content: string;
  attachments?: string[] | null;
  aiGenerated: boolean;
  confidenceScore?: number | null;
  createdAt: Date;
}

export interface ISupportLivechatSession {
  id: string;
  organisationId: string;
  visitorToken: string;
  visitorName?: string | null;
  visitorEmail?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  referrerUrl?: string | null;
  isOnline: boolean;
  assignedAgentId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ==========================================
// CSAT & Quality Interfaces
// ==========================================

export interface ISupportCustomerFeedback {
  id: string;
  organisationId: string;
  ticketId: string;
  customerId: string;
  rating: number; // 1 to 5
  feedbackText?: string | null;
  agentId?: string | null;
  isComplaint: boolean;
  investigationNotes?: string | null;
  createdAt: Date;
}

export interface ISupportMetricsSummary {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  breachedSlaTickets: number;
  averageFirstResponseMinutes: number;
  averageResolutionMinutes: number;
  csatAverageScore: number;
  aiDeflectionRatePercent: number;
}
