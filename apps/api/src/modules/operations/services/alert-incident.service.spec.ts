import { Test, TestingModule } from '@nestjs/testing';
import { AlertIncidentService } from './alert-incident.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AlertStatus, IncidentSeverity, IncidentStatus } from '@flowreach/shared';

describe('AlertIncidentService', () => {
  let service: AlertIncidentService;

  const mockPrisma = {
    alertRule: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    operationalAlert: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    incidentRecord: {
      count: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertIncidentService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AlertIncidentService>(AlertIncidentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('acknowledgeAlert', () => {
    it('should acknowledge an active alert', async () => {
      mockPrisma.operationalAlert.findUnique.mockResolvedValue({ id: 'alert-1' });
      mockPrisma.operationalAlert.update.mockResolvedValue({
        id: 'alert-1',
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedBy: 'Engineer1',
      });

      const res = await service.acknowledgeAlert('alert-1', 'Engineer1');
      expect(res.status).toBe(AlertStatus.ACKNOWLEDGED);
      expect(res.acknowledgedBy).toBe('Engineer1');
    });
  });

  describe('createIncident', () => {
    it('should create an incident with sequential identifier', async () => {
      mockPrisma.incidentRecord.count.mockResolvedValue(0);
      mockPrisma.incidentRecord.create.mockResolvedValue({
        id: 'inc-1',
        incidentNumber: 'INC-2026-001',
        title: 'Elevated 5xx Error Rate',
        severity: IncidentSeverity.SEV1_CRITICAL,
        status: IncidentStatus.DETECTED,
      });

      const incident = await service.createIncident({
        title: 'Elevated 5xx Error Rate',
        summary: 'CloudWatch alarm fired for API target group',
        severity: IncidentSeverity.SEV1_CRITICAL,
        affectedServices: ['api', 'alb'],
      });

      expect(incident.incidentNumber).toBe('INC-2026-001');
      expect(incident.severity).toBe(IncidentSeverity.SEV1_CRITICAL);
    });
  });
});
