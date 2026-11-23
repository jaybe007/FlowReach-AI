export interface ProviderSearchCriteria {
  query: string;
  countryCode?: string;
  cityOrRegion?: string;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  categoryCode?: string;
  maxResults?: number;
}

export interface RawBusinessData {
  providerCode: string;
  providerBusinessId: string;
  name: string;
  legalName?: string;
  formattedAddress?: string;
  streetAddress?: string;
  city?: string;
  stateOrRegion?: string;
  postalCode?: string;
  countryCode?: string;
  phoneRaw?: string;
  phoneE164?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  reviewCount?: number;
  primaryCategoryCode?: string;
  operatingStatus?: string;
  businessSize?: string;
  openingHours?: Record<string, any>;
  rawJson?: any;
}

export interface ProviderSearchResult {
  providerCode: string;
  items: RawBusinessData[];
  totalFound: number;
  costUsd: number;
  executionTimeMs: number;
  warning?: string;
}

export interface IBusinessDataProvider {
  readonly code: string;
  readonly name: string;
  isConfigured(): boolean;
  searchBusinesses(criteria: ProviderSearchCriteria): Promise<ProviderSearchResult>;
  getBusinessDetails(providerBusinessId: string): Promise<RawBusinessData | null>;
}
