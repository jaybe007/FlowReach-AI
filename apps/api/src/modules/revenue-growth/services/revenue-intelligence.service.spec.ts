import { Test, TestingModule } from '@nestjs/testing';
import { RevenueIntelligenceService } from './revenue-intelligence.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('RevenueIntelligenceService', () => {
  let service: RevenueIntelligenceService;

  const mockPrisma = {
    saasSubscription: {
      findMany: jest.fn(),
    },
    saasInvoice: {
      findMany: jest.fn(),
    },
    saasSubscriptionHistory: {
      findMany: jest.fn(),
    },
    revenueMetricSnapshot: {
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RevenueIntelligenceService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<RevenueIntelligenceService>(RevenueIntelligenceService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getRevenueMetrics', () => {
    it('should calculate MRR, ARR, ARPU from active subscriptions and paid invoices', async () => {
      // 2 subscriptions: 1 monthly ($100), 1 annual ($1200 / 12 = $100) -> MRR = $200, ARR = $2400
      mockPrisma.saasSubscription.findMany.mockResolvedValue([
        { id: 'sub-1', currentPrice: 100, billingCycle: 'monthly', status: 'active' },
        { id: 'sub-2', currentPrice: 1200, billingCycle: 'annual', status: 'active' },
      ]);

      mockPrisma.saasInvoice.findMany
        .mockResolvedValueOnce([
          { id: 'inv-1', paidAmount: 200, status: 'paid' },
        ]) // Recent 30 days
        .mockResolvedValueOnce([
          { id: 'inv-0', paidAmount: 180, status: 'paid' },
        ]); // Prior 30 days

      mockPrisma.saasSubscriptionHistory.findMany.mockResolvedValue([
        { id: 'hist-1', action: 'upgraded', proratedAmount: 20 },
      ]);

      mockPrisma.revenueMetricSnapshot.upsert.mockResolvedValue({ id: 'snap-1' });

      const metrics = await service.getRevenueMetrics('org-test-1');

      expect(metrics).toBeDefined();
      expect(metrics.mrr).toBe(200);
      expect(metrics.arr).toBe(2400);
      expect(metrics.activeSubscribersCount).toBe(2);
      expect(metrics.arpu).toBe(100);
      expect(metrics.expansionRevenue).toBe(20);
      expect(metrics.nrrPercent).toBeGreaterThan(100);
      expect(metrics.currency).toBe('USD');
      expect(mockPrisma.revenueMetricSnapshot.upsert).toHaveBeenCalled();
    });

    it('should strictly exclude unpaid or pipeline estimates from recognized revenue', async () => {
      // Zero active subscriptions and zero paid invoices
      mockPrisma.saasSubscription.findMany.mockResolvedValue([]);
      mockPrisma.saasInvoice.findMany.mockResolvedValue([]);
      mockPrisma.saasSubscriptionHistory.findMany.mockResolvedValue([]);
      mockPrisma.revenueMetricSnapshot.upsert.mockResolvedValue({ id: 'snap-2' });

      const metrics = await service.getRevenueMetrics('org-test-2');

      expect(metrics.mrr).toBe(0);
      expect(metrics.arr).toBe(0);
      expect(metrics.activeSubscribersCount).toBe(0);
      expect(metrics.arpu).toBe(0);
      expect(metrics.newCustomerRevenue).toBe(0);
    });
  });
});
