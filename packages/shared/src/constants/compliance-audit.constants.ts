// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY & COMPLIANCE AUDIT CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ComplianceAuditScope,
  ComplianceFindingDomain,
  ComplianceFindingSeverity,
} from '../types/compliance-audit.types';

export const COMPLIANCE_AUDIT_SCOPES: readonly ComplianceAuditScope[] = [
  'FULL_COMMERCIAL',
  'LEDGER',
  'CRYPTO_SECURITY',
  'RBAC_GOVERNANCE',
] as const;

export const COMPLIANCE_FINDING_DOMAINS: readonly ComplianceFindingDomain[] = [
  'LEDGER',
  'INVOICING',
  'CRYPTO',
  'MAKER_CHECKER',
  'RBAC',
  'LICENSING',
] as const;

export const COMPLIANCE_FINDING_SEVERITIES: readonly ComplianceFindingSeverity[] = [
  'CRITICAL',
  'HIGH',
  'MEDIUM',
  'LOW',
  'INFO',
] as const;

export const PLATFORM_ONLY_PERMISSION_PREFIXES: readonly string[] = [
  'saas_admin:',
  'revenue_intel:',
  'collections:',
  'dunning:',
  'contracts:',
  'provisioning:',
  'compliance_audit:',
] as const;

export const MANDATORY_ENCRYPTION_KEY_SPECS = [
  { serviceName: 'TaxProviderService', envVarName: 'TAX_PROVIDER_ENCRYPTION_KEY' },
  { serviceName: 'LicenceCryptoService', envVarName: 'LICENCE_SIGNING_MASTER_KEY' },
  { serviceName: 'PaymentSecurityService', envVarName: 'PAYMENT_ENCRYPTION_KEY' },
  { serviceName: 'EnterpriseWorkflowCredentialService', envVarName: 'WORKFLOW_CREDENTIAL_KEY' },
  { serviceName: 'ConnectorRegistryService', envVarName: 'CONNECTOR_ENCRYPTION_KEY' },
  { serviceName: 'TelegramCryptoService', envVarName: 'TELEGRAM_CRYPTO_KEY' },
] as const;
