import { Test, TestingModule } from '@nestjs/testing';
import { MarketingAttributionService } from './marketing-attribution.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { MARKETING_ATTRIBUTION_MODEL, MARKETING_CHANNEL } from '@flowreach/shared';

describe('MarketingAttributionService', () => {
  let service: MarketingAttributionService;

  const mockPrisma = {
    marketingCampaign: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    marketingAttributionEvent: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    salesOpportunity: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketingAttributionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarketingAttributionService>(MarketingAttributionService);
  });

  describe('recordTouchpoint', () => {
    it('should create an attribution event and increment campaign revenue', async () => {
      mockPrisma.marketingCampaign.findFirst.mockResolvedValue({ id: 'camp-1' });
      mockPrisma.marketingAttributionEvent.create.mockResolvedValue({ id: 'attr-1' });

      const res = await service.recordTouchpoint('org-1', {
        campaignId: 'camp-1',
        touchpointType: 'deal_closed',
        channel: MARKETING_CHANNEL.EMAIL,
        attributedRevenue: 5000,
      });

      expect(res.id).toBe('attr-1');
      expect(mockPrisma.marketingCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'camp-1' },
          data: expect.objectContaining({
            revenueAttributed: { increment: 5000 },
          }),
        }),
      );
    });
  });

  describe('calculateOpportunityAttribution', () => {
    it('should calculate linear weight evenly across 3 touchpoints', async () => {
      mockPrisma.marketingAttributionEvent.findMany.mockResolvedValue([
        { id: 't1', campaignId: 'c1', channel: 'email', campaign: { name: 'Campaign 1' } },
        { id: 't2', campaignId: 'c2', channel: 'linkedin', campaign: { name: 'Campaign 2' } },
        { id: 't3', campaignId: 'c3', channel: 'whatsapp', campaign: { name: 'Campaign 3' } },
      ]);
      mockPrisma.salesOpportunity.findUnique.mockResolvedValue({ estimatedValue: 3000 });

      const res = await service.calculateOpportunityAttribution(
        'org-1',
        'opp-1',
        MARKETING_ATTRIBUTION_MODEL.LINEAR,
      );

      expect(res.totalTouchpoints).toBe(3);
      expect(res.allocations![0].allocatedRevenue).toBe(1000);
      expect(res.allocations![1].allocatedRevenue).toBe(1000);
      expect(res.allocations![2].allocatedRevenue).toBe(1000);
    });

    it('should allocate 100% to first touchpoint under FIRST_TOUCH model', async () => {
      mockPrisma.marketingAttributionEvent.findMany.mockResolvedValue([
        { id: 't1', campaignId: 'c1', channel: 'email', campaign: { name: 'Campaign 1' } },
        { id: 't2', campaignId: 'c2', channel: 'whatsapp', campaign: { name: 'Campaign 2' } },
      ]);
      mockPrisma.salesOpportunity.findUnique.mockResolvedValue({ estimatedValue: 10000 });

      const res = await service.calculateOpportunityAttribution(
        'org-1',
        'opp-1',
        MARKETING_ATTRIBUTION_MODEL.FIRST_TOUCH,
      );

      expect(res.allocations![0].weight).toBe(1);
      expect(res.allocations![0].allocatedRevenue).toBe(10000);
      expect(res.allocations![1].weight).toBe(0);
      expect(res.allocations![1].allocatedRevenue).toBe(0);
    });
  });

  describe('getAttributionSummary', () => {
    it('should compute ROMI and ROAS multiples correctly', async () => {
      mockPrisma.marketingCampaign.findMany.mockResolvedValue([
        { id: 'c1', name: 'C1', actualSpend: 2000, revenueAttributed: 8000 },
      ]);

      const summary = await service.getAttributionSummary('org-1');
      expect(summary.totalSpend).toBe(2000);
      expect(summary.totalAttributedRevenue).toBe(8000);
      expect(summary.romiPercent).toBe(300); // (8000 - 2000) / 2000 * 100 = 300%
      expect(summary.roasMultiple).toBe(4); // 8000 / 2000 = 4x
    });
  });
});
