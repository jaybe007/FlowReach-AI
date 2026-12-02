// ============================================================================
// FLOWREACH AI — PHASE 22: COMMERCIAL CUSTOMER CONSTANTS
// ============================================================================

export const COMMERCIAL_LIFECYCLE_STATUS = {
  PENDING_REGISTRATION: 'PENDING_REGISTRATION',
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  ONBOARDING: 'ONBOARDING',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATION_PENDING: 'DEACTIVATION_PENDING',
  DECOMMISSIONED: 'DECOMMISSIONED',
} as const;

export type CommercialLifecycleStatusType =
  (typeof COMMERCIAL_LIFECYCLE_STATUS)[keyof typeof COMMERCIAL_LIFECYCLE_STATUS];

/**
 * Valid state transition graph for Commercial Customer Lifecycle.
 * Any transition not in this map MUST be rejected.
 */
export const VALID_LIFECYCLE_TRANSITIONS: Record<string, string[]> = {
  PENDING_REGISTRATION: ['PENDING_VERIFICATION', 'ONBOARDING', 'DECOMMISSIONED'],
  PENDING_VERIFICATION: ['ONBOARDING', 'ACTIVE', 'DECOMMISSIONED'],
  ONBOARDING: ['ACTIVE', 'SUSPENDED', 'DEACTIVATION_PENDING', 'DECOMMISSIONED'],
  ACTIVE: ['SUSPENDED', 'DEACTIVATION_PENDING'],
  SUSPENDED: ['ACTIVE', 'DEACTIVATION_PENDING', 'DECOMMISSIONED'],
  DEACTIVATION_PENDING: ['DECOMMISSIONED', 'ACTIVE', 'SUSPENDED'],
  DECOMMISSIONED: [], // Terminal state
};

export const CUSTOMER_ONBOARDING_STAGES = {
  STAGE_1_REGISTRATION: 1,
  STAGE_2_EMAIL_VERIFICATION: 2,
  STAGE_3_ORG_CREATION: 3,
  STAGE_4_ORG_PROFILE: 4,
  STAGE_5_COMMERCIAL_PROFILE: 5,
  STAGE_6_BILLING_CONTACT: 6,
  STAGE_7_COUNTRY_CURRENCY: 7,
  STAGE_8_PLAN_SELECTION: 8,
  STAGE_9_COMPLETED: 9,
} as const;

export const CUSTOMER_VERIFICATION_STATUS = {
  PENDING: 'PENDING',
  IN_REVIEW: 'IN_REVIEW',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;

export const PRIVACY_REQUEST_TYPE = {
  DATA_EXPORT: 'DATA_EXPORT',
  DATA_ERASURE: 'DATA_ERASURE',
  RECTIFICATION: 'RECTIFICATION',
} as const;

export const PRIVACY_REQUEST_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
} as const;

export const COMMERCIAL_EVENT_NAMES = {
  CUSTOMER_REGISTERED: 'commercial.customer.registered',
  CUSTOMER_VERIFICATION_REQUESTED: 'commercial.customer.verification_requested',
  CUSTOMER_VERIFIED: 'commercial.customer.verified',
  CUSTOMER_ONBOARDING_STARTED: 'commercial.customer.onboarding_started',
  CUSTOMER_ONBOARDING_COMPLETED: 'commercial.customer.onboarding_completed',
  ORGANIZATION_CREATED: 'commercial.organization.created',
  ORGANIZATION_VERIFIED: 'commercial.organization.verified',
  ORGANIZATION_ACTIVATED: 'commercial.organization.activated',
  ORGANIZATION_SUSPENDED: 'commercial.organization.suspended',
  ORGANIZATION_REACTIVATED: 'commercial.organization.reactivated',
  ORGANIZATION_OWNERSHIP_TRANSFERRED: 'commercial.organization.ownership_transferred',
  CUSTOMER_DECOMMISSIONING_REQUESTED: 'commercial.customer.decommissioning_requested',
  CUSTOMER_DECOMMISSIONED: 'commercial.customer.decommissioned',
  CUSTOMER_DATA_EXPORT_REQUESTED: 'commercial.customer.data_export_requested',
  CUSTOMER_DATA_EXPORT_COMPLETED: 'commercial.customer.data_export_completed',
  CUSTOMER_ERASURE_REQUESTED: 'commercial.customer.erasure_requested',
} as const;
