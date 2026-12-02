// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX & GLOBAL VAT/GST API CLIENT
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { apiClient } from './client';

export interface TaxRegistrationData {
  id: string;
  organisationId: string;
  taxIdNumber: string;
  taxType: string;
  countryCode: string;
  jurisdictionCode?: string;
  legalEntityName: string;
  registeredAddress?: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  verificationProvider?: string;
  verifiedAt?: string;
  createdAt: string;
  organisation?: { id: string; name: string; slug: string };
}

export interface TaxExemptionData {
  id: string;
  organisationId: string;
  jurisdictionId: string;
  reason: string;
  exemptionPercentage: number;
  certificateNumber?: string;
  issuingAuthority?: string;
  validFrom: string;
  validTo?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  jurisdiction?: {
    code: string;
    name: string;
  };
  organisation?: { id: string; name: string; slug: string };
  certificates?: any[];
  createdAt: string;
}

export interface TaxSimulationLine {
  itemId?: string;
  description: string;
  taxCategoryId?: string;
  quantity: number;
  unitPriceDecimal: number;
}

export interface TaxSimulationRequest {
  currency?: string;
  customerCountryCode: string;
  customerStateOrProvince?: string;
  customerTaxId?: string;
  customerType?: 'BUSINESS_B2B' | 'INDIVIDUAL_B2C';
  isTaxInclusive?: boolean;
  lines: TaxSimulationLine[];
}

export interface TaxCalculationResultDto {
  calculationId?: string;
  currency: string;
  subtotalDecimal: number;
  discountDecimal: number;
  taxDecimal: number;
  totalDecimal: number;
  isTaxInclusive: boolean;
  jurisdictionCode?: string;
  applicableRuleName?: string;
  lines: Array<{
    itemId?: string;
    description: string;
    taxRatePercentage: number;
    taxableBaseDecimal: number;
    taxDecimal: number;
    isExempt: boolean;
    isReverseCharge: boolean;
  }>;
  snapshotHash?: string;
}

export interface TaxJurisdictionSummary {
  jurisdictionCode: string;
  currency: string;
  invoicedMinorUnits: string;
  collectedMinorUnits: string;
  refundedMinorUnits: string;
  outstandingMinorUnits?: string;
  netLiabilityMinorUnits: string;
}

export interface GlobalTaxSummaryResponse {
  totalTransactions: number;
  calculationBasis?: string;
  jurisdictions: TaxJurisdictionSummary[];
}

