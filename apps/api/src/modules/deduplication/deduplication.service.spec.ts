import { Test, TestingModule } from '@nestjs/testing';
import { DeduplicationService } from './deduplication.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('DeduplicationService', () => {
  let service: DeduplicationService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeduplicationService,
        {
          provide: PrismaService,
          useValue: {
            businessProviderRecord: {
              findUnique: jest.fn(),
            },
            businessProfile: {
              findFirst: jest.fn(),
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<DeduplicationService>(DeduplicationService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should match exact provider place ID with 100% confidence', async () => {
    (prisma.businessProviderRecord.findUnique as jest.Mock).mockResolvedValue({
      businessProfileId: 'existing-profile-1',
      businessProfile: {
        id: 'existing-profile-1',
        organisationId: 'org-123',
      },
    });

    const match = await service.findMatch(
      {
        providerCode: 'google_places',
        providerBusinessId: 'ChIJ1234567890',
        name: 'Apex Solar Ltd',
      },
      'org-123',
    );

    expect(match.isMatch).toBe(true);
    expect(match.confidenceScore).toBe(1.0);
    expect(match.matchedProfileId).toBe('existing-profile-1');
  });

  it('should match exact normalized domain with 95% confidence', async () => {
    (prisma.businessProviderRecord.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.businessProfile.findFirst as jest.Mock).mockResolvedValue({
      id: 'existing-domain-profile',
      name: 'Apex Solar Energy Solutions',
      normalizedDomain: 'apexsolar.com',
    });

    const match = await service.findMatch(
      {
        providerCode: 'google_places',
        providerBusinessId: 'ChIJ_new_id',
        name: 'Apex Solar',
        website: 'https://www.apexsolar.com/about-us',
      },
      'org-123',
    );

    expect(match.isMatch).toBe(true);
    expect(match.confidenceScore).toBe(0.95);
    expect(match.matchedProfileId).toBe('existing-domain-profile');
  });

  it('should accurately calculate Jaro-Winkler string similarity', () => {
    const sim1 = service.calculateStringSimilarity('google', 'google');
    expect(sim1).toBe(1.0);

    const sim2 = service.calculateStringSimilarity('martha', 'marhta');
    expect(sim2).toBeGreaterThan(0.9);

    const sim3 = service.calculateStringSimilarity('apple', 'banana');
    expect(sim3).toBeLessThan(0.5);
  });

  it('should normalize company names properly', () => {
    expect(service.normalizeName('Zenith Bank Plc')).toBe('zenithbank');
    expect(service.normalizeName('Apex Solutions Limited')).toBe('apexsolutions');
  });
});
