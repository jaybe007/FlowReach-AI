/**
 * FlowReach AI - Phase 18: Global Multi-Tenant, White-Label & Reseller Constants
 * Product Owner: Cloud Current International Limited
 */

export const ENTERPRISE_GROUP_TIERS = {
  ENTERPRISE_GROUP: 'ENTERPRISE_GROUP',
  CONGLOMERATE: 'CONGLOMERATE',
  HOLDING_CO: 'HOLDING_CO',
  GLOBAL_NETWORK: 'GLOBAL_NETWORK',
} as const;

export const HIERARCHY_RELATIONSHIP_TYPES = {
  PARENT: 'parent',
  SUBSIDIARY: 'subsidiary',
  AFFILIATE: 'affiliate',
  BRANCH_OFFICE: 'branch_office',
  FRANCHISE: 'franchise',
} as const;

export const ORGANISATION_UNIT_TYPES = {
  DEPARTMENT: 'department',
  BRANCH: 'branch',
  DIVISION: 'division',
  BUSINESS_UNIT: 'business_unit',
  FRANCHISE: 'franchise',
} as const;

export const RESELLER_PARTNER_CATEGORIES = {
  REFERRAL: 'referral',
  AFFILIATE: 'affiliate',
  SALES_RESELLER: 'sales_reseller',
  WHITE_LABEL_RESELLER: 'white_label_reseller',
  IMPLEMENTATION_PARTNER: 'implementation_partner',
  TECHNOLOGY_PARTNER: 'technology_partner',
} as const;

export const RESELLER_TIERS = {
  BRONZE: 'bronze',
  SILVER: 'silver',
  GOLD: 'gold',
  PLATINUM: 'platinum',
} as const;

export const SUPPORTED_GLOBAL_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: 2 },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', decimalPlaces: 2 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', decimalPlaces: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', decimalPlaces: 2 },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵', decimalPlaces: 2 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', decimalPlaces: 2 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimalPlaces: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', decimalPlaces: 2 },
] as const;

export const REGIONAL_PAYMENT_PROVIDERS = {
  STRIPE: 'stripe',
  PAYSTACK: 'paystack',
  PAYPAL: 'paypal',
  FLUTTERWAVE: 'flutterwave',
  ADYEN: 'adyen',
} as const;

export const TENANT_PROVISIONING_STEPS = [
  { step: 1, name: 'VERIFY_REGISTRATION', description: 'Validate business identity, domain and country code' },
  { step: 2, name: 'CREATE_TENANT_RECORD', description: 'Initialize Organisation record and database tenancy' },
  { step: 3, name: 'CONFIGURE_ORG_SETTINGS', description: 'Set currency, timezone, locale and business parameters' },
  { step: 4, name: 'CREATE_INITIAL_ADMIN', description: 'Provision enterprise administrator user and RBAC roles' },
  { step: 5, name: 'ATTACH_SUBSCRIPTION', description: 'Bind SaasPlan, billing cycle and trial status' },
  { step: 6, name: 'CONFIGURE_ENTITLEMENTS', description: 'Apply feature flags, user seats and AI quota limits' },
  { step: 7, name: 'INITIALIZE_USAGE_METERING', description: 'Set up zero-baseline usage ledgers and cost quotas' },
  { step: 8, name: 'APPLY_SECURITY_POLICIES', description: 'Enforce MFA rules, session timeouts and data residency' },
  { step: 9, name: 'PREPARE_WORKSPACE_DASHBOARD', description: 'Seed default sales pipelines and CRM workspaces' },
  { step: 10, name: 'DISPATCH_WELCOME_NOTIFICATIONS', description: 'Send onboarding email and setup credentials' },
] as const;
