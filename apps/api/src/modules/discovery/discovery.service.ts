import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ProvidersService } from '../providers/providers.service';
import { SearchInterpreterService } from '../ai-interpreter/search-interpreter.service';
import { EnrichmentService } from '../enrichment/enrichment.service';
import { DeduplicationService } from '../deduplication/deduplication.service';
import {
  ExecuteSearchDto,
  SaveBusinessDto,
  ConvertToProspectDto,
} from './dto/discovery.dto';
import { IDiscoveryDashboardMetrics } from '@flowreach/shared';

@Injectable()
export class DiscoveryService {
  private readonly logger = new Logger(DiscoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providersService: ProvidersService,
    private readonly interpreterService: SearchInterpreterService,
    private readonly enrichmentService: EnrichmentService,
    private readonly deduplicationService: DeduplicationService,
  ) {}

  /**
   * Interpret a natural language query without executing a search
   */
  async interpretQuery(query: string) {
    if (!query || !query.trim()) {
      throw new BadRequestException('Query string must not be empty');
    }
    return this.interpreterService.interpretQuery(query);
  }

  /**
   * Execute an intelligent business discovery search
   */
  async executeSearch(
    organisationId: string,
    userId: string,
    dto: ExecuteSearchDto,
  ) {
    const startTime = Date.now();
    let queryKeyword = dto.queryKeyword;
    let countryCode = dto.countryCode;
    let cityOrRegion = dto.cityOrRegion;
    let categoryCode = dto.categoryCode;
    let radiusMeters = dto.radiusMeters || 15000;

    // 1. Natural Language Interpretation if naturalQuery provided
    if (dto.naturalQuery && (!queryKeyword || !cityOrRegion)) {
      this.logger.log(`Interpreting natural language query: "${dto.naturalQuery}"`);
      const interpretation = await this.interpreterService.interpretQuery(
        dto.naturalQuery,
      );

      queryKeyword = queryKeyword || interpretation.extractedKeyword;
      countryCode = countryCode || interpretation.countryCode;
      cityOrRegion = cityOrRegion || interpretation.cityOrRegion;
      categoryCode = categoryCode || interpretation.categoryCode;
      if (interpretation.requestedRadiusMeters) {
        radiusMeters = interpretation.requestedRadiusMeters;
      }
    }

    if (!queryKeyword && !categoryCode) {
      throw new BadRequestException(
        'Please provide a query keyword, industry category, or natural language query.',
      );
    }

    const finalQuery = queryKeyword || categoryCode || 'Business';

    // 2. Initialize DiscoverySearch record in database
    const searchRecord = await this.prisma.discoverySearch.create({
      data: {
        organisationId,
        userId,
        queryText: finalQuery,
        naturalQuery: dto.naturalQuery,
        providerCode: dto.providerCode || 'google_places',
        countryCode,
        cityOrRegion,
        categoryCode,
        radiusMeters,
        status: 'processing',
        filters: {
          ...dto,
          resolvedQuery: finalQuery,
          countryCode,
          cityOrRegion,
          categoryCode,
          radiusMeters,
        },
      },
    });

    try {
      // 3. Execute Search via Selected Provider Adapter
      const providerResult = await this.providersService.executeSearch(
        organisationId,
        userId,
        {
          query: finalQuery,
          countryCode,
          cityOrRegion,
          categoryCode,
          radiusMeters,
          latitude: dto.latitude,
          longitude: dto.longitude,
          maxResults: dto.maxResults || 15,
        },
        dto.providerCode,
      );

      const savedProfiles: any[] = [];
      let rank = 1;

      // 4. Process Each Discovered Business (Deduplication + Normalization)
      for (const item of providerResult.items) {
        // Evaluate candidate against existing records in this organisation
        const matchResult = await this.deduplicationService.findMatch(
          item,
          organisationId,
        );

        let businessProfileId: string;
        let profileConfidence = 85;

        if (matchResult.isMatch && matchResult.matchedProfileId) {
          // Merge / link to existing record
          businessProfileId = matchResult.matchedProfileId;
          profileConfidence = Math.max(Math.round(matchResult.confidenceScore * 100), 90);

          // Update profile if additional fields found
          await this.prisma.businessProfile.update({
            where: { id: businessProfileId },
            data: {
              phoneE164: item.phoneE164 || undefined,
              website: item.website || undefined,
              normalizedDomain: item.website
                ? this.deduplicationService.normalizeDomain(item.website)
                : undefined,
              confidenceScore: profileConfidence,
            },
          });
        } else {
          // Create new BusinessProfile strictly scoped to this organisation
          const normalizedName = this.deduplicationService.normalizeName(
            item.name,
          );
          const normalizedDomain = this.deduplicationService.normalizeDomain(
            item.website,
          );
          const normalizedPhone = this.deduplicationService.normalizePhone(
            item.phoneE164 || item.phoneRaw,
          );

          const newProfile = await this.prisma.businessProfile.create({
            data: {
              organisationId,
              name: item.name,
              legalName: item.legalName,
              normalizedName,
              primaryCategoryCode: item.primaryCategoryCode || categoryCode,
              website: item.website,
              normalizedDomain,
              phoneRaw: item.phoneRaw,
              phoneE164: normalizedPhone,
              formattedAddress: item.formattedAddress,
              streetAddress: item.streetAddress,
              city: item.city || cityOrRegion,
              stateOrRegion: item.stateOrRegion || cityOrRegion,
              postalCode: item.postalCode,
              countryCode: item.countryCode || countryCode || 'NG',
              latitude: item.latitude,
              longitude: item.longitude,
              rating: item.rating,
              reviewCount: item.reviewCount,
              operatingStatus: item.operatingStatus || 'OPERATIONAL',
              businessSize: item.businessSize,
              openingHours: item.openingHours || {},
              verificationStatus: 'provider_confirmed',
              confidenceScore: profileConfidence,
            },
          });

          businessProfileId = newProfile.id;
        }

        // Upsert BusinessProviderRecord for attribution & audit trail
        if (item.providerBusinessId) {
          await this.prisma.businessProviderRecord.upsert({
            where: {
              providerCode_providerReference: {
                providerCode: item.providerCode,
                providerReference: item.providerBusinessId,
              },
            },
            update: {
              businessProfileId,
              rawPayload: item.rawJson || item,
              collectedAt: new Date(),
            },
            create: {
              businessProfileId,
              providerCode: item.providerCode,
              providerReference: item.providerBusinessId,
              rawPayload: item.rawJson || item,
            },
          });
        }

        // Link profile to this search result
        await this.prisma.discoverySearchResult.upsert({
          where: {
            searchId_businessProfileId: {
              searchId: searchRecord.id,
              businessProfileId,
            },
          },
          update: {
            relevanceRank: rank++,
          },
          create: {
            searchId: searchRecord.id,
            businessProfileId,
            relevanceRank: rank++,
            isNewDiscovery: !matchResult.isMatch,
          },
        });

        // 5. Enrichment (if requested and website exists)
        if (dto.enrichOnline && item.website) {
          // Perform safe website enrichment
          try {
            await this.enrichmentService.enrichWebsite(
              businessProfileId,
              item.website,
            );
          } catch (e: any) {
            this.logger.debug(
              `Enrichment skipped for ${item.name}: ${e.message}`,
            );
          }
        }

        const fullProfile = await this.prisma.businessProfile.findUnique({
          where: { id: businessProfileId },
          include: {
            enrichments: { take: 1, orderBy: { enrichedAt: 'desc' } },
            providerRecords: true,
            savedIn: { where: { organisationId } },
            prospects: { where: { organisationId } },
          },
        });

        if (fullProfile) {
          savedProfiles.push(fullProfile);
        }
      }

      const executionTimeMs = Date.now() - startTime;

      // 6. Finalize DiscoverySearch record
      const completedSearch = await this.prisma.discoverySearch.update({
        where: { id: searchRecord.id },
        data: {
          status: 'completed',
          totalFound: providerResult.totalFound,
          importedCount: savedProfiles.length,
          costUsd: providerResult.costUsd,
          executionTimeMs,
          completedAt: new Date(),
        },
      });

      return {
        search: completedSearch,
        businesses: savedProfiles,
        totalFound: providerResult.totalFound,
        providerUsed: providerResult.providerCode,
        executionTimeMs,
        costUsd: providerResult.costUsd,
      };
    } catch (err: any) {
      this.logger.error(`Discovery search execution failed: ${err.message}`);
      await this.prisma.discoverySearch.update({
        where: { id: searchRecord.id },
        data: {
          status: 'failed',
          errorMessage: err.message,
          executionTimeMs: Date.now() - startTime,
        },
      });
      throw err;
    }
  }

