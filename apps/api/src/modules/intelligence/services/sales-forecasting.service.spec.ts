import { Test, TestingModule } from '@nestjs/testing';
import { SalesForecastingService } from './sales-forecasting.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('SalesForecastingService', () => {
  let service: SalesForecastingService;

  const mockPrisma = {
    salesOpportunity: {
      findMany: jest.fn(),
    },
    aiForecastRun: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesForecastingService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SalesForecastingService>(SalesForecastingService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('runForecast', () => {
    it('should generate conservative, expected, and optimistic scenarios', async () => {
      mockPrisma.salesOpportunity.findMany.mockImplementation(({ where }) => {
        if (where?.status === 'won') {
          return Promise.resolve([
            { id: 'won-1', estimatedValue: 100000, closedAt: new Date() },
          ]);
        }
        return Promise.resolve([
          { id: 'opp-1', estimatedValue: 50000, winProbability: 70, stage: { winProbability: 70 } },
          { id: 'opp-2', estimatedValue: 120000, winProbability: 85, stage: { winProbability: 85 } },
        ]);
      });

      mockPrisma.aiForecastRun.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'fc-1',
          ...data,
          results: data.results?.create ?? [],
        }),
      );

      const result = await service.runForecast('org-1', 'monthly', 3);

      expect(result).toBeDefined();
      expect(result.expectedValue).toBeGreaterThan(0);
      expect(result.conservativeValue).toBeLessThanOrEqual(result.expectedValue);
      expect(result.optimisticValue).toBeGreaterThanOrEqual(result.expectedValue);
      expect(result.confidenceLevel).toBeGreaterThan(0);
      expect(mockPrisma.aiForecastRun.create).toHaveBeenCalled();
    });
  });
});
