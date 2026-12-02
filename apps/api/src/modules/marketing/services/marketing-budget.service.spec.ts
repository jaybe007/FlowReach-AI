import { Test, TestingModule } from '@nestjs/testing';
import { MarketingBudgetService } from './marketing-budget.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('MarketingBudgetService', () => {
  let service: MarketingBudgetService;

  const mockPrisma: any = {
    $transaction: jest.fn((cb: any) => cb(mockPrisma)),
    marketingBudgetAllocation: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    marketingCostRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    marketingCampaign: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingBudgetService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingBudgetService>(MarketingBudgetService);
  });

  describe('createBudgetAllocation', () => {
    it('should create budget allocation record', async () => {
      mockPrisma.marketingBudgetAllocation.create.mockResolvedValue({
        id: 'alloc-1',
        period: '2026-Q4',
        allocatedAmount: 25000,
      });

      const res = await service.createBudgetAllocation('org-1', {
        fiscalPeriod: '2026-Q4',
        allocatedAmount: 25000,
        alertThresholdPercent: 80,
      });

      expect(res.id).toBe('alloc-1');
      expect(mockPrisma.marketingBudgetAllocation.create).toHaveBeenCalled();
    });
  });

  describe('recordCost', () => {
    it('should create cost record and increment campaign spend', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({
        id: 'camp-1',
        currency: 'USD',
      });
      mockPrisma.marketingCostRecord.create.mockResolvedValue({
        id: 'cost-1',
        amount: 450,
      });

      const res = await service.recordCost('org-1', {
        campaignId: 'camp-1',
        costCategory: 'ad_spend',
        amount: 450,
        vendorOrProvider: 'Google Ads',
      });

      expect(res.id).toBe('cost-1');
      expect(mockPrisma.marketingCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'camp-1' },
          data: expect.objectContaining({ actualSpend: { increment: 450 } }),
        }),
      );
    });
  });

  describe('getBudgetUtilization', () => {
    it('should detect when campaign spend triggers alert threshold', async () => {
      mockPrisma.marketingBudgetAllocation.findMany.mockResolvedValue([
        {
          id: 'alloc-1',
          period: '2026-Q4',
          campaignId: 'c1',
          allocatedAmount: 10000,
          alertThresholdPercent: 80,
          currency: 'USD',
          campaign: { name: 'Q4 Promo', actualSpend: 8500 }, // 85% > 80% threshold
        },
      ]);
      mockPrisma.marketingCostRecord.findMany.mockResolvedValue([
        { amount: 8500 },
      ]);

      const res = await service.getBudgetUtilization('org-1');
      expect(res.utilizationPercent).toBe(85);
      expect(res.allocations[0].isAlertTriggered).toBe(true);
    });
  });
});
