import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowExecutionController } from './enterprise-workflow-execution.controller';
import { EnterpriseWorkflowExecutionEngineService } from '../services/enterprise-workflow-execution-engine.service';
import { EnterpriseWorkflowQueueService } from '../services/enterprise-workflow-queue.service';
import { EnterpriseWorkflowRecoveryService } from '../services/enterprise-workflow-recovery.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowExecutionController', () => {
  let controller: EnterpriseWorkflowExecutionController;
  let mockEngine: any;
  let mockQueue: any;
  let mockRecovery: any;
  let mockPrisma: any;

  const mockTenant = { organisationId: 'org_test_100' };
  const mockUser = { id: 'user_admin_01' };

  beforeEach(async () => {
    mockEngine = {
      cancelExecution: jest.fn().mockResolvedValue({ id: 'exec_1', status: 'cancelled' }),
      pauseExecution: jest.fn().mockResolvedValue({ id: 'exec_1', status: 'paused' }),
      resumeExecution: jest.fn().mockResolvedValue({ executionId: 'exec_1', status: 'completed' }),
      retryFailedExecution: jest.fn().mockResolvedValue({ executionId: 'exec_1', status: 'completed' }),
    };

    mockQueue = {
      getQueueMetrics: jest.fn().mockResolvedValue({
        'workflow.execution.queue': { waiting: 0, active: 0, completed: 0, failed: 0 },
      }),
    };

    mockRecovery = {
      scanAndRecoverAbandonedExecutions: jest.fn().mockResolvedValue({
        abandonedRunsDetected: 0,
        recoveredCount: 0,
        timedOutCount: 0,
      }),
    };

    mockPrisma = {
      enterpriseWorkflowExecution: {
        findMany: jest.fn().mockResolvedValue([{ id: 'exec_1', status: 'running' }]),
        count: jest.fn().mockResolvedValue(1),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'exec_1' && where.organisationId === 'org_test_100') {
            return Promise.resolve({ id: 'exec_1', organisationId: 'org_test_100', status: 'running' });
          }
          return Promise.resolve(null);
        }),
      },
      enterpriseWorkflowStepExecution: {
        findMany: jest.fn().mockResolvedValue([{ id: 'step_1', nodeKey: 'trigger', status: 'completed' }]),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnterpriseWorkflowExecutionController],
      providers: [
        { provide: EnterpriseWorkflowExecutionEngineService, useValue: mockEngine },
        { provide: EnterpriseWorkflowQueueService, useValue: mockQueue },
        { provide: EnterpriseWorkflowRecoveryService, useValue: mockRecovery },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    controller = module.get<EnterpriseWorkflowExecutionController>(
      EnterpriseWorkflowExecutionController,
    );
  });

  describe('listExecutions', () => {
    it('should return paginated execution records scoped by tenant', async () => {
      const res = await controller.listExecutions(mockTenant, { page: 1, limit: 10 });
      expect(res.success).toBe(true);
      expect(res.items).toHaveLength(1);
      expect(res.pagination.total).toBe(1);
      expect(mockPrisma.enterpriseWorkflowExecution.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ organisationId: 'org_test_100' }),
        }),
      );
    });
  });

  describe('getExecution', () => {
    it('should return execution details for tenant', async () => {
      const res = await controller.getExecution(mockTenant, 'exec_1');
      expect(res.success).toBe(true);
      expect(res.data.id).toBe('exec_1');
    });

    it('should throw NotFoundException if execution belongs to another tenant', async () => {
      await expect(controller.getExecution({ organisationId: 'org_other' }, 'exec_1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('control actions', () => {
    it('should cancel execution with reason', async () => {
      const res = await controller.cancelExecution(mockTenant, mockUser, 'exec_1', {
        reason: 'User cancelled',
      });
      expect(res.success).toBe(true);
      expect(mockEngine.cancelExecution).toHaveBeenCalledWith(
        'exec_1',
        'org_test_100',
        'User cancelled',
        'user_admin_01',
      );
    });

    it('should pause execution', async () => {
      const res = await controller.pauseExecution(mockTenant, mockUser, 'exec_1', {});
      expect(res.success).toBe(true);
      expect(mockEngine.pauseExecution).toHaveBeenCalledWith(
        'exec_1',
        'org_test_100',
        undefined,
        'user_admin_01',
      );
    });

    it('should resume execution', async () => {
      const res = await controller.resumeExecution(mockTenant, mockUser, 'exec_1');
      expect(res.success).toBe(true);
      expect(mockEngine.resumeExecution).toHaveBeenCalledWith(
        'exec_1',
        'org_test_100',
        'user_admin_01',
      );
    });

    it('should retry execution', async () => {
      const res = await controller.retryExecution(mockTenant, mockUser, 'exec_1');
      expect(res.success).toBe(true);
      expect(mockEngine.retryFailedExecution).toHaveBeenCalledWith(
        'exec_1',
        'org_test_100',
        'user_admin_01',
      );
    });
  });
});
