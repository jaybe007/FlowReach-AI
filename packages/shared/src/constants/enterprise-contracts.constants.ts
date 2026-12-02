// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  CommercialContractStatus,
  CommercialContractType,
  DeploymentTopology,
} from '../types/enterprise-contracts.types';

export const COMMERCIAL_CONTRACT_TYPES: readonly CommercialContractType[] = [
  'MSA',
  'SOW',
  'ORDER_FORM',
  'PO',
  'DPA',
  'ENTERPRISE_BUNDLE',
] as const;

export const COMMERCIAL_CONTRACT_STATUSES: readonly CommercialContractStatus[] = [
  'DRAFT',
  'PENDING_SIGNATURE',
  'ACTIVE',
  'RENEWAL_DUE',
  'EXPIRED',
  'TERMINATED',
] as const;

export const DEPLOYMENT_TOPOLOGIES: readonly DeploymentTopology[] = [
  'CLOUD_SHARED',
  'CLOUD_DEDICATED',
  'PRIVATE_VPC',
  'ON_PREMISE',
  'HYBRID',
] as const;

export const CONTRACT_PAYMENT_TERMS_DAYS: readonly number[] = [15, 30, 45, 60, 90] as const;

export const CONTRACT_SLA_TIERS: readonly string[] = ['99.9%', '99.95%', '99.99%'] as const;
