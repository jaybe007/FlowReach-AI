/**
 * FlowReach AI - Phase 8 Customer Success Constants
 * Product of Cloud Current International Limited
 */

export const CUSTOMER_SUCCESS_QUEUES = {
  HEALTH_SCORING: 'customer-health-queue',
  RENEWAL_ALERTS: 'customer-renewal-queue',
  SUPPORT_SLA: 'customer-support-queue',
  FEEDBACK_SURVEYS: 'customer-feedback-queue',
} as const;

export const ONBOARDING_DEFAULT_STAGES = [
  { order: 1, name: 'Kickoff & Executive Alignment', milestone: true },
  { order: 2, name: 'Architecture & Workspace Provisioning', milestone: false },
  { order: 3, name: 'Security & SSO Configuration', milestone: false },
  { order: 4, name: 'Data Migration & CRM Import', milestone: true },
  { order: 5, name: 'Integration & Channel Setup', milestone: false },
  { order: 6, name: 'Core Team Admin Training', milestone: false },
  { order: 7, name: 'Sales & Marketing User Enablement', milestone: true },
  { order: 8, name: 'Pilot Testing & Validation', milestone: false },
  { order: 9, name: 'Full Operational Go-Live', milestone: true },
  { order: 10, name: '30-Day Value Review & Handover to CSM', milestone: true },
] as const;

export const HEALTH_SCORE_WEIGHTS = {
  USAGE_ACTIVITY: 0.25,        // 25% weight on logins, pipeline updates, feature adoption
  COMMUNICATION_CADENCE: 0.20, // 20% weight on meeting cadence, email responsiveness
  SUPPORT_HEALTH: 0.20,        // 20% weight on ticket frequency, open criticals, SLA
  SENTIMENT_FEEDBACK: 0.15,    // 15% weight on CSAT, NPS, survey remarks
  ONBOARDING_PROGRESS: 0.10,   // 10% weight on milestone completion / blocker avoidance
  CONTRACT_STABILITY: 0.10,    // 10% weight on billing punctuality, renewal proximity
} as const;

export const HEALTH_THRESHOLDS = {
  EXCELLENT: { min: 85, max: 100, label: 'excellent', color: '#10B981' },
  HEALTHY: { min: 70, max: 84, label: 'healthy', color: '#3B82F6' },
  NEEDS_ATTENTION: { min: 50, max: 69, label: 'needs_attention', color: '#F59E0B' },
  AT_RISK: { min: 30, max: 49, label: 'at_risk', color: '#EF4444' },
  CRITICAL: { min: 0, max: 29, label: 'critical', color: '#7F1D1D' },
} as const;

export const SLA_TARGETS_MINUTES = {
  critical: { response: 30, resolution: 240 },   // 30 min response, 4h resolution
  high: { response: 120, resolution: 720 },       // 2h response, 12h resolution
  medium: { response: 480, resolution: 1440 },    // 8h response, 24h resolution
  low: { response: 1440, resolution: 4320 },     // 24h response, 72h resolution
} as const;

export const RENEWAL_REMINDER_DAYS = [90, 60, 30, 14, 7] as const;

export const CHURN_RISK_THRESHOLDS = {
  LOW: { max: 25, label: 'low' },
  MODERATE: { min: 26, max: 50, label: 'moderate' },
  HIGH: { min: 51, max: 75, label: 'high' },
  CRITICAL: { min: 76, max: 100, label: 'critical' },
} as const;
