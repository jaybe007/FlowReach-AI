// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type CommercialContractType =
  | 'MSA'
  | 'SOW'
  | 'ORDER_FORM'
  | 'PO'
  | 'DPA'
  | 'ENTERPRISE_BUNDLE';

export type CommercialContractStatus =
  | 'DRAFT'
  | 'PENDING_SIGNATURE'
  | 'ACTIVE'
  | 'RENEWAL_DUE'
  | 'EXPIRED'
  | 'TERMINATED';

export type ProvisioningOrderStatus =
  | 'PENDING'
  | 'PROVISIONING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type DeploymentTopology =
  | 'CLOUD_SHARED'
  | 'CLOUD_DEDICATED'
  | 'PRIVATE_VPC'
  | 'ON_PREMISE'
  | 'HYBRID';

export type MilestoneBillingStatus = 'SCHEDULED' | 'INVOICED' | 'PAID' | 'WAIVED';

export interface EnterpriseContractsOverview {
  currency: string;
  calculatedAt: string;
  activeContractsCount: number;
  draftContractsCount: number;
  expiringWithin60DaysCount: number;
  pendingProvisioningOrdersCount: number;
  completedProvisioningOrdersCount: number;
  totalActiveTcvMinorUnits: string;
  expiring60dTcvMinorUnits: string;
  scheduledMilestonesMinorUnits: string;
}
