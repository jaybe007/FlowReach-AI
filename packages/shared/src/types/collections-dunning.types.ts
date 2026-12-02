// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: NOTIFICATIONS, RENEWALS, COLLECTIONS & DUNNING TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type DunningStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'RECOVERED'
  | 'EXHAUSTED'
  | 'CANCELLED';

export type CommercialNotificationChannel = 'EMAIL' | 'IN_APP' | 'WEBHOOK';

export type CommercialNotificationStatus = 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED';

export type CommercialNotificationEventType =
  | 'RENEWAL_UPCOMING_14D'
  | 'RENEWAL_UPCOMING_7D'
  | 'RENEWAL_UPCOMING_3D'
  | 'RENEWAL_SUCCEEDED'
  | 'PAYMENT_FAILED_RETRY'
  | 'PAYMENT_FAILED_FINAL_WARNING'
  | 'SUBSCRIPTION_SUSPENDED_NONPAYMENT'
  | 'DUNNING_RECOVERED'
  | 'INVOICE_OVERDUE_REMINDER'
  | 'TRIAL_ENDING_SOON'
  | 'LICENCE_EXPIRING_SOON';

export type AgingBucketKey =
  | 'CURRENT'
  | 'DAYS_1_15'
  | 'DAYS_16_30'
  | 'DAYS_31_60'
  | 'DAYS_60_PLUS';

export interface CollectionsOverviewMetrics {
  activeDunningCount: number;
  pausedDunningCount: number;
  recoveredDunningCount: number;
  exhaustedDunningCount: number;
  amountInDunningMinorUnits: string;
  recoveredAmountMinorUnits: string;
  overdueInvoicesCount: number;
  overdueBalanceMinorUnits: string;
  upcomingRenewals7dCount: number;
  upcomingRenewals14dCount: number;
  notificationsSent30dCount: number;
  calculatedAt: string;
}

export interface AgingBucketSummary {
  bucket: AgingBucketKey;
  label: string;
  invoiceCount: number;
  balanceDueMinorUnits: string;
}

export interface OverdueInvoiceCollectionItem {
  invoiceId: string;
  invoiceNumber: string;
  organisationId: string;
  organisationName: string;
  currency: string;
  balanceDueMinorUnits: string;
  dueDate: string;
  daysOverdue: number;
  agingBucket: AgingBucketKey;
  subscriptionId: string | null;
  hasActiveDunning: boolean;
}

export interface ArAgingReportResponse {
  currency: string;
  totalOverdueCount: number;
  totalOverdueMinorUnits: string;
  buckets: AgingBucketSummary[];
  items: OverdueInvoiceCollectionItem[];
}
