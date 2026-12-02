// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ImpersonationAccessMode,
  MakerCheckerActionType,
} from '../types/saas-admin-console.types';

export const MAKER_CHECKER_ACTION_TYPES: readonly MakerCheckerActionType[] = [
  'REFUND_HIGH_VALUE',
  'LICENCE_REVOCATION',
  'DEBT_WRITE_OFF',
  'MANUAL_ENTITLEMENT_OVERRIDE',
  'TENANT_SUSPENSION',
  'CREDIT_NOTE_HIGH_VALUE',
  'SIGNING_KEY_REVOCATION',
] as const;

export const MAKER_CHECKER_DEFAULTS = {
  EXPIRY_HOURS: 72,
  HIGH_VALUE_REFUND_THRESHOLD_MINOR_UNITS: 50000, // $500.00 equivalent threshold
} as const;

export const IMPERSONATION_ACCESS_MODES: readonly ImpersonationAccessMode[] = [
  'READ_ONLY',
  'ASSISTED_SUPPORT',
] as const;

export const IMPERSONATION_DEFAULTS = {
  DEFAULT_TTL_MINUTES: 30,
  MIN_TTL_MINUTES: 5,
  MAX_TTL_MINUTES: 60,
} as const;

export const SAAS_ADMIN_AUDIT_ACTIONS = {
  APPROVAL_REQUESTED: 'admin.approval_requested',
  APPROVAL_APPROVED: 'admin.approval_approved',
  APPROVAL_REJECTED: 'admin.approval_rejected',
  APPROVAL_EXECUTED: 'admin.approval_executed',
  APPROVAL_CANCELLED: 'admin.approval_cancelled',
  IMPERSONATION_STARTED: 'admin.impersonation_started',
  IMPERSONATION_ENDED: 'admin.impersonation_ended',
  SUPPORT_TICKET_RESOLVED: 'admin.support_ticket_resolved',
  CUSTOMER_360_VIEWED: 'admin.customer_360_viewed',
} as const;
