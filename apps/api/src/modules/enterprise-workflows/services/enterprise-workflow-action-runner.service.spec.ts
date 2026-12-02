import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowActionRunnerService } from './enterprise-workflow-action-runner.service';
import { EnterpriseWorkflowAdapterRegistryService } from './enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowInterpolationService } from './enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowStepTrackerService } from './enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowCompensationService } from './enterprise-workflow-compensation.service';
import { EnterpriseWorkflowCredentialService } from './enterprise-workflow-credential.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('EnterpriseWorkflowActionRunnerService', () => {
  let runner: EnterpriseWorkflowActionRunnerService;
  let interpolator: EnterpriseWorkflowInterpolationService;
  let adapterRegistry: any;
  let stepTracker: any;
  let compensationService: any;
  let mockPrisma: any;

  beforeEach(async () => {
    interpolator = new EnterpriseWorkflowInterpolationService();

    const mockCrmAdapter = {
      adapterKey: 'crm',
      displayName: 'CRM',
      getMetadata: () => ({
        key: 'crm',
        displayName: 'CRM',
        actions: [
          {
            name: 'update_lead_score',
            displayName: 'Update Lead Score',
            parameters: [
              { name: 'leadId', required: true },
              { name: 'scoreDelta', required: true },
            ],
            isCompensatable: true,
            compensationHandler: 'revert_lead_score',
          },
        ],
      }),
      executeAction: jest.fn().mockResolvedValue({
        success: true,
        data: { leadId: 'lead_1', previousScore: 50, newScore: 70 },
        logs: [{ level: 'info', message: 'Score updated' }],
      }),
      compensateAction: jest.fn().mockResolvedValue({
        success: true,
        data: { leadId: 'lead_1', revertedTo: 50 },
      }),
    };

    adapterRegistry = {
      getAdapter: jest.fn().mockImplementation((key) => {
        if (key === 'crm') return mockCrmAdapter;
        return undefined;
      }),
      validateActionParams: jest.fn().mockReturnValue({ valid: true, errors: [] }),
      getActionMetadata: jest.fn().mockReturnValue({
        name: 'update_lead_score',
        isCompensatable: true,
        compensationHandler: 'revert_lead_score',
      }),
      validateVersionCompatibility: jest.fn().mockReturnValue({ compatible: true, currentVersion: '1.0.0' }),
      isActionDeprecated: jest.fn().mockReturnValue({ deprecated: false }),
      validateActionOutput: jest.fn().mockReturnValue({ valid: true, warnings: [] }),
    };

    stepTracker = {
      startStep: jest.fn().mockResolvedValue({ id: 'step_exec_1' }),
      completeStep: jest.fn().mockResolvedValue({ id: 'step_exec_1', status: 'completed' }),
      failStep: jest.fn().mockResolvedValue({ id: 'step_exec_1', status: 'failed' }),
    };

    compensationService = {
      registerCompensation: jest.fn().mockResolvedValue({ id: 'comp_1' }),
    };

    mockPrisma = {
      enterpriseWorkflowExecution: {
        update: jest.fn().mockResolvedValue({ id: 'exec_1' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnterpriseWorkflowActionRunnerService,
        { provide: EnterpriseWorkflowInterpolationService, useValue: interpolator },
        { provide: EnterpriseWorkflowAdapterRegistryService, useValue: adapterRegistry },
        { provide: EnterpriseWorkflowStepTrackerService, useValue: stepTracker },
        { provide: EnterpriseWorkflowCompensationService, useValue: compensationService },
        { provide: EnterpriseWorkflowCredentialService, useValue: { maskSensitiveData: (d: any) => d } },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    runner = module.get<EnterpriseWorkflowActionRunnerService>(EnterpriseWorkflowActionRunnerService);
  });

  describe('executeNode', () => {
    it('should interpolate parameters, execute adapter action, record steps, and register compensation', async () => {
      const input = {
        organisationId: 'org_123',
        executionId: 'exec_1',
        node: {
          nodeKey: 'qualify_lead',
          nodeType: 'action',
          domainAdapter: 'crm',
          actionName: 'update_lead_score',
          config: {
            domainAdapter: 'crm',
            actionName: 'update_lead_score',
            params: {
              leadId: '{{trigger.lead.id}}',
              scoreDelta: '{{trigger.scoreIncrement}}',
            },
            isCompensatable: true,
            compensationHandler: 'revert_lead_score',
          },
        },
        contextData: {
          trigger: {
            lead: { id: 'lead_abc' },
            scoreIncrement: 20,
          },
        },
      };

      const result = await runner.executeNode(input);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        leadId: 'lead_1',
        previousScore: 50,
        newScore: 70,
      });

      // Step tracker verified
      expect(stepTracker.startStep).toHaveBeenCalledWith(
        'exec_1',
        'qualify_lead',
        'action',
        { leadId: 'lead_abc', scoreDelta: 20 },
        1,
      );
      expect(stepTracker.completeStep).toHaveBeenCalled();

      // Compensation registered
      expect(compensationService.registerCompensation).toHaveBeenCalledWith(
        'exec_1',
        'qualify_lead',
        'revert_lead_score',
        expect.anything(),
        true,
      );

      // DB context committed
      expect(mockPrisma.enterpriseWorkflowExecution.update).toHaveBeenCalledWith({
        where: { id: 'exec_1' },
        data: {
          contextData: expect.objectContaining({
            steps: {
              qualify_lead: { leadId: 'lead_1', previousScore: 50, newScore: 70 },
            },
          }),
        },
      });
    });

    it('should retry transient failures up to maxAttempts', async () => {
      const mockAdapter = {
        adapterKey: 'crm',
        getMetadata: () => ({ key: 'crm', actions: [] }),
        executeAction: jest
          .fn()
          .mockRejectedValueOnce(new Error('Transient connection reset'))
          .mockResolvedValueOnce({ success: true, data: { status: 'recovered' } }),
      };

      adapterRegistry.getAdapter.mockReturnValue(mockAdapter);

      const input = {
        organisationId: 'org_123',
        executionId: 'exec_1',
        node: {
          nodeKey: 'step_retry',
          nodeType: 'action',
          domainAdapter: 'crm',
          actionName: 'update_lead_score',
          config: { params: {} },
          retryPolicy: {
            maxAttempts: 3,
            initialIntervalMs: 10,
            backoffRate: 1,
          },
        },
        contextData: {},
      };

      const result = await runner.executeNode(input);
      expect(result.success).toBe(true);
      expect(result.attemptCount).toBe(2);
      expect(mockAdapter.executeAction).toHaveBeenCalledTimes(2);
    });
  });

  describe('testRunAction', () => {
    it('should interpolate and execute without database persistence', async () => {
      const result = await runner.testRunAction(
        'org_123',
        'crm',
        'update_lead_score',
        { leadId: '{{trigger.id}}', scoreDelta: 15 },
        { trigger: { id: 'lead_test_99' } },
      );

      expect(result.success).toBe(true);
      expect(stepTracker.startStep).not.toHaveBeenCalled();
      expect(mockPrisma.enterpriseWorkflowExecution.update).not.toHaveBeenCalled();
    });
  });
});
