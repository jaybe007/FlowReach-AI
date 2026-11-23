import { Test, TestingModule } from '@nestjs/testing';
import { DiscoveryService } from './discovery.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ProvidersService } from '../providers/providers.service';
import { SearchInterpreterService } from '../ai-interpreter/search-interpreter.service';
import { EnrichmentService } from '../enrichment/enrichment.service';
import { DeduplicationService } from '../deduplication/deduplication.service';
import { NotFoundException } from '@nestjs/common';

describe('DiscoveryService', () => {
  let service: DiscoveryService;
  let prisma: PrismaService;

  const mockOrgId = 'org-current-1';
  const mockUserId = 'user-owner-1';

  const mockCreatedSearch = {
    id: 'search-123',
    organisationId: mockOrgId,
    userId: mockUserId,
    queryText: 'Solar Equipment',
    status: 'processing',
  };

  const mockBusinessProfile = {
    id: 'biz-1',
    organisationId: mockOrgId,
    name: 'Apex Solar Ltd',
    normalizedName: 'apexsolar',
    countryCode: 'NG',
    city: 'Lagos',
    primaryCategoryCode: 'ENERGY',
    verificationStatus: 'provider_confirmed',
    confidenceScore: 85,
    createdAt: new Date(),
    updatedAt: new Date(),
    enrichments: [],
    providerRecords: [],
    savedIn: [],
    prospects: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscoveryService,
        {
          provide: PrismaService,
          useValue: {
            discoverySearch: {
              create: jest.fn().mockResolvedValue(mockCreatedSearch),
              update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...mockCreatedSearch, ...data })),
              findMany: jest.fn().mockResolvedValue([mockCreatedSearch]),
              findFirst: jest.fn().mockResolvedValue(mockCreatedSearch),
              count: jest.fn().mockResolvedValue(10),
            },
            businessProfile: {
              create: jest.fn().mockResolvedValue(mockBusinessProfile),
              update: jest.fn().mockResolvedValue(mockBusinessProfile),
              findMany: jest.fn().mockResolvedValue([mockBusinessProfile]),
              findFirst: jest.fn().mockImplementation(({ where }) => {
                if (where.organisationId === mockOrgId) return Promise.resolve(mockBusinessProfile);
                return Promise.resolve(null);
              }),
              findUnique: jest.fn().mockResolvedValue(mockBusinessProfile),
              count: jest.fn().mockResolvedValue(25),
              groupBy: jest.fn().mockResolvedValue([]),
            },
            businessProviderRecord: {
              upsert: jest.fn().mockResolvedValue({}),
            },
            discoverySearchResult: {
              upsert: jest.fn().mockResolvedValue({}),
            },
            savedBusiness: {
              upsert: jest.fn().mockResolvedValue({
                id: 'saved-1',
                organisationId: mockOrgId,
                businessProfileId: 'biz-1',
              }),
              deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
              findMany: jest.fn().mockResolvedValue([]),
              count: jest.fn().mockResolvedValue(5),
            },
            prospectRecord: {
              upsert: jest.fn().mockResolvedValue({
                id: 'prospect-1',
                organisationId: mockOrgId,
                businessProfileId: 'biz-1',
                leadStage: 'new',
                leadScore: 65,
              }),
              count: jest.fn().mockResolvedValue(2),
            },
          },
        },
        {
          provide: ProvidersService,
          useValue: {
            executeSearch: jest.fn().mockResolvedValue({
              providerCode: 'mock_provider',
              items: [
                {
                  providerCode: 'mock_provider',
                  providerBusinessId: 'mock-1',
                  name: 'Apex Solar Ltd',
                  countryCode: 'NG',
                  city: 'Lagos',
                  categoryCode: 'ENERGY',
                  phoneE164: '+2348031234567',
                  website: 'https://apexsolar.example.com',
                },
              ],
              totalFound: 1,
              costUsd: 0.0,
              executionTimeMs: 45,
            }),
          },
        },
        {
          provide: SearchInterpreterService,
          useValue: {
            interpretQuery: jest.fn().mockResolvedValue({
              rawQuery: 'solar companies in Lagos',
              extractedKeyword: 'solar companies',
              categoryCode: 'ENERGY',
              countryCode: 'NG',
              cityOrRegion: 'Lagos',
              confidenceScore: 0.9,
            }),
          },
        },
        {
          provide: EnrichmentService,
          useValue: {
            enrichWebsite: jest.fn().mockResolvedValue({ isWebsiteOnline: true }),
          },
        },
        {
          provide: DeduplicationService,
          useValue: {
            findMatch: jest.fn().mockResolvedValue({ isMatch: false, confidenceScore: 0 }),
            normalizeName: jest.fn().mockReturnValue('apexsolar'),
            normalizeDomain: jest.fn().mockReturnValue('apexsolar.example.com'),
            normalizePhone: jest.fn().mockReturnValue('+2348031234567'),
          },
        },
      ],
    }).compile();

    service = module.get<DiscoveryService>(DiscoveryService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should execute intelligent business discovery search and return businesses', async () => {
    const res = await service.executeSearch(mockOrgId, mockUserId, {
      queryKeyword: 'Solar',
      countryCode: 'NG',
      cityOrRegion: 'Lagos',
      categoryCode: 'ENERGY',
      providerCode: 'mock_provider',
      enrichOnline: true,
    });

    expect(res).toBeDefined();
    expect(res.totalFound).toBe(1);
    expect(res.businesses).toHaveLength(1);
    expect(res.providerUsed).toBe('mock_provider');
  });

  it('should interpret natural query before executing search if keyword is missing', async () => {
    const res = await service.executeSearch(mockOrgId, mockUserId, {
      naturalQuery: 'Find solar companies in Lagos',
    });

    expect(res.totalFound).toBe(1);
  });

  it('should save business to organisation lead roster', async () => {
    const saved = await service.saveBusiness(mockOrgId, mockUserId, 'biz-1', {
      notes: 'High potential solar lead',
      tags: ['Solar', 'High Value'],
    });

    expect(saved).toBeDefined();
    expect(prisma.savedBusiness.upsert).toHaveBeenCalled();
  });

  it('should convert business to Phase 3 CRM prospect', async () => {
    const prospect = await service.convertToProspect(mockOrgId, mockUserId, 'biz-1', {
      leadStage: 'new',
      leadScore: 75,
      customNotes: 'Assigned to international sales rep',
    });

    expect(prospect).toBeDefined();
    expect(prospect.leadScore).toBe(65);
    expect(prisma.prospectRecord.upsert).toHaveBeenCalled();
  });

  it('should enforce tenant isolation (throws NotFoundException for business belonging to another org)', async () => {
    await expect(
      service.getBusinessById('other-org-999', 'biz-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should calculate accurate discovery dashboard metrics', async () => {
    const metrics = await service.getDashboardMetrics(mockOrgId);

    expect(metrics.totalSearches).toBe(10);
    expect(metrics.totalBusinessesDiscovered).toBe(25);
    expect(metrics.totalSavedBusinesses).toBe(5);
    expect(metrics.totalProspectsConverted).toBe(2);
    expect(metrics.remainingSearchAllowance).toBe(490);
  });
});
