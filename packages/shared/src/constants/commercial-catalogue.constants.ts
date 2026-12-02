// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE & PRICING CONSTANTS
// Owner: Cloud Current International Limited
// ==============================================================================

export const COMMERCIAL_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
  RETIRED: 'RETIRED',
} as const;

export type CommercialStatus = (typeof COMMERCIAL_STATUS)[keyof typeof COMMERCIAL_STATUS];

export const COMMERCIAL_BILLING_INTERVAL = {
  MONTHLY: 'monthly',
  ANNUAL: 'annual',
  QUARTERLY: 'quarterly',
  ONE_TIME: 'one_time',
} as const;

export type CommercialBillingInterval =
  (typeof COMMERCIAL_BILLING_INTERVAL)[keyof typeof COMMERCIAL_BILLING_INTERVAL];

export const SUPPORTED_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'NGN',
  'CAD',
  'AUD',
  'ZAR',
  'GHS',
  'KES',
  // 0-decimal currencies
  'JPY',
  'KRW',
  'VND',
  'UGX',
  'RWF',
  // 3-decimal currencies
  'KWD',
  'BHD',
  'OMR',
  'JOD',
  'TND',
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Currency metadata mapping decimal places, minor-unit multipliers and display symbols.
 * Safe integer representation: exact minor units BigInt.
 */
export const CURRENCY_METADATA: Record<
  SupportedCurrency,
  {
    code: SupportedCurrency;
    symbol: string;
    decimalPlaces: number;
    minorUnitMultiplier: number;
    name: string;
  }
