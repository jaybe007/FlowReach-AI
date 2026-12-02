// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMIN CONSOLE API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ImpersonationAccessMode,
  MakerCheckerActionType,
  SaasAdminExecutiveOverview,
  TenantQuotaAlertItem,
} from '@flowreach/shared';
import { apiClient } from './client';

export const saasAdminConsoleApi = {
  getOverview: (): Promise<SaasAdminExecutiveOverview> => {
    return apiClient.get<SaasAdminExecutiveOverview>('/admin/console/overview');
  },

  listCustomers: (params?: { search?: string; status?: string; limit?: number }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/console/customers', params);
  },

  getCustomer360: (organisationId: string): Promise<any> => {
    return apiClient.get<any>(`/admin/console/customers/${organisationId}/360`);
  },

  getUsageObservability: (minUsagePct = 0): Promise<TenantQuotaAlertItem[]> => {
    return apiClient.get<TenantQuotaAlertItem[]>('/admin/console/usage-observability', {
      minUsagePct,
    });
  },

  listSupportQueue: (params?: { status?: string; slaTier?: string }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/console/support-queue', params);
  },

  resolveSupportTicket: (
    ticketId: string,
    data: { status?: 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED'; resolutionNotes: string },
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/console/support-queue/${ticketId}/resolve`, data);
  },

  listApprovals: (params?: {
    status?: string;
    actionType?: string;
    organisationId?: string;
  }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/console/approvals', params);
  },

  requestApproval: (data: {
    actionType: MakerCheckerActionType;
    organisationId?: string;
    targetEntityType: string;
    targetEntityId: string;
    amountMinorUnits?: number;
    currency?: string;
    justification: string;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/console/approvals', data);
  },

  reviewApproval: (
    id: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNotes?: string,
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/console/approvals/${id}/review`, {
      decision,
      reviewNotes,
    });
  },

  executeApproval: (id: string): Promise<any> => {
    return apiClient.post<any>(`/admin/console/approvals/${id}/execute`, {});
  },

  listImpersonations: (params?: { status?: string; targetOrganisationId?: string }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/console/impersonations', params);
  },

  startImpersonation: (data: {
    targetOrganisationId: string;
    accessMode?: ImpersonationAccessMode;
    reason: string;
    ticketReference?: string;
    ttlMinutes?: number;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/console/impersonations', data);
  },

  endImpersonation: (id: string): Promise<any> => {
    return apiClient.post<any>(`/admin/console/impersonations/${id}/end`, {});
  },

  listAuditEvents: (limit = 100): Promise<{ items: any[]; total: number }> => {
    return apiClient.get<{ items: any[]; total: number }>('/admin/console/audit', { limit });
  },
};
