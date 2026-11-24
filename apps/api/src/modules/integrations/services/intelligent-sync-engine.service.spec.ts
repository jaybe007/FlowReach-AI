import { Test, TestingModule } from '@nestjs/testing';
import { IntelligentSyncEngineService } from './intelligent-sync-engine.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';

describe('IntelligentSyncEngineService', () => {
  let service: IntelligentSyncEngineService;

  const mockPrisma = {
    enterpriseIntegrationAccount: {
      findFirst: jest.fn(),
    },
    integrationTransformationRule: {
      findMany: jest.fn(),
    },
    integrationSyncConflict: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    integrationUsageMeterRecord: {
      upsert: jest.fn(),
    },
  };

  const mockConnector = {
    syncData: jest.fn(),
  };

  const mockConnectorRegistry = {
    decryptCredentials: jest.fn().mockReturnValue({ accessToken: 'valid' }),
    getConnector: jest.fn().mockReturnValue(mockConnector),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IntelligentSyncEngineService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConnectorRegistryService, useValue: mockConnectorRegistry },
      ],
    }).compile();

    service = module.get<IntelligentSyncEngineService>(IntelligentSyncEngineService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executeSync', () => {
    it('should execute synchronization and update usage meter', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue({
        id: 'acc-1',
        organisationId: 'org-1',
        providerKey: 'salesforce',
        accountIdentifier: 'primary',
        encryptedCredentials: 'enc',
      });

      mockPrisma.integrationTransformationRule.findMany.mockResolvedValue([]);
      mockConnector.syncData.mockResolvedValue({
        recordsProcessed: 10,
        recordsSuccess: 10,
        recordsFailed: 0,
      });

      mockPrisma.integrationUsageMeterRecord.upsert.mockResolvedValue({ id: 'meter-1' });

      const result = await service.executeSync({
        organisationId: 'org-1',
        accountId: 'acc-1',
        entityType: 'lead',
        direction: 'inbound',
      });

      expect(result.success).toBe(true);
      expect(result.recordsSynced).toBe(10);
      expect(result.recordsFailed).toBe(0);
      expect(mockPrisma.integrationUsageMeterRecord.upsert).toHaveBeenCalled();
    });

    it('should record a conflict when manual_review conflict policy is specified', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue({
        id: 'acc-1',
        organisationId: 'org-1',
        providerKey: 'hubspot',
        accountIdentifier: 'primary',
        encryptedCredentials: 'enc',
      });

      mockPrisma.integrationTransformationRule.findMany.mockResolvedValue([]);
      mockConnector.syncData.mockResolvedValue({
        recordsProcessed: 5,
        recordsSuccess: 5,
        recordsFailed: 0,
      });

      mockPrisma.integrationSyncConflict.create.mockResolvedValue({ id: 'conflict-1' });
      mockPrisma.integrationUsageMeterRecord.upsert.mockResolvedValue({ id: 'meter-1' });

      const result = await service.executeSync({
        organisationId: 'org-1',
        accountId: 'acc-1',
        entityType: 'contact',
        direction: 'inbound',
        conflictPolicy: 'manual_review',
      });

      expect(result.conflictsDetected).toBe(1);
      expect(mockPrisma.integrationSyncConflict.create).toHaveBeenCalled();
    });
  });

  describe('resolveConflict', () => {
    it('should update conflict resolution status', async () => {
      mockPrisma.integrationSyncConflict.findFirst.mockResolvedValue({
        id: 'conf-1',
        organisationId: 'org-1',
        sourceValue: { name: 'Source Name' },
        targetValue: { name: 'Target Name' },
      });

      mockPrisma.integrationSyncConflict.update.mockResolvedValue({ id: 'conf-1' });

      const res = await service.resolveConflict('org-1', 'conf-1', 'source_wins');

      expect(res.success).toBe(true);
      expect(mockPrisma.integrationSyncConflict.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'conf-1' },
          data: expect.objectContaining({ resolutionStatus: 'resolved', appliedPolicy: 'source_wins' }),
        }),
      );
    });
  });
});
