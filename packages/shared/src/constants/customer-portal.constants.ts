// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER SELF-SERVICE PORTAL CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  CommercialTicketCategory,
  CommercialTicketPriority,
  PaymentMethodProvider,
  PaymentMethodType,
  SlaTierCode,
  TenantSlaPolicy,
} from '../types/customer-portal.types';

export const USAGE_WARNING_THRESHOLD_PCT = 80;
export const USAGE_CRITICAL_THRESHOLD_PCT = 95;

export const PAYMENT_METHOD_PROVIDERS: readonly PaymentMethodProvider[] = [
  'STRIPE',
  'PAYSTACK',
  'FLUTTERWAVE',
  'BANK_TRANSFER',
] as const;

export const PAYMENT_METHOD_TYPES: readonly PaymentMethodType[] = [
  'CARD',
  'BANK_ACCOUNT',
  'DIRECT_DEBIT',
  'MOBILE_MONEY',
] as const;

export const COMMERCIAL_TICKET_CATEGORIES: readonly CommercialTicketCategory[] = [
  'BILLING_ENQUIRY',
  'SUBSCRIPTION_CHANGE',
  'LICENSING_ACTIVATION',
  'TAX_COMPLIANCE',
  'QUOTA_UPGRADE',
  'TECHNICAL_SLA',
] as const;

export const COMMERCIAL_TICKET_PRIORITIES: readonly CommercialTicketPriority[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'URGENT',
] as const;

export const PORTAL_SLA_POLICIES: Record<SlaTierCode, TenantSlaPolicy> = {
  ENTERPRISE: {
    tier: 'ENTERPRISE',
    label: 'Enterprise 24/7 Priority SLA',
    firstResponseHours: 1,
    resolutionTargetHours: 4,
    channels: ['portal', 'dedicated_slack', 'phone', 'email'],
    dedicatedAccountManager: true,
  },
  BUSINESS: {
    tier: 'BUSINESS',
    label: 'Business Priority SLA',
    firstResponseHours: 4,
    resolutionTargetHours: 12,
    channels: ['portal', 'email', 'slack'],
    dedicatedAccountManager: true,
  },
  PROFESSIONAL: {
    tier: 'PROFESSIONAL',
    label: 'Professional Standard Plus SLA',
    firstResponseHours: 12,
    resolutionTargetHours: 24,
    channels: ['portal', 'email'],
    dedicatedAccountManager: false,
  },
  STANDARD: {
    tier: 'STANDARD',
    label: 'Standard Community & Starter SLA',
    firstResponseHours: 24,
    resolutionTargetHours: 72,
    channels: ['portal', 'email'],
    dedicatedAccountManager: false,
  },
};
