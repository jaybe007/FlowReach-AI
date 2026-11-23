import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowService } from './workflow.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('WorkflowService', () => {
  let service: WorkflowService;

  const mockPrisma = {
    automationTemplate: {
      upsert: jest.fn().mockResolvedValue({ id: 'tmpl-1' }),
      findMany: jest.fn().mockResolvedValue([
        { key: 'new_business_discovery', name: 'New Business Discovery', isRecommended: true },
        { key: 'automatic_lead_qualification', name: 'Automatic Lead Qualification', isRecommended: true },
      ]),
      findUnique: jest.fn().mockResolvedValue({
        key: 'new_business_discovery',
        name: 'New Business Discovery',
        description: 'Auto-finds target businesses',
        triggerType: 'manual',
        triggerConfig: {},
        stepsDefinition: [{ id: 's1', name: 'Search', actionType: 'search_businesses' }],
      }),
    },
    automationWorkflow: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'wf-1', name: 'Test Workflow', isActive: true, version: 1 },
      ]),
      findFirst: jest.fn().mockResolvedValue({
        id: 'wf-1',
        name: 'Test Workflow',
        isActive: true,
        version: 1,
        versions: [],
        executions: [],
      }),
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'wf-1',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'wf-1',
          ...data,
          updatedAt: new Date(),
        }),
      ),
      delete: jest.fn().mockResolvedValue({ id: 'wf-1' }),
    },
    automationWorkflowVersion: {
      create: jest.fn().mockResolvedValue({ id: 'v-1', version: 1 }),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkflowService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<WorkflowService>(WorkflowService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should list all workflows for organisation', async () => {
    const workflows = await service.getAllWorkflows('org-1');
    expect(workflows.length).toBe(1);
    expect(mockPrisma.automationWorkflow.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organisationId: 'org-1' } }),
    );
  });

  it('should create workflow and create version 1 snapshot', async () => {
    const wf = await service.createWorkflow('org-1', {
      name: 'Lead Scoring Automation',
      triggerType: 'lead_created',
      stepsDefinition: [{ id: 's1', actionType: 'score_lead' }],
    });

    expect(wf.name).toBe('Lead Scoring Automation');
    expect(mockPrisma.automationWorkflow.create).toHaveBeenCalled();
    expect(mockPrisma.automationWorkflowVersion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workflowId: 'wf-1',
          version: 1,
        }),
      }),
    );
  });

  it('should update workflow and increment version number to 2', async () => {
    const updated = await service.updateWorkflow(
      'org-1',
      'wf-1',
      { name: 'Updated Lead Scoring Automation' },
      'user-1',
    );

    expect(updated.version).toBe(2);
    expect(mockPrisma.automationWorkflowVersion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workflowId: 'wf-1',
          version: 2,
          publishedBy: 'user-1',
        }),
      }),
    );
  });

  it('should instantiate workflow from prebuilt template', async () => {
    const wf = await service.instantiateTemplate('org-1', 'new_business_discovery', 'My Custom Discovery');
    expect(wf.name).toBe('My Custom Discovery');
    expect(mockPrisma.automationWorkflow.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'My Custom Discovery',
          triggerType: 'manual',
        }),
      }),
    );
  });
});
