import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowTriggerController } from './enterprise-workflow-trigger.controller';
import { EnterpriseWorkflowTriggerService } from '../services/enterprise-workflow-trigger.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowTriggerController', () => {
  let controller: EnterpriseWorkflowTriggerController;

  const mockTriggerService = {
    createTrigger: jest.fn().mockResolvedValue({ id: 'trig-1' }),
    getTriggers: jest.fn().mockResolvedValue([{ id: 'trig-1' }]),
    updateTrigger: jest.fn().mockResolvedValue({ id: 'trig-1', isActive: false }),
    deleteTrigger: jest.fn().mockResolvedValue({ success: true }),
    createSchedule: jest.fn().mockResolvedValue({ id: 'sched-1' }),
    getSchedules: jest.fn().mockResolvedValue([{ id: 'sched-1' }]),
    updateSchedule: jest.fn().mockResolvedValue({ id: 'sched-1', isActive: false }),
    deleteSchedule: jest.fn().mockResolvedValue({ success: true }),
    triggerWorkflowManually: jest.fn().mockResolvedValue({ id: 'exec-1' }),
    ingestWebhook: jest.fn().mockResolvedValue({ received: true, status: 'dispatched' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnterpriseWorkflowTriggerController],
      providers: [
        { provide: EnterpriseWorkflowTriggerService, useValue: mockTriggerService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<EnterpriseWorkflowTriggerController>(EnterpriseWorkflowTriggerController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should handle webhook', async () => {
    const res = await controller.handleWebhook('whk_123', { test: true }, {}, 'sha256=abc');
    expect(res.received).toBe(true);
    expect(mockTriggerService.ingestWebhook).toHaveBeenCalledWith('whk_123', { test: true }, expect.any(String), 'sha256=abc');
  });

  it('should manually trigger workflow', async () => {
    const res = await controller.manualTrigger('org-1', 'usr-1', 'wf-1', { payload: { a: 1 } });
    expect(res.id).toBe('exec-1');
  });

  it('should list triggers', async () => {
    const res = await controller.listTriggers('org-1', 'wf-1');
    expect(res).toHaveLength(1);
  });

  it('should list schedules', async () => {
    const res = await controller.listSchedules('org-1', 'wf-1');
    expect(res).toHaveLength(1);
  });
});
