// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type MakerCheckerActionType =
  | 'REFUND_HIGH_VALUE'
  | 'LICENCE_REVOCATION'
  | 'DEBT_WRITE_OFF'
  | 'MANUAL_ENTITLEMENT_OVERRIDE'
  | 'TENANT_SUSPENSION'
  | 'CREDIT_NOTE_HIGH_VALUE'
  | 'SIGNING_KEY_REVOCATION';

export type MakerCheckerStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXECUTED'
  | 'EXPIRED'
  | 'CANCELLED';

export type ImpersonationAccessMode = 'READ_ONLY' | 'ASSISTED_SUPPORT';

export type ImpersonationSessionStatus = 'ACTIVE' | 'ENDED' | 'EXPIRED' | 'REVOKED';

export type AdminAuditCategory =
  | 'GOVERNANCE'
  | 'APPROVAL'
  | 'IMPERSONATION'
  | 'SUPPORT_OPS'
  | 'ENTITLEMENT'
  | 'COUPON'
  | 'BILLING';

export interface SaasAdminExecutiveOverview {
  totalOrganisations: number;
  activeSubscriptions: number;
  trialingSubscriptions: number;
  pastDueSubscriptions: number;
  suspendedSubscriptions: number;
  estimatedMrrMinorUnits: string;
  estimatedArrMinorUnits: string;
  totalCollectedMinorUnits: string;
  openReceivablesMinorUnits: string;
  activeEnterpriseLicences: number;
  activeLicenceDeployments: number;
  pendingApprovalsCount: number;
  openSupportTicketsCount: number;
  slaBreachedTicketsCount: number;
  activeImpersonationSessionsCount: number;
}

export interface TenantQuotaAlertItem {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  executionsUsed: number;
  executionsLimit: number;
  executionPct: number;
  aiTokensUsed: number;
  aiTokensLimit: number;
  aiTokensPct: number;
  severity: 'HEALTHY' | 'WARNING' | 'CRITICAL';
}
