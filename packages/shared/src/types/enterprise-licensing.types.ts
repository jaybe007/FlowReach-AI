// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type EnterpriseLicenceType =
  | 'CLOUD_DEDICATED'
  | 'PRIVATE_VPC'
  | 'ON_PREMISE'
  | 'HYBRID_CUSTOM';

export type EnterpriseLicenceStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'GRACE_PERIOD'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'REVOKED';

export type LicenceEnvironmentType = 'production' | 'staging' | 'dr' | 'sandbox';

export type LicenceDeploymentStatus =
  | 'ACTIVE'
  | 'STALE'
  | 'DEACTIVATED'
  | 'BLOCKED';

export type LicenceSigningKeyStatus = 'ACTIVE' | 'ROTATED' | 'REVOKED';

export type LicenceComplianceStatus =
  | 'COMPLIANT'
  | 'GRACE_PERIOD'
  | 'OVER_QUOTA'
  | 'NON_COMPLIANT';

export interface LicenceEntitlementEntry {
  featureKey: string;
  isEnabled: boolean;
  quotaLimit: string | null;
}

export interface CanonicalLicencePayload {
  version: '1.0';
  licenceKey: string;
  organisationId: string;
  customerLegalName: string;
  licenceType: EnterpriseLicenceType;
  contractReference: string | null;
  startDate: string;
  expiryDate: string;
  gracePeriodDays: number;
  maxSeats: number;
  maxDeployments: number;
  maxMonthlyExecutions: string;
  maxConcurrency: number;
  authorizedEnvironments: string[];
  isOfflineVerificationAllowed: boolean;
  entitlements: LicenceEntitlementEntry[];
}

export interface SignedLicenceBundle {
  formatVersion: '1.0';
  exportedAt: string;
  licenceKey: string;
  signingKeyId: string;
  algorithm: 'ED25519';
  publicKeyPem: string;
  payload: CanonicalLicencePayload;
  payloadHash: string;
  digitalSignature: string;
}

export interface LicenceVerificationResult {
  valid: boolean;
  effectiveStatus: EnterpriseLicenceStatus;
  complianceStatus: LicenceComplianceStatus;
  signatureValid: boolean;
  payloadHashValid: boolean;
  signingKeyStatus: LicenceSigningKeyStatus | 'UNKNOWN';
  inGracePeriod: boolean;
  daysUntilExpiry: number;
  graceDaysRemaining: number;
  reasons: string[];
  licenceKey: string;
  organisationId?: string;
}

export interface LicenceHeartbeatResult {
  accepted: boolean;
  complianceStatus: LicenceComplianceStatus;
  effectiveLicenceStatus: EnterpriseLicenceStatus;
  seatUsage: {
    reported: number;
    max: number;
    exceeded: boolean;
  };
  executionUsage: {
    reported: string;
    max: string;
    exceeded: boolean;
  };
  warnings: string[];
  serverTime: string;
}
