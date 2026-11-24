import { Test, TestingModule } from '@nestjs/testing';
import { AutonomousExecutionService } from './autonomous-execution.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AutonomousExecutionService', () => {
  let service: AutonomousExecutionService;

  const mockPrisma = {
    aiAutonomyPolicy: {
      findUnique: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    aiAutonomousAction: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutonomousExecutionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AutonomousExecutionService>(AutonomousExecutionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('requestActionExecution', () => {
    it('should block critical action (send_sensitive_email) regardless of level and hold for approval', async () => {
      mockPrisma.aiAutonomyPolicy.findUnique.mockResolvedValue({
        id: 'pol-1',
        organisationId: 'org-1',
        agentCode: 'outreach_agent',
        autonomyLevel: 4, // Even at Level 4!
        allowedAutonomousActions: ['send_sensitive_email'],
        spendingLimitPerDayUsd: 100,
        currentDaySpentUsd: 10,
        requiresHumanOverrideFor: ['send_sensitive_email'],
        isEnabled: true,
        updatedAt: new Date(),
      });

      mockPrisma.aiAutonomousAction.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'act-1', ...data }),
      );

      const result = await service.requestActionExecution({
        organisationId: 'org-1',
        agentCode: 'outreach_agent',
        actionType: 'send_sensitive_email',
        actionPayload: { to: 'ceo@enterprise.com', text: 'Special agreement' },
      });

      expect(result.status).toBe('held_for_approval');
      if ('heldReason' in result) {
        expect(result.heldReason).toContain('critical enterprise risk');
      }
    });

    it('should hold actions for Level 2 (Approval-Based Execution)', async () => {
      mockPrisma.aiAutonomyPolicy.findUnique.mockResolvedValue({
        id: 'pol-2',
        organisationId: 'org-1',
        agentCode: 'crm_agent',
        autonomyLevel: 2,
        allowedAutonomousActions: ['tag_lead_category'],
        spendingLimitPerDayUsd: 50,
        currentDaySpentUsd: 0,
        requiresHumanOverrideFor: [],
        isEnabled: true,
        updatedAt: new Date(),
      });

      mockPrisma.aiAutonomousAction.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'act-2', ...data }),
      );

      const result = await service.requestActionExecution({
        organisationId: 'org-1',
        agentCode: 'crm_agent',
        actionType: 'tag_lead_category',
        actionPayload: { leadId: 'lead-1', tag: 'VIP' },
      });

      expect(result.status).toBe('held_for_approval');
      if ('heldReason' in result) {
        expect(result.heldReason).toContain('Level 2 (Approval-Based)');
      }
    });

    it('should execute safe actions autonomously when Level 3 permits it within budget', async () => {
      mockPrisma.aiAutonomyPolicy.findUnique.mockResolvedValue({
        id: 'pol-3',
        organisationId: 'org-1',
        agentCode: 'discovery_agent',
        autonomyLevel: 3,
        allowedAutonomousActions: ['enrich_prospect_profile'],
        spendingLimitPerDayUsd: 50,
        currentDaySpentUsd: 5,
        requiresHumanOverrideFor: [],
        isEnabled: true,
        updatedAt: new Date(),
      });

      mockPrisma.aiAutonomousAction.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'act-3', ...data }),
      );

      mockPrisma.aiAutonomyPolicy.update.mockResolvedValue({});

      const result = await service.requestActionExecution({
        organisationId: 'org-1',
        agentCode: 'discovery_agent',
        actionType: 'enrich_prospect_profile',
        actionPayload: { businessName: 'TechCorp' },
        estimatedCostUsd: 0.05,
      });

      expect(result.status).toBe('executed');
      expect(mockPrisma.aiAutonomyPolicy.update).toHaveBeenCalled();
    });
  });
});
