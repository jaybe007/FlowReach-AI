// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION LIFECYCLE TYPES & DTOS
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  SubscriptionStatusType,
  SubscriptionChangeType,
  SubscriptionChangeStatusType,
  ProvisioningStatusType,
  RenewalScheduleStatusType,
  CancellationType,
  ChurnCategory,
} from '../constants/subscription-lifecycle.constants';
import { SupportedCurrency, CommercialBillingInterval } from '../constants/commercial-catalogue.constants';

export interface ISubscriptionDetails {
  id: string;
  organisationId: string;
  planId: string;
  planCode: string;
  planName: string;
  planVersionNumber: number;
  status: SubscriptionStatusType;
  billingCycle: CommercialBillingInterval | string;
  currentPrice: number;
  currency: SupportedCurrency | string;
  startDate: Date;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  trialStartDate?: Date | null;
  trialEndDate?: Date | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: Date | null;
  cancellationReason?: string | null;
  autoRenew: boolean;
  renewedAt?: Date | null;
  renewalCount: number;
  suspensionReason?: string | null;
  suspendedAt?: Date | null;
  isGrandfathered: boolean;
  provisioningStatus: ProvisioningStatusType;
  provisionedAt?: Date | null;
  activeAddons: ISubscriptionAddonAssignmentDetails[];
  contractSnapshot?: ISubscriptionContractSnapshotDetails | null;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubscriptionChangeRequestDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  requestType: SubscriptionChangeType;
  currentPlanId: string;
  targetPlanId: string;
  targetPlanVersion: number;
  targetBillingInterval?: string | null;
  status: SubscriptionChangeStatusType;
  effectiveDate: Date;
  isImmediate: boolean;
  proratedAmount: number;
  unusedCredit: number;
  impactAssessment: {
    canDowngrade?: boolean;
    excessSeats?: number;
    excessWorkflows?: number;
    excludedFeatures?: string[];
    warnings?: string[];
    [key: string]: any;
  };
  requestedByUserId?: string | null;
  appliedAt?: Date | null;
  rejectionReason?: string | null;
  metadata: Record<string, any>;
  createdAt: Date;
}

export interface ISubscriptionProvisioningRecordDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  idempotencyKey: string;
  status: ProvisioningStatusType;
  retryCount: number;
  lastAttemptAt: Date;
  appliedPlanId: string;
  appliedVersion: number;
  appliedQuotas: Record<string, number>;
  appliedFeatures: string[];
  appliedAddonEffects: Record<string, any>;
  errorMessage?: string | null;
  createdAt: Date;
}

export interface ISubscriptionAddonAssignmentDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  addonId: string;
  addonCode: string;
  addonName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  billingInterval: string;
  status: string;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
}

export interface ISubscriptionRenewalScheduleDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  scheduledRenewalDate: Date;
  billingInterval: string;
  lockedPriceAmount: number;
  lockedPriceCurrency: string;
  lockedPlanVersion: number;
  autoRenew: boolean;
  status: RenewalScheduleStatusType;
  reminderSentAt?: Date | null;
  processedAt?: Date | null;
  failureReason?: string | null;
}

export interface ISubscriptionContractSnapshotDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  snapshotType: string;
  planId: string;
  planCode: string;
  planName: string;
  planVersion: number;
  currency: string;
  billingInterval: string;
  agreedAmount: number;
  agreedAmountMinorUnits: string;
  includedFeatures: string[];
  includedQuotas: Record<string, any>;
  activeAddonsSnapshot: any[];
  contractTermsHash: string;
  effectiveFrom: Date;
  effectiveTo?: Date | null;
  signedByUserId?: string | null;
  createdAt: Date;
}

export interface ISubscriptionCancellationRequestDetails {
  id: string;
  subscriptionId: string;
  organisationId: string;
  requestedByUserId: string;
  cancellationType: CancellationType;
  reason: string;
  customerFeedback?: string | null;
  churnCategory?: ChurnCategory | null;
  status: string;
  effectiveDate: Date;
  reversedAt?: Date | null;
  reversedByUserId?: string | null;
  createdAt: Date;
}

// ============================================================================
// DTOs
// ============================================================================

export interface CreateSubscriptionDto {
  planId: string;
  billingCycle?: CommercialBillingInterval | 'monthly' | 'annual' | 'quarterly';
  currency?: SupportedCurrency | string;
  withTrial?: boolean;
  selectedAddons?: Array<{
    addonId: string;
    quantity: number;
  }>;
  preferredGateway?: string;
  metadata?: Record<string, any>;
}

export interface PlanUpgradeRequestDto {
  targetPlanId: string;
  targetBillingInterval?: CommercialBillingInterval | 'monthly' | 'annual' | 'quarterly';
  isImmediate?: boolean;
}

export interface PlanDowngradeRequestDto {
  targetPlanId: string;
  targetBillingInterval?: CommercialBillingInterval | 'monthly' | 'annual' | 'quarterly';
  confirmUsageLossAcknowledgement?: boolean;
}

export interface CancelSubscriptionRequestDto {
  reason: string;
  immediate?: boolean;
  customerFeedback?: string;
  churnCategory?: ChurnCategory;
}

export interface SuspendSubscriptionDto {
  reason: string;
  suspensionRestrictions?: string[];
  expectedReviewDate?: string | Date;
}

export interface ReactivateSubscriptionDto {
  reason: string;
}

export interface AddonPurchaseDto {
  addonId: string;
  quantity?: number;
}
