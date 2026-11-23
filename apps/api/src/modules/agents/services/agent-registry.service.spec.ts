import { Test, TestingModule } from '@nestjs/testing';
import { AgentRegistryService } from './agent-registry.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AgentRegistryService', () => {
  let service: AgentRegistryService;

  const mockPrisma = {
    aiAgent: {
      upsert: jest.fn().mockResolvedValue({ id: 'agent-1' }),
      findMany: jest.fn().mockResolvedValue([
        { id: 'a1', key: 'business_discovery_agent', name: 'Business Discovery Agent', isEnabled: true },
        { id: 'a2', key: 'lead_qualification_agent', name: 'Lead Qualification Agent', isEnabled: true },
      ]),
      findFirst: jest.fn().mockResolvedValue({
        id: 'a1',
        key: 'business_discovery_agent',
        name: 'Business Discovery Agent',
        isEnabled: true,
        tools: [],
      }),
      findUnique: jest.fn().mockResolvedValue({
        id: 'a1',
        key: 'business_discovery_agent',
        isEnabled: true,
      }),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'a1', ...data })),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentRegistryService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AgentRegistryService>(AgentRegistryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should list all agents for organisation', async () => {
    const agents = await service.getAllAgents('org-1');
    expect(agents.length).toBe(2);
    expect(mockPrisma.aiAgent.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ organisationId: 'org-1' }, { organisationId: null }],
        }),
      }),
    );
  });

  it('should retrieve a specific agent by key', async () => {
    const agent = await service.getAgentByKey('business_discovery_agent', 'org-1');
    expect(agent.name).toBe('Business Discovery Agent');
    expect(mockPrisma.aiAgent.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ key: 'business_discovery_agent' }),
      }),
    );
  });

  it('should update agent configuration', async () => {
    const updated = await service.updateAgentConfig('business_discovery_agent', {
      tokenLimitPerRun: 8000,
      executionTimeoutMs: 120000,
    });
    expect(updated.tokenLimitPerRun).toBe(8000);
    expect(updated.executionTimeoutMs).toBe(120000);
  });

  it('should toggle agent status', async () => {
    const toggled = await service.toggleAgentStatus('business_discovery_agent', false);
    expect(toggled.isEnabled).toBe(false);
  });
});
