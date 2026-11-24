/**
 * FlowReach AI - Phase 19 Enterprise Support & AI Helpdesk Constants
 * Product of Cloud Current International Limited
 */

export const SUPPORT_TICKET_STATUS = {
  NEW: 'new',
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  PENDING_CUSTOMER: 'pending_customer',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
} as const;

export type SupportTicketStatus = typeof SUPPORT_TICKET_STATUS[keyof typeof SUPPORT_TICKET_STATUS];

export const SUPPORT_TICKET_PRIORITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
} as const;

export type SupportTicketPriority = typeof SUPPORT_TICKET_PRIORITY[keyof typeof SUPPORT_TICKET_PRIORITY];

export const SUPPORT_TICKET_CATEGORY = {
  TECHNICAL_SUPPORT: 'technical_support',
  BILLING_ENQUIRY: 'billing_enquiry',
  FEATURE_REQUEST: 'feature_request',
  BUG_REPORT: 'bug_report',
  ACCOUNT_ACCESS: 'account_access',
  GENERAL_INQUIRY: 'general_inquiry',
  COMPLIANCE_SECURITY: 'compliance_security',
  ONBOARDING: 'onboarding',
} as const;

export type SupportTicketCategory = typeof SUPPORT_TICKET_CATEGORY[keyof typeof SUPPORT_TICKET_CATEGORY];

export const SUPPORT_CHANNEL = {
  LIVECHAT: 'livechat',
  EMAIL: 'email',
  WHATSAPP: 'whatsapp',
  TELEGRAM: 'telegram',
  PORTAL: 'portal',
  API: 'api',
} as const;

export type SupportChannel = typeof SUPPORT_CHANNEL[keyof typeof SUPPORT_CHANNEL];

export const SUPPORT_AI_AUTONOMY_MODE = {
  MODE_A: 'mode_a', // Human-assisted: AI provides recommendations & drafts only
  MODE_B: 'mode_b', // Supervised: AI auto-replies to low-risk whitelisted categories with confidence >= 0.85
  MODE_C: 'mode_c', // Controlled Autonomy: AI handles routine queries autonomously within safety boundaries
} as const;

export type SupportAiAutonomyMode = typeof SUPPORT_AI_AUTONOMY_MODE[keyof typeof SUPPORT_AI_AUTONOMY_MODE];

export const SUPPORT_AI_TONE = {
  PROFESSIONAL: 'professional',
  FRIENDLY: 'friendly',
  TECHNICAL: 'technical',
  CONCISE: 'concise',
  EMPATHETIC: 'empathetic',
} as const;

export type SupportAiTone = typeof SUPPORT_AI_TONE[keyof typeof SUPPORT_AI_TONE];

export const SUPPORT_AGENT_STATUS = {
  AVAILABLE: 'available',
  BUSY: 'busy',
  AWAY: 'away',
  OFFLINE: 'offline',
  ON_CALL: 'on_call',
} as const;

export type SupportAgentStatus = typeof SUPPORT_AGENT_STATUS[keyof typeof SUPPORT_AGENT_STATUS];

export const KNOWLEDGE_ARTICLE_STATUS = {
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
} as const;

export type KnowledgeArticleStatus = typeof KNOWLEDGE_ARTICLE_STATUS[keyof typeof KNOWLEDGE_ARTICLE_STATUS];

export const SUPPORT_EVENT_TYPE = {
  CREATED: 'created',
  STATUS_CHANGED: 'status_changed',
  ASSIGNED: 'assigned',
  REASSIGNED: 'reassigned',
  REPLIED_AGENT: 'replied_agent',
  REPLIED_CUSTOMER: 'replied_customer',
  REPLIED_AI: 'replied_ai',
  INTERNAL_NOTE: 'internal_note',
  SLA_WARNING: 'sla_warning',
  SLA_BREACHED: 'sla_breached',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  REOPENED: 'reopened',
  CLOSED: 'closed',
  FEEDBACK_RECEIVED: 'feedback_received',
} as const;

export type SupportEventType = typeof SUPPORT_EVENT_TYPE[keyof typeof SUPPORT_EVENT_TYPE];

export const DEFAULT_SUPPORT_DEPARTMENTS = [
  {
    name: 'Customer Service & General Inquiries',
    code: 'tier1_general',
    description: 'First-line support for account navigation, feature inquiries, and onboarding questions.',
    skills: ['onboarding', 'general_inquiry', 'account_navigation'],
    isDefault: true,
  },
  {
    name: 'Technical Support & Systems',
    code: 'tier2_technical',
    description: 'Specialized assistance for API configurations, webhook integrations, and bug diagnostics.',
    skills: ['technical_support', 'bug_report', 'integrations', 'api_issues'],
    isDefault: false,
  },
  {
    name: 'Core Engineering Escalations',
    code: 'tier3_engineering',
    description: 'Senior infrastructure and platform engineering team handling critical incidents.',
    skills: ['critical_outage', 'data_integrity', 'infrastructure', 'security'],
    isDefault: false,
  },
  {
    name: 'Billing & Commercial Operations',
    code: 'billing_finance',
    description: 'Invoicing, subscription changes, payment issues, and enterprise contract questions.',
    skills: ['billing_enquiry', 'invoicing', 'contracts', 'licensing'],
    isDefault: false,
  },
] as const;

export const DEFAULT_SLA_POLICY_TARGETS = {
  critical: { firstResponseMins: 15, resolutionMins: 120 },   // 15m response, 2h resolution
  high: { firstResponseMins: 60, resolutionMins: 480 },       // 1h response, 8h resolution
  medium: { firstResponseMins: 240, resolutionMins: 1440 },   // 4h response, 24h resolution
  low: { firstResponseMins: 720, resolutionMins: 4320 },      // 12h response, 72h resolution
} as const;

export const SUPPORT_SECURITY_GUARDRAILS = {
  FORBIDDEN_AI_ACTIONS: [
    'financial_refund',
    'password_reset_direct',
    'ownership_transfer',
    'data_deletion',
    'unauthorized_discount',
  ],
  MAX_ATTACHMENT_SIZE_BYTES: 25 * 1024 * 1024, // 25MB
  ALLOWED_MIME_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/json',
    'application/zip',
  ],
} as const;
