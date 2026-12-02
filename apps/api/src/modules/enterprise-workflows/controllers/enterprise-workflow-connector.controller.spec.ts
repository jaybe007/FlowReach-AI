import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowConnectorController } from './enterprise-workflow-connector.controller';
import { EnterpriseWorkflowConnectorService } from '../services/enterprise-workflow-connector.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowConnectorController', () => {
  let controller: EnterpriseWorkflowConnectorController;
  let connectorService: any;

  const mockTenant = { organisationId: 'org_test_stage6', userId: 'usr_admin' };

  beforeEach(async () => {
    connectorService = {
      getConnectorCatalog: jest.fn().mockReturnValue([
        { connectorType: 'salesforce', displayName: 'Salesforce CRM' },
        { connectorType: 'stripe', displayName: 'Stripe' },
      ]),
      createConnector: jest.fn().mockResolvedValue({
        id: 'conn_101',
        organisationId: mockTenant.organisationId,
        connectorType: 'salesforce',
        name: 'Salesforce Prod',
        encryptedCredentials: '********',
        isActive: true,
      }),
      listConnectors: jest.fn().mockResolvedValue([
        { id: 'conn_101', name: 'Salesforce Prod', encryptedCredentials: '********' },
      ]),
      getConnector: jest.fn().mockResolvedValue({
        id: 'conn_101',
        name: 'Salesforce Prod',
        encryptedCredentials: '********',
      }),
      updateConnector: jest.fn().mockResolvedValue({
        id: 'conn_101',
        name: 'Updated Salesforce',
        encryptedCredentials: '********',
      }),
      rotateCredentials: jest.fn().mockResolvedValue({
        id: 'conn_101',
        name: 'Salesforce Prod',
        encryptedCredentials: '********',
      }),
      testConnector: jest.fn().mockResolvedValue({
        success: true,
        message: 'Verified',
        latencyMs: 15,
      }),
      deactivateConnector: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnterpriseWorkflowConnectorController],
      providers: [
        { provide: EnterpriseWorkflowConnectorService, useValue: connectorService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<EnterpriseWorkflowConnectorController>(EnterpriseWorkflowConnectorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('lists connector catalog', () => {
    const res = controller.getCatalog();
    expect(res.success).toBe(true);
    expect(res.totalCount).toBe(2);
  });

  it('creates connector with masked credentials', async () => {
    const res = await controller.createConnector(mockTenant, {
      connectorType: 'salesforce',
      name: 'Salesforce Prod',
      authType: 'oauth2',
      credentials: { clientSecret: 'shhh' },
    });
    expect(res.success).toBe(true);
    expect(res.data.encryptedCredentials).toBe('********');
  });

  it('lists connectors for current tenant', async () => {
    const res = await controller.listConnectors(mockTenant);
    expect(res.success).toBe(true);
    expect(res.data).toHaveLength(1);
  });

  it('rotates connector credentials', async () => {
    const res = await controller.rotateCredentials(mockTenant, 'conn_101', {
      newCredentials: { clientSecret: 'new_secret' },
    });
    expect(res.success).toBe(true);
    expect(res.message).toContain('rotated');
  });

  it('tests connector connectivity', async () => {
    const res = await controller.testConnector(mockTenant, 'conn_101');
    expect(res.success).toBe(true);
    expect(res.latencyMs).toBe(15);
  });

  it('deactivates connector', async () => {
    const res = await controller.deleteConnector(mockTenant, 'conn_101');
    expect(res.success).toBe(true);
    expect(connectorService.deactivateConnector).toHaveBeenCalledWith(
      mockTenant.organisationId,
      'conn_101',
      mockTenant.userId,
    );
  });
});
