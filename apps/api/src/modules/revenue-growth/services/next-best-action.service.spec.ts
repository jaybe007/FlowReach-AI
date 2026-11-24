import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NextBestActionService } from './next-best-action.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('NextBestActionService', () => {
  let service: NextBestActionService;

  const mockPrisma = {
    salesActionRecommendation: {
      findMany: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NextBestActionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<NextBestActionService>(NextBestActionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getNextBestActions', () => {
    it('should return active actions ordered by priority and createdAt', async () => {
      mockPrisma.salesActionRecommendation.findMany.mockResolvedValue([
        {
          id: 'act-1',
          organisationId: 'org-1',
          entityType: 'opportunity',
          entityId: 'opp-1',
          actionType: 'schedule_demo',
          priority: 'urgent',
          title: 'Schedule Enterprise Security Deep-Dive',
          reason: 'Win probability 78%',
          evidence: ['Telemetry signal 1'],
          expectedBenefit: 'Accelerates deal velocity',
          confidenceScore: 0.92,
          draftContent: 'Sample draft content',
          status: 'active',
          createdAt: new Date(),
        },
      ]);

      const actions = await service.getNextBestActions('org-1');

      expect(actions).toBeDefined();
      expect(actions.length).toBe(1);
      expect(actions[0].priority).toBe('urgent');
      expect(actions[0].title).toContain('Schedule Enterprise Security Deep-Dive');
    });

    it('should generate seed recommendations when no active actions exist', async () => {
      mockPrisma.salesActionRecommendation.findMany
        .mockResolvedValueOnce([]) // First check empty
        .mockResolvedValueOnce([
          {
            id: 'act-seed-1',
            organisationId: 'org-1',
            entityType: 'opportunity',
            entityId: 'opp-seed',
            actionType: 'send_proposal',
            priority: 'urgent',
            title: 'Send Closing Contract Draft',
            reason: 'Negotiation phase reached',
            evidence: ['Contract requested'],
            expectedBenefit: 'Closes deal',
            confidenceScore: 0.88,
            status: 'active',
            createdAt: new Date(),
          },
        ]); // Second check after seeding

      mockPrisma.salesActionRecommendation.create.mockResolvedValue({ id: 'act-seed-1' });

      const actions = await service.getNextBestActions('org-1');

      expect(actions.length).toBe(1);
      expect(mockPrisma.salesActionRecommendation.create).toHaveBeenCalled();
    });
  });

  describe('completeAction', () => {
    it('should update status to completed and append notes', async () => {
      mockPrisma.salesActionRecommendation.findFirst.mockResolvedValue({
        id: 'act-1',
        organisationId: 'org-1',
        entityType: 'customer',
        entityId: 'cust-1',
        actionType: 'initiate_expansion',
        priority: 'high',
        title: 'Review Tier 2 Upgrade',
        reason: 'API limit 90%',
        evidence: ['Quota check'],
        expectedBenefit: '+$1,200 MRR',
        confidenceScore: 0.9,
        draftContent: 'Proposal text',
        status: 'active',
        createdAt: new Date(),
      });

      mockPrisma.salesActionRecommendation.update.mockResolvedValue({
        id: 'act-1',
        organisationId: 'org-1',
        entityType: 'customer',
        entityId: 'cust-1',
        actionType: 'initiate_expansion',
        priority: 'high',
        title: 'Review Tier 2 Upgrade',
        reason: 'API limit 90%',
        evidence: ['Quota check'],
        expectedBenefit: '+$1,200 MRR',
        confidenceScore: 0.9,
        draftContent: 'Proposal text\n[Completion Notes]: Client signed new contract',
        status: 'completed',
        createdAt: new Date(),
      });

      const updated = await service.completeAction('org-1', 'act-1', 'Client signed new contract');

      expect(updated.status).toBe('completed');
      expect(mockPrisma.salesActionRecommendation.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if action does not exist', async () => {
      mockPrisma.salesActionRecommendation.findFirst.mockResolvedValue(null);

      await expect(service.completeAction('org-1', 'act-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
