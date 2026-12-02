// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING CONSTANTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ChartOfAccountCode,
  ChartOfAccountDefinition,
  FinancialReportFormat,
  FinancialReportType,
  LedgerReferenceType,
} from '../types/revenue-intelligence.types';

export const CHART_OF_ACCOUNTS: Record<ChartOfAccountCode, ChartOfAccountDefinition> = {
  '1000': {
    code: '1000',
    name: 'Cash & Payment Gateway Clearing',
    category: 'ASSET',
    normalBalance: 'DEBIT',
  },
  '1100': {
    code: '1100',
    name: 'Accounts Receivable',
    category: 'ASSET',
    normalBalance: 'DEBIT',
  },
  '2100': {
    code: '2100',
    name: 'Sales Tax & VAT Payable',
    category: 'LIABILITY',
    normalBalance: 'CREDIT',
  },
  '2200': {
    code: '2200',
    name: 'Deferred Subscription Revenue',
    category: 'LIABILITY',
    normalBalance: 'CREDIT',
  },
  '4000': {
    code: '4000',
    name: 'Subscription Revenue',
    category: 'REVENUE',
    normalBalance: 'CREDIT',
  },
  '4100': {
    code: '4100',
    name: 'Enterprise Licensing Revenue',
    category: 'REVENUE',
    normalBalance: 'CREDIT',
  },
  '4200': {
    code: '4200',
    name: 'Usage Overage Revenue',
    category: 'REVENUE',
    normalBalance: 'CREDIT',
  },
  '4900': {
    code: '4900',
    name: 'Refunds & Credit Adjustments',
    category: 'CONTRA_REVENUE',
    normalBalance: 'DEBIT',
  },
  '5100': {
    code: '5100',
    name: 'Payment Gateway & Processing Fees',
    category: 'EXPENSE',
    normalBalance: 'DEBIT',
  },
};

export const FINANCIAL_REPORT_TYPES: readonly FinancialReportType[] = [
  'MRR_MOVEMENT',
  'TRIAL_BALANCE',
  'REVENUE_RECOGNITION',
  'COHORT_RETENTION',
  'EXECUTIVE_BOARD_PACK',
] as const;

export const FINANCIAL_REPORT_FORMATS: readonly FinancialReportFormat[] = [
  'JSON',
  'CSV',
] as const;

export const LEDGER_REFERENCE_TYPES: readonly LedgerReferenceType[] = [
  'INVOICE',
  'PAYMENT',
  'REFUND',
  'CREDIT_NOTE',
  'TAX_REMITTANCE',
  'ADJUSTMENT',
] as const;

export const REVENUE_INTELLIGENCE_DEFAULTS = {
  DEFAULT_CURRENCY: 'USD',
  DEFAULT_WINDOW_DAYS: 30,
  DEFAULT_COHORT_MONTHS: 6,
  LTV_MIN_CHURN_FLOOR_PCT: 1.0,
  MAX_EXPORT_ROWS: 5000,
} as const;
