// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY & COMPLIANCE AUDIT API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  ComplianceAuditOverview,
  ComplianceAuditScope,
  ComplianceFindingStatus,
  CryptoKeyPostureItem,
} from '@flowreach/shared';
import { apiClient } from './client';

export const complianceAuditApi = {
  getOverview: (): Promise<ComplianceAuditOverview> => {
    return apiClient.get<ComplianceAuditOverview>('/admin/compliance-audit/overview');
  },

  getCryptoPosture: (): Promise<CryptoKeyPostureItem[]> => {
    return apiClient.get<CryptoKeyPostureItem[]>('/admin/compliance-audit/crypto-posture');
  },

  listRuns: (limit = 30): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/compliance-audit/runs', { limit });
  },

  executeRun: (scope: ComplianceAuditScope = 'FULL_COMMERCIAL'): Promise<any> => {
    return apiClient.post<any>('/admin/compliance-audit/runs', { scope });
  },

  listFindings: (params?: {
    status?: string;
    severity?: string;
    domain?: string;
    limit?: number;
  }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/compliance-audit/findings', params);
  },

  updateFindingStatus: (id: string, status: ComplianceFindingStatus): Promise<any> => {
    return apiClient.post<any>(`/admin/compliance-audit/findings/${id}/status`, { status });
  },
};
