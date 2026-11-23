export type VerificationStatus =
  | 'provider_confirmed'
  | 'user_entered'
  | 'verified'
  | 'ai_inferred'
  | 'unverified';

export type OperatingStatus =
  | 'OPERATIONAL'
  | 'CLOSED_TEMPORARILY'
  | 'CLOSED_PERMANENTLY';

export interface IBusinessCategory {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  parentId?: string | null;
  isActive: boolean;
}

export interface ICountry {
  id: string;
  code: string;
  name: string;
  currency: string;
  phonePrefix: string;
  latitude?: number | null;
  longitude?: number | null;
  isActive: boolean;
}

export interface IGeographicLocation {
  id: string;
  countryCode: string;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
}

export interface IBusinessProfile {
  id: string;
  organisationId: string;
  name: string;
  legalName?: string | null;
  normalizedName: string;
  description?: string | null;
  primaryCategoryCode?: string | null;
  website?: string | null;
  normalizedDomain?: string | null;
  phoneRaw?: string | null;
  phoneE164?: string | null;
  publicEmail?: string | null;
  formattedAddress?: string | null;
  streetAddress?: string | null;
  city?: string | null;
  stateOrRegion?: string | null;
  postalCode?: string | null;
  countryCode: string;
  latitude?: number | null;
  longitude?: number | null;
  rating?: number | null;
  reviewCount?: number | null;
  operatingStatus: OperatingStatus | string;
  businessSize?: string | null;
  openingHours?: Record<string, any>;
  socialLinks?: Record<string, any>;
  verificationStatus: VerificationStatus | string;
  isEnriched: boolean;
  confidenceScore: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  isSaved?: boolean;
  isConvertedProspect?: boolean;
}

export interface IDiscoverySearchCriteria {
  queryKeyword?: string;
  naturalQuery?: string;
  countryCode?: string;
  cityOrRegion?: string;
  categoryCode?: string;
  radiusMeters?: number;
  latitude?: number;
  longitude?: number;
  requireWebsite?: boolean;
  requirePhone?: boolean;
  minRating?: number;
  providerCode?: 'google_places' | 'openstreetmap' | 'enterprise_feed';
  maxResults?: number;
}

export interface INaturalSearchInterpretation {
  rawQuery: string;
  extractedKeyword: string;
  industry?: string;
  categoryCode?: string;
  countryCode?: string;
  countryName?: string;
  cityOrRegion?: string;
  requestedRadiusMeters?: number;
  requiresWebsite: boolean;
  requiresContact: boolean;
  targetCount: number;
  confidenceScore: number;
}

export interface IDiscoverySearchRecord {
  id: string;
  organisationId: string;
  userId: string;
  queryText: string;
  naturalQuery?: string | null;
  providerCode: string;
  countryCode?: string | null;
  cityOrRegion?: string | null;
  categoryCode?: string | null;
  radiusMeters: number;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'canceled';
  totalFound: number;
  importedCount: number;
  costUsd: number;
  executionTimeMs: number;
  errorMessage?: string | null;
  createdAt: Date | string;
  completedAt?: Date | string | null;
}

export interface ISavedBusiness {
  id: string;
  organisationId: string;
  userId: string;
  businessProfileId: string;
  business: IBusinessProfile;
  assignedUserId?: string | null;
  assignedUser?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  tags: string[];
  notes?: string | null;
  relevanceStatus: 'relevant' | 'irrelevant' | 'flagged_incorrect';
  createdAt: Date | string;
}

export interface IProspectRecord {
  id: string;
  organisationId: string;
  businessProfileId: string;
  business: IBusinessProfile;
  convertedByUserId: string;
  assignedUserId?: string | null;
  leadStage: 'new' | 'contacted' | 'qualified';
  leadScore: number;
  customNotes?: string | null;
  createdAt: Date | string;
}

export interface IDiscoveryDashboardMetrics {
  totalSearches: number;
  successfulSearches: number;
  failedSearches: number;
  totalBusinessesDiscovered: number;
  totalSavedBusinesses: number;
  totalProspectsConverted: number;
  businessesByCountry: { countryCode: string; countryName: string; count: number }[];
  businessesByIndustry: { categoryCode: string; categoryName: string; count: number }[];
  remainingSearchAllowance: number;
  monthlyQuota: number;
  recentSearches: IDiscoverySearchRecord[];
}
