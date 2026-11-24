import { Test, TestingModule } from '@nestjs/testing';
import { HealthMonitorService } from './health-monitor.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { HealthStatus } from '@flowreach/shared';

describe('HealthMonitorService', () => {
  let service: HealthMonitorService;

  const mockPrisma = {
    $queryRaw: jest.fn(),
    applicationHealthCheck: {
      create: jest.fn().mockResolvedValue({ id: 'check-1' }),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthMonitorService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<HealthMonitorService>(HealthMonitorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return HEALTHY overall status when database query succeeds', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ 1: 1 }]);

    const summary = await service.getSystemHealthSummary();

    expect(summary.overallStatus).toBe(HealthStatus.HEALTHY);
    expect(summary.components.database.status).toBe(HealthStatus.HEALTHY);
    expect(summary.components.api.status).toBe(HealthStatus.HEALTHY);
    expect(summary.metrics.memoryUsedMb).toBeGreaterThan(0);
  });

  it('should return CRITICAL overall status when database fails', async () => {
    mockPrisma.$queryRaw.mockRejectedValue(new Error('Connection refused'));

    const summary = await service.getSystemHealthSummary();

    expect(summary.overallStatus).toBe(HealthStatus.CRITICAL);
    expect(summary.components.database.status).toBe(HealthStatus.CRITICAL);
  });
});
