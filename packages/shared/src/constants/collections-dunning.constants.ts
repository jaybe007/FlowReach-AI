// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: NOTIFICATIONS, RENEWALS, COLLECTIONS & DUNNING CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  AgingBucketKey,
  CommercialNotificationChannel,
  CommercialNotificationEventType,
  DunningStatus,
} from '../types/collections-dunning.types';

export const DEFAULT_DUNNING_POLICY = {
  code: 'DEFAULT_SAAS_14D',
  name: 'Standard 14-Day SaaS Dunning Policy',
  description: 'Automated 4-step payment retry sequence over a 14-day grace window before suspension.',
  gracePeriodDays: 14,
  maxRetryAttempts: 4,
  retryScheduleDays: [1, 3, 7, 14] as number[],
  autoSuspendOnExhaustion: true,
  notifyChannels: ['EMAIL', 'IN_APP'] as CommercialNotificationChannel[],
} as const;

export const RENEWAL_REMINDER_WINDOWS_DAYS: readonly number[] = [14, 7, 3, 1] as const;

export const DUNNING_STATUSES: readonly DunningStatus[] = [
  'ACTIVE',
  'PAUSED',
  'RECOVERED',
  'EXHAUSTED',
  'CANCELLED',
] as const;

export const COMMERCIAL_NOTIFICATION_CHANNELS: readonly CommercialNotificationChannel[] = [
  'EMAIL',
  'IN_APP',
  'WEBHOOK',
] as const;

export const COMMERCIAL_NOTIFICATION_EVENT_TYPES: readonly CommercialNotificationEventType[] = [
  'RENEWAL_UPCOMING_14D',
  'RENEWAL_UPCOMING_7D',
  'RENEWAL_UPCOMING_3D',
  'RENEWAL_SUCCEEDED',
  'PAYMENT_FAILED_RETRY',
  'PAYMENT_FAILED_FINAL_WARNING',
  'SUBSCRIPTION_SUSPENDED_NONPAYMENT',
  'DUNNING_RECOVERED',
  'INVOICE_OVERDUE_REMINDER',
  'TRIAL_ENDING_SOON',
  'LICENCE_EXPIRING_SOON',
] as const;

export const AGING_BUCKET_LABELS: Record<AgingBucketKey, string> = {
  CURRENT: 'Current (Not Yet Due)',
  DAYS_1_15: '1–15 Days Past Due',
  DAYS_16_30: '16–30 Days Past Due',
  DAYS_31_60: '31–60 Days Past Due',
  DAYS_60_PLUS: '60+ Days Past Due',
};
