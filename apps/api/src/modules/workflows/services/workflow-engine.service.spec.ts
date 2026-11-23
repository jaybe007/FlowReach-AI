import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowEngineService } from './workflow-engine.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AgentToolRegistryService } from '../../agents/services/agent-tool-registry.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { TelegramNotificationService } from '../../telegram/services/telegram-notification.service';

describe('WorkflowEngineService', () => {
  let service: WorkflowEngineService;
  let toolRegistry: AgentToolRegistryService;
  let approvalService: ApprovalService;

  const mockPrisma = {
    automationWorkflow: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'wf-1',
        name: 'Auto Lead Qualification',
        isActive: true,
        triggerType: 'lead_score_threshold',
        stepsDefinition: [
          {
            id: 's1',
            name: 'Check High Score Condition',
            actionType: 'create_task',
            params: { title: 'Urgent Deal Follow-up' },
            conditions: [{ field: 'leadScore', operator: 'greater_than', value: 80 }],
          },
        ],
      }),
    },
    automationExecution: {
      create: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'exec-1',
          status: 'running',
          ...data,
          createdAt: new Date(),
        }),
      ),
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'exec-1',
          ...data,
          stepRuns: [],
          approvals: [],
        }),
      ),
    },
    automationExecutionStep: {
      create: jest.fn().mockResolvedValue({ id: 'step-run-1' }),
    },
  };

  const mockToolRegistry = {
    executeTool: jest.fn().mockResolvedValue({ task: { id: 'task-1' } }),
  };

  const mockApprovalService = {
    createApproval: jest.fn().mockResolvedValue({ id: 'app-1', status: 'pending' }),
  };

  const mockTelegramNotificationService = {
    dispatchNotification: jest.fn().mockResolvedValue({ sent: true }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkflowEngineService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AgentToolRegistryService, useValue: mockToolRegistry },
        { provide: ApprovalService, useValue: mockApprovalService },
        { provide: TelegramNotificationService, useValue: mockTelegramNotificationService },
      ],
    }).compile();

    service = module.get<WorkflowEngineService>(WorkflowEngineService);
    toolRegistry = module.get<AgentToolRegistryService>(AgentToolRegistryService);
    approvalService = module.get<ApprovalService>(ApprovalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should execute step when conditions evaluate to true', async () => {
    const result = await service.executeWorkflow('org-1', 'wf-1', {
      leadScore: 90, // > 80 condition passes
    });

    expect(toolRegistry.executeTool).toHaveBeenCalledWith(
      'CreateTask',
      'org-1',
      'system',
      expect.objectContaining({ title: 'Urgent Deal Follow-up' }),
    );
    expect(result.status).toBe('completed');
  });

  it('should skip step when conditions evaluate to false', async () => {
    const result = await service.executeWorkflow('org-1', 'wf-1', {
      leadScore: 65, // < 80 condition fails
    });

    expect(toolRegistry.executeTool).not.toHaveBeenCalled();
    expect(mockPrisma.automationExecutionStep.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'skipped',
        }),
      }),
    );
    expect(result.status).toBe('completed');
  });

  it('should pause execution and create approval for request_approval step', async () => {
    mockPrisma.automationWorkflow.findFirst.mockResolvedValueOnce({
      id: 'wf-2',
      name: 'Gated Outbound Workflow',
      isActive: true,
      triggerType: 'manual',
      stepsDefinition: [
        {
          id: 's1',
          name: 'Require Human Sign-Off',
          actionType: 'request_approval',
          params: { actionType: 'send_email', template: 'outreach' },
        },
      ],
    });

    const result = await service.executeWorkflow('org-1', 'wf-2', {});

    expect(approvalService.createApproval).toHaveBeenCalledWith(
      'org-1',
      'system',
      expect.objectContaining({
        actionType: 'send_email',
        targetEntity: 'workflow_execution',
      }),
    );
    expect(result.status).toBe('waiting_approval');
  });
});
