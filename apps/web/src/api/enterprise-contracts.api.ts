// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE CONTRACTS & PROVISIONING API
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  CommercialContractType,
  DeploymentTopology,
  EnterpriseContractsOverview,
  MilestoneBillingStatus,
} from '@flowreach/shared';
import { apiClient } from './client';

export const enterpriseContractsApi = {
  getOverview: (currency = 'USD'): Promise<EnterpriseContractsOverview> => {
    return apiClient.get<EnterpriseContractsOverview>('/admin/contracts/overview', { currency });
  },

  listContracts: (params?: { status?: string; limit?: number }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/contracts', params);
  },

  listExpiring: (days = 60): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/contracts/expiring', { days });
  },

  listProvisioningOrders: (params?: { status?: string; limit?: number }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/contracts/provisioning-orders', params);
  },

  createContract: (data: {
    organisationId: string;
    contractType: CommercialContractType;
    title: string;
    purchaseOrderNumber?: string;
    effectiveDate: string;
    terminationDate: string;
    totalContractValueMinorUnits: number;
    currency?: string;
    deploymentTopology?: DeploymentTopology;
    slaUptimeTarget?: string;
    seatQuota?: number;
    monthlyExecutionQuota?: number;
    maxConcurrency?: number;
    autoRenew?: boolean;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/contracts', data);
  },

  countersignContract: (
    id: string,
    data: { signedByCustomerName: string; signedByCustomerEmail?: string },
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/contracts/${id}/countersign`, data);
  },

  provisionContract: (
    id: string,
    data?: { targetRegion?: string; issueEnterpriseLicence?: boolean },
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/contracts/${id}/provision`, data || {});
  },

  terminateContract: (id: string, terminationReason: string): Promise<any> => {
    return apiClient.post<any>(`/admin/contracts/${id}/terminate`, { terminationReason });
  },

  updateMilestoneStatus: (
    milestoneId: string,
    status: MilestoneBillingStatus,
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/contracts/milestones/${milestoneId}/status`, { status });
  },
};
