import { Test, TestingModule } from '@nestjs/testing';
import { PipelinesService } from './pipelines.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('PipelinesService', () => {
  let service: PipelinesService;
  let prisma: any;

  const mockOrgId = 'org-current-cloud-1';

  const mockPipeline = {
    id: 'pipe-1',
    organisationId: mockOrgId,
    name: 'B2B Sales Pipeline',
    code: 'B2B_SALES',
    isDefault: true,
    stages: [
      { id: 's1', name: 'New Lead', orderIndex: 0, _count: { leads: 3 } },
      { id: 's2', name: 'Qualified', orderIndex: 1, _count: { leads: 1 } },
      { id: 's3', name: 'Won', orderIndex: 2, isWon: true, _count: { leads: 0 } },
    ],
  };

  beforeEach(async () => {
    prisma = {
      salesPipeline: {
        findMany: jest.fn().mockResolvedValue([mockPipeline]),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'pipe-1' && where.organisationId === mockOrgId) {
            return Promise.resolve(mockPipeline);
          }
          if (where.isDefault && where.organisationId === mockOrgId) {
            return Promise.resolve(mockPipeline);
          }
          return Promise.resolve(null);
        }),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'pipe-new', ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ ...mockPipeline, ...data })),
        delete: jest.fn().mockResolvedValue(mockPipeline),
      },
      pipelineStage: {
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'stage-new', ...data })),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        delete: jest.fn().mockResolvedValue({ id: 'stage-deleted' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PipelinesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PipelinesService>(PipelinesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all pipelines for the organisation', async () => {
      const res = await service.findAll(mockOrgId);
      expect(res).toBeDefined();
      expect(res.length).toBe(1);
      expect(res[0].name).toBe('B2B Sales Pipeline');
    });
  });

  describe('findById', () => {
    it('should return a specific pipeline with its stages', async () => {
      const res = await service.findById(mockOrgId, 'pipe-1');
      expect(res).toBeDefined();
      expect(res.id).toBe('pipe-1');
    });

    it('should throw NotFoundException if pipeline does not exist in organisation', async () => {
      await expect(service.findById(mockOrgId, 'pipe-unknown')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create pipeline with ordered stages', async () => {
      const res = await service.create(mockOrgId, {
        name: 'Enterprise Outbound',
        code: 'ENTERPRISE_OUTBOUND',
      });

      expect(res).toBeDefined();
      expect(prisma.salesPipeline.create).toHaveBeenCalled();
    });
  });
});
