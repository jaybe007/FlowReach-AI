// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  EnterpriseLicenceStatus,
  EnterpriseLicenceType,
  LicenceEnvironmentType,
} from '../types/enterprise-licensing.types';

export const LICENCE_DEFAULTS = {
  GRACE_PERIOD_DAYS: 14,
  MAX_SEATS: 25,
  MAX_DEPLOYMENTS: 3,
  MAX_MONTHLY_EXECUTIONS: 100000,
  MAX_CONCURRENCY: 10,
  HEARTBEAT_STALE_HOURS: 24,
  EXPIRY_WARNING_DAYS: 30,
} as const;

export const LICENCE_TYPES: Record<EnterpriseLicenceType, string> = {
  CLOUD_DEDICATED: 'Enterprise Cloud Dedicated',
  PRIVATE_VPC: 'Private VPC Deployment',
  ON_PREMISE: 'On-Premise / Air-Gapped Cluster',
  HYBRID_CUSTOM: 'Hybrid Custom Enterprise',
};

export const LICENCE_STATUSES: readonly EnterpriseLicenceStatus[] = [
  'DRAFT',
  'ACTIVE',
  'GRACE_PERIOD',
  'SUSPENDED',
  'EXPIRED',
  'REVOKED',
] as const;

export const LICENCE_ENVIRONMENTS: readonly LicenceEnvironmentType[] = [
  'production',
  'staging',
  'dr',
  'sandbox',
] as const;

export const LICENCE_AUDIT_ACTIONS = {
  KEY_GENERATED: 'licence.signing_key_generated',
  KEY_ROTATED: 'licence.signing_key_rotated',
  KEY_REVOKED: 'licence.signing_key_revoked',
  LICENCE_ISSUED: 'licence.issued',
  LICENCE_RENEWED: 'licence.renewed',
  LICENCE_ENTITLEMENTS_UPDATED: 'licence.entitlements_updated',
  LICENCE_SUSPENDED: 'licence.suspended',
  LICENCE_REACTIVATED: 'licence.reactivated',
  LICENCE_REVOKED: 'licence.revoked',
  LICENCE_BUNDLE_EXPORTED: 'licence.bundle_exported',
  DEPLOYMENT_ACTIVATED: 'licence.deployment_activated',
  DEPLOYMENT_DEACTIVATED: 'licence.deployment_deactivated',
  HEARTBEAT_RECORDED: 'licence.heartbeat_recorded',
  VERIFICATION_CHECKED: 'licence.verification_checked',
  OFFLINE_VERIFICATION_CHECKED: 'licence.offline_verification_checked',
} as const;

export const LICENCE_TIER_PRESETS: Record<
  EnterpriseLicenceType,
  {
    maxSeats: number;
    maxDeployments: number;
    maxMonthlyExecutions: number;
    maxConcurrency: number;
    gracePeriodDays: number;
    isOfflineVerificationAllowed: boolean;
    defaultFeatures: string[];
  }
> = {
  CLOUD_DEDICATED: {
    maxSeats: 50,
    maxDeployments: 2,
    maxMonthlyExecutions: 250000,
    maxConcurrency: 20,
    gracePeriodDays: 14,
    isOfflineVerificationAllowed: false,
    defaultFeatures: [
      'enterprise_workflows',
      'dedicated_cloud_sla',
      'custom_sso',
      'tax_engine',
    ],
  },
  PRIVATE_VPC: {
    maxSeats: 100,
    maxDeployments: 4,
    maxMonthlyExecutions: 1000000,
    maxConcurrency: 50,
    gracePeriodDays: 14,
    isOfflineVerificationAllowed: true,
    defaultFeatures: [
      'enterprise_workflows',
      'private_vpc',
      'custom_sso',
      'audit_exports',
      'tax_engine',
    ],
  },
  ON_PREMISE: {
    maxSeats: 250,
    maxDeployments: 6,
    maxMonthlyExecutions: 5000000,
    maxConcurrency: 100,
    gracePeriodDays: 14,
    isOfflineVerificationAllowed: true,
    defaultFeatures: [
      'enterprise_workflows',
      'on_premise_airgap',
      'offline_licensing',
      'custom_sso',
      'audit_exports',
    ],
  },
  HYBRID_CUSTOM: {
    maxSeats: 500,
    maxDeployments: 10,
    maxMonthlyExecutions: 10000000,
    maxConcurrency: 200,
    gracePeriodDays: 30,
    isOfflineVerificationAllowed: true,
    defaultFeatures: [
      'enterprise_workflows',
      'hybrid_deployment',
      'offline_licensing',
      'custom_sso',
      'source_code_escrow',
    ],
  },
};
