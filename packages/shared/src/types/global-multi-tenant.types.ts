/**
 * FlowReach AI - Phase 18: Global Multi-Tenant, White-Label & Reseller Types
 * Product Owner: Cloud Current International Limited
 */

export interface IEnterpriseGroup {
  id: string;
  name: string;
  slug: string;
  parentOrgId?: string | null;
  ownerUserId: string;
  planTier: string;
  status: 'active' | 'suspended' | 'archived';
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrganisationHierarchy {
  id: string;
  enterpriseGroupId: string;
  parentOrgId: string;
  childOrgId: string;
  relationshipType: 'parent' | 'subsidiary' | 'affiliate' | 'branch_office' | 'franchise';
  ownershipPercentage: number;
  dataSharingLevel: 'isolated' | 'restricted' | 'consolidated_reporting';
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrganisationUnit {
  id: string;
  organisationId: string;
  parentUnitId?: string | null;
  unitType: 'department' | 'branch' | 'division' | 'business_unit' | 'franchise';
  name: string;
  code: string;
  countryCode: string;
  city?: string | null;
  address?: string | null;
  managerUserId?: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWhiteLabelAccount {
  id: string;
  organisationId: string;
  status: 'active' | 'suspended' | 'pending_approval';
  primaryDomain?: string | null;
  isCustomDomainEnabled: boolean;
  isEmailBrandingEnabled: boolean;
  maxSubTenants: number;
  contractAgreementRef?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWhiteLabelBranding {
  id: string;
  whiteLabelAccountId: string;
  brandName: string;
  tagline?: string | null;
  logoUrl?: string | null;
  logoDarkUrl?: string | null;
  faviconUrl?: string | null;
  primaryColor: string;
  accentColor: string;
  emailSenderName?: string | null;
  emailSenderAddress?: string | null;
  supportEmail?: string | null;
  helpCentreUrl?: string | null;
  customCss?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICustomDomain {
  id: string;
  organisationId: string;
  domainName: string;
  cnameTarget: string;
  status: 'pending_verification' | 'verified' | 'ssl_provisioning' | 'active' | 'suspended' | 'failed';
  sslStatus: 'pending' | 'issued' | 'renewal_needed' | 'expired';
  sslExpiresAt?: Date | null;
  isApex: boolean;
  isPrimary: boolean;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IResellerAccount {
  id: string;
  organisationId: string;
  partnerCategory: 'referral' | 'affiliate' | 'sales_reseller' | 'white_label_reseller' | 'implementation_partner' | 'technology_partner';
  partnerTier: 'bronze' | 'silver' | 'gold' | 'platinum';
  commissionModel: 'percentage' | 'fixed' | 'hybrid';
  defaultCommissionRate: number;
  commissionDurationMonths: number;
  minimumPayoutThreshold: number;
  status: 'active' | 'suspended' | 'under_review';
  totalEarned: number;
  totalPaid: number;
  referralCode: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IResellerCommission {
  id: string;
  resellerAccountId: string;
  customerOrgId: string;
  invoiceId?: string | null;
  paymentId?: string | null;
  sourceAmount: number;
  sourceCurrency: string;
  commissionRate: number;
  commissionAmount: number;
  status: 'pending' | 'approved' | 'paid' | 'reversed';
  reversalReason?: string | null;
  earnedAt: Date;
  payoutId?: string | null;
}

export interface IExchangeRateRecord {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  exchangeRate: number;
  rateSource: string;
  effectiveTimestamp: Date;
  createdAt: Date;
}

export interface ITenantProvisioningJob {
  id: string;
  jobKey: string;
  organisationName: string;
  adminEmail: string;
  countryCode: string;
  selectedPlan: string;
  enterpriseGroupId?: string | null;
  resellerAccountId?: string | null;
  whiteLabelAccountId?: string | null;
  currentStep: number;
  totalSteps: number;
  status: 'queued' | 'in_progress' | 'completed' | 'failed' | 'rolled_back';
  provisionedOrgId?: string | null;
  stepLogs: Array<{ step: number; name: string; timestamp: string; status: string; detail?: string }>;
  errorMessage?: string | null;
  createdAt: Date;
  completedAt?: Date | null;
}

export interface IGlobalAuditRecord {
  id: string;
  tenantId?: string | null;
  enterpriseGroupId?: string | null;
  userId?: string | null;
  actionCategory: 'ORGANISATION' | 'WHITE_LABEL' | 'RESELLER' | 'BILLING' | 'SECURITY' | 'PROVISIONING';
  actionType: string;
  resourceId?: string | null;
  payloadBefore?: any;
  payloadAfter?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
  signatureHash: string;
  timestamp: Date;
}
