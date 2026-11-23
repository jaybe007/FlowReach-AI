import { Test, TestingModule } from '@nestjs/testing';
import { LeadsService } from './leads.service';
import { PipelinesService } from '../pipelines/pipelines.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('LeadsService', () => {
  let service: LeadsService;
  let prisma: any;

  const mockOrgId = 'org-current-cloud-1';
  const mockOtherOrgId = 'org-competitor-99';
  const mockUserId = 'user-rep-1';

  const mockStage1 = {
    id: 'stage-new-1',
    pipelineId: 'pipe-1',
    name: 'New Lead',
    code: 'NEW_LEAD',
    orderIndex: 0,
    winProbability: 10,
    isWon: false,
    isLost: false,
  };

  const mockStage2 = {
    id: 'stage-qualified-2',
    pipelineId: 'pipe-1',
    name: 'Qualified',
    code: 'QUALIFIED',
    orderIndex: 2,
    winProbability: 40,
    isWon: false,
    isLost: false,
  };

  const mockPipeline = {
    id: 'pipe-1',
    organisationId: mockOrgId,
    name: 'B2B Sales Pipeline',
    code: 'DEFAULT_SALES',
    isDefault: true,
    stages: [mockStage1, mockStage2],
  };

  const mockLead = {
    id: 'lead-1',
    organisationId: mockOrgId,
    pipelineId: 'pipe-1',
    stageId: 'stage-new-1',
    title: 'Acme Global Deals',
    businessName: 'Acme Global Ltd',
    businessEmail: 'contact@acmeglobal.com',
    businessPhone: '+2348011223344',
    website: 'https://acmeglobal.com',
    industry: 'Commercial Real Estate',
    countryCode: 'NG',
    city: 'Lagos',
    source: 'manual',
    status: 'open',
    priority: 'high',
    leadScore: 75,
    scoreClassification: 'good',
    estimatedValue: 25000,
    currency: 'USD',
    assignedUserId: mockUserId,
    createdById: mockUserId,
    isSuppressed: false,
    stage: mockStage1,
    pipeline: mockPipeline,
    contacts: [],
    tasks: [],
    timeline: [],
    stageHistory: [],
  };

  beforeEach(async () => {
    prisma = {
      salesPipeline: {
        findFirst: jest.fn().mockResolvedValue(mockPipeline),
      },
      pipelineStage: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'stage-qualified-2') return Promise.resolve(mockStage2);
          if (where.id === 'stage-new-1') return Promise.resolve(mockStage1);
          return Promise.resolve(mockStage1);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'stage-qualified-2') return Promise.resolve(mockStage2);
          if (where.id === 'stage-new-1') return Promise.resolve(mockStage1);
          return Promise.resolve(mockStage1);
        }),
      },
      organisationMember: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'mem-1',
          organisationId: mockOrgId,
          userId: mockUserId,
        }),
      },
      leadContact: {
        create: jest.fn().mockResolvedValue({ id: 'contact-1' }),
      },
      crmNotification: {
        create: jest.fn().mockResolvedValue({ id: 'notif-1' }),
      },
      lead: {
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'lead-new', ...data })),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if ((where.id === 'lead-1' || where.id === 'lead-new') && where.organisationId === mockOrgId) {
            return Promise.resolve({ ...mockLead, id: where.id });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([mockLead]),
        count: jest.fn().mockResolvedValue(1),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ ...mockLead, ...data })),
        delete: jest.fn().mockResolvedValue(mockLead),
      },
      businessProfile: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'biz-1',
          organisationId: mockOrgId,
          name: 'Discovered Logistics Ltd',
          officialEmail: 'info@discoveredlogistics.com',
          primaryPhone: '+234800000000',
          website: 'https://discoveredlogistics.com',
          city: 'Lagos',
          countryCode: 'NG',
          primaryCategoryCode: 'LOGISTICS',
        }),
      },
      leadStageHistory: {
        create: jest.fn().mockResolvedValue({ id: 'hist-1' }),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({ id: 'hist-1' }),
      },
      customerInteraction: {
        create: jest.fn().mockResolvedValue({ id: 'inter-1' }),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue({
          id: mockUserId,
          organisationId: mockOrgId,
          firstName: 'Amara',
          lastName: 'Okeke',
        }),
      },
      membership: {
        findMany: jest.fn().mockResolvedValue([
          { userId: 'user-rep-1', user: { id: 'user-rep-1', firstName: 'Rep1' } },
          { userId: 'user-rep-2', user: { id: 'user-rep-2', firstName: 'Rep2' } },
        ]),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(prisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: PipelinesService,
          useValue: {
            ensureDefaultPipeline: jest.fn().mockResolvedValue(mockPipeline),
          },
        },
      ],
    }).compile();

    service = module.get<LeadsService>(LeadsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new lead attached to default pipeline and stage', async () => {
      const res = await service.create(mockOrgId, mockUserId, {
        title: 'New Opportunity',
        businessName: 'Beta Energy Ltd',
        businessEmail: 'sales@betaenergy.com',
        estimatedValue: 12000,
        priority: 'high',
      });

      expect(res).toBeDefined();
      expect(prisma.lead.create).toHaveBeenCalled();
      expect(prisma.customerInteraction.create).toHaveBeenCalled();
    });
  });

  describe('convertFromDiscovery', () => {
    it('should convert a Phase 2 BusinessProfile into a CRM Lead', async () => {
      const res = await service.convertFromDiscovery(mockOrgId, mockUserId, {
        businessProfileId: 'biz-1',
        estimatedValue: 35000,
      });

      expect(res).toBeDefined();
      expect(prisma.businessProfile.findFirst).toHaveBeenCalledWith({
        where: { id: 'biz-1', organisationId: mockOrgId },
      });
      expect(prisma.lead.create).toHaveBeenCalled();
    });

    it('should return existing lead idempotently if profile is already converted to lead', async () => {
      prisma.lead.findFirst.mockResolvedValueOnce(mockLead);

      const res = await service.convertFromDiscovery(mockOrgId, mockUserId, {
        businessProfileId: 'biz-1',
      });

      expect(res).toBeDefined();
      expect(res.id).toBe('lead-1');
    });
  });

  describe('changeStage', () => {
    it('should change lead stage and record audit stage transition', async () => {
      const res = await service.changeStage(mockOrgId, mockUserId, 'lead-1', {
        toStageId: 'stage-qualified-2',
        reason: 'Passed budget & decision maker qualification',
      });

      expect(res).toBeDefined();
      expect(prisma.lead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'lead-1' },
          data: expect.objectContaining({ stageId: 'stage-qualified-2' }),
        }),
      );
      expect(prisma.leadStageHistory.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if lead belongs to another organization (tenant isolation)', async () => {
      await expect(
        service.changeStage(mockOtherOrgId, mockUserId, 'lead-1', {
          toStageId: 'stage-qualified-2',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('assignLead', () => {
    it('should assign lead to specified team member', async () => {
      const res = await service.assignLead(mockOrgId, mockUserId, 'lead-1', {
        assignedUserId: 'user-rep-1',
      });

      expect(res).toBeDefined();
      expect(prisma.lead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'lead-1' },
          data: expect.objectContaining({ assignedUserId: 'user-rep-1' }),
        }),
      );
    });
  });
});
