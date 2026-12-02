// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING TYPES
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

export type LedgerEntryType = 'DEBIT' | 'CREDIT';

export type LedgerReferenceType =
  | 'INVOICE'
  | 'PAYMENT'
  | 'REFUND'
  | 'CREDIT_NOTE'
  | 'TAX_REMITTANCE'
  | 'ADJUSTMENT';

export type ChartOfAccountCategory =
  | 'ASSET'
  | 'LIABILITY'
  | 'REVENUE'
  | 'CONTRA_REVENUE'
  | 'EXPENSE';

export type ChartOfAccountCode =
  | '1000'
  | '1100'
  | '2100'
  | '2200'
  | '4000'
  | '4100'
  | '4200'
  | '4900'
  | '5100';

export type FinancialReportType =
  | 'MRR_MOVEMENT'
  | 'TRIAL_BALANCE'
  | 'REVENUE_RECOGNITION'
  | 'COHORT_RETENTION'
  | 'EXECUTIVE_BOARD_PACK';

export type FinancialReportFormat = 'JSON' | 'CSV';

export interface ChartOfAccountDefinition {
  code: ChartOfAccountCode;
  name: string;
  category: ChartOfAccountCategory;
  normalBalance: LedgerEntryType;
}

export interface RevenueIntelligenceOverview {
  currency: string;
  calculatedAt: string;
  totalMrrMinorUnits: string;
  totalArrMinorUnits: string;
  newMrrMinorUnits: string;
  expansionMrrMinorUnits: string;
  contractionMrrMinorUnits: string;
  churnedMrrMinorUnits: string;
  reactivationMrrMinorUnits: string;
  netNewMrrMinorUnits: string;
  collectedRevenueMinorUnits: string;
  refundedMinorUnits: string;
  taxCollectedMinorUnits: string;
  operatingCostMinorUnits: string;
  grossProfitMinorUnits: string;
  arpaMinorUnits: string;
  estimatedLtvMinorUnits: string;
  nrrPercent: number;
  grrPercent: number;
  monthlyLogoChurnPercent: number;
  grossMarginPercent: number;
  activeSubscriptionsCount: number;
  trialingSubscriptionsCount: number;
  activeEnterpriseLicencesCount: number;
}

export interface MrrMovementSeriesPoint {
  snapshotDate: string;
  currency: string;
  totalMrrMinorUnits: string;
  totalArrMinorUnits: string;
  newMrrMinorUnits: string;
  expansionMrrMinorUnits: string;
  contractionMrrMinorUnits: string;
  churnedMrrMinorUnits: string;
  netNewMrrMinorUnits: string;
  collectedRevenueMinorUnits: string;
  activeSubscriptionsCount: number;
  nrrPercent: number;
  grrPercent: number;
}

export interface CohortRetentionRow {
  cohortMonth: string;
  startingOrganisations: number;
  startingMrrMinorUnits: string;
  retainedOrganisations: number;
  currentMrrMinorUnits: string;
  logoRetentionPercent: number;
  netDollarRetentionPercent: number;
  grossDollarRetentionPercent: number;
}

export interface TrialBalanceAccountRow {
  accountCode: string;
  accountName: string;
  accountCategory: ChartOfAccountCategory;
  debitTotalMinorUnits: string;
  creditTotalMinorUnits: string;
  netBalanceMinorUnits: string;
  entryCount: number;
}

export interface TrialBalanceSummary {
  fiscalPeriod: string;
  currency: string;
  totalDebitsMinorUnits: string;
  totalCreditsMinorUnits: string;
  isBalanced: boolean;
  accounts: TrialBalanceAccountRow[];
}

export interface RevenueRecognitionRow {
  fiscalPeriod: string;
  currency: string;
  invoicedSubtotalMinorUnits: string;
  taxLiabilityMinorUnits: string;
  recognizedRevenueMinorUnits: string;
  deferredRevenueMinorUnits: string;
  refundsAndCreditsMinorUnits: string;
  netRecognizedRevenueMinorUnits: string;
  invoiceCount: number;
}

export interface FinancialReportExportResult {
  id: string;
  reportCode: string;
  reportType: FinancialReportType;
  format: FinancialReportFormat;
  currency: string;
  periodStart: string;
  periodEnd: string;
  rowCount: number;
  checksumSha256: string;
  content: string;
  createdAt: string;
}
