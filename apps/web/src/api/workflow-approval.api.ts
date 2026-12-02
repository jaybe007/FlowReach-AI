import { apiClient } from './client';
import {
  IApprovalRequest,
  ISubmitApprovalDecisionDto,
  IApprovalPolicy,
  ICreateApprovalPolicyDto,
  IApprovalDelegation,
  ICreateApprovalDelegationDto,
  IApprovalForm,
  IEscalationRecord,
} from '@flowreach/shared';

export const workflowApprovalApi = {
  getInbox: async (): Promise<IApprovalRequest[]> => {
    return apiClient.request<IApprovalRequest[]>('/enterprise-workflows/approvals/inbox');
  },

  getRequests: async (filters: {
    status?: string;
    executionId?: string;
    priority?: string;
  } = {}): Promise<IApprovalRequest[]> => {
    return apiClient.request<IApprovalRequest[]>('/enterprise-workflows/approvals/requests', {
      params: filters,
    });
  },

  getRequestById: async (id: string): Promise<IApprovalRequest> => {
    return apiClient.request<IApprovalRequest>(`/enterprise-workflows/approvals/requests/${id}`);
  },

  submitDecision: async (
    id: string,
    dto: ISubmitApprovalDecisionDto,
  ): Promise<{ request: IApprovalRequest; decision: any; consensus: any }> => {
    return apiClient.request(`/enterprise-workflows/approvals/requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  cancelRequest: async (id: string, reason: string): Promise<IApprovalRequest> => {
    return apiClient.request(`/enterprise-workflows/approvals/requests/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  withdrawRequest: async (id: string, reason: string): Promise<IApprovalRequest> => {
    return apiClient.request(`/enterprise-workflows/approvals/requests/${id}/withdraw`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  getPolicies: async (): Promise<IApprovalPolicy[]> => {
    return apiClient.request<IApprovalPolicy[]>('/enterprise-workflows/approvals/policies');
  },

  createPolicy: async (dto: ICreateApprovalPolicyDto): Promise<IApprovalPolicy> => {
    return apiClient.request<IApprovalPolicy>('/enterprise-workflows/approvals/policies', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  getDelegations: async (): Promise<IApprovalDelegation[]> => {
    return apiClient.request<IApprovalDelegation[]>('/enterprise-workflows/approvals/delegations');
  },

  createDelegation: async (dto: ICreateApprovalDelegationDto): Promise<IApprovalDelegation> => {
    return apiClient.request<IApprovalDelegation>('/enterprise-workflows/approvals/delegations', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  getForms: async (): Promise<IApprovalForm[]> => {
    return apiClient.request<IApprovalForm[]>('/enterprise-workflows/approvals/forms');
  },

  submitFormResponse: async (
    requestId: string,
    formId: string,
    responseData: Record<string, any>,
    attachments: any[] = [],
  ): Promise<any> => {
    return apiClient.request(`/enterprise-workflows/approvals/requests/${requestId}/forms/${formId}/response`, {
      method: 'POST',
      body: JSON.stringify({ responseData, attachments }),
    });
  },

  getEscalations: async (requestId: string): Promise<IEscalationRecord[]> => {
    return apiClient.request<IEscalationRecord[]>(`/enterprise-workflows/approvals/requests/${requestId}/escalations`);
  },
};
