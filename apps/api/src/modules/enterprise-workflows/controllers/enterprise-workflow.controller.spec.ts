import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowController } from './enterprise-workflow.controller';
import { EnterpriseWorkflowService } from '../services/enterprise-workflow.service';
import { EnterpriseWorkflowGraphService } from '../services/enterprise-workflow-graph.service';
import { EnterpriseWorkflowVersionService } from '../services/enterprise-workflow-version.service';
import { EnterpriseWorkflowPublishingService } from '../services/enterprise-workflow-publishing.service';
import { EnterpriseWorkflowNodeRegistryService } from '../services/enterprise-workflow-node-registry.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowController', () => {
  let controller: EnterpriseWorkflowController;

  const mockWorkflowService = {
    create: jest.fn().mockResolvedValue({ id: 'wf-1', name: 'Test' }),
    findById: jest.fn().mockResolvedValue({ id: 'wf-1', name: 'Test' }),
    findAll: jest.fn().mockResolvedValue({ items: [], pagination: { total: 0 } }),
    update: jest.fn().mockResolvedValue({ id: 'wf-1', name: 'Updated' }),
    archive: jest.fn().mockResolvedValue({ message: 'archived' }),
    restore: jest.fn().mockResolvedValue({ message: 'restored' }),
    deleteDraft: jest.fn().mockResolvedValue({ message: 'deleted' }),
    getStats: jest.fn().mockResolvedValue({ total: 1 }),
  };

  const mockGraphService = {
    getGraph: jest.fn().mockResolvedValue({ nodes: [], edges: [] }),
    saveGraph: jest.fn().mockResolvedValue({ nodes: [], edges: [] }),
    validateGraph: jest.fn().mockResolvedValue({ isValid: true, errors: [], warnings: [] }),
  };

  const mockVersionService = {
    listVersions: jest.fn().mockResolvedValue([]),
    compareVersions: jest.fn().mockResolvedValue({ nodesAdded: [] }),
    getVersion: jest.fn().mockResolvedValue({ version: 1 }),
    createOrGetDraftVersion: jest.fn().mockResolvedValue({ version: 2 }),
  };

  const mockPublishingService = {
    publishVersion: jest.fn().mockResolvedValue({ message: 'Published' }),
  };

  const mockNodeRegistry = {
    getAllNodeTypes: jest.fn().mockReturnValue([{ identifier: 'trigger' }]),
    getNodeType: jest.fn().mockReturnValue({ identifier: 'trigger' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnterpriseWorkflowController],
      providers: [
        { provide: EnterpriseWorkflowService, useValue: mockWorkflowService },
        { provide: EnterpriseWorkflowGraphService, useValue: mockGraphService },
        { provide: EnterpriseWorkflowVersionService, useValue: mockVersionService },
        { provide: EnterpriseWorkflowPublishingService, useValue: mockPublishingService },
        { provide: EnterpriseWorkflowNodeRegistryService, useValue: mockNodeRegistry },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<EnterpriseWorkflowController>(EnterpriseWorkflowController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all registered node types', async () => {
    const result = await controller.getNodeTypes();
    expect(result).toHaveLength(1);
    expect(mockNodeRegistry.getAllNodeTypes).toHaveBeenCalled();
  });

  it('should return workflow stats', async () => {
    const result = await controller.getWorkflowStats('org-1');
    expect(result).toEqual({ total: 1 });
  });

  it('should list workflows', async () => {
    const result = await controller.listWorkflows('org-1', {});
    expect(result).toEqual({ items: [], pagination: { total: 0 } });
  });

  it('should get workflow graph', async () => {
    const result = await controller.getGraph('org-1', 'wf-1');
    expect(result).toEqual({ nodes: [], edges: [] });
  });

  it('should validate workflow graph', async () => {
    const result = await controller.validateWorkflowGraph('org-1', 'wf-1');
    expect(result).toEqual({ isValid: true, errors: [], warnings: [] });
  });
});
