// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COLLECTIONS, RENEWALS & DUNNING API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ArAgingReportResponse,
  CollectionsOverviewMetrics,
} from '@flowreach/shared';
import { apiClient } from './client';

export const collectionsDunningApi = {
  getOverview: (): Promise<CollectionsOverviewMetrics> => {
    return apiClient.get<CollectionsOverviewMetrics>('/admin/collections/overview');
  },

  getAging: (currency = 'USD'): Promise<ArAgingReportResponse> => {
    return apiClient.get<ArAgingReportResponse>('/admin/collections/aging', { currency });
  },

  listUpcomingRenewals: (days = 14): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/collections/renewals/upcoming', { days });
  },

  dispatchRenewalReminders: (windowDays = 7, dryRun = false): Promise<any> => {
    return apiClient.post<any>('/admin/collections/renewals/dispatch-reminders', {
      windowDays,
      dryRun,
    });
  },

  processRenewal: (scheduleId: string): Promise<any> => {
    return apiClient.post<any>(`/admin/collections/renewals/${scheduleId}/process`, {});
  },

  listPolicies: (): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/collections/policies');
  },

  upsertPolicy: (data: {
    code: string;
    name: string;
    description?: string;
    isDefault?: boolean;
    gracePeriodDays: number;
    maxRetryAttempts: number;
    retryScheduleDays: number[];
    autoSuspendOnExhaustion?: boolean;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/collections/policies', data);
  },

  listDunning: (params?: { status?: string; limit?: number }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/collections/dunning', params);
  },

  initiateDunning: (data: {
    subscriptionId: string;
    invoiceId?: string;
    currency?: string;
    amountDueMinorUnits?: number;
    failureMessage?: string;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/collections/dunning/initiate', data);
  },

  executeRetry: (
    id: string,
    data: {
      paymentSucceeded: boolean;
      failureMessage?: string;
      paymentReference?: string;
    },
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/collections/dunning/${id}/retry`, data);
  },

  pauseDunning: (id: string, pauseReason: string): Promise<any> => {
    return apiClient.post<any>(`/admin/collections/dunning/${id}/pause`, { pauseReason });
  },

  resumeDunning: (id: string): Promise<any> => {
    return apiClient.post<any>(`/admin/collections/dunning/${id}/resume`, {});
  },

  listNotifications: (params?: { eventType?: string; status?: string; limit?: number }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/collections/notifications', params);
  },
};