> = {
  // 2-decimal currencies (standard)
  USD: { code: 'USD', symbol: '$', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'United States Dollar' },
  EUR: { code: 'EUR', symbol: '€', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'British Pound' },
  NGN: { code: 'NGN', symbol: '₦', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Nigerian Naira' },
  CAD: { code: 'CAD', symbol: 'CA$', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Canadian Dollar' },
  AUD: { code: 'AUD', symbol: 'A$', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Australian Dollar' },
  ZAR: { code: 'ZAR', symbol: 'R', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'South African Rand' },
  GHS: { code: 'GHS', symbol: 'GH₵', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Ghanaian Cedi' },
  KES: { code: 'KES', symbol: 'KSh', decimalPlaces: 2, minorUnitMultiplier: 100, name: 'Kenyan Shilling' },
  // 0-decimal currencies
  JPY: { code: 'JPY', symbol: '¥', decimalPlaces: 0, minorUnitMultiplier: 1, name: 'Japanese Yen' },
  KRW: { code: 'KRW', symbol: '₩', decimalPlaces: 0, minorUnitMultiplier: 1, name: 'South Korean Won' },
  VND: { code: 'VND', symbol: '₫', decimalPlaces: 0, minorUnitMultiplier: 1, name: 'Vietnamese Dong' },
  UGX: { code: 'UGX', symbol: 'USh', decimalPlaces: 0, minorUnitMultiplier: 1, name: 'Ugandan Shilling' },
  RWF: { code: 'RWF', symbol: 'RF', decimalPlaces: 0, minorUnitMultiplier: 1, name: 'Rwandan Franc' },
  // 3-decimal currencies
  KWD: { code: 'KWD', symbol: 'KD', decimalPlaces: 3, minorUnitMultiplier: 1000, name: 'Kuwaiti Dinar' },
  BHD: { code: 'BHD', symbol: 'BD', decimalPlaces: 3, minorUnitMultiplier: 1000, name: 'Bahraini Dinar' },
  OMR: { code: 'OMR', symbol: 'OMR', decimalPlaces: 3, minorUnitMultiplier: 1000, name: 'Omani Rial' },
  JOD: { code: 'JOD', symbol: 'JD', decimalPlaces: 3, minorUnitMultiplier: 1000, name: 'Jordanian Dinar' },
  TND: { code: 'TND', symbol: 'DT', decimalPlaces: 3, minorUnitMultiplier: 1000, name: 'Tunisian Dinar' },
};

export const ADDON_CATEGORY = {
  EXECUTION_CAPACITY: 'execution_capacity',
  SEATS: 'seats',
  CONNECTORS: 'connectors',
  AI_CAPACITY: 'ai_capacity',
  STORAGE: 'storage',
  SUPPORT: 'support',
  INFRASTRUCTURE: 'infrastructure',
} as const;

export type AddonCategory = (typeof ADDON_CATEGORY)[keyof typeof ADDON_CATEGORY];

export const ADDON_PRICING_TYPE = {
  RECURRING: 'recurring',
  ONE_TIME: 'one_time',
  USAGE_BASED: 'usage_based',
} as const;

export type AddonPricingType = (typeof ADDON_PRICING_TYPE)[keyof typeof ADDON_PRICING_TYPE];

export const FEATURE_VALUE_TYPE = {
  BOOLEAN: 'boolean',
  NUMERIC_QUOTA: 'numeric_quota',
  UNLIMITED: 'unlimited',
} as const;

export type FeatureValueType = (typeof FEATURE_VALUE_TYPE)[keyof typeof FEATURE_VALUE_TYPE];

export const FEATURE_CATEGORY = {
  WORKFLOW: 'workflow',
  AI: 'ai',
  COMMUNICATION: 'communication',
  CRM: 'crm',
  SECURITY: 'security',
  SUPPORT: 'support',
  ANALYTICS: 'analytics',
} as const;

export type FeatureCategory = (typeof FEATURE_CATEGORY)[keyof typeof FEATURE_CATEGORY];

/**
 * Canonical Phase 21 & Core FlowReach AI feature keys
 */
export const CANONICAL_FEATURE_KEYS = {
  // Enterprise Workflow Automation (Phase 21)
  WORKFLOW_BUILDER: 'workflow.builder',
  WORKFLOW_EXECUTION: 'workflow.execution',
  WORKFLOW_CONCURRENT_EXECUTIONS: 'workflow.concurrent_executions',
  WORKFLOW_AI_GENERATION: 'workflow.ai_generation',
  WORKFLOW_ADVANCED_CONDITIONS: 'workflow.advanced_conditions',
  WORKFLOW_FORK_JOIN: 'workflow.fork_join',
  WORKFLOW_SAGA: 'workflow.saga',
  WORKFLOW_MARKETPLACE: 'workflow.marketplace',
  WORKFLOW_CUSTOM_CONNECTORS: 'workflow.custom_connectors',
  WORKFLOW_API_ACCESS: 'workflow.api_access',
  WORKFLOW_AUDIT_HISTORY: 'workflow.audit_history',
  WORKFLOW_ANALYTICS: 'workflow.analytics',
  WORKFLOW_TEAM_MEMBERS: 'workflow.team_members',
  WORKFLOW_STORAGE: 'workflow.storage',
  WORKFLOW_EXECUTION_RETENTION: 'workflow.execution_retention',
  WORKFLOW_PRIORITY_SUPPORT: 'workflow.priority_support',

  // Core Platform & Lead Discovery
  BUSINESS_DISCOVERY: 'business_discovery',
  LEAD_MANAGEMENT: 'lead_management',
  CRM_FULL: 'crm_full',
  TELEGRAM_BOT: 'telegram_bot',
  MULTICHANNEL_EMAIL: 'multichannel_email',
  MULTICHANNEL_WHATSAPP: 'multichannel_whatsapp',
  AUTONOMOUS_AGENTS: 'autonomous_agents',
  SALES_PIPELINE: 'sales_pipeline',
  PROPOSALS_AND_QUOTES: 'proposals_and_quotes',
  EXECUTIVE_BI: 'executive_bi',
  CUSTOM_BRANDING: 'custom_branding',
  SSO_SAML: 'sso_saml',
} as const;

/**
 * Seed proposal plans per directive (proposals for Cloud Current review)
 */
export const PROPOSED_COMMERCIAL_PLANS = [
  {
    code: 'starter',
    name: 'Starter',
    category: 'starter',
    description: 'Essential workflow automation and lead engagement for small teams.',
    sortOrder: 1,
    prices: [
      { currency: 'USD', monthlyMinor: 2900, annualMinor: 29000, monthlyDecimal: 29.0, annualDecimal: 290.0 },
      { currency: 'EUR', monthlyMinor: 2700, annualMinor: 27000, monthlyDecimal: 27.0, annualDecimal: 270.0 },
      { currency: 'GBP', monthlyMinor: 2300, annualMinor: 23000, monthlyDecimal: 23.0, annualDecimal: 230.0 },
      { currency: 'NGN', monthlyMinor: 4500000, annualMinor: 45000000, monthlyDecimal: 45000.0, annualDecimal: 450000.0 },
    ],
    features: [
      CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
      CANONICAL_FEATURE_KEYS.WORKFLOW_EXECUTION,
      CANONICAL_FEATURE_KEYS.BUSINESS_DISCOVERY,
      CANONICAL_FEATURE_KEYS.LEAD_MANAGEMENT,
      CANONICAL_FEATURE_KEYS.CRM_FULL,
    ],
    limits: {
      maxUsers: 3,
      monthlyExecutionLimit: 5000,
      maxConcurrentRuns: 5,
      aiTokensBudgetMonthly: 500000,
      maxWorkflows: 5,
      retentionDays: 14,
    },
  },
  {
    code: 'professional',
    name: 'Professional',
    category: 'professional',
    description: 'Advanced orchestration, multi-channel agents and business workflow automation.',
    sortOrder: 2,
    prices: [
      { currency: 'USD', monthlyMinor: 9900, annualMinor: 99000, monthlyDecimal: 99.0, annualDecimal: 990.0 },
      { currency: 'EUR', monthlyMinor: 9200, annualMinor: 92000, monthlyDecimal: 92.0, annualDecimal: 920.0 },
      { currency: 'GBP', monthlyMinor: 7900, annualMinor: 79000, monthlyDecimal: 79.0, annualDecimal: 790.0 },
      { currency: 'NGN', monthlyMinor: 15500000, annualMinor: 155000000, monthlyDecimal: 155000.0, annualDecimal: 1550000.0 },
    ],
    features: [
      CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
      CANONICAL_FEATURE_KEYS.WORKFLOW_EXECUTION,
      CANONICAL_FEATURE_KEYS.WORKFLOW_CONCURRENT_EXECUTIONS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_ADVANCED_CONDITIONS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
      CANONICAL_FEATURE_KEYS.WORKFLOW_MARKETPLACE,
      CANONICAL_FEATURE_KEYS.BUSINESS_DISCOVERY,
      CANONICAL_FEATURE_KEYS.LEAD_MANAGEMENT,
      CANONICAL_FEATURE_KEYS.CRM_FULL,
      CANONICAL_FEATURE_KEYS.TELEGRAM_BOT,
      CANONICAL_FEATURE_KEYS.MULTICHANNEL_EMAIL,
    ],
    limits: {
      maxUsers: 10,
      monthlyExecutionLimit: 25000,
      maxConcurrentRuns: 15,
      aiTokensBudgetMonthly: 2500000,
      maxWorkflows: 25,
      retentionDays: 45,
    },
  },
  {
    code: 'business',
    name: 'Business',
    category: 'business',
    description: 'High-throughput enterprise pipelines, Saga orchestration and custom integrations.',
    sortOrder: 3,
    prices: [
      { currency: 'USD', monthlyMinor: 29900, annualMinor: 299000, monthlyDecimal: 299.0, annualDecimal: 2990.0 },
      { currency: 'EUR', monthlyMinor: 27900, annualMinor: 279000, monthlyDecimal: 279.0, annualDecimal: 2790.0 },
      { currency: 'GBP', monthlyMinor: 23900, annualMinor: 239000, monthlyDecimal: 239.0, annualDecimal: 2390.0 },
      { currency: 'NGN', monthlyMinor: 46500000, annualMinor: 465000000, monthlyDecimal: 465000.0, annualDecimal: 4650000.0 },
    ],
    features: [
      CANONICAL_FEATURE_KEYS.WORKFLOW_BUILDER,
      CANONICAL_FEATURE_KEYS.WORKFLOW_EXECUTION,
      CANONICAL_FEATURE_KEYS.WORKFLOW_CONCURRENT_EXECUTIONS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_ADVANCED_CONDITIONS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_FORK_JOIN,
      CANONICAL_FEATURE_KEYS.WORKFLOW_SAGA,
      CANONICAL_FEATURE_KEYS.WORKFLOW_AI_GENERATION,
      CANONICAL_FEATURE_KEYS.WORKFLOW_MARKETPLACE,
      CANONICAL_FEATURE_KEYS.WORKFLOW_CUSTOM_CONNECTORS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_API_ACCESS,
      CANONICAL_FEATURE_KEYS.WORKFLOW_AUDIT_HISTORY,
      CANONICAL_FEATURE_KEYS.BUSINESS_DISCOVERY,
      CANONICAL_FEATURE_KEYS.LEAD_MANAGEMENT,
      CANONICAL_FEATURE_KEYS.CRM_FULL,
      CANONICAL_FEATURE_KEYS.TELEGRAM_BOT,
      CANONICAL_FEATURE_KEYS.MULTICHANNEL_EMAIL,
      CANONICAL_FEATURE_KEYS.MULTICHANNEL_WHATSAPP,
      CANONICAL_FEATURE_KEYS.AUTONOMOUS_AGENTS,
      CANONICAL_FEATURE_KEYS.EXECUTIVE_BI,
    ],
    limits: {
      maxUsers: 30,
      monthlyExecutionLimit: 100000,
      maxConcurrentRuns: 50,
      aiTokensBudgetMonthly: 10000000,
      maxWorkflows: 100,
      retentionDays: 90,
    },
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    category: 'enterprise',
    description: 'Custom SLA, unlimited scale, sovereign deployment, and dedicated architectural support.',
    sortOrder: 4,
    prices: [], // Custom / Negotiated
    features: Object.values(CANONICAL_FEATURE_KEYS),
    limits: {
      maxUsers: 100,
      monthlyExecutionLimit: 1000000,
      maxConcurrentRuns: 200,
      aiTokensBudgetMonthly: 50000000,
      maxWorkflows: 500,
      retentionDays: 365,
    },
  },
];

/**
 * Commercial Domain Events
 */
export const COMMERCIAL_DOMAIN_EVENTS = {
  COMMERCIAL_PRODUCT_CREATED: 'COMMERCIAL_PRODUCT_CREATED',
  COMMERCIAL_PRODUCT_UPDATED: 'COMMERCIAL_PRODUCT_UPDATED',
  COMMERCIAL_PRODUCT_ARCHIVED: 'COMMERCIAL_PRODUCT_ARCHIVED',
  COMMERCIAL_PLAN_CREATED: 'COMMERCIAL_PLAN_CREATED',
  COMMERCIAL_PLAN_UPDATED: 'COMMERCIAL_PLAN_UPDATED',
  COMMERCIAL_PLAN_PUBLISHED: 'COMMERCIAL_PLAN_PUBLISHED',
  COMMERCIAL_PLAN_ARCHIVED: 'COMMERCIAL_PLAN_ARCHIVED',
  COMMERCIAL_PRICE_CREATED: 'COMMERCIAL_PRICE_CREATED',
  COMMERCIAL_PRICE_UPDATED: 'COMMERCIAL_PRICE_UPDATED',
  COMMERCIAL_PRICE_RETIRED: 'COMMERCIAL_PRICE_RETIRED',
  COMMERCIAL_ADDON_CREATED: 'COMMERCIAL_ADDON_CREATED',
  COMMERCIAL_ADDON_UPDATED: 'COMMERCIAL_ADDON_UPDATED',
  COMMERCIAL_ADDON_ARCHIVED: 'COMMERCIAL_ADDON_ARCHIVED',
  COMMERCIAL_FEATURE_CREATED: 'COMMERCIAL_FEATURE_CREATED',
  COMMERCIAL_FEATURE_UPDATED: 'COMMERCIAL_FEATURE_UPDATED',
  COMMERCIAL_ENTITLEMENT_CONFIGURATION_UPDATED: 'COMMERCIAL_ENTITLEMENT_CONFIGURATION_UPDATED',
  COMMERCIAL_PLAN_VERSION_CREATED: 'COMMERCIAL_PLAN_VERSION_CREATED',
} as const;

export type CommercialDomainEvent =
  (typeof COMMERCIAL_DOMAIN_EVENTS)[keyof typeof COMMERCIAL_DOMAIN_EVENTS];
