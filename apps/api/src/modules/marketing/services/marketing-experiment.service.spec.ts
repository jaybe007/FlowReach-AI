import { Test, TestingModule } from '@nestjs/testing';
import { MarketingExperimentService } from './marketing-experiment.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('MarketingExperimentService', () => {
  let service: MarketingExperimentService;

  const mockPrisma: any = {
    $transaction: jest.fn((cb: any) => cb(mockPrisma)),
    marketingCampaign: {
      findFirst: jest.fn(),
    },
    marketingExperiment: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    marketingExperimentVariant: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    marketingExperimentResult: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingExperimentService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingExperimentService>(MarketingExperimentService);
  });

  describe('createExperiment', () => {
    it('should reject if variant traffic split does not sum to 100%', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({ id: 'camp-1' });

      await expect(
        service.createExperiment('org-1', {
          campaignId: 'camp-1',
          name: 'Subject Line Test',
          hypothesis: 'Urgent tone boosts opens',
          testType: 'subject_line',
          variants: [
            { name: 'Variant A', variantKey: 'A', trafficPercentage: 40, configuration: {} },
            { name: 'Variant B', variantKey: 'B', trafficPercentage: 40, configuration: {} },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create experiment when traffic totals exactly 100%', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({ id: 'camp-1' });
      mockPrisma.marketingExperiment.create.mockResolvedValue({ id: 'exp-1' });

      const res = await service.createExperiment('org-1', {
        campaignId: 'camp-1',
        name: 'Subject Line Test',
        hypothesis: 'Urgent tone boosts opens',
        testType: 'subject_line',
        variants: [
          { name: 'Variant A', variantKey: 'A', trafficPercentage: 50, configuration: {} },
          { name: 'Variant B', variantKey: 'B', trafficPercentage: 50, configuration: {} },
        ],
      });

      expect(res.id).toBe('exp-1');
      expect(mockPrisma.marketingExperimentVariant.create).toHaveBeenCalledTimes(2);
    });
  });

  describe('allocateVariant', () => {
    it('should deterministically assign the same variant to the same recipient on repeated calls', async () => {
      mockPrisma.marketingExperimentVariant.findMany.mockResolvedValue([
        { id: 'var-a', variantKey: 'A', allocationPercent: 50 },
        { id: 'var-b', variantKey: 'B', allocationPercent: 50 },
      ]);

      const assignment1 = await service.allocateVariant('exp-1', 'john.doe@example.com');
      const assignment2 = await service.allocateVariant('exp-1', 'john.doe@example.com');

      expect(assignment1.id).toBe(assignment2.id);
    });
  });

  describe('calculateExperimentResults', () => {
    it('should calculate statistical metrics and evaluate significance', async () => {
      const expData = {
        id: 'exp-1',
        name: 'CTA Test',
        experimentType: 'call_to_action',
        minSampleSize: 100,
        variants: [
          {
            id: 'v1',
            variantKey: 'A',
            name: 'Standard CTA',
            recipientsCount: 500,
            opensCount: 200,
            clicksCount: 30,
            convertedCount: 15, // 3%
          },
          {
            id: 'v2',
            variantKey: 'B',
            name: 'Benefit CTA',
            recipientsCount: 500,
            opensCount: 220,
            clicksCount: 75,
            convertedCount: 45, // 9%
          },
        ],
      };
      mockPrisma.marketingExperiment.findUnique.mockResolvedValue(expData);
      mockPrisma.marketingExperiment.findFirst.mockResolvedValue(expData);

      const results = await service.calculateExperimentResults('exp-1');
      expect(results.statisticalEvaluation.isStatisticallySignificant).toBe(true);
      expect(results.statisticalEvaluation.recommendedWinnerVariantKey).toBe('B');
      expect(results.variants[1].conversionRatePercent).toBe(9);
    });
  });
});
