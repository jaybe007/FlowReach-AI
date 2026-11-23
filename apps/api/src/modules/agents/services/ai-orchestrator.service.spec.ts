import { Test, TestingModule } from '@nestjs/testing';
import { AiOrchestratorService } from './ai-orchestrator.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AgentRegistryService } from './agent-registry.service';
import { AgentToolRegistryService } from './agent-tool-registry.service';
import { AiMemoryService } from './ai-memory.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { RISK_CATEGORIES } from '@flowreach/shared';

describe('AiOrchestratorService', () => {
  let service: AiOrchestratorService;
  let toolRegistry: AgentToolRegistryService;
  let approvalService: ApprovalService;

  const mockPrisma = {
    aiAgentExecution: {
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'exec-1',
          status: 'running',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'exec-1',
          ...data,
          agent: { name: 'Business Discovery Agent' },
          steps: [],
          approvals: [],
        }),
      ),
    },
    aiAgentTask: {
      create: jest.fn().mockResolvedValue({ id: 'task-1' }),
    },
    aiAgentTaskStep: {
      create: jest.fn().mockResolvedValue({ id: 'step-1' }),
    },
    aiUsageRecord: {
      create: jest.fn().mockResolvedValue({ id: 'usage-1' }),
    },
  };

  const mockAgentRegistry = {
    getAgentByKey: jest.fn().mockResolvedValue({
      id: 'agent-1',
      key: 'business_discovery_agent',
      name: 'Business Discovery Agent',
      isEnabled: true,
    }),
  };

  const mockToolRegistry = {
    getTool: jest.fn().mockReturnValue({
      name: 'SearchBusinesses',
      riskCategory: RISK_CATEGORIES.CATEGORY_A_READONLY,
    }),
    executeTool: jest.fn().mockResolvedValue({ totalFound: 15, businesses: [] }),
  };

  const mockMemoryService = {
    setMemory: jest.fn(),
    getMemory: jest.fn(),
  };

  const mockApprovalService = {
    createApproval: jest.fn().mockResolvedValue({ id: 'app-1', status: 'pending' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiOrchestratorService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AgentRegistryService, useValue: mockAgentRegistry },
        { provide: AgentToolRegistryService, useValue: mockToolRegistry },
        { provide: AiMemoryService, useValue: mockMemoryService },
        { provide: ApprovalService, useValue: mockApprovalService },
      ],
    }).compile();

    service = module.get<AiOrchestratorService>(AiOrchestratorService);
    toolRegistry = module.get<AgentToolRegistryService>(AgentToolRegistryService);
    approvalService = module.get<ApprovalService>(ApprovalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should plan and execute a natural business discovery goal', async () => {
    const result = await service.executeGoal('org-1', 'user-1', {
      goal: 'Find 20 technology companies in London',
    });

    expect(mockAgentRegistry.getAgentByKey).toHaveBeenCalledWith('business_discovery_agent', 'org-1');
    expect(toolRegistry.executeTool).toHaveBeenCalledWith(
      'SearchBusinesses',
      'org-1',
      'user-1',
      expect.objectContaining({ limit: 15 }),
    );
    expect(mockPrisma.aiUsageRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organisationId: 'org-1',
          modelUsed: 'gpt-4o-mini',
          requestType: 'agent_task',
        }),
      }),
    );
    expect(result.status).toBe('completed');
  });

  it('should gate Category C actions behind human approval', async () => {
    mockToolRegistry.getTool.mockReturnValueOnce({
      name: 'GenerateEmailDraft',
      riskCategory: RISK_CATEGORIES.CATEGORY_C_HIGH_IMPACT,
    });

    const result = await service.executeGoal('org-1', 'user-1', {
      goal: 'Draft introductory sales email for Acme Corp',
      preferredAgentKey: 'sales_communication_agent',
    });

    expect(approvalService.createApproval).toHaveBeenCalledWith(
      'org-1',
      'user-1',
      expect.objectContaining({
        actionType: 'GenerateEmailDraft',
        riskCategory: RISK_CATEGORIES.CATEGORY_C_HIGH_IMPACT,
      }),
    );
    expect(result.status).toBe('waiting_approval');
  });
});
