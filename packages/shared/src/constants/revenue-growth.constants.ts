/**
 * FLOWREACH AI — ENTERPRISE REVENUE INTELLIGENCE CONSTANTS
 * Phase 16: Enterprise Revenue Intelligence, Customer Lifecycle, Sales Automation & Autonomous Growth Engine
 */

export const CUSTOMER_LIFECYCLE_STAGES = [
  { id: 'anonymous_prospect', label: 'Anonymous Prospect', order: 1 },
  { id: 'identified_lead', label: 'Identified Lead', order: 2 },
  { id: 'qualified_lead', label: 'Qualified Lead', order: 3 },
  { id: 'sales_opportunity', label: 'Sales Opportunity', order: 4 },
  { id: 'negotiation', label: 'In Negotiation', order: 5 },
  { id: 'converted_customer', label: 'Converted Customer', order: 6 },
  { id: 'onboarding', label: 'Onboarding Project', order: 7 },
  { id: 'active_customer', label: 'Active Customer', order: 8 },
  { id: 'growing_customer', label: 'Growing (Expansion)', order: 9 },
  { id: 'at_risk_customer', label: 'At-Risk (Churn Hazard)', order: 10 },
  { id: 'renewal', label: 'Renewal Discussion', order: 11 },
  { id: 'churned_customer', label: 'Churned Customer', order: 12 },
  { id: 'reactivated_customer', label: 'Reactivated Customer', order: 13 },
] as const;

export const REVENUE_LEAKAGE_SEVERITY_LEVELS = {
  UNBILLED_SERVICE: 'critical',
  FAILED_PAYMENT: 'warning',
  EXPIRED_SUBSCRIPTION: 'critical',
  UNRENEWED_CONTRACT: 'critical',
  DISCOUNT_DISCREPANCY: 'warning',
  UNRECONCILED_INVOICE: 'info',
} as const;

export const DEFAULT_SALES_TERRITORIES = [
  { code: 'EMEA_NORTH', name: 'EMEA Northern Enterprise', region: 'EMEA', vertical: 'technology' },
  { code: 'AMER_EAST', name: 'Americas East Coast', region: 'AMER', vertical: 'finance' },
  { code: 'APAC_AUST', name: 'APAC & Australasia', region: 'APAC', vertical: 'logistics' },
  { code: 'NGA_WEST', name: 'Nigeria & West Africa Commercial', region: 'NIGERIA', vertical: 'commercial' },
  { code: 'GLOBAL_ENT', name: 'Global Enterprise Strategic Accounts', region: 'GLOBAL', vertical: 'all' },
] as const;

export const HEALTH_CLASSIFICATION_THRESHOLDS = {
  HEALTHY_MIN_SCORE: 75,
  NEUTRAL_MIN_SCORE: 50,
  AT_RISK_MIN_SCORE: 30,
  // Below 30 is CRITICAL
};

export const REVENUE_CALCULATION_RULES = {
  EXCLUDE_PIPELINE_FROM_RECOGNIZED: true,
  STRICT_INVOICE_PAID_STATUS_ONLY: true,
  ANNUALIZATION_MULTIPLIER_MONTHLY: 12,
  DAYS_BEFORE_RENEWAL_INTERVENTION: 60,
};
