import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowStateMachineService } from './enterprise-workflow-state-machine.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { WORKFLOW_EXECUTION_STATUS } from '@flowreach/shared';

describe('EnterpriseWorkflowStateMachineService', () => {
  let service: EnterpriseWorkflowStateMachineService;
  let mockPrisma: any;

  beforeEach(async () => {
    mockPrisma = {
      enterpriseWorkflowExecution: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      enterpriseWorkflowAuditLog: {
        create: jest.fn().mockResolvedValue({ id: 'audit_1' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseWorkflowStateMachineService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<EnterpriseWorkflowStateMachineService>(
      EnterpriseWorkflowStateMachineService,
    );
  });

  describe('canTransition', () => {
    it('should validate permitted state transitions', () => {
      expect(service.canTransition('pending', 'queued')).toBe(true);
      expect(service.canTransition('pending', 'cancelled')).toBe(true);
      expect(service.canTransition('queued', 'running')).toBe(true);
      expect(service.canTransition('running', 'completed')).toBe(true);
      expect(service.canTransition('running', 'failed')).toBe(true);
      expect(service.canTransition('running', 'paused')).toBe(true);
      expect(service.canTransition('running', 'waiting')).toBe(true);
      expect(service.canTransition('running', 'timed_out')).toBe(true);
      expect(service.canTransition('paused', 'running')).toBe(true);
      expect(service.canTransition('failed', 'queued')).toBe(true);
    });

    it('should reject prohibited state transitions', () => {
      expect(service.canTransition('pending', 'completed')).toBe(false);
      expect(service.canTransition('completed', 'running')).toBe(false);
      expect(service.canTransition('cancelled', 'running')).toBe(false);
      expect(service.canTransition('queued', 'completed')).toBe(false);
    });
  });

  describe('transition', () => {
    it('should update execution status and write audit log for valid transition', async () => {
      const mockExec = {
        id: 'exec_101',
        workflowId: 'wf_1',
        organisationId: 'org_1',
        status: WORKFLOW_EXECUTION_STATUS.PENDING,
        startedAt: null,
      };

      mockPrisma.enterpriseWorkflowExecution.findUnique.mockResolvedValue(mockExec);
      mockPrisma.enterpriseWorkflowExecution.update.mockResolvedValue({
        ...mockExec,
        status: WORKFLOW_EXECUTION_STATUS.QUEUED,
      });

      const result = await service.transition('exec_101', WORKFLOW_EXECUTION_STATUS.QUEUED, {
        reason: 'Pushed to execution queue',
      });

      expect(result.status).toBe(WORKFLOW_EXECUTION_STATUS.QUEUED);
      expect(mockPrisma.enterpriseWorkflowExecution.update).toHaveBeenCalledWith({
        where: { id: 'exec_101' },
        data: expect.objectContaining({ status: WORKFLOW_EXECUTION_STATUS.QUEUED }),
      });
      expect(mockPrisma.enterpriseWorkflowAuditLog.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid transition', async () => {
      const mockExec = {
        id: 'exec_101',
        workflowId: 'wf_1',
        organisationId: 'org_1',
        status: WORKFLOW_EXECUTION_STATUS.PENDING,
      };

      mockPrisma.enterpriseWorkflowExecution.findUnique.mockResolvedValue(mockExec);

      await expect(
        service.transition('exec_101', WORKFLOW_EXECUTION_STATUS.COMPLETED),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if execution does not exist', async () => {
      mockPrisma.enterpriseWorkflowExecution.findUnique.mockResolvedValue(null);

      await expect(
        service.transition('exec_nonexistent', WORKFLOW_EXECUTION_STATUS.QUEUED),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
