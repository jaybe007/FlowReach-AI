// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER SELF-SERVICE PORTAL API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  CommercialTicketCategory,
  CommercialTicketPriority,
  CustomerPortalOverviewResponse,
  PaymentMethodProvider,
  PaymentMethodType,
  TenantSlaPolicy,
  UsageQuotaBarItem,
} from '@flowreach/shared';
import { apiClient } from './client';

export const customerPortalApi = {
  getOverview: (): Promise<CustomerPortalOverviewResponse> => {
    return apiClient.get<CustomerPortalOverviewResponse>('/portal/overview');
  },

  getUsageQuotas: (): Promise<UsageQuotaBarItem[]> => {
    return apiClient.get<UsageQuotaBarItem[]>('/portal/usage');
  },

  getPlanCatalog: (): Promise<{
    currentPlanId: string | null;
    currentPlanCode: string | null;
    plans: any[];
  }> => {
    return apiClient.get('/portal/plans');
  },

  getAddonMarketplace: (): Promise<any[]> => {
    return apiClient.get<any[]>('/portal/addons');
  },

  // --- Tokenized Payment Methods ---
  listPaymentMethods: (): Promise<any[]> => {
    return apiClient.get<any[]>('/portal/payment-methods');
  },

  addPaymentMethod: (data: {
    provider: PaymentMethodProvider;
    methodType?: PaymentMethodType;
    providerCustomerId?: string;
    providerMethodToken: string;
    label?: string;
    brand?: string;
    last4?: string;
    expiryMonth?: number;
    expiryYear?: number;
    bankName?: string;
    accountHolderName?: string;
    currency?: string;
    isDefault?: boolean;
  }): Promise<any> => {
    return apiClient.post('/portal/payment-methods', data);
  },

  setDefaultPaymentMethod: (id: string): Promise<any> => {
    return apiClient.patch(`/portal/payment-methods/${id}/default`, {});
  },

  removePaymentMethod: (id: string): Promise<any> => {
    return apiClient.delete(`/portal/payment-methods/${id}`);
  },

  // --- Support & SLA ---
  getSupportAndSla: (
    status?: string,
  ): Promise<{ policy: TenantSlaPolicy; tickets: any[] }> => {
    return apiClient.get('/portal/support/sla', status ? { status } : undefined);
  },

  createTicket: (data: {
    category?: CommercialTicketCategory;
    priority?: CommercialTicketPriority;
    subject: string;
    description: string;
  }): Promise<any> => {
    return apiClient.post('/portal/support/tickets', data);
  },

  closeTicket: (id: string): Promise<any> => {
    return apiClient.post(`/portal/support/tickets/${id}/close`, {});
  },

  // --- Bridge Helpers to Stage 4 Subscription Lifecycle APIs ---
  upgradePlan: (targetPlanId: string, billingInterval = 'monthly'): Promise<any> => {
    return apiClient.post('/subscriptions/upgrade', { targetPlanId, billingInterval });
  },

  downgradePlan: (targetPlanId: string, billingInterval = 'monthly'): Promise<any> => {
    return apiClient.post('/subscriptions/downgrade', { targetPlanId, billingInterval });
  },

  cancelSubscription: (reason: string, immediate = false): Promise<any> => {
    return apiClient.post('/subscriptions/cancel', { reason, immediate });
  },

  reverseCancellation: (): Promise<any> => {
    return apiClient.post('/subscriptions/cancel/reverse', {});
  },

  purchaseAddon: (addonId: string, quantity = 1): Promise<any> => {
    return apiClient.post('/subscriptions/addons', { addonId, quantity });
  },

  cancelAddon: (assignmentId: string): Promise<any> => {
    return apiClient.delete(`/subscriptions/addons/${assignmentId}`);
  },
};
