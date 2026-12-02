// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  EnterpriseLicenceType,
  LicenceEnvironmentType,
  LicenceHeartbeatResult,
  LicenceVerificationResult,
  SignedLicenceBundle,
} from '@flowreach/shared';
import { apiClient } from './client';

export const licensingApi = {
  // --- Customer Tenant Endpoints ---
  listMyLicences: (): Promise<any[]> => {
    return apiClient.get<any[]>('/licensing/licences');
  },

  getMyLicence: (id: string): Promise<any> => {
    return apiClient.get<any>(`/licensing/licences/${id}`);
  },

  exportMyOfflineBundle: (id: string): Promise<SignedLicenceBundle> => {
    return apiClient.get<SignedLicenceBundle>(`/licensing/licences/${id}/bundle`);
  },

  verifyLicenceKey: (licenceKey: string): Promise<LicenceVerificationResult> => {
    return apiClient.post<LicenceVerificationResult>('/licensing/verify', { licenceKey });
  },

  verifyOfflineBundle: (
    bundle: SignedLicenceBundle,
    trustedPublicKeyPem?: string,
  ): Promise<LicenceVerificationResult> => {
    return apiClient.post<LicenceVerificationResult>('/licensing/verify-offline-bundle', {
      bundle,
      trustedPublicKeyPem,
    });
  },

  listMyDeployments: (): Promise<any[]> => {
    return apiClient.get<any[]>('/licensing/deployments');
  },

  activateDeployment: (data: {
    licenceKey: string;
    deploymentName: string;
    environmentType: LicenceEnvironmentType;
    nodeFingerprint?: string;
    hostname?: string;
    cpuCores?: number;
    macHash?: string;
    appVersion?: string;
  }): Promise<any> => {
    return apiClient.post<any>('/licensing/deployments/activate', data);
  },

  submitHeartbeat: (data: {
    licenceKey: string;
    nodeFingerprint: string;
    activeSeatsReported?: number;
    monthlyExecutionsReported?: number;
    appVersion?: string;
  }): Promise<LicenceHeartbeatResult> => {
    return apiClient.post<LicenceHeartbeatResult>('/licensing/deployments/heartbeat', data);
  },

  deactivateMyDeployment: (id: string): Promise<any> => {
    return apiClient.delete<any>(`/licensing/deployments/${id}`);
  },

  listMyAuditLogs: (): Promise<{ items: any[]; total: number }> => {
    return apiClient.get<{ items: any[]; total: number }>('/licensing/audit');
  },

  // --- Platform Super-Admin Governance Endpoints ---
  getAdminOverview: (): Promise<any> => {
    return apiClient.get<any>('/admin/licensing/overview');
  },

  listSigningKeys: (): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/licensing/signing-keys');
  },

  createSigningKey: (data: { keyId?: string; setAsPrimary?: boolean }): Promise<any> => {
    return apiClient.post<any>('/admin/licensing/signing-keys', data);
  },

  rotateSigningKey: (data: { newKeyId?: string }): Promise<any> => {
    return apiClient.post<any>('/admin/licensing/signing-keys/rotate', data);
  },

  revokeSigningKey: (keyId: string, reason: string): Promise<any> => {
    return apiClient.post<any>(`/admin/licensing/signing-keys/${keyId}/revoke`, { reason });
  },

  listAllLicences: (params?: {
    organisationId?: string;
    status?: string;
    licenceType?: string;
  }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/licensing/licences', params);
  },

  issueLicence: (data: {
    organisationId: string;
    licenceType: EnterpriseLicenceType;
    customerLegalName: string;
    contractReference?: string;
    startDate?: string;
    expiryDate: string;
    gracePeriodDays?: number;
    maxSeats?: number;
    maxDeployments?: number;
    maxMonthlyExecutions?: number;
    maxConcurrency?: number;
    authorizedEnvironments?: LicenceEnvironmentType[];
    isOfflineVerificationAllowed?: boolean;
    entitlements?: Array<{ featureKey: string; isEnabled: boolean; quotaLimit?: number | null }>;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/licensing/licences', data);
  },

  renewLicence: (
    id: string,
    data: { newExpiryDate: string; maxSeats?: number; maxDeployments?: number; reason?: string },
  ): Promise<any> => {
    return apiClient.post<any>(`/admin/licensing/licences/${id}/renew`, data);
  },

  suspendLicence: (id: string, reason: string): Promise<any> => {
    return apiClient.post<any>(`/admin/licensing/licences/${id}/suspend`, { reason });
  },

  reactivateLicence: (id: string): Promise<any> => {
    return apiClient.post<any>(`/admin/licensing/licences/${id}/reactivate`, {});
  },

  revokeLicence: (id: string, reason: string): Promise<any> => {
    return apiClient.post<any>(`/admin/licensing/licences/${id}/revoke`, { reason });
  },

  exportAdminOfflineBundle: (id: string): Promise<SignedLicenceBundle> => {
    return apiClient.get<SignedLicenceBundle>(`/admin/licensing/licences/${id}/bundle`);
  },

  listAllDeployments: (params?: {
    organisationId?: string;
    licenceId?: string;
    status?: string;
  }): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/licensing/deployments', params);
  },

  adminDeactivateDeployment: (id: string): Promise<any> => {
    return apiClient.delete<any>(`/admin/licensing/deployments/${id}`);
  },

  listAdminAuditLogs: (limit = 100): Promise<{ items: any[]; total: number }> => {
    return apiClient.get<{ items: any[]; total: number }>('/admin/licensing/audit', { limit });
  },
};
