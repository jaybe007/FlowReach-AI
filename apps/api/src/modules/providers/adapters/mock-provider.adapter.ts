import {
  IBusinessDataProvider,
  ProviderSearchCriteria,
  ProviderSearchResult,
  RawBusinessData,
} from '../provider.interface';

export class MockDataProvider implements IBusinessDataProvider {
  readonly code = 'mock_provider';
  readonly name = 'Enterprise Mock Business Provider';

  isConfigured(): boolean {
    return true;
  }

  async searchBusinesses(
    criteria: ProviderSearchCriteria,
  ): Promise<ProviderSearchResult> {
    const startTime = Date.now();
    const count = Math.min(criteria.maxResults || 10, 15);
    const country = criteria.countryCode || 'NG';
    const city = criteria.cityOrRegion || 'Lagos';
    const category = criteria.categoryCode || 'INFORMATION_TECHNOLOGY';
    const keyword = criteria.query || 'Solutions';

    const items: RawBusinessData[] = [];

    const prefixes = [
      'Apex',
      'Vanguard',
      'Zenith',
      'Prime',
      'Pinnacle',
      'Nexus',
      'Alliance',
      'Horizon',
      'Quantum',
      'Integrity',
      'Sterling',
      'Sovereign',
      'Crest',
      'Beacon',
      'Summit',
    ];

    const phonePrefixMap: Record<string, string> = {
      NG: '+234803',
      GB: '+44207',
      US: '+1212',
      AU: '+6129',
      CA: '+1416',
      DE: '+4930',
      AE: '+9714',
      ZA: '+2711',
    };

    const phonePrefix = phonePrefixMap[country] || '+1212';

    for (let i = 0; i < count; i++) {
      const prefix = prefixes[i % prefixes.length];
      const name = `${prefix} ${keyword} ${i > 4 ? 'Group' : 'Ltd'}`;
      const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const domain = `${slug}.example.com`;
      const id = `mock-pl-${country.toLowerCase()}-${slug}-${i + 1}`;

      items.push({
        providerCode: this.code,
        providerBusinessId: id,
        name,
        legalName: `${name} Incorporated`,
        formattedAddress: `${10 + i * 2} Commercial Boulevard, ${city}, ${country}`,
        streetAddress: `${10 + i * 2} Commercial Boulevard`,
        city,
        stateOrRegion: city,
        countryCode: country,
        postalCode: `${10000 + i * 111}`,
        phoneRaw: `${phonePrefix}12345${i}`,
        phoneE164: `${phonePrefix}12345${i}`,
        website: `https://${domain}`,
        latitude: (criteria.latitude || 6.5244) + (i * 0.005 - 0.02),
        longitude: (criteria.longitude || 3.3792) + (i * 0.005 - 0.02),
        rating: Number((4.0 + (i % 10) * 0.1).toFixed(1)),
        reviewCount: 15 + i * 12,
        primaryCategoryCode: category,
        operatingStatus: 'OPERATIONAL',
        businessSize: i % 3 === 0 ? '51-200 employees' : '11-50 employees',
        openingHours: {
          monday: '08:00 - 18:00',
          tuesday: '08:00 - 18:00',
          wednesday: '08:00 - 18:00',
          thursday: '08:00 - 18:00',
          friday: '08:00 - 18:00',
        },
        rawJson: {
          mockIndex: i,
          generatedAt: new Date().toISOString(),
        },
      });
    }

    return {
      providerCode: this.code,
      items,
      totalFound: items.length,
      costUsd: 0.0,
      executionTimeMs: Date.now() - startTime,
    };
  }

  async getBusinessDetails(
    providerBusinessId: string,
  ): Promise<RawBusinessData | null> {
    return {
      providerCode: this.code,
      providerBusinessId,
      name: 'Sample Verified Mock Business Ltd',
      formattedAddress: '15 Financial District, Central Zone',
      operatingStatus: 'OPERATIONAL',
      rating: 4.8,
      reviewCount: 88,
      phoneE164: '+2348039998888',
      website: 'https://samplebusiness.example.com',
    };
  }
}