  /**
   * List search history for organisation
   */
  async listSearches(organisationId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [searches, total] = await Promise.all([
      this.prisma.discoverySearch.findMany({
        where: { organisationId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.discoverySearch.count({ where: { organisationId } }),
    ]);

    return {
      searches,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get search details and results
   */
  async getSearchById(organisationId: string, searchId: string) {
    const search = await this.prisma.discoverySearch.findFirst({
      where: { id: searchId, organisationId },
      include: {
        results: {
          include: {
            business: {
              include: {
                enrichments: { take: 1, orderBy: { enrichedAt: 'desc' } },
                savedIn: { where: { organisationId } },
                prospects: { where: { organisationId } },
              },
            },
          },
          orderBy: { relevanceRank: 'asc' },
        },
      },
    });

    if (!search) {
      throw new NotFoundException(`Search record '${searchId}' not found`);
    }

    return search;
  }

  /**
   * List discovered businesses for organisation with filtering
   */
  async listBusinesses(
    organisationId: string,
    filters?: {
      search?: string;
      categoryCode?: string;
      countryCode?: string;
      city?: string;
      hasWebsite?: boolean;
      hasPhone?: boolean;
      isEnriched?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    if (filters?.categoryCode) {
      where.primaryCategoryCode = filters.categoryCode;
    }
    if (filters?.countryCode) {
      where.countryCode = filters.countryCode.toUpperCase();
    }
    if (filters?.city) {
      where.city = { contains: filters.city, mode: 'insensitive' };
    }
    if (filters?.hasWebsite) {
      where.website = { not: null };
    }
    if (filters?.hasPhone) {
      where.phoneE164 = { not: null };
    }
    if (filters?.isEnriched) {
      where.isEnriched = true;
    }
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { formattedAddress: { contains: filters.search, mode: 'insensitive' } },
        { normalizedDomain: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [businesses, total] = await Promise.all([
      this.prisma.businessProfile.findMany({
        where,
        include: {
          enrichments: { take: 1, orderBy: { enrichedAt: 'desc' } },
          savedIn: { where: { organisationId } },
          prospects: { where: { organisationId } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.businessProfile.count({ where }),
    ]);

    return {
      businesses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get 360 degree details for a business profile
   */
  async getBusinessById(organisationId: string, businessId: string) {
    const business = await this.prisma.businessProfile.findFirst({
      where: { id: businessId, organisationId },
      include: {
        enrichments: { orderBy: { enrichedAt: 'desc' } },
        providerRecords: true,
        savedIn: {
          where: { organisationId },
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
        prospects: {
          where: { organisationId },
          include: {
            convertedByUser: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });

    if (!business) {
      throw new NotFoundException(
        `Business profile with ID '${businessId}' not found in this organisation`,
      );
    }

    return business;
  }

  /**
   * Save business to organisation lead roster
   */
  async saveBusiness(
    organisationId: string,
    userId: string,
    businessProfileId: string,
    dto: SaveBusinessDto,
  ) {
    // Verify business belongs to tenant
    await this.getBusinessById(organisationId, businessProfileId);

    const saved = await this.prisma.savedBusiness.upsert({
      where: {
        organisationId_businessProfileId: {
          organisationId,
          businessProfileId,
        },
      },
      update: {
        assignedUserId: dto.assignedUserId,
        tags: dto.tags || [],
        notes: dto.notes,
      },
      create: {
        organisationId,
        userId,
        businessProfileId,
        assignedUserId: dto.assignedUserId,
        tags: dto.tags || [],
        notes: dto.notes,
      },
      include: {
        businessProfile: true,
      },
    });

    return saved;
  }

  /**
   * Unsave business
   */
  async unsaveBusiness(organisationId: string, businessProfileId: string) {
    await this.getBusinessById(organisationId, businessProfileId);

    return this.prisma.savedBusiness.deleteMany({
      where: {
        organisationId,
        businessProfileId,
      },
    });
  }

  /**
   * List saved businesses for organisation
   */
  async listSavedBusinesses(organisationId: string) {
    return this.prisma.savedBusiness.findMany({
      where: { organisationId },
      include: {
        businessProfile: {
          include: {
            enrichments: { take: 1, orderBy: { enrichedAt: 'desc' } },
            prospects: { where: { organisationId } },
          },
        },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Convert business profile into Phase 3 CRM Prospect foundation
   */
  async convertToProspect(
    organisationId: string,
    userId: string,
    businessProfileId: string,
    dto: ConvertToProspectDto,
  ) {
    // Verify business exists in organisation
    await this.getBusinessById(organisationId, businessProfileId);

    const prospect = await this.prisma.prospectRecord.upsert({
      where: {
        organisationId_businessProfileId: {
          organisationId,
          businessProfileId,
        },
      },
      update: {
        assignedUserId: dto.assignedUserId,
        leadStage: dto.leadStage || 'new',
        leadScore: dto.leadScore ?? 50,
        customNotes: dto.customNotes,
      },
      create: {
        organisationId,
        businessProfileId,
        convertedByUserId: userId,
        assignedUserId: dto.assignedUserId,
        leadStage: dto.leadStage || 'new',
        leadScore: dto.leadScore ?? 50,
        customNotes: dto.customNotes,
      },
      include: {
        businessProfile: true,
      },
    });

    // Mark as verified on conversion
    await this.prisma.businessProfile.update({
      where: { id: businessProfileId },
      data: { verificationStatus: 'verified' },
    });

    return prospect;
  }

  /**
   * Aggregate real metrics for the discovery analytics dashboard
   */
  async getDashboardMetrics(
    organisationId: string,
  ): Promise<IDiscoveryDashboardMetrics> {
    const [
      totalSearches,
      successfulSearches,
      failedSearches,
      totalBusinessesDiscovered,
      totalSavedBusinesses,
      totalProspectsConverted,
      countryAggregations,
      industryAggregations,
      recentSearches,
    ] = await Promise.all([
      this.prisma.discoverySearch.count({ where: { organisationId } }),
      this.prisma.discoverySearch.count({
        where: { organisationId, status: 'completed' },
      }),
      this.prisma.discoverySearch.count({
        where: { organisationId, status: 'failed' },
      }),
      this.prisma.businessProfile.count({ where: { organisationId } }),
      this.prisma.savedBusiness.count({ where: { organisationId } }),
      this.prisma.prospectRecord.count({ where: { organisationId } }),
      this.prisma.businessProfile.groupBy({
        by: ['countryCode'],
        where: { organisationId },
        _count: { _all: true },
        orderBy: { _count: { countryCode: 'desc' } },
        take: 10,
      }),
      this.prisma.businessProfile.groupBy({
        by: ['primaryCategoryCode'],
        where: { organisationId, primaryCategoryCode: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { primaryCategoryCode: 'desc' } },
        take: 10,
      }),
      this.prisma.discoverySearch.findMany({
        where: { organisationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const countryCodeMap: Record<string, string> = {
      NG: 'Nigeria',
      GB: 'United Kingdom',
      US: 'United States',
      AU: 'Australia',
      CA: 'Canada',
      DE: 'Germany',
      AE: 'United Arab Emirates',
      ZA: 'South Africa',
    };

    const businessesByCountry = countryAggregations.map((c) => ({
      countryCode: c.countryCode,
      countryName: countryCodeMap[c.countryCode] || c.countryCode,
      count: c._count._all,
    }));

    const businessesByIndustry = industryAggregations.map((i) => ({
      categoryCode: i.primaryCategoryCode || 'OTHER',
      categoryName: (i.primaryCategoryCode || 'OTHER')
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (l) => l.toUpperCase()),
      count: i._count._all,
    }));

    const monthlyQuota = 500;
    const remainingSearchAllowance = Math.max(0, monthlyQuota - totalSearches);

    return {
      totalSearches,
      successfulSearches,
      failedSearches,
      totalBusinessesDiscovered,
      totalSavedBusinesses,
      totalProspectsConverted,
      businessesByCountry,
      businessesByIndustry,
      remainingSearchAllowance,
      monthlyQuota,
      recentSearches: recentSearches as any,
    };
  }
}
