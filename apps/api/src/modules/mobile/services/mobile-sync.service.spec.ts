import { Test, TestingModule } from '@nestjs/testing';
import { MobileSyncService } from './mobile-sync.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('MobileSyncService', () => {
  let service: MobileSyncService;

  const mockPrisma = {
    mobileDevice: {
      findFirst: jest.fn(),
    },
    mobileSyncJob: {
      create: jest.fn(),
      update: jest.fn(),
    },
    mobileOfflineDraft: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    salesPipeline: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    lead: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileSyncService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MobileSyncService>(MobileSyncService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('processBatch', () => {
    it('should process new lead creation offline draft successfully', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue({ id: 'dev-1', deviceId: 'hw-1' });
      mockPrisma.mobileSyncJob.create.mockResolvedValue({ id: 'job-1' });
      mockPrisma.mobileSyncJob.update.mockResolvedValue({ id: 'job-1', status: 'completed' });
      mockPrisma.mobileOfflineDraft.findUnique.mockResolvedValue(null);

      mockPrisma.salesPipeline.findFirst.mockResolvedValue({
        id: 'pipe-1',
        stages: [{ id: 'stg-1' }],
      });

      mockPrisma.lead.create.mockResolvedValue({ id: 'lead-new-1' });
      mockPrisma.mobileOfflineDraft.upsert.mockResolvedValue({ id: 'draft-1', syncStatus: 'synced' });

      const batchDto = {
        deviceId: 'hw-1',
        drafts: [
          {
            clientDraftId: 'draft-uuid-001',
            entityType: 'lead' as any,
            action: 'create' as any,
            draftPayload: {
              businessName: 'Acme Global Transport',
              score: 82,
              status: 'open',
            },
            clientCreatedAt: new Date().toISOString(),
          },
        ],
      };

      const result = await service.processBatch('usr-1', 'org-1', batchDto);

      expect(result.jobId).toBe('job-1');
      expect(result.syncedCount).toBe(1);
      expect(result.conflictCount).toBe(0);
      expect(result.failedCount).toBe(0);
      expect(mockPrisma.lead.create).toHaveBeenCalled();
    });

    it('should detect conflict when server record was updated after clientCreatedAt', async () => {
      mockPrisma.mobileDevice.findFirst.mockResolvedValue({ id: 'dev-1', deviceId: 'hw-1' });
      mockPrisma.mobileSyncJob.create.mockResolvedValue({ id: 'job-2' });
      mockPrisma.mobileSyncJob.update.mockResolvedValue({ id: 'job-2', status: 'completed' });
      mockPrisma.mobileOfflineDraft.findUnique.mockResolvedValue(null);

      const clientTime = new Date('2026-11-20T10:00:00Z');
      const serverUpdatedTime = new Date('2026-11-20T12:00:00Z'); // Later than client!

      mockPrisma.lead.findUnique.mockResolvedValue({
        id: 'lead-existing',
        updatedAt: serverUpdatedTime,
      });
      mockPrisma.mobileOfflineDraft.upsert.mockResolvedValue({ id: 'draft-2', syncStatus: 'conflict' });

      const batchDto = {
        deviceId: 'hw-1',
        drafts: [
          {
            clientDraftId: 'draft-uuid-002',
            entityType: 'lead' as any,
            action: 'update' as any,
            draftPayload: {
              id: 'lead-existing',
              businessName: 'Acme Conflicted',
            },
            clientCreatedAt: clientTime.toISOString(),
          },
        ],
      };

      const result = await service.processBatch('usr-1', 'org-1', batchDto);

      expect(result.conflictCount).toBe(1);
      expect(result.syncedCount).toBe(0);
      expect(result.results[0].syncStatus).toBe('conflict');
      expect(result.results[0].conflictReason).toContain('Lead was updated on server');
    });
  });

  describe('resolveConflict', () => {
    it('should resolve conflict using server_wins by discarding client changes', async () => {
      mockPrisma.mobileOfflineDraft.findFirst.mockResolvedValue({
        id: 'draft-1',
        clientDraftId: 'draft-uuid-001',
        userId: 'usr-1',
      });
      mockPrisma.mobileOfflineDraft.update.mockResolvedValue({
        id: 'draft-1',
        syncStatus: 'synced',
      });

      const res = await service.resolveConflict('usr-1', 'draft-1', 'server_wins');
      expect(res.syncStatus).toBe('synced');
      expect(mockPrisma.mobileOfflineDraft.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            conflictReason: 'Resolved by accepting server version',
          }),
        }),
      );
    });
  });
});
