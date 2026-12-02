import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowService } from './enterprise-workflow.service';
import { EnterpriseWorkflowVersionService } from './enterprise-workflow-version.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ENTERPRISE_WORKFLOW_DEPARTMENT, ENTERPRISE_WORKFLOW_CATEGORY } from '@flowreach/shared';

describe('EnterpriseWorkflowService', () => {
  let service: EnterpriseWorkflowService;

  const mockPrisma: any = {
    $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(mockPrisma)),
    enterpriseWorkflow: {
      create: jest.fn().mockResolvedValue({
        id: 'wf-1',
        name: 'Test Procurement Flow',
        department: 'procurement',
        category: 'approval',
        status: 'draft',
        activeVersion: 1,
        organisationId: 'org-1',
      }),
      findFirst: jest.fn().mockResolvedValue({
        id: 'wf-1',
        name: 'Test Procurement Flow',
        status: 'draft',
        activeVersion: 1,
        versions: [{ id: 'ver-1', version: 1, isPublished: false }],
        creator: { id: 'usr-1', email: 'test@flowreach.ai' },
        _count: { executions: 0, triggers: 0, schedules: 0, auditLogs: 0 },
      }),
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'wf-1',
          name: 'Test Procurement Flow',
          status: 'draft',
          activeVersion: 1,
          versions: [],
          creator: { id: 'usr-1', email: 'test@flowreach.ai' },
          _count: { executions: 0, triggers: 0, schedules: 0 },
        },
      ]),
      count: jest.fn().mockResolvedValue(1),
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({ id: 'wf-1', ...data }),
      ),
      delete: jest.fn().mockResolvedValue({ id: 'wf-1' }),
      groupBy: jest.fn().mockResolvedValue([]),
    },
    enterpriseWorkflowVersion: {
      create: jest.fn().mockResolvedValue({ id: 'ver-1', version: 1 }),
      count: jest.fn().mockResolvedValue(0),
    },
    enterpriseWorkflowNode: {
      createMany: jest.fn().mockResolvedValue({ count: 2 }),
    },
    enterpriseWorkflowEdge: {
      createMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    },
  };

  const mockVersionService = {
    calculateDefinitionHash: jest.fn().mockReturnValue('dummy-hash-12345'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseWorkflowService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EnterpriseWorkflowVersionService, useValue: mockVersionService },
      ],
    }).compile();

    service = module.get<EnterpriseWorkflowService>(EnterpriseWorkflowService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an enterprise workflow definition', async () => {
    const result = await service.create('org-1', 'usr-1', {
      name: 'Test Procurement Flow',
      department: ENTERPRISE_WORKFLOW_DEPARTMENT.PROCUREMENT,
      category: ENTERPRISE_WORKFLOW_CATEGORY.APPROVAL,
    });

    expect(result.id).toBe('wf-1');
    expect(mockPrisma.enterpriseWorkflow.create).toHaveBeenCalled();
  });

  it('should retrieve workflow by id', async () => {
    const result = await service.findById('org-1', 'wf-1');
    expect(result.id).toBe('wf-1');
    expect(mockPrisma.enterpriseWorkflow.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'wf-1', organisationId: 'org-1' } }),
    );
  });

  it('should archive a workflow', async () => {
    const result = await service.archive('org-1', 'wf-1', 'usr-1');
    expect(result.workflow.status).toBe('archived');
  });
});
