import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { IntegrationAgentToolsService } from './integration-agent-tools.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConnectorRegistryService } from './connector-registry.service';

describe('IntegrationAgentToolsService', () => {
  let service: IntegrationAgentToolsService;

  const mockPrisma = {
    enterpriseIntegrationAccount: {
      findFirst: jest.fn(),
    },
    aiIntegrationAgentAction: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const mockConnector = {
    executeAction: jest.fn(),
  };

  const mockConnectorRegistry = {
    getConnector: jest.fn().mockReturnValue(mockConnector),
    decryptCredentials: jest.fn().mockReturnValue({ accessToken: 'valid' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IntegrationAgentToolsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ConnectorRegistryService, useValue: mockConnectorRegistry },
      ],
    }).compile();

    service = module.get<IntegrationAgentToolsService>(IntegrationAgentToolsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executeAgentAction', () => {
    it('should permit authorized sales agent to execute crm_create_opportunity and log audit record', async () => {
      mockPrisma.enterpriseIntegrationAccount.findFirst.mockResolvedValue({
        id: 'acc-1',
        organisationId: 'org-1',
        providerKey: 'salesforce',
        status: 'active',
        encryptedCredentials: 'enc',
      });

      mockConnector.executeAction.mockResolvedValue({
        success: true,
        data: { dealId: '006000000000001AAA', status: 'created' },
      });

      mockPrisma.aiIntegrationAgentAction.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'action-1',
          ...data,
          executedAt: new Date(),
        }),
      );

      const action = await service.executeAgentAction({
        organisationId: 'org-1',
        agentCode: 'sales_agent',
        accountId: 'acc-1',
        actionName: 'crm_create_opportunity',
        payload: { name: 'Acme Deal', amount: 50000 },
      });

      expect(action).toBeDefined();
      expect(action.executionStatus).toBe('success');
      expect(action.actionName).toBe('crm_create_opportunity');
      expect(mockPrisma.aiIntegrationAgentAction.create).toHaveBeenCalled();
    });

    it('should block unauthorized action attempt under least privilege policy', async () => {
      mockPrisma.aiIntegrationAgentAction.create.mockResolvedValue({ id: 'blocked-1' });

      await expect(
        service.executeAgentAction({
          organisationId: 'org-1',
          agentCode: 'marketing_agent',
          accountId: 'acc-1',
          actionName: 'reconcile_payment', // Unauthorized for marketing agent!
          payload: { invoiceId: 'inv-1' },
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrisma.aiIntegrationAgentAction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ executionStatus: 'blocked_permission' }),
        }),
      );
    });
  });
});
