import { SecurityIncidentService } from './security-incident.service';
import { SecurityIncidentStatus, SecuritySeverity } from '@flowreach/shared';

describe('SecurityIncidentService (7-Stage Response Lifecycle)', () => {
  let service: SecurityIncidentService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      securityIncident: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      securityIncidentAction: {
        create: jest.fn(),
      },
    };
    service = new SecurityIncidentService(mockPrisma);
  });

  describe('createIncident', () => {
    it('should create incident with DETECTION stage and default SLA', async () => {
      mockPrisma.securityIncident.create.mockResolvedValue({
        id: 'inc-1',
        title: 'Suspected API Token Compromise',
        category: 'unauthorized_access',
        severity: SecuritySeverity.HIGH,
        status: SecurityIncidentStatus.DETECTION,
      });
      mockPrisma.securityIncidentAction.create.mockResolvedValue({});

      const result = await service.createIncident({
        title: 'Suspected API Token Compromise',
        description: 'External IP querying authenticated endpoints with invalid tokens',
        category: 'unauthorized_access' as any,
        severity: SecuritySeverity.HIGH,
      });

      expect(result.id).toBe('inc-1');
      expect(result.status).toBe(SecurityIncidentStatus.DETECTION);
      expect(mockPrisma.securityIncidentAction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actionType: 'INCIDENT_CREATED',
          }),
        }),
      );
    });
  });

  describe('updateIncident (Stage Transition)', () => {
    it('should update containment notes and status when advancing to CONTAINMENT stage', async () => {
      mockPrisma.securityIncident.findUnique.mockResolvedValue({
        id: 'inc-1',
        status: SecurityIncidentStatus.INVESTIGATION,
      });
      mockPrisma.securityIncident.update.mockResolvedValue({
        id: 'inc-1',
        status: SecurityIncidentStatus.CONTAINMENT,
        containmentNotes: 'API keys revoked and target IP blocked in WAF',
      });

      await service.updateIncident('inc-1', {
        status: SecurityIncidentStatus.CONTAINMENT,
        containmentNotes: 'API keys revoked and target IP blocked in WAF',
      });

      expect(mockPrisma.securityIncident.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: SecurityIncidentStatus.CONTAINMENT,
            containmentNotes: 'API keys revoked and target IP blocked in WAF',
          }),
        }),
      );
    });
  });

  describe('evaluateSlaBreaches', () => {
    it('should detect incidents exceeding default SLA and log breach action', async () => {
      const pastDate = new Date(Date.now() - 5 * 60 * 60 * 1000); // 5 hours ago
      mockPrisma.securityIncident.findMany.mockResolvedValue([
        {
          id: 'inc-overdue',
          createdAt: pastDate,
        },
      ]);
      mockPrisma.securityIncidentAction.create.mockResolvedValue({});

      const result = await service.evaluateSlaBreaches();

      expect(result.evaluated).toBe(1);
      expect(result.breached).toBe(1);
      expect(mockPrisma.securityIncidentAction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actionType: 'SLA_BREACH_DETECTED',
          }),
        }),
      );
    });
  });
});
