/**
 * FlowReach AI - Phase 20 Enterprise Marketing Automation Constants
 * Product of Cloud Current International Limited
 */

export const CAMPAIGN_OBJECTIVE = {
  LEAD_GENERATION: 'lead_generation',
  BRAND_AWARENESS: 'brand_awareness',
  PRODUCT_PROMOTION: 'product_promotion',
  CUSTOMER_ACQUISITION: 'customer_acquisition',
  CUSTOMER_RETENTION: 'customer_retention',
  PRODUCT_LAUNCH: 'product_launch',
  EVENT_PROMOTION: 'event_promotion',
  CUSTOMER_REACTIVATION: 'customer_reactivation',
  UPSELLING: 'upselling',
  CROSS_SELLING: 'cross_selling',
  WEBSITE_TRAFFIC: 'website_traffic',
  SALES_CONVERSION: 'sales_conversion',
} as const;

export type CampaignObjective = typeof CAMPAIGN_OBJECTIVE[keyof typeof CAMPAIGN_OBJECTIVE];

export const MARKETING_CAMPAIGN_STATUS = {
  DRAFT: 'draft',
  AWAITING_APPROVAL: 'awaiting_approval',
  APPROVED: 'approved',
  SCHEDULED: 'scheduled',
  RUNNING: 'running',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
} as const;

export type MarketingCampaignStatus = typeof MARKETING_CAMPAIGN_STATUS[keyof typeof MARKETING_CAMPAIGN_STATUS];

export const MARKETING_CHANNEL = {
  EMAIL: 'email',
  WHATSAPP: 'whatsapp',
  TELEGRAM: 'telegram',
  SMS: 'sms',
  SOCIAL_LINKEDIN: 'social_linkedin',
  SOCIAL_FACEBOOK: 'social_facebook',
  SOCIAL_INSTAGRAM: 'social_instagram',
} as const;

export type MarketingChannel = typeof MARKETING_CHANNEL[keyof typeof MARKETING_CHANNEL];

export const MARKETING_APPROVAL_STATUS = {
  NOT_REQUIRED: 'not_required',
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CHANGES_REQUESTED: 'changes_requested',
} as const;

export type MarketingApprovalStatus = typeof MARKETING_APPROVAL_STATUS[keyof typeof MARKETING_APPROVAL_STATUS];

export const MARKETING_RECIPIENT_STATUS = {
  ENROLLED: 'enrolled',
  DISPATCHED: 'dispatched',
  DELIVERED: 'delivered',
  OPENED: 'opened',
  CLICKED: 'clicked',
  CONVERTED: 'converted',
  BOUNCED: 'bounced',
  FAILED: 'failed',
  SUPPRESSED: 'suppressed',
  UNSUBSCRIBED: 'unsubscribed',
} as const;

export type MarketingRecipientStatus = typeof MARKETING_RECIPIENT_STATUS[keyof typeof MARKETING_RECIPIENT_STATUS];

export const MARKETING_JOURNEY_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
} as const;

export type MarketingJourneyStatus = typeof MARKETING_JOURNEY_STATUS[keyof typeof MARKETING_JOURNEY_STATUS];

export const MARKETING_EXPERIMENT_STATUS = {
  DRAFT: 'draft',
  RUNNING: 'running',
  CONCLUDED: 'concluded',
  WINNER_APPLIED: 'winner_applied',
} as const;

export type MarketingExperimentStatus = typeof MARKETING_EXPERIMENT_STATUS[keyof typeof MARKETING_EXPERIMENT_STATUS];

export const MARKETING_CONTENT_TYPE = {
  EMAIL_SUBJECT: 'email_subject',
  EMAIL_BODY: 'email_body',
  WHATSAPP_MESSAGE: 'whatsapp_message',
  TELEGRAM_POST: 'telegram_post',
  SMS_COPY: 'sms_copy',
  LINKEDIN_POST: 'linkedin_post',
  FACEBOOK_AD: 'facebook_ad',
  INSTAGRAM_CAPTION: 'instagram_caption',
  LANDING_PAGE_HEADLINE: 'landing_page_headline',
  LANDING_PAGE_BODY: 'landing_page_body',
  BLOG_OUTLINE: 'blog_outline',
  BLOG_ARTICLE: 'blog_article',
} as const;

export type MarketingContentType = typeof MARKETING_CONTENT_TYPE[keyof typeof MARKETING_CONTENT_TYPE];

export const MARKETING_CONTENT_TONE = {
  PROFESSIONAL: 'professional',
  FRIENDLY: 'friendly',
  PERSUASIVE: 'persuasive',
  INFORMATIVE: 'informative',
  FORMAL_CORPORATE: 'formal_corporate',
  CONVERSATIONAL: 'conversational',
} as const;

export type MarketingContentTone = typeof MARKETING_CONTENT_TONE[keyof typeof MARKETING_CONTENT_TONE];

export const MARKETING_ATTRIBUTION_MODEL = {
  FIRST_TOUCH: 'first_touch',
  LAST_TOUCH: 'last_touch',
  LINEAR: 'linear',
  POSITION_BASED: 'position_based',
  TIME_DECAY: 'time_decay',
} as const;

export type MarketingAttributionModel = typeof MARKETING_ATTRIBUTION_MODEL[keyof typeof MARKETING_ATTRIBUTION_MODEL];

export const MARKETING_RECOMMENDATION_TYPE = {
  STRATEGY_CONCEPT: 'strategy_concept',
  AUDIENCE_EXPANSION: 'audience_expansion',
  BUDGET_REALLOCATION: 'budget_reallocation',
  SUBJECT_LINE_IMPROVEMENT: 'subject_line_improvement',
  SEND_TIME_OPTIMIZATION: 'send_time_optimization',
  CHANNEL_SWITCH: 'channel_switch',
  RETENTION_TRIGGER: 'retention_trigger',
} as const;

export type MarketingRecommendationType = typeof MARKETING_RECOMMENDATION_TYPE[keyof typeof MARKETING_RECOMMENDATION_TYPE];

export const MARKETING_RECOMMENDATION_STATUS = {
  PENDING: 'pending',
  APPLIED: 'applied',
  DISMISSED: 'dismissed',
} as const;

export type MarketingRecommendationStatus = typeof MARKETING_RECOMMENDATION_STATUS[keyof typeof MARKETING_RECOMMENDATION_STATUS];

export const DEFAULT_SPAM_RESTRICTED_WORDS = [
  '100% free guaranteed',
  'risk-free cash',
  'wire funds now',
  'make money fast',
  'miracle cure',
  'pure profit guaranteed',
  'click here or get deleted',
  'no catch',
] as const;

export const MARKETING_LIMITS = {
  MAX_SUBJECT_LENGTH: 120,
  MAX_SMS_LENGTH: 160,
  MAX_WHATSAPP_TEMPLATE_LENGTH: 1024,
  MAX_BATCH_SIZE: 1000,
  DEFAULT_RATE_LIMIT_PER_MINUTE: 100,
} as const;
