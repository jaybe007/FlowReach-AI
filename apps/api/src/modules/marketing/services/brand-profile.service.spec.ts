import { Test, TestingModule } from '@nestjs/testing';
import { BrandProfileService } from './brand-profile.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('BrandProfileService', () => {
  let service: BrandProfileService;

  const mockPrisma = {
    marketingBrandProfile: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    organisation: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandProfileService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<BrandProfileService>(BrandProfileService);
  });

  describe('getOrCreateBrandProfile', () => {
    it('should return existing profile if present', async () => {
      mockPrisma.marketingBrandProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        brandName: 'Cloud Current',
      });

      const res = await service.getOrCreateBrandProfile('org-1');
      expect(res.brandName).toBe('Cloud Current');
    });

    it('should create default profile if none exists', async () => {
      mockPrisma.marketingBrandProfile.findUnique.mockResolvedValue(null);
      mockPrisma.organisation.findUnique.mockResolvedValue({ name: 'Acme Corp' });
      mockPrisma.marketingBrandProfile.create.mockResolvedValue({
        id: 'prof-new',
        brandName: 'Acme Corp',
      });

      const res = await service.getOrCreateBrandProfile('org-1');
      expect(res.brandName).toBe('Acme Corp');
    });
  });

  describe('validateContentAgainstBrandVoice', () => {
    it('should detect prohibited spam words', async () => {
      mockPrisma.marketingBrandProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        restrictedVocabulary: ['wire funds now', 'make money fast'],
      });

      const check = await service.validateContentAgainstBrandVoice(
        'org-1',
        'Click here and make money fast with our tool!',
      );

      expect(check.isValid).toBe(false);
      expect(check.violations).toContain('make money fast');
    });

    it('should pass clean compliant copy', async () => {
      mockPrisma.marketingBrandProfile.findUnique.mockResolvedValue({
        id: 'prof-1',
        restrictedVocabulary: ['wire funds now', 'make money fast'],
      });

      const check = await service.validateContentAgainstBrandVoice(
        'org-1',
        'Discover how our autonomous analytics platform streamlines your sales pipeline.',
      );

      expect(check.isValid).toBe(true);
      expect(check.violations.length).toBe(0);
    });
  });
});
