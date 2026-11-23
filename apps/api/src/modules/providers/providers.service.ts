import {
  Injectable,
  Logger,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import {
  IBusinessDataProvider,
  ProviderSearchCriteria,
  ProviderSearchResult,
} from './provider.interface';
import { GooglePlacesAdapter } from './adapters/google-places.adapter';
import { OpenStreetMapAdapter } from './adapters/openstreetmap.adapter';
import { MockDataProvider } from './adapters/mock-provider.adapter';

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);
  private readonly adapters: Map<string, IBusinessDataProvider> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const googleApiKey = this.configService.get<string>('GOOGLE_PLACES_API_KEY');
    
    // Initialize adapters
    const googleAdapter = new GooglePlacesAdapter(googleApiKey);
    const osmAdapter = new OpenStreetMapAdapter();
    const mockAdapter = new MockDataProvider();

    this.adapters.set(googleAdapter.code, googleAdapter);
    this.adapters.set(osmAdapter.code, osmAdapter);
    this.adapters.set(mockAdapter.code, mockAdapter);

    this.logger.log(
      `Providers initialized: Google Places (configured: ${googleAdapter.isConfigured()}), OpenStreetMap (active: true), Mock Provider (active: true)`,
    );
  }

  getAdapter(providerCode?: string): IBusinessDataProvider {
    if (providerCode && this.adapters.has(providerCode)) {
      const adapter = this.adapters.get(providerCode)!;
      if (adapter.isConfigured()) {
        return adapter;
      }
      this.logger.warn(
        `Requested provider '${providerCode}' is not configured. Falling back to available provider.`,
      );
    }

    // Default preference order:
    // 1. Google Places (if API key present)
    // 2. OpenStreetMap
    // 3. Mock Provider
    const google = this.adapters.get('google_places')!;
    if (google.isConfigured()) {
      return google;
    }

    const osm = this.adapters.get('openstreetmap')!;
    if (osm.isConfigured()) {
      return osm;
    }

    return this.adapters.get('mock_provider')!;
  }

  listProviders() {
    return Array.from(this.adapters.values()).map((adapter) => ({
      code: adapter.code,
      name: adapter.name,
      isConfigured: adapter.isConfigured(),
    }));
  }

  async executeSearch(
    organisationId: string,
    userId: string,
    criteria: ProviderSearchCriteria,
    preferredProviderCode?: string,
  ): Promise<ProviderSearchResult> {
    // 1. Check organisation search quota
    await this.verifyOrganisationQuota(organisationId);

    // 2. Resolve adapter
    const adapter = this.getAdapter(preferredProviderCode);
    this.logger.log(
      `Executing discovery search for org ${organisationId} using provider ${adapter.code} (query: "${criteria.query}")`,
    );

    // 3. Execute search via provider
    const result = await adapter.searchBusinesses(criteria);

    // 4. Record usage & cost tracking
    try {
      const billedPeriod = new Date().toISOString().slice(0, 7);
      await this.prisma.providerUsageRecord.create({
        data: {
          organisationId,
          userId,
          providerCode: result.providerCode,
          endpoint: 'places:search',
          requestCount: 1,
          successCount: 1,
          failedCount: 0,
          estimatedCostUsd: result.costUsd,
          billedPeriod,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to record provider usage log: ${err.message}`);
    }

    return result;
  }

  async verifyOrganisationQuota(organisationId: string) {
    // In Phase 2, each organisation has a default allowance of 500 searches/month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const searchCount = await this.prisma.discoverySearch.count({
      where: {
        organisationId,
        createdAt: { gte: startOfMonth },
      },
    });

    const monthlyLimit = 500;
    if (searchCount >= monthlyLimit) {
      throw new ForbiddenException(
        `Monthly business discovery search quota (${monthlyLimit} searches) has been exceeded for this organisation. Please contact Cloud Current support to upgrade.`,
      );
    }
  }

  async getUsageStats(organisationId: string) {
    const records = await this.prisma.providerUsageRecord.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const totalCostUsd = records.reduce((acc, r) => acc + Number(r.estimatedCostUsd), 0);
    const totalOperations = records.length;

    return {
      totalOperations,
      totalCostUsd: Number(totalCostUsd.toFixed(4)),
      records,
    };
  }
}