export const taxApi = {
  // Customer portal endpoints
  simulateTax: (request: TaxSimulationRequest): Promise<TaxCalculationResultDto> => {
    return apiClient.post<TaxCalculationResultDto>('/tax/simulate', request);
  },

  calculateTax: (request: TaxSimulationRequest): Promise<TaxCalculationResultDto> => {
    return apiClient.post<TaxCalculationResultDto>('/tax/calculate', request);
  },

  getRegistrations: (): Promise<TaxRegistrationData[]> => {
    return apiClient.get<TaxRegistrationData[]>('/tax/registrations');
  },

  createRegistration: (data: {
    taxIdNumber: string;
    taxType?: string;
    countryCode: string;
    jurisdictionCode?: string;
    legalEntityName: string;
    registeredAddress?: string;
  }): Promise<TaxRegistrationData> => {
    return apiClient.post<TaxRegistrationData>('/tax/registrations', data);
  },

  getExemptions: (): Promise<TaxExemptionData[]> => {
    return apiClient.get<TaxExemptionData[]>('/tax/exemptions');
  },

  submitExemption: (data: {
    jurisdictionId: string;
    reason: string;
    exemptionPercentage?: number;
    certificateNumber?: string;
    issuingAuthority?: string;
    validFrom: string;
    validTo?: string;
  }): Promise<TaxExemptionData> => {
    return apiClient.post<TaxExemptionData>('/tax/exemptions', data);
  },

  uploadExemptionCertificate: (
    exemptionId: string,
    data: {
      certificateNumber: string;
      documentUrl: string;
      filename: string;
      fileSize: number;
      mimeType?: string;
      contentHash: string;
    },
  ): Promise<any> => {
    return apiClient.post<any>(`/tax/exemptions/${exemptionId}/certificates`, data);
  },

  getCalculationSnapshot: (id: string): Promise<any> => {
    return apiClient.get<any>(`/tax/calculations/${id}`);
  },

  getInvoiceTaxBreakdown: (invoiceId: string): Promise<any> => {
    return apiClient.get<any>(`/tax/invoices/${invoiceId}/tax`);
  },

  // Admin endpoints
  getJurisdictions: (countryCode?: string): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/jurisdictions', countryCode ? { countryCode } : undefined);
  },

  createJurisdiction: (data: {
    code: string;
    name: string;
    type?: string;
    countryCode: string;
    stateOrProvince?: string;
    taxAuthorityName: string;
    currency?: string;
    isCompoundSupported?: boolean;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/tax/jurisdictions', data);
  },

  getRates: (jurisdictionId?: string): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/rates', jurisdictionId ? { jurisdictionId } : undefined);
  },

  createRate: (data: {
    code: string;
    name: string;
    jurisdictionId: string;
    ratePercentage: number;
    treatment?: string;
    isCompound?: boolean;
    effectiveFrom: string;
    effectiveTo?: string;
    description?: string;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/tax/rates', data);
  },

  updateRate: (
    id: string,
    data: {
      ratePercentage?: number;
      treatment?: string;
      effectiveFrom?: string;
      effectiveTo?: string;
      isActive?: boolean;
      changeReason?: string;
    },
  ): Promise<any> => {
    return apiClient.put<any>(`/admin/tax/rates/${id}`, data);
  },

  getCategories: (): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/categories');
  },

  getRules: (jurisdictionId?: string): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/rules', jurisdictionId ? { jurisdictionId } : undefined);
  },

  getAdminRegistrations: (status?: string): Promise<TaxRegistrationData[]> => {
    return apiClient.get<TaxRegistrationData[]>('/admin/tax/registrations', status ? { status } : undefined);
  },

  getAdminExemptions: (status?: string): Promise<TaxExemptionData[]> => {
    return apiClient.get<TaxExemptionData[]>('/admin/tax/exemptions', status ? { status } : undefined);
  },

  getGlobalSummary: (startDate?: string, endDate?: string): Promise<GlobalTaxSummaryResponse> => {
    return apiClient.get<GlobalTaxSummaryResponse>('/admin/tax/reports/summary', {
      params: { startDate, endDate },
    });
  },

  getReports: (): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/reports');
  },

  generateReport: (data: {
    jurisdictionId: string;
    periodLabel: string;
    startDate: string;
    endDate: string;
    currency?: string;
  }): Promise<any> => {
    return apiClient.post<any>('/admin/tax/reports/generate', data);
  },

  getCalculations: (limit = 50): Promise<{ items: any[]; total: number }> => {
    return apiClient.get<{ items: any[]; total: number }>('/admin/tax/calculations', { limit });
  },

  getAuditLogs: (limit = 50): Promise<{ items: any[]; total: number }> => {
    return apiClient.get<{ items: any[]; total: number }>('/admin/tax/audit', { limit });
  },

  getProviders: (): Promise<any[]> => {
    return apiClient.get<any[]>('/admin/tax/providers');
  },

  verifyRegistration: (id: string, status: 'VERIFIED' | 'REJECTED', notes?: string): Promise<any> => {
    return apiClient.post<any>(`/admin/tax/registrations/${id}/verify`, {
      status,
      verificationEvidence: { notes },
    });
  },

  reviewExemption: (id: string, status: 'APPROVED' | 'REJECTED', reviewNotes?: string): Promise<any> => {
    return apiClient.post<any>(`/admin/tax/exemptions/${id}/review`, {
      status,
      reviewNotes,
    });
  },

  verifyCalculationIntegrity: (id: string): Promise<any> => {
    return apiClient.get<any>(`/admin/tax/calculations/${id}/verify`);
  },
};
