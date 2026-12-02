import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowActionController } from './enterprise-workflow-action.controller';
import { EnterpriseWorkflowAdapterRegistryService } from '../services/enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowActionRunnerService } from '../services/enterprise-workflow-action-runner.service';
import { EnterpriseWorkflowCompensationService } from '../services/enterprise-workflow-compensation.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowActionController', () => {
  let controller: EnterpriseWorkflowActionController;
  let adapterRegistry: any;
  let actionRunner: any;
  let compensationService: any;

  const mockTenant = { organisationId: 'org_test_123' };

  beforeEach(async () => {
    adapterRegistry = {
      getAllMetadata: jest.fn().mockReturnValue([
        { key: 'crm', displayName: 'CRM', actions: [] },
        { key: 'sales', displayName: 'Sales', actions: [] },
      ]),
      getAdapter: jest.fn().mockImplementation((key) => {
        if (key === 'crm') {
          return {
            getMetadata: () => ({ key: 'crm', displayName: 'CRM', actions: [] }),
          };
        }
        return undefined;
      }),
    };

    actionRunner = {
      testRunAction: jest.fn().mockResolvedValue({
        success: true,
        data: { leadId: 'lead_1', newScore: 60 },
        logs: [{ level: 'info', message: 'Score updated' }],
        retryable: false,
      }),
    };

    compensationService = {
      getCompensations: jest.fn().mockResolvedValue([
        { id: 'comp_1', executionId: 'exec_1', nodeKey: 'step_1', compensationHandler: 'revert_score' },
      ]),
      rollbackExecution: jest.fn().mockResolvedValue({
        executionId: 'exec_1',
        totalCompensations: 1,
        executedCount: 1,
        failedCount: 0,
        status: 'compensated',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnterpriseWorkflowActionController],
      providers: [
        { provide: EnterpriseWorkflowAdapterRegistryService, useValue: adapterRegistry },
        { provide: EnterpriseWorkflowActionRunnerService, useValue: actionRunner },
        { provide: EnterpriseWorkflowCompensationService, useValue: compensationService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get<EnterpriseWorkflowActionController>(EnterpriseWorkflowActionController);
  });

  describe('getAdapters', () => {
    it('should return all registered adapters metadata', async () => {
      const res = await controller.getAdapters();
      expect(res.success).toBe(true);
      expect(res.totalCount).toBe(2);
      expect(res.data).toHaveLength(2);
      expect(adapterRegistry.getAllMetadata).toHaveBeenCalled();
    });
  });

  describe('getAdapterByKey', () => {
    it('should return adapter metadata if adapter exists', async () => {
      const res = await controller.getAdapterByKey('crm');
      expect(res.success).toBe(true);
      expect(res.data.key).toBe('crm');
    });

    it('should throw NotFoundException if adapter does not exist', async () => {
      await expect(controller.getAdapterByKey('unknown_adapter')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('testRunAction', () => {
    it('should execute testRunAction with tenant isolation', async () => {
      const dto = {
        adapterKey: 'crm',
        actionName: 'update_lead_score',
        params: { leadId: 'lead_1', scoreDelta: 10 },
        contextData: { trigger: { score: 50 } },
      };

      const res = await controller.testRunAction(mockTenant, dto);
      expect(res.success).toBe(true);
      expect(actionRunner.testRunAction).toHaveBeenCalledWith(
        'org_test_123',
        'crm',
        'update_lead_score',
        dto.params,
        dto.contextData,
        undefined,
      );
    });
  });

  describe('getCompensations', () => {
    it('should return registered compensations for execution', async () => {
      const res = await controller.getCompensations(mockTenant, 'exec_1');
      expect(res.success).toBe(true);
      expect(res.count).toBe(1);
      expect(compensationService.getCompensations).toHaveBeenCalledWith('exec_1', 'org_test_123');
    });
  });

  describe('triggerRollback', () => {
    it('should trigger Saga compensation rollback', async () => {
      const res = await controller.triggerRollback(mockTenant, 'exec_1', {
        reason: 'Payment transaction failed',
      });
      expect(res.success).toBe(true);
      expect(compensationService.rollbackExecution).toHaveBeenCalledWith(
        'exec_1',
        'org_test_123',
        'Payment transaction failed',
      );
    });
  });
});
