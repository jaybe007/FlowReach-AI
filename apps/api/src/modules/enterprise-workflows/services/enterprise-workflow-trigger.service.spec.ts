import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowTriggerService } from './enterprise-workflow-trigger.service';
import { EnterpriseWorkflowWebhookService } from './enterprise-workflow-webhook.service';
import { EnterpriseWorkflowScheduleService } from './enterprise-workflow-schedule.service';
import { EnterpriseWorkflowEventBusService } from './enterprise-workflow-event-bus.service';
import { EnterpriseWorkflowDebounceService } from './enterprise-workflow-debounce.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_TRIGGER_TYPE } from '@flowreach/shared';

describe('EnterpriseWorkflowTriggerService', () => {
  let service: EnterpriseWorkflowTriggerService;

  const mockPrisma: any = {
    enterpriseWorkflow: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'wf-1',
        name: 'Test Workflow',
        status: 'active',
        activeVersion: 1,
        organisationId: 'org-1',
      }),
    },
    enterpriseWorkflowVersion: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'ver-1',
        version: 1,
        isPublished: true,
        nodes: [{ nodeKey: 'trig', nodeType: 'trigger' }],
      }),
    },
    enterpriseWorkflowTrigger: {
      create: jest.fn().mockResolvedValue({
        id: 'trig-1',
        workflowId: 'wf-1',
        organisationId: 'org-1',
        triggerType: 'domain_event',
        eventName: 'crm.deal.won',
        isActive: true,
      }),
      findMany: jest.fn().mockResolvedValue([{ id: 'trig-1' }]),
      findFirst: jest.fn().mockResolvedValue({ id: 'trig-1', workflowId: 'wf-1' }),
      delete: jest.fn().mockResolvedValue({ id: 'trig-1' }),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'trig-1', ...data })),
    },
    enterpriseWorkflowSchedule: {
      create: jest.fn().mockResolvedValue({
        id: 'sched-1',
        workflowId: 'wf-1',
        organisationId: 'org-1',
        cronExpression: '0 9 * * 1-5',
        isActive: true,
      }),
      findMany: jest.fn().mockResolvedValue([{ id: 'sched-1' }]),
      findFirst: jest.fn().mockResolvedValue({ id: 'sched-1', workflowId: 'wf-1' }),
      delete: jest.fn().mockResolvedValue({ id: 'sched-1' }),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'sched-1', ...data })),
    },
    enterpriseWorkflowExecution: {
      create: jest.fn().mockResolvedValue({
        id: 'exec-1',
        workflowId: 'wf-1',
        status: 'pending',
        triggerType: 'manual',
      }),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    },
  };

  const mockWebhookService = {
    generateWebhookCredentials: jest.fn().mockReturnValue({
      webhookToken: 'whk_token_123',
      webhookSecret: 'whsec_secret_456',
    }),
    resolveWebhookTrigger: jest.fn().mockResolvedValue({
      id: 'trig-1',
      workflowId: 'wf-1',
      organisationId: 'org-1',
      isActive: true,
      workflow: { name: 'Test', status: 'active' },
    }),
    verifyHmacSignature: jest.fn().mockReturnValue(true),
  };

  const mockScheduleService = {
    calculateNextRun: jest.fn().mockReturnValue(new Date()),
  };

  const mockEventBus = {
    publishDomainEvent: jest.fn().mockResolvedValue(1),
    emit: jest.fn(),
  };

  const mockDebounceService = {
    bufferEvent: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseWorkflowTriggerService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EnterpriseWorkflowWebhookService, useValue: mockWebhookService },
        { provide: EnterpriseWorkflowScheduleService, useValue: mockScheduleService },
        { provide: EnterpriseWorkflowEventBusService, useValue: mockEventBus },
        { provide: EnterpriseWorkflowDebounceService, useValue: mockDebounceService },
      ],
    }).compile();

    service = module.get<EnterpriseWorkflowTriggerService>(EnterpriseWorkflowTriggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a trigger', async () => {
    const result = await service.createTrigger('org-1', 'wf-1', 'usr-1', {
      triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT,
      eventName: 'crm.deal.won',
    });
    expect(result.id).toBe('trig-1');
    expect(mockPrisma.enterpriseWorkflowTrigger.create).toHaveBeenCalled();
  });

  it('should manually trigger execution', async () => {
    const result = await service.triggerWorkflowManually('org-1', 'wf-1', 'usr-1', {
      payload: { dealId: '123' },
    });
    expect(result.id).toBe('exec-1');
    expect(mockPrisma.enterpriseWorkflowExecution.create).toHaveBeenCalled();
  });

  it('should ingest webhook', async () => {
    const result = await service.ingestWebhook('whk_token_123', { test: true }, '{"test":true}');
    expect(result.received).toBe(true);
    expect(result.status).toBe('dispatched');
  });
});
