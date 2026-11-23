import { Logger } from '@nestjs/common';
import {
  IBusinessDataProvider,
  ProviderSearchCriteria,
  ProviderSearchResult,
  RawBusinessData,
} from '../provider.interface';

export class GooglePlacesAdapter implements IBusinessDataProvider {
  readonly code = 'google_places';
  readonly name = 'Google Places API (New)';
  private readonly logger = new Logger(GooglePlacesAdapter.name);

  constructor(private readonly apiKey?: string) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async searchBusinesses(
    criteria: ProviderSearchCriteria,
  ): Promise<ProviderSearchResult> {
    const startTime = Date.now();

    if (!this.isConfigured()) {
      throw new Error(
        'Google Places API key is not configured. Please set GOOGLE_PLACES_API_KEY in environment.',
      );
    }

    let textQuery = criteria.query;
    if (criteria.cityOrRegion) {
      textQuery += ` in ${criteria.cityOrRegion}`;
    }
    if (criteria.countryCode) {
      textQuery += `, ${criteria.countryCode}`;
    }

    const payload: Record<string, any> = {
      textQuery,
      pageSize: Math.min(criteria.maxResults || 20, 20),
    };

    if (criteria.latitude && criteria.longitude) {
      payload.locationBias = {
        circle: {
          center: {
            latitude: criteria.latitude,
            longitude: criteria.longitude,
          },
          radius: criteria.radiusMeters || 10000,
        },
      };
    }

    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.location',
      'places.internationalPhoneNumber',
      'places.nationalPhoneNumber',
      'places.websiteUri',
      'places.rating',
      'places.userRatingCount',
      'places.businessStatus',
      'places.regularOpeningHours',
      'places.types',
    ].join(',');

    try {
      const response = await fetch(
        'https://places.googleapis.com/v1/places:searchText',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey as string,
            'X-Goog-FieldMask': fieldMask,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Google Places API error (${response.status}): ${errorText}`,
        );
        throw new Error(
          `Google Places API returned status ${response.status}: ${errorText}`,
        );
      }

      const data = (await response.json()) as any;
      const rawPlaces: any[] = data.places || [];

      const items: RawBusinessData[] = rawPlaces.map((p) =>
        this.mapToRawBusinessData(p, criteria.categoryCode),
      );

      return {
        providerCode: this.code,
        items,
        totalFound: items.length,
        costUsd: 0.032, // Google Places Text Search (Pro) standard cost
        executionTimeMs: Date.now() - startTime,
      };
    } catch (err: any) {
      this.logger.error(`Failed to execute Google Places search: ${err.message}`);
      throw err;
    }
  }

  async getBusinessDetails(
    providerBusinessId: string,
  ): Promise<RawBusinessData | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const fieldMask = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'internationalPhoneNumber',
      'nationalPhoneNumber',
      'websiteUri',
      'rating',
      'userRatingCount',
      'businessStatus',
      'regularOpeningHours',
      'types',
    ].join(',');

    try {
      const response = await fetch(
        `https://places.googleapis.com/v1/places/${providerBusinessId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey as string,
            'X-Goog-FieldMask': fieldMask,
          },
          signal: AbortSignal.timeout(10000),
        },
      );

      if (!response.ok) {
        return null;
      }

      const p = (await response.json()) as any;
      return this.mapToRawBusinessData(p);
    } catch (err: any) {
      this.logger.error(
        `Failed to fetch Google Place details for ${providerBusinessId}: ${err.message}`,
      );
      return null;
    }
  }

  private mapToRawBusinessData(
    p: any,
    fallbackCategoryCode?: string,
  ): RawBusinessData {
    return {
      providerCode: this.code,
      providerBusinessId: p.id,
      name: p.displayName?.text || 'Unknown Business',
      formattedAddress: p.formattedAddress,
      latitude: p.location?.latitude,
      longitude: p.location?.longitude,
      phoneRaw: p.nationalPhoneNumber || p.internationalPhoneNumber,
      phoneE164: p.internationalPhoneNumber,
      website: p.websiteUri,
      rating: p.rating,
      reviewCount: p.userRatingCount,
      operatingStatus: p.businessStatus || 'OPERATIONAL',
      primaryCategoryCode: fallbackCategoryCode,
      openingHours: p.regularOpeningHours,
      rawJson: p,
    };
  }
}
