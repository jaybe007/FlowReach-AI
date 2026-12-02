// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY, COMPLIANCE & FINANCIAL AUDIT TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type ComplianceAuditScope =
  | 'FULL_COMMERCIAL'
  | 'LEDGER'
  | 'CRYPTO_SECURITY'
  | 'RBAC_GOVERNANCE';

export type ComplianceRunStatus = 'PASSED' | 'WARNING' | 'FAILED';

export type ComplianceFindingDomain =
  | 'LEDGER'
  | 'INVOICING'
  | 'CRYPTO'
  | 'MAKER_CHECKER'
  | 'RBAC'
  | 'LICENSING';

export type ComplianceFindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export type ComplianceFindingStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface CryptoKeyPostureItem {
  serviceName: string;
  envVarName: string;
  isConfigured: boolean;
  isValid: boolean;
  failClosedEnforced: boolean;
  status: 'READY' | 'MISSING_KEY' | 'INVALID_KEY';
  reason?: string;
}

export interface ComplianceAuditOverview {
  latestRunCode: string | null;
  latestRunStatus: ComplianceRunStatus | null;
  openCriticalCount: number;
  openHighCount: number;
  openTotalCount: number;
  resolvedCount: number;
  failClosedCryptoServicesCount: number;
  totalCryptoServicesCount: number;
  rbacLeastPrivilegeVerified: boolean;
  calculatedAt: string;
}
