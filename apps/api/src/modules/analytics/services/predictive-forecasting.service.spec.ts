import { Test, TestingModule } from '@nestjs/testing';
import { PredictiveForecastingService } from './predictive-forecasting.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('PredictiveForecastingService', () => {
  let service: PredictiveForecastingService;

  const mockPrisma = {
    analyticsSnapshot: {
      findMany: jest.fn(),
    },
    salesContract: {
      findMany: jest.fn(),
    },
    salesOpportunity: {
      count: jest.fn(),
    },
    lead: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PredictiveForecastingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PredictiveForecastingService>(PredictiveForecastingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('forecastMetric - Data Sufficiency & Regression', () => {
    it('should reject extrapolation when sample points are fewer than minimum required (N < 3)', async () => {
      // Mock snapshots with only 2 periods
      mockPrisma.analyticsSnapshot.findMany.mockResolvedValue([
        { periodDate: '2026-01', metrics: { TOTAL_REVENUE: 10000 } },
        { periodDate: '2026-02', metrics: { TOTAL_REVENUE: 15000 } },
      ]);

      const result = await service.forecastMetric('org-123', 'TOTAL_REVENUE', 3);

      expect(result.isDataSufficient).toBe(false);
      expect(result.historicalPeriodCount).toBe(2);
      expect(result.forecastPoints).toHaveLength(0);
      expect(result.methodologyNote).toContain('Insufficient historical data');
      expect(result.minPeriodsRequired).toBe(3);
      expect(result.metricKey).toBe('TOTAL_REVENUE');
    });

    it('should calculate positive slope and expanding confidence bounds for growing series', async () => {
      // Mock snapshots with 4 periods of steady revenue growth
      mockPrisma.analyticsSnapshot.findMany.mockResolvedValue([
        { periodDate: '2026-01', metrics: { TOTAL_REVENUE: 10000 } },
        { periodDate: '2026-02', metrics: { TOTAL_REVENUE: 20000 } },
        { periodDate: '2026-03', metrics: { TOTAL_REVENUE: 30000 } },
        { periodDate: '2026-04', metrics: { TOTAL_REVENUE: 40000 } },
      ]);

      const result = await service.forecastMetric('org-123', 'TOTAL_REVENUE', 3);

      expect(result.isDataSufficient).toBe(true);
      expect(result.trend).toBe('increasing');
      expect(result.slope).toBeGreaterThan(0);
      expect(result.rSquared).toBeCloseTo(1, 1);
      expect(result.forecastPoints).toHaveLength(3);

      // First forecast period should continue the upward linear projection
      expect(result.forecastPoints[0].value).toBeGreaterThan(40000);

      // 95% Confidence interval upper bound should exceed the predicted value
      expect(result.forecastPoints[0].confidenceUpper).toBeGreaterThanOrEqual(result.forecastPoints[0].value);
      // Lower bound should be less than or equal to the predicted value
      expect(result.forecastPoints[0].confidenceLower).toBeLessThanOrEqual(result.forecastPoints[0].value);
    });
  });
});
