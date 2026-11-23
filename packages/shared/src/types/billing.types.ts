export type BillingCycle = 'monthly' | 'quarterly' | 'annual' | 'custom';
export type PricingModel = 'fixed' | 'tiered' | 'usage_based' | 'hybrid' | 'custom';
export type PlanTier = 'free' | 'starter' | 'professional' | 'business' | 'enterprise' | 'custom';

export type SubscriptionStatus =
  | 'draft'
  | 'trial'
  | 'active'
  | 'past_due'
  | 'grace_period'
  | 'suspended'
  | 'cancelled'
  | 'expired'
  | 'pending_payment';

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'paid'
  | 'unpaid'
  | 'overdue'
  | 'voided'
  | 'refunded'
  | 'partially_paid';

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'refunded'
  | 'cancelled';

export type PaymentGateway = 'paystack' | 'stripe' | 'manual_bank_transfer';

export type UsageMetricType =
  | 'discovery_searches'
  | 'leads_generated'
  | 'ai_tokens'
  | 'ai_agent_executions'
  | 'emails_sent'
  | 'whatsapp_sent'
  | 'telegram_messages'
  | 'workflow_runs'
  | 'storage_mb'
  | 'api_calls';

export type FeatureKey =
  | 'business_discovery'
  | 'lead_management'
  | 'crm_full'
  | 'telegram_bot'
  | 'autonomous_agents'
  | 'workflow_engine'
  | 'multichannel_email'
  | 'multichannel_whatsapp'
  | 'sales_pipeline'
  | 'proposals_and_quotes'
  | 'customer_success'
  | 'executive_bi'
  | 'api_access'
  | 'webhooks'
  | 'custom_branding'
  | 'sso_saml'
  | 'audit_logs'
  | 'dedicated_support'
  | 'sla_guarantee';

export interface ISaasPlanLimits {
  maxUsers: number;
  maxDiscoverySearchesMonth: number;
  maxLeadsMonth: number;
  maxAiTokensMonth: number;
  maxAgentExecutionsMonth: number;
  maxEmailsMonth: number;
  maxWhatsappMonth: number;
  maxTelegramMessagesMonth: number;
  maxWorkflows: number;
  maxStorageMb: number;
  maxApiCallsMonth: number;
}

export interface ISaasPlanOverageRates {
  discoverySearchUnitCost?: number;
  leadUnitCost?: number;
  aiTokenUnitCost1k?: number;
  agentExecutionUnitCost?: number;
  emailUnitCost?: number;
  whatsappUnitCost?: number;
  apiCallUnitCost1k?: number;
}

export interface ISaasPlan {
  id: string;
  name: string;
  code: string;
  tier: PlanTier;
  description?: string;
  pricingModel: PricingModel;
  currency: string;
  monthlyPrice: number;
  annualPrice: number;
  quarterlyPrice?: number;
  trialDays: number;
  isPublic: boolean;
  isActive: boolean;
  sortOrder: number;
  features: FeatureKey[];
  limits: ISaasPlanLimits;
  overageRates?: ISaasPlanOverageRates;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ISaasSubscription {
  id: string;
  organisationId: string;
  planId: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currency: string;
  pricePerCycle: number;
  seatCount: number;
  trialStartDate?: string;
  trialEndDate?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  gracePeriodEnd?: string;
  cancelledAt?: string;
  cancellationEffectiveDate?: string;
  cancellationReason?: string;
  preferredGateway: PaymentGateway;
  gatewaySubscriptionId?: string;
  gatewayCustomerId?: string;
  autoRenew: boolean;
  plan?: ISaasPlan;
  createdAt: string;
  updatedAt: string;
}

export interface ISaasEntitlement {
  id: string;
  organisationId: string;
  featureKey: string;
  isEnabled: boolean;
  limitValue?: number;
  currentUsage: number;
  resetCycle: BillingCycle;
  lastResetAt: string;
  overrideReason?: string;
  overrideExpiresAt?: string;
  updatedAt: string;
}

export interface ISaasUsageRecord {
  id: string;
  organisationId: string;
  metric: UsageMetricType;
  quantity: number;
  unitCostUsd?: number;
  totalCostUsd?: number;
  periodYear: number;
  periodMonth: number;
  idempotencyKey?: string;
  sourceModule: string;
  recordedByUserId?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface ISaasUsageSummary {
  metric: UsageMetricType;
  allowedLimit: number;
  consumed: number;
  remaining: number;
  percentageUsed: number;
  overageQuantity: number;
  overageUnitCost: number;
  overageTotalCost: number;
  isExceeded: boolean;
}

export interface ISaasInvoiceItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  metricType?: string;
  isOverage: boolean;
}

export interface ISaasInvoice {
  id: string;
  invoiceNumber: string;
  organisationId: string;
  subscriptionId?: string;
  status: InvoiceStatus;
  currency: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  billingReason: string;
  periodStart?: string;
  periodEnd?: string;
  dueDate: string;
  paidAt?: string;
  items: ISaasInvoiceItem[];
  pdfUrl?: string;
  createdAt: string;
}

export interface ISaasPayment {
  id: string;
  paymentReference: string;
  organisationId: string;
  invoiceId?: string;
  gateway: PaymentGateway;
  gatewayReference?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethodType?: string;
  paidAt?: string;
  receiptUrl?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface ISaasCoupon {
  id: string;
  code: string;
  name: string;
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  currency?: string;
  maxRedemptions?: number;
  redemptionCount: number;
  validFrom: string;
  validUntil?: string;
  isActive: boolean;
  minInvoiceAmount?: number;
  applicablePlanCodes?: string[];
}

export interface ISaasTaxConfiguration {
  id: string;
  countryCode: string;
  stateCode?: string;
  taxName: string;
  ratePercentage: number;
  isInclusive: boolean;
  isActive: boolean;
}

export interface ISaasRevenueMetrics {
  mrr: number;
  arr: number;
  arpu: number;
  activeSubscriptionsCount: number;
  trialingSubscriptionsCount: number;
  churnRatePercentage: number;
  grossRevenueCurrentMonth: number;
  netRevenueCurrentMonth: number;
  totalOperatingCostsUsd: number;
  grossMarginPercentage: number;
  planDistribution: Array<{
    planName: string;
    count: number;
    revenue: number;
  }>;
  gatewayDistribution: Array<{
    gateway: PaymentGateway;
    transactionCount: number;
    volume: number;
  }>;
  recentTransactions: ISaasPayment[];
}
