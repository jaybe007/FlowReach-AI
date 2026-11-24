import { Test, TestingModule } from '@nestjs/testing';
import { AnomalyDetectionService } from './anomaly-detection.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AnomalyDetectionService', () => {
  let service: AnomalyDetectionService;

  const mockPrisma = {
    salesOpportunity: {
      count: jest.fn(),
    },
    aiAgentExecution: {
      findMany: jest.fn(),
    },
    aiAnomalyEvent: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnomalyDetectionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AnomalyDetectionService>(AnomalyDetectionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('runScan', () => {
    it('should detect sales pipeline anomaly when open deals count is well below baseline', async () => {
      mockPrisma.salesOpportunity.count.mockResolvedValue(5); // Baseline is 18, so 5 < 18 * 0.6 = 10.8
      mockPrisma.aiAgentExecution.findMany.mockResolvedValue([]);

      mockPrisma.aiAnomalyEvent.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'anom-1',
          ...data,
          detectedAt: new Date(),
        }),
      );

      const anomalies = await service.runScan('org-1', 'sales');

      expect(anomalies).toHaveLength(1);
      expect(anomalies[0].domain).toBe('sales');
      expect(anomalies[0].severity).toBe('warning');
      expect(anomalies[0].anomalyValue).toBe(5);
      expect(mockPrisma.aiAnomalyEvent.create).toHaveBeenCalled();
    });

    it('should return empty list when telemetry matches expected baseline', async () => {
      mockPrisma.salesOpportunity.count.mockResolvedValue(22); // Healthy volume
      mockPrisma.aiAgentExecution.findMany.mockResolvedValue([]);

      const anomalies = await service.runScan('org-1', 'sales');

      expect(anomalies).toHaveLength(0);
      expect(mockPrisma.aiAnomalyEvent.create).not.toHaveBeenCalled();
    });
  });
});
