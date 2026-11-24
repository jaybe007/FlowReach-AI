/**
 * FLOWREACH AI — ENTERPRISE REVENUE INTELLIGENCE & CUSTOMER LIFECYCLE TYPES
 * Phase 16: Enterprise Revenue Intelligence, Customer Lifecycle, Sales Automation & Autonomous Growth Engine
 */

export type CustomerLifecycleStage =
  | 'anonymous_prospect'
  | 'identified_lead'
  | 'qualified_lead'
  | 'sales_opportunity'
  | 'negotiation'
  | 'converted_customer'
  | 'onboarding'
  | 'active_customer'
  | 'growing_customer'
  | 'at_risk_customer'
  | 'renewal'
  | 'churned_customer'
  | 'reactivated_customer';

export type RevenueLeakageType =
  | 'unbilled_service'
  | 'failed_payment'
  | 'expired_subscription'
  | 'unrenewed_contract'
  | 'discount_discrepancy'
  | 'unreconciled_invoice';

export type NextBestActionPriority = 'urgent' | 'high' | 'medium' | 'low';

export type NextBestActionType =
  | 'call_prospect'
  | 'schedule_demo'
  | 'send_follow_up'
  | 'present_proposal'
  | 'resolve_ticket'
  | 'offer_training'
  | 'propose_upsell'
  | 'renewal_meeting';

export type CustomerHealthClassification = 'healthy' | 'neutral' | 'at_risk' | 'critical';

export interface RevenueMetricsDto {
  mrr: number;
  arr: number;
  newCustomerRevenue: number;
  expansionRevenue: number;
  contractionRevenue: number;
  churnedRevenue: number;
  nrrPercent: number;
  grrPercent: number;
  cac: number;
  ltv: number;
  arpu: number;
  activeSubscribersCount: number;
  currency: string;
  historicalTrend: { month: string; mrr: number; arr: number }[];
}

export interface CustomerLifecycleEventDto {
  id: string;
  organisationId: string;
  customerId?: string;
  leadId?: string;
  fromStage?: CustomerLifecycleStage;
  toStage: CustomerLifecycleStage;
  triggerReason: string;
  metadata: Record<string, any>;
  actorUserId?: string;
  createdAt: string;
}

export interface SalesActivityDto {
  id: string;
  organisationId: string;
  opportunityId?: string;
  leadId?: string;
  customerId?: string;
  userId: string;
  type: 'call' | 'email' | 'meeting' | 'demo' | 'proposal_review' | 'negotiation_session';
  title: string;
  description?: string;
  outcome?: string;
  durationMinutes?: number;
  scheduledAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface SalesTerritoryDto {
  id: string;
  organisationId: string;
  name: string;
  code: string;
  description?: string;
  region: string;
  vertical?: string;
  targetArr: number;
  managerUserId?: string;
  isActive: boolean;
}

export interface SalesQuotaAllocationDto {
  id: string;
  organisationId: string;
  territoryId?: string;
  userId?: string;
  teamName?: string;
  periodType: 'monthly' | 'quarterly' | 'annual';
  startDate: string;
  endDate: string;
  targetRevenue: number;
  achievedRevenue: number;
  dealsClosedCount: number;
  attainmentPercent: number;
}

export interface CustomerHealthSnapshotDto {
  id: string;
  organisationId: string;
  customerId: string;
  customerName?: string;
  overallScore: number;
  classification: CustomerHealthClassification;
  usageScore: number;
  paymentScore: number;
  engagementScore: number;
  supportSentimentScore: number;
  keyFactors: Record<string, any>;
  trend: 'improving' | 'stable' | 'declining';
  recordedAt: string;
}

export interface AiExpansionProposalDto {
  id: string;
  organisationId: string;
  customerId: string;
  customerName?: string;
  opportunityType: 'upsell_plan' | 'cross_sell_addon' | 'seat_expansion' | 'custom_module';
  targetProduct: string;
  expectedArrUplift: number;
  confidenceScore: number;
  evidence: string[];
  suggestedPitch: string;
  status: 'detected' | 'proposed' | 'accepted' | 'declined' | 'expired';
  createdAt: string;
}

export interface SubscriptionRenewalRecordDto {
  id: string;
  organisationId: string;
  subscriptionId: string;
  customerId: string;
  customerName?: string;
  currentArr: number;
  renewalDate: string;
  daysUntilRenewal: number;
  renewalStatus: 'upcoming' | 'in_discussion' | 'quote_sent' | 'renewed' | 'lapsed' | 'churned';
  renewalProbability: number;
  proposedArr?: number;
  assignedUserId?: string;
  earlyInterventionRequired: boolean;
  interventionReason?: string;
  notes?: string;
}

export interface RevenueLeakageAlertDto {
  id: string;
  organisationId: string;
  leakageType: RevenueLeakageType;
  severity: 'info' | 'warning' | 'critical';
  estimatedAmountLost: number;
  currency: string;
  description: string;
  evidenceDetails: Record<string, any>;
  status: 'open' | 'investigating' | 'remediated' | 'dismissed';
  remediatedAt?: string;
  createdAt: string;
}

export interface SalesActionRecommendationDto {
  id: string;
  organisationId: string;
  entityType: 'lead' | 'opportunity' | 'customer';
  entityId: string;
  entityName?: string;
  actionType: NextBestActionType;
  priority: NextBestActionPriority;
  title: string;
  reason: string;
  evidence: string[];
  expectedBenefit: string;
  confidenceScore: number;
  draftContent?: string;
  status: 'active' | 'completed' | 'dismissed' | 'expired';
  expiresAt?: string;
  createdAt: string;
}

export interface AiSalesClosingAnalysisDto {
  id: string;
  organisationId: string;
  opportunityId: string;
  opportunityTitle?: string;
  buyingSignals: string[];
  detectedObjections: string[];
  recommendedNegotiationStrategy: string;
  draftFollowUpMessage: string;
  closingReadinessScore: number;
  riskOfLoss: 'low' | 'moderate' | 'high';
  keyStakeholderDynamics?: string;
  analyzedAt: string;
}

export interface CustomerOnboardingProgressDto {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  status: 'not_started' | 'in_progress' | 'blocked' | 'completed' | 'stalled';
  progressPercent: number;
  tasksTotal: number;
  tasksCompleted: number;
  isDelayed: boolean;
  targetCompletionDate?: string;
}
