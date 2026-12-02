// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER SELF-SERVICE PORTAL TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type PaymentMethodProvider =
  | 'STRIPE'
  | 'PAYSTACK'
  | 'FLUTTERWAVE'
  | 'BANK_TRANSFER';

export type PaymentMethodType =
  | 'CARD'
  | 'BANK_ACCOUNT'
  | 'DIRECT_DEBIT'
  | 'MOBILE_MONEY';

export type PaymentMethodStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export type CommercialTicketCategory =
  | 'BILLING_ENQUIRY'
  | 'SUBSCRIPTION_CHANGE'
  | 'LICENSING_ACTIVATION'
  | 'TAX_COMPLIANCE'
  | 'QUOTA_UPGRADE'
  | 'TECHNICAL_SLA';

export type CommercialTicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type CommercialTicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_CUSTOMER'
  | 'RESOLVED'
  | 'CLOSED';

export type SlaTierCode = 'ENTERPRISE' | 'BUSINESS' | 'PROFESSIONAL' | 'STANDARD';

export interface UsageQuotaBarItem {
  metric: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
  percentage: number;
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'UNLIMITED';
  source: 'ENTERPRISE_LICENCE' | 'SUBSCRIPTION_PLAN' | 'FREE_TIER';
}

export interface TenantSlaPolicy {
  tier: SlaTierCode;
  label: string;
  firstResponseHours: number;
  resolutionTargetHours: number;
  channels: string[];
  dedicatedAccountManager: boolean;
}

export interface CustomerPortalOverviewResponse {
  organisationId: string;
  subscription: {
    id: string;
    status: string;
    billingInterval: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    plan: {
      id: string;
      code: string;
      name: string;
      category?: string | null;
      currency: string;
      monthlyPrice: number;
      annualPrice: number;
    } | null;
    activeAddonsCount: number;
  } | null;
  enterpriseLicence: {
    id: string;
    licenceKey: string;
    licenceType: string;
    status: string;
    expiryDate: string;
    maxSeats: number;
    maxDeployments: number;
    activeDeploymentsCount: number;
    isOfflineVerificationAllowed: boolean;
  } | null;
  billingSummary: {
    currency: string;
    openInvoicesCount: number;
    overdueInvoicesCount: number;
    openBalanceMinorUnits: string;
    totalPaidMinorUnits: string;
    hasBillingProfile: boolean;
    verifiedTaxRegistrationsCount: number;
  };
  paymentMethodSummary: {
    activeCount: number;
    defaultMethod: {
      id: string;
      provider: string;
      methodType: string;
      label: string | null;
      brand: string | null;
      last4: string | null;
      expiryMonth: number | null;
      expiryYear: number | null;
    } | null;
  };
  usageSummary: UsageQuotaBarItem[];
  supportSlaSummary: {
    policy: TenantSlaPolicy;
    openTicketsCount: number;
  };
}
