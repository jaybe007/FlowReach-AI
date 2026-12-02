// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING PORTAL API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { apiClient } from './client';

export interface BillingOverviewData {
  organisationId: string;
  profile: any;
  activeSubscription: {
    id: string;
    planName: string;
    tier: string;
    status: string;
    billingCycle: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  primaryCurrency: string;
  totalInvoicedDecimal: number;
  totalPaidDecimal: number;
  balanceDueDecimal: number;
  balanceDueFormatted: string;
  recentAllocations: any[];
  contacts: any[];
}

export interface QueryInvoicesParams {
  [key: string]: string | number | boolean | undefined;
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface InvoicesListResponse {
  invoices: any[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaymentsListResponse {
  payments: any[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreditNotesListResponse {
  creditNotes: any[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const billingApi = {
  // Overview
  async getOverview(): Promise<BillingOverviewData> {
    return apiClient.request<BillingOverviewData>('/billing/overview');
  },

  // Invoices
  async listInvoices(params: QueryInvoicesParams = {}): Promise<InvoicesListResponse> {
    return apiClient.request<InvoicesListResponse>('/billing/invoices', { params });
  },

  async getInvoiceById(id: string): Promise<any> {
    return apiClient.request<any>(`/billing/invoices/${id}`);
  },

  async downloadInvoicePdf(id: string, filename = 'invoice.pdf'): Promise<void> {
    const token = localStorage.getItem('flowreach_access_token');
    const orgId = localStorage.getItem('flowreach_active_org_id');

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (orgId) headers['X-Tenant-Id'] = orgId;

    const response = await fetch(`/api/v1/billing/invoices/${id}/pdf`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to download invoice PDF: ${response.statusText}`);
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  // Payments
  async listPayments(page = 1, limit = 20): Promise<PaymentsListResponse> {
    return apiClient.request<PaymentsListResponse>('/billing/payments', {
      params: { page, limit },
    });
  },

  // Credit Notes
  async listCreditNotes(page = 1, limit = 20): Promise<CreditNotesListResponse> {
    return apiClient.request<CreditNotesListResponse>('/billing/credit-notes', {
      params: { page, limit },
    });
  },

  async getCreditNoteById(id: string): Promise<any> {
    return apiClient.request<any>(`/billing/credit-notes/${id}`);
  },

  async downloadCreditNotePdf(id: string, filename = 'credit-note.pdf'): Promise<void> {
    const token = localStorage.getItem('flowreach_access_token');
    const orgId = localStorage.getItem('flowreach_active_org_id');

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (orgId) headers['X-Tenant-Id'] = orgId;

    const response = await fetch(`/api/v1/billing/credit-notes/${id}/pdf`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to download credit note PDF: ${response.statusText}`);
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  // Profile
  async getProfile(): Promise<any> {
    return apiClient.request<any>('/billing/profile');
  },

  async updateProfile(data: any): Promise<any> {
    return apiClient.request<any>('/billing/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Contacts
  async listContacts(): Promise<any[]> {
    return apiClient.request<any[]>('/billing/contacts');
  },

  async createContact(data: any): Promise<any> {
    return apiClient.request<any>('/billing/contacts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateContact(id: string, data: any): Promise<any> {
    return apiClient.request<any>(`/billing/contacts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteContact(id: string): Promise<any> {
    return apiClient.request<any>(`/billing/contacts/${id}`, {
      method: 'DELETE',
    });
  },
};
