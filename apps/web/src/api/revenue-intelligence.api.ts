// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & REPORTING API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  CohortRetentionRow,
  FinancialReportExportResult,
  FinancialReportFormat,
  FinancialReportType,
  LedgerReferenceType,
  MrrMovementSeriesPoint,
  RevenueIntelligenceOverview,
  RevenueRecognitionRow,
  TrialBalanceSummary,
} from '@flowreach/shared';
import { apiClient } from './client';

export const revenueIntelligenceApi = {
  getOverview: (currency = 'USD'): Promise<RevenueIntelligenceOverview> => {
    return apiClient.get<RevenueIntelligenceOverview>('/admin/revenue-intelligence/overview', {
      currency,
    });
  },

  listSnapshots: (currency = 'USD', days = 30): Promise<MrrMovementSeriesPoint[]> => {
    return apiClient.get<MrrMovementSeriesPoint[]>('/admin/revenue-intelligence/snapshots', {
      currency,
      days,
    });
  },

  computeSnapshot: (data: {
    currency?: string;
    snapshotDate?: string;
  }): Promise<MrrMovementSeriesPoint> => {
    return apiClient.post<MrrMovementSeriesPoint>(
      '/admin/revenue-intelligence/snapshots/compute',
      data,
    );
  },

  getCohorts: (currency = 'USD', months = 6): Promise<CohortRetentionRow[]> => {
    return apiClient.get<CohortRetentionRow[]>('/admin/revenue-intelligence/cohorts', {
      currency,
      months,
    });
  },

  getRevenueRecognition: (currency = 'USD', months = 6): Promise<RevenueRecognitionRow[]> => {
    return apiClient.get<RevenueRecognitionRow[]>(
      '/admin/revenue-intelligence/revenue-recognition',
      { currency, months },
    );
  },

  listLedgerEntries: (params?: {
    fiscalPeriod?: string;
    accountCode?: string;
    currency?: string;
    referenceType?: string;
    limit?: number;
  }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/revenue-intelligence/ledger/entries', params);
  },

  getTrialBalance: (params?: {
    fiscalPeriod?: string;
    currency?: string;
  }): Promise<TrialBalanceSummary> => {
    return apiClient.get<TrialBalanceSummary>(
      '/admin/revenue-intelligence/ledger/trial-balance',
      params,
    );
  },

  postBalancedJournal: (data: {
    organisationId?: string;
    invoiceId?: string;
    currency?: string;
    referenceType: LedgerReferenceType;
    referenceId: string;
    description: string;
    fiscalPeriod?: string;
    lines: Array<{
      entryType: 'DEBIT' | 'CREDIT';
      accountCode: string;
      amountMinorUnits: number;
      description?: string;
    }>;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/revenue-intelligence/ledger/journals', data);
  },

  postInvoiceToLedger: (invoiceId: string): Promise<any> => {
    return apiClient.post<any>(`/admin/revenue-intelligence/ledger/post-invoice/${invoiceId}`, {});
  },

  reconcileBatch: (journalBatchId: string): Promise<any> => {
    return apiClient.post<any>(
      `/admin/revenue-intelligence/ledger/batches/${journalBatchId}/reconcile`,
      {},
    );
  },

  listExports: (limit = 50): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/revenue-intelligence/exports', { limit });
  },

  generateExport: (data: {
    reportType: FinancialReportType;
    format: FinancialReportFormat;
    currency?: string;
    periodStart?: string;
    periodEnd?: string;
  }): Promise<FinancialReportExportResult> => {
    return apiClient.post<FinancialReportExportResult>(
      '/admin/revenue-intelligence/exports',
      data,
    );
  },
};
