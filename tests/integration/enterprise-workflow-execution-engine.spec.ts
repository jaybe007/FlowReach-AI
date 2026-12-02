/**
 * FLOWREACH AI — PHASE 21, STAGE 5
 * Enterprise Workflow Execution Engine & State Machine Runtime Integration Test Suite
 * Product of Cloud Current International Limited
 */

import {
  WORKFLOW_EXECUTION_STATUS,
  WORKFLOW_STEP_STATUS,
  WORKFLOW_NODE_TYPE,
  WorkflowExecutionStatus,
  WorkflowStepStatus,
} from '@flowreach/shared';

import { EnterpriseWorkflowStateMachineService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowLockManagerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowQueueService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-queue.service';
import { EnterpriseWorkflowStepTrackerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowStepRuntimeService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-runtime.service';
import { EnterpriseWorkflowExecutionEngineService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-execution-engine.service';
import { EnterpriseWorkflowRecoveryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-recovery.service';
import { EnterpriseWorkflowInterpolationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowActionRunnerService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-action-runner.service';

describe('Phase 21 Stage 5: Workflow Execution Engine & State Machine Runtime', () => {
  const TENANT_ALPHA = 'org-tenant-alpha-001';
  const TENANT_BETA = 'org-tenant-beta-002';
  const USER_ALPHA = 'user-alpha-01';

  let stateMachine: EnterpriseWorkflowStateMachineService;
  let lockManager: EnterpriseWorkflowLockManagerService;
  let queueService: EnterpriseWorkflowQueueService;
  let stepTracker: EnterpriseWorkflowStepTrackerService;
  let stepRuntime: EnterpriseWorkflowStepRuntimeService;
  let executionEngine: EnterpriseWorkflowExecutionEngineService;
  let recoveryService: EnterpriseWorkflowRecoveryService;
  let interpolator: EnterpriseWorkflowInterpolationService;
  let actionRunner: any;

  // In-memory data store for integration execution tests
  let executionsStore: Map<string, any>;
  let stepExecutionsStore: Map<string, any>;
  let executionLogsStore: any[];
  let auditLogsStore: any[];
  let quotasStore: Map<string, any>;

  let mockPrisma: any;

  beforeEach(() => {
    executionsStore = new Map();
    stepExecutionsStore = new Map();
    executionLogsStore = [];
    auditLogsStore = [];
    quotasStore = new Map();

    mockPrisma = {
      enterpriseWorkflowExecution: {
        findUnique: jest.fn().mockImplementation(async ({ where, include }) => {
          const exec = executionsStore.get(where.id);
          if (!exec) return null;
          const copy = { ...exec };
          if (include?.stepRuns) {
            copy.stepRuns = Array.from(stepExecutionsStore.values()).filter(
              (s) => s.executionId === exec.id,
            );
          }
          return copy;
        }),
        findFirst: jest.fn().mockImplementation(async ({ where, include }) => {
          for (const exec of executionsStore.values()) {
            if (exec.id === where.id && exec.organisationId === where.organisationId) {
              const copy = { ...exec };
              if (include?.stepRuns) {
                copy.stepRuns = Array.from(stepExecutionsStore.values()).filter(
                  (s) => s.executionId === exec.id,
                );
              }
              return copy;
            }
          }
          return null;
        }),
        findMany: jest.fn().mockImplementation(async ({ where }) => {
          let results = Array.from(executionsStore.values());
          if (where?.status?.in) {
            results = results.filter((e) => where.status.in.includes(e.status));
          }
          if (where?.startedAt?.lte) {
            results = results.filter((e) => e.startedAt && e.startedAt <= where.startedAt.lte);
          }
          return results;
        }),
        count: jest.fn().mockImplementation(async ({ where }) => {
          let results = Array.from(executionsStore.values());
          if (where?.organisationId) {
            results = results.filter((e) => e.organisationId === where.organisationId);
          }
          if (where?.status?.in) {
            results = results.filter((e) => where.status.in.includes(e.status));
          }
          return results.length;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const exec = executionsStore.get(where.id);
          if (exec) {
            Object.assign(exec, data);
            return exec;
          }
          return null;
        }),
      },

      enterpriseWorkflowStepExecution: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const id = `step_run_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          const step = { id, ...data, createdAt: new Date() };
          stepExecutionsStore.set(id, step);
          return step;
        }),
        findMany: jest.fn().mockImplementation(async ({ where }) => {
          let results = Array.from(stepExecutionsStore.values());
          if (where?.executionId) {
            results = results.filter((s) => s.executionId === where.executionId);
          }
          if (where?.status) {
            results = results.filter((s) => s.status === where.status);
          }
          return results;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const step = stepExecutionsStore.get(where.id);
          if (step) {
            Object.assign(step, data);
            return step;
          }
          return null;
        }),
        updateMany: jest.fn().mockImplementation(async ({ where, data }) => {
          let count = 0;
          for (const step of stepExecutionsStore.values()) {
            if (step.executionId === where.executionId && step.status === where.status) {
              Object.assign(step, data);
              count++;
            }
          }
          return { count };
        }),
      },

      enterpriseWorkflowExecutionLog: {
        createMany: jest.fn().mockImplementation(async ({ data }) => {
          executionLogsStore.push(...data);
          return { count: data.length };
        }),
      },

      enterpriseWorkflowAuditLog: {
        create: jest.fn().mockImplementation(async ({ data }) => {
          const log = { id: `audit_${Date.now()}`, ...data, timestamp: new Date() };
          auditLogsStore.push(log);
          return log;
        }),
      },

      enterpriseWorkflowQuota: {
        findUnique: jest.fn().mockImplementation(async ({ where }) => {
          return quotasStore.get(where.organisationId) || null;
        }),
      },
    };

    const mockConfig: any = {
      get: jest.fn((key: string, def?: any) => def),
    };

    interpolator = new EnterpriseWorkflowInterpolationService();
    stateMachine = new EnterpriseWorkflowStateMachineService(mockPrisma);
    lockManager = new EnterpriseWorkflowLockManagerService(mockPrisma, mockConfig);
    queueService = new EnterpriseWorkflowQueueService(mockConfig);
    stepTracker = new EnterpriseWorkflowStepTrackerService(mockPrisma);

    actionRunner = {
      executeNode: jest.fn().mockImplementation(async ({ node }) => {
        return {
          success: true,
          data: { actionResult: 'mock_action_success', nodeKey: node.nodeKey },
        };
      }),
    };

    stepRuntime = new EnterpriseWorkflowStepRuntimeService(
      mockPrisma,
      stateMachine,
      stepTracker,
      lockManager,
      interpolator,
      actionRunner,
    );

    executionEngine = new EnterpriseWorkflowExecutionEngineService(
      mockPrisma,
      stateMachine,
      lockManager,
      queueService,
      stepRuntime,
    );

    recoveryService = new EnterpriseWorkflowRecoveryService(
      mockPrisma,
      stateMachine,
      lockManager,
      queueService,
    );
  });

  // Helper to construct a test workflow execution DAG
  function createTestExecution(id: string, organisationId = TENANT_ALPHA) {
    const nodes = [
      { nodeKey: 'trigger_1', nodeType: WORKFLOW_NODE_TYPE.TRIGGER, config: {} },
      { nodeKey: 'check_risk', nodeType: WORKFLOW_NODE_TYPE.CONDITION, config: { expression: 'trigger.amount > 1000' } },
      {
        nodeKey: 'notify_high_value',
        nodeType: WORKFLOW_NODE_TYPE.ACTION,
        domainAdapter: 'crm',
        actionName: 'update_lead_score',
        config: { params: { leadId: 'lead_1', scoreDelta: 20 } },
      },
      {
        nodeKey: 'standard_invoice',
        nodeType: WORKFLOW_NODE_TYPE.ACTION,
        domainAdapter: 'finance',
        actionName: 'create_invoice',
        config: { params: { customerId: 'cust_1', amount: 500 } },
      },
      { nodeKey: 'end_node', nodeType: WORKFLOW_NODE_TYPE.END, config: {} },
    ];

    const edges = [
      { edgeKey: 'e1', sourceNodeKey: 'trigger_1', targetNodeKey: 'check_risk' },
      { edgeKey: 'e2', sourceNodeKey: 'check_risk', targetNodeKey: 'notify_high_value', sourcePort: 'true' },
      { edgeKey: 'e3', sourceNodeKey: 'check_risk', targetNodeKey: 'standard_invoice', sourcePort: 'false' },
      { edgeKey: 'e4', sourceNodeKey: 'notify_high_value', targetNodeKey: 'end_node' },
      { edgeKey: 'e5', sourceNodeKey: 'standard_invoice', targetNodeKey: 'end_node' },
    ];

    const execution = {
      id,
      workflowId: 'wf_alpha_01',
      versionId: 'ver_alpha_01',
      organisationId,
      status: WORKFLOW_EXECUTION_STATUS.PENDING,
      triggerType: 'domain_event',
      triggerPayload: { amount: 5000 },
      contextData: { trigger: { amount: 5000 } },
      currentNodeKeys: ['trigger_1'],
      startedAt: null,
      completedAt: null,
      version: { id: 'ver_alpha_01', nodes, edges },
      stepRuns: [],
    };

    executionsStore.set(id, execution);
    return execution;
  }

  // ============================================================================
  // 1. EXECUTION STATE MACHINE & VALID TRANSITIONS
  // ============================================================================

  describe('1. Execution State Machine', () => {
    it('enforces valid transitions: pending -> queued -> running -> completed', async () => {
      createTestExecution('exec_sm_01');

      // pending -> queued
      await stateMachine.transition('exec_sm_01', WORKFLOW_EXECUTION_STATUS.QUEUED, { reason: 'Enqueued' });
      expect(executionsStore.get('exec_sm_01').status).toBe(WORKFLOW_EXECUTION_STATUS.QUEUED);

      // queued -> running
      await stateMachine.transition('exec_sm_01', WORKFLOW_EXECUTION_STATUS.RUNNING, { reason: 'Worker started' });
      expect(executionsStore.get('exec_sm_01').status).toBe(WORKFLOW_EXECUTION_STATUS.RUNNING);
      expect(executionsStore.get('exec_sm_01').startedAt).toBeDefined();

      // running -> completed
      await stateMachine.transition('exec_sm_01', WORKFLOW_EXECUTION_STATUS.COMPLETED, { reason: 'All nodes finished' });
      expect(executionsStore.get('exec_sm_01').status).toBe(WORKFLOW_EXECUTION_STATUS.COMPLETED);
      expect(executionsStore.get('exec_sm_01').completedAt).toBeDefined();

      // Audit logs recorded for every transition
      expect(auditLogsStore.length).toBe(3);
      expect(auditLogsStore[0].details.toState).toBe('queued');
      expect(auditLogsStore[1].details.toState).toBe('running');
      expect(auditLogsStore[2].details.toState).toBe('completed');
    });

    it('rejects invalid state transitions (e.g. pending -> completed, completed -> running)', async () => {
      createTestExecution('exec_invalid_01');

      // Illegal skip: pending directly to completed
      await expect(
        stateMachine.transition('exec_invalid_01', WORKFLOW_EXECUTION_STATUS.COMPLETED),
      ).rejects.toThrow('Invalid workflow execution state transition');

      // Move to completed
      await stateMachine.transition('exec_invalid_01', WORKFLOW_EXECUTION_STATUS.QUEUED);
      await stateMachine.transition('exec_invalid_01', WORKFLOW_EXECUTION_STATUS.RUNNING);
      await stateMachine.transition('exec_invalid_01', WORKFLOW_EXECUTION_STATUS.COMPLETED);

      // Illegal resumption: completed terminal state cannot transition back to running
      await expect(
        stateMachine.transition('exec_invalid_01', WORKFLOW_EXECUTION_STATUS.RUNNING),
      ).rejects.toThrow('Invalid workflow execution state transition');
    });

    it('permits failed and timed_out executions to transition to queued for retry', async () => {
      createTestExecution('exec_retry_01');

      await stateMachine.transition('exec_retry_01', WORKFLOW_EXECUTION_STATUS.QUEUED);
      await stateMachine.transition('exec_retry_01', WORKFLOW_EXECUTION_STATUS.RUNNING);
      await stateMachine.transition('exec_retry_01', WORKFLOW_EXECUTION_STATUS.FAILED, {
        errorMessage: 'Network timeout',
      });

      // Permitted retry transition
      await stateMachine.transition('exec_retry_01', WORKFLOW_EXECUTION_STATUS.QUEUED, {
        reason: 'User triggered retry',
      });
      expect(executionsStore.get('exec_retry_01').status).toBe(WORKFLOW_EXECUTION_STATUS.QUEUED);
    });
  });

  // ============================================================================
  // 2. DISTRIBUTED LOCKING & CONCURRENCY COORDINATION
  // ============================================================================

  describe('2. Distributed Locking & Concurrency', () => {
    it('acquires exclusive lock and blocks concurrent workers on same execution', async () => {
      const execId = 'exec_lock_01';

      // Worker 1 acquires lock
      const token1 = await lockManager.acquireLock(execId, 30);
      expect(token1).toBeTruthy();
      expect(await lockManager.isLocked(execId)).toBe(true);

      // Worker 2 attempts concurrent lock on same execution
      const token2 = await lockManager.acquireLock(execId, 30);
      expect(token2).toBeNull(); // Rejected

      // Worker 1 releases lock
      const released = await lockManager.releaseLock(execId, token1!);
      expect(released).toBe(true);
      expect(await lockManager.isLocked(execId)).toBe(false);

      // Now Worker 2 can acquire lock
      const token3 = await lockManager.acquireLock(execId, 30);
      expect(token3).toBeTruthy();
      await lockManager.releaseLock(execId, token3!);
    });

    it('enforces organisation-level concurrency quota', async () => {
      // Set quota limit to 2
      quotasStore.set(TENANT_ALPHA, { organisationId: TENANT_ALPHA, maxConcurrentRuns: 2 });

      // Create 2 running executions
      executionsStore.set('run_1', { id: 'run_1', organisationId: TENANT_ALPHA, status: 'running' });
      executionsStore.set('run_2', { id: 'run_2', organisationId: TENANT_ALPHA, status: 'queued' });

      // Check concurrency
      const check = await lockManager.checkTenantConcurrency(TENANT_ALPHA);
      expect(check.allowed).toBe(false);
      expect(check.activeRuns).toBe(2);
      expect(check.limit).toBe(2);
    });
  });

  // ============================================================================
  // 3. STEP EXECUTION RUNTIME & DAG TRAVERSAL
  // ============================================================================

  describe('3. Step Execution Runtime & DAG Traversal', () => {
    it('executes a workflow end-to-end following branch condition', async () => {
      createTestExecution('exec_flow_01'); // trigger payload has amount: 5000

      const result = await executionEngine.processExecution('exec_flow_01');
      expect(result.status).toBe(WORKFLOW_EXECUTION_STATUS.COMPLETED);

      // Inspect completed steps
      const steps = Array.from(stepExecutionsStore.values()).filter((s) => s.executionId === 'exec_flow_01');
      const completedNodeKeys = steps.map((s) => s.nodeKey);

      // Condition evaluated to true (5000 > 1000) -> notify_high_value executed, standard_invoice bypassed
      expect(completedNodeKeys).toContain('trigger_1');
      expect(completedNodeKeys).toContain('check_risk');
      expect(completedNodeKeys).toContain('notify_high_value');
      expect(completedNodeKeys).toContain('end_node');
      expect(completedNodeKeys).not.toContain('standard_invoice');
    });

    it('ensures step execution idempotency (does not duplicate already-completed steps)', async () => {
      createTestExecution('exec_idempotent_01');

      // First run to completion
      await executionEngine.processExecution('exec_idempotent_01');
      const initialStepCount = stepExecutionsStore.size;

      // Repeat step execution call on already completed node
      const repeatStep = await stepRuntime.executeStep('exec_idempotent_01', 'trigger_1');
      expect(repeatStep.status).toBe(WORKFLOW_STEP_STATUS.COMPLETED);

      // No new step records created in store
      expect(stepExecutionsStore.size).toBe(initialStepCount);
    });

    it('supports parallel execution of independent sibling branches', async () => {
      // Build a workflow with parallel branches
      const parallelNodes = [
        { nodeKey: 'trigger', nodeType: WORKFLOW_NODE_TYPE.TRIGGER, config: {} },
        { nodeKey: 'branch_A', nodeType: WORKFLOW_NODE_TYPE.TRANSFORM, config: { mappingRules: { k: 'v1' } } },
        { nodeKey: 'branch_B', nodeType: WORKFLOW_NODE_TYPE.TRANSFORM, config: { mappingRules: { k: 'v2' } } },
        { nodeKey: 'end', nodeType: WORKFLOW_NODE_TYPE.END, config: {} },
      ];
      const parallelEdges = [
        { edgeKey: 'e1', sourceNodeKey: 'trigger', targetNodeKey: 'branch_A' },
        { edgeKey: 'e2', sourceNodeKey: 'trigger', targetNodeKey: 'branch_B' },
        { edgeKey: 'e3', sourceNodeKey: 'branch_A', targetNodeKey: 'end' },
        { edgeKey: 'e4', sourceNodeKey: 'branch_B', targetNodeKey: 'end' },
      ];

      executionsStore.set('exec_parallel_01', {
        id: 'exec_parallel_01',
        workflowId: 'wf_parallel',
        versionId: 'ver_parallel',
        organisationId: TENANT_ALPHA,
        status: WORKFLOW_EXECUTION_STATUS.PENDING,
        triggerType: 'manual',
        triggerPayload: {},
        contextData: { trigger: {} },
        version: { nodes: parallelNodes, edges: parallelEdges },
        stepRuns: [],
      });

      const res = await executionEngine.processExecution('exec_parallel_01');
      expect(res.status).toBe(WORKFLOW_EXECUTION_STATUS.COMPLETED);

      const steps = Array.from(stepExecutionsStore.values()).filter((s) => s.executionId === 'exec_parallel_01');
      const executedKeys = steps.map((s) => s.nodeKey);
      expect(executedKeys).toEqual(expect.arrayContaining(['trigger', 'branch_A', 'branch_B', 'end']));
    });
  });

  // ============================================================================
  // 4. PAUSE, RESUME, AND CANCELLATION MANAGEMENT
  // ============================================================================

  describe('4. Pause, Resume, and Cancellation Controls', () => {
    it('cancels a running execution and prevents downstream steps from starting', async () => {
      createTestExecution('exec_cancel_01');

      // Start flow
      await stepRuntime.startExecutionFlow('exec_cancel_01');
      expect(executionsStore.get('exec_cancel_01').status).toBe(WORKFLOW_EXECUTION_STATUS.RUNNING);

      // Cancel execution
      await executionEngine.cancelExecution('exec_cancel_01', TENANT_ALPHA, 'User requested stop', USER_ALPHA);
      expect(executionsStore.get('exec_cancel_01').status).toBe(WORKFLOW_EXECUTION_STATUS.CANCELLED);

      // Attempt to execute next step: should be skipped
      const skippedStep = await stepRuntime.executeStep('exec_cancel_01', 'check_risk');
      expect(skippedStep.status).toBe(WORKFLOW_STEP_STATUS.SKIPPED);
    });

    it('pauses and resumes an execution safely', async () => {
      createTestExecution('exec_pause_01');

      // Start flow and execute initial step
      await stepRuntime.startExecutionFlow('exec_pause_01');
      await stepRuntime.executeStep('exec_pause_01', 'trigger_1');

      // Pause execution
      await executionEngine.pauseExecution('exec_pause_01', TENANT_ALPHA, 'Maintenance window');
      expect(executionsStore.get('exec_pause_01').status).toBe(WORKFLOW_EXECUTION_STATUS.PAUSED);

      // Resume execution
      const resumeResult = await executionEngine.resumeExecution('exec_pause_01', TENANT_ALPHA, USER_ALPHA);
      expect(resumeResult.status).toBe(WORKFLOW_EXECUTION_STATUS.COMPLETED);
    });
  });

  // ============================================================================
  // 5. CRASH RECOVERY, WATCHDOG & DEAD-LETTER QUEUE
  // ============================================================================

  describe('5. Crash Recovery & Watchdog Subsystem', () => {
    it('detects abandoned running execution without lock and re-queues it', async () => {
      const staleTime = new Date(Date.now() - 400 * 1000); // 400s ago
      executionsStore.set('exec_abandoned_01', {
        id: 'exec_abandoned_01',
        workflowId: 'wf_alpha_01',
        versionId: 'ver_alpha_01',
        organisationId: TENANT_ALPHA,
        status: WORKFLOW_EXECUTION_STATUS.RUNNING,
        startedAt: staleTime,
      });

      const scanResult = await recoveryService.scanAndRecoverAbandonedExecutions(300);
      expect(scanResult.abandonedRunsDetected).toBe(1);
      expect(scanResult.recoveredCount).toBe(1);
      expect(scanResult.details[0].actionTaken).toBe('re_queued');

      // State machine updated to queued
      expect(executionsStore.get('exec_abandoned_01').status).toBe(WORKFLOW_EXECUTION_STATUS.QUEUED);
    });

    it('routes abandoned executions exceeding 1-hour ceiling to Dead-Letter Queue', async () => {
      const ancientTime = new Date(Date.now() - 4000 * 1000); // > 1 hour ago
      executionsStore.set('exec_ancient_01', {
        id: 'exec_ancient_01',
        workflowId: 'wf_alpha_01',
        versionId: 'ver_alpha_01',
        organisationId: TENANT_ALPHA,
        status: WORKFLOW_EXECUTION_STATUS.RUNNING,
        startedAt: ancientTime,
      });

      const scanResult = await recoveryService.scanAndRecoverAbandonedExecutions(300);
      expect(scanResult.timedOutCount).toBe(1);
      expect(scanResult.details[0].actionTaken).toBe('timed_out');
      expect(executionsStore.get('exec_ancient_01').status).toBe(WORKFLOW_EXECUTION_STATUS.TIMED_OUT);

      // Verify DLQ queue depth
      const metrics = await queueService.getQueueMetrics();
      expect(metrics['workflow.dlq.queue'].failed).toBe(1);
    });
  });

  // ============================================================================
  // 6. ZERO-TRUST MULTI-TENANT ISOLATION
  // ============================================================================

  describe('6. Zero-Trust Multi-Tenant Isolation', () => {
    it('prevents Tenant Beta from cancelling or pausing Tenant Alpha execution', async () => {
      createTestExecution('exec_tenant_alpha', TENANT_ALPHA);

      // Tenant Beta attempts cancellation
      await expect(
        executionEngine.cancelExecution('exec_tenant_alpha', TENANT_BETA, 'Intrusion attempt'),
      ).rejects.toThrow('Execution "exec_tenant_alpha" not found for this organisation');

      // Tenant Beta attempts pause
      await expect(
        executionEngine.pauseExecution('exec_tenant_alpha', TENANT_BETA, 'Intrusion attempt'),
      ).rejects.toThrow('Execution "exec_tenant_alpha" not found for this organisation');
    });
  });
});
