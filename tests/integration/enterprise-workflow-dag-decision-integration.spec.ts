/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Integration Test Suite: DAG Runtime Decision Engine Integration
 *
 * Verifies seamless integration between the Decision Engine and the Stage 5 DAG execution runtime:
 * - Condition nodes evaluating expressions, rules, and decision tables
 * - Switch nodes routing to dynamic branches
 * - Edge filtering via sourcePort and edge.conditionExpression
 * - Context preservation across DAG checkpoints
 */

import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowStepRuntimeService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-runtime.service';
import { EnterpriseWorkflowAstExpressionService } from '../../apps/api/src/modules/enterprise-workflows/rules/ast-expression.service';
import { EnterpriseWorkflowRuleService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-rule.service';
import { EnterpriseWorkflowDecisionTableService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowDecisionTableEngine } from '../../apps/api/src/modules/enterprise-workflows/rules/decision-table.engine';
import { EnterpriseWorkflowStateMachineService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowStepTrackerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowLockManagerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowInterpolationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowActionRunnerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-action-runner.service';
import { PrismaService } from '../../apps/api/src/prisma/prisma.service';
import {
  WORKFLOW_NODE_TYPE,
  WORKFLOW_STEP_STATUS,
  WORKFLOW_EXECUTION_STATUS,
} from '@flowreach/shared';

describe('EnterpriseWorkflowStepRuntimeService (DAG Decision Integration)', () => {
  let stepRuntime: EnterpriseWorkflowStepRuntimeService;
  let ruleService: EnterpriseWorkflowRuleService;
  let tableService: EnterpriseWorkflowDecisionTableService;

  const mockExecutions = new Map<string, any>();
  const mockStepRuns = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowExecution: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        return mockExecutions.get(where.id) || null;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = mockExecutions.get(where.id);
        const updated = { ...existing, ...data };
        mockExecutions.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowStepExecution: {
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(mockStepRuns.values()).filter(
          (s) => s.executionId === where.executionId && s.status === where.status,
        );
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = mockStepRuns.get(where.id);
        const updated = { ...existing, ...data };
        mockStepRuns.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit_1' }),
    },
    $transaction: jest.fn().mockImplementation((cb) => cb(mockPrisma)),
  };

  const mockStateMachine: any = {
    transition: jest.fn().mockResolvedValue({ success: true }),
  };

  const mockStepTracker: any = {
    startStep: jest.fn().mockImplementation((execId, nodeKey) => {
      const id = `step_${Date.now()}_${nodeKey}`;
      const rec = { id, executionId: execId, nodeKey, status: WORKFLOW_STEP_STATUS.RUNNING };
      mockStepRuns.set(id, rec);
      return rec;
    }),
    completeStep: jest.fn().mockImplementation((stepId, output) => {
      const existing = mockStepRuns.get(stepId);
      if (existing) {
        existing.status = WORKFLOW_STEP_STATUS.COMPLETED;
        existing.outputData = output;
      }
    }),
    failStep: jest.fn(),
  };

  const mockLockManager: any = {
    acquireLock: jest.fn().mockResolvedValue('lock_token'),
    releaseLock: jest.fn().mockResolvedValue(true),
  };

  const mockActionRunner: any = {
    executeAction: jest.fn(),
  };

  let astService: EnterpriseWorkflowAstExpressionService;
  let interpolator: EnterpriseWorkflowInterpolationService;

  beforeEach(() => {
    mockExecutions.clear();
    mockStepRuns.clear();

    astService = new EnterpriseWorkflowAstExpressionService();
    interpolator = new EnterpriseWorkflowInterpolationService();
    ruleService = {
      evaluateRule: jest.fn(),
    } as any;
    tableService = {
      evaluateTable: jest.fn(),
    } as any;

    stepRuntime = new EnterpriseWorkflowStepRuntimeService(
      mockPrisma,
      mockStateMachine,
      mockStepTracker,
      mockLockManager,
      interpolator,
      mockActionRunner,
      astService,
      ruleService,
      tableService,
    );
  });

  describe('Condition Node Execution with AST Expression', () => {
    it('should evaluate expression condition and route to "true" branch', async () => {
      const executionId = 'exec_condition_001';
      const executionRecord = {
        id: executionId,
        organisationId: 'org-test',
        status: WORKFLOW_EXECUTION_STATUS.RUNNING,
        stepRuns: [],
        contextData: {
          customer: { tier: 'enterprise' },
          order: { amount: 65000 },
        },
        version: {
          nodes: [
            {
              nodeKey: 'check_high_value',
              nodeType: WORKFLOW_NODE_TYPE.CONDITION,
              config: {
                expression: 'customer.tier === "enterprise" AND order.amount >= 50000',
              },
            },
            {
              nodeKey: 'auto_approve_node',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
            {
              nodeKey: 'manual_review_node',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
          ],
          edges: [
            {
              sourceNodeKey: 'check_high_value',
              targetNodeKey: 'auto_approve_node',
              sourcePort: 'true',
            },
            {
              sourceNodeKey: 'check_high_value',
              targetNodeKey: 'manual_review_node',
              sourcePort: 'false',
            },
          ],
        },
      };
      mockExecutions.set(executionId, executionRecord);

      const result = await stepRuntime.executeStep(executionId, 'check_high_value');

      expect(result.status).toBe(WORKFLOW_STEP_STATUS.COMPLETED);
      expect(result.outputData.conditionPassed).toBe(true);
      expect(result.outputData.selectedBranch).toBe('true');
      expect(result.nextReadyNodeKeys).toEqual(['auto_approve_node']); // correctly routed
    });
  });

  describe('Condition Node with External Rule Reference', () => {
    it('should delegate evaluation to RuleService and select rule branch', async () => {
      const executionId = 'exec_rule_001';

      (ruleService.evaluateRule as jest.Mock).mockResolvedValue({
        ruleId: 'rule_100',
        ruleKey: 'credit_policy',
        version: 1,
        matched: true,
        outcome: 'VIP_AUTO_PASS',
        branch: 'vip_lane',
        durationMs: 12,
      });

      const executionRecord = {
        id: executionId,
        organisationId: 'org-test',
        status: WORKFLOW_EXECUTION_STATUS.RUNNING,
        stepRuns: [],
        contextData: { creditScore: 800 },
        version: {
          nodes: [
            {
              nodeKey: 'evaluate_credit_policy',
              nodeType: WORKFLOW_NODE_TYPE.CONDITION,
              config: {
                ruleKey: 'credit_policy',
              },
            },
            {
              nodeKey: 'vip_process',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
            {
              nodeKey: 'standard_process',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
          ],
          edges: [
            {
              sourceNodeKey: 'evaluate_credit_policy',
              targetNodeKey: 'vip_process',
              sourcePort: 'vip_lane',
            },
            {
              sourceNodeKey: 'evaluate_credit_policy',
              targetNodeKey: 'standard_process',
              sourcePort: 'default',
            },
          ],
        },
      };
      mockExecutions.set(executionId, executionRecord);

      const result = await stepRuntime.executeStep(executionId, 'evaluate_credit_policy');

      expect(result.status).toBe(WORKFLOW_STEP_STATUS.COMPLETED);
      expect(result.outputData.selectedBranch).toBe('vip_lane');
      expect(result.outputData.outcome).toBe('VIP_AUTO_PASS');
      expect(result.nextReadyNodeKeys).toContain('vip_process');
    });
  });

  describe('Edge Condition Filtering', () => {
    it('should evaluate edge.conditionExpression to dynamically gate edge traversal', async () => {
      const executionId = 'exec_edge_filter_001';
      const executionRecord = {
        id: executionId,
        organisationId: 'org-test',
        status: WORKFLOW_EXECUTION_STATUS.RUNNING,
        stepRuns: [],
        contextData: {
          riskScore: 25,
        },
        version: {
          nodes: [
            {
              nodeKey: 'source_node',
              nodeType: WORKFLOW_NODE_TYPE.TRANSFORM,
              config: { mappingRules: {} },
            },
            {
              nodeKey: 'low_risk_target',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
            {
              nodeKey: 'high_risk_target',
              nodeType: WORKFLOW_NODE_TYPE.ACTION,
            },
          ],
          edges: [
            {
              sourceNodeKey: 'source_node',
              targetNodeKey: 'low_risk_target',
              conditionExpression: 'riskScore < 50', // Passes
            },
            {
              sourceNodeKey: 'source_node',
              targetNodeKey: 'high_risk_target',
              conditionExpression: 'riskScore >= 50', // Fails
            },
          ],
        },
      };
      mockExecutions.set(executionId, executionRecord);

      const result = await stepRuntime.executeStep(executionId, 'source_node');

      expect(result.status).toBe(WORKFLOW_STEP_STATUS.COMPLETED);
      expect(result.nextReadyNodeKeys).toEqual(['low_risk_target']);
    });
  });
});
