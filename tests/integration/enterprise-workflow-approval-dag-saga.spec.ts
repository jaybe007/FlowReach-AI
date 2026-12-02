import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowStepRuntimeService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-step-runtime.service';
import { EnterpriseWorkflowApprovalService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-approval.service';
import { EnterpriseWorkflowFormService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-form.service';
import { EnterpriseWorkflowSlaService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-sla.service';
import {
  WORKFLOW_EXECUTION_STATUS,
  WORKFLOW_STEP_STATUS,
  WORKFLOW_NODE_TYPE,
  APPROVAL_STATUS,
} from '@flowreach/shared';

describe('EnterpriseWorkflow DAG Runtime, HITL Node & Form Validation', () => {
  let stepRuntime: EnterpriseWorkflowStepRuntimeService;
  let approvalService: EnterpriseWorkflowApprovalService;
  let formService: EnterpriseWorkflowFormService;
  let slaService: EnterpriseWorkflowSlaService;

  const executionsStore = new Map<string, any>();
  const versionsStore = new Map<string, any>();
  const stepRunsStore = new Map<string, any>();
  const approvalRequestsStore = new Map<string, any>();
  const assignmentsStore = new Map<string, any>();
  const decisionsStore = new Map<string, any>();
  const formsStore = new Map<string, any>();
  const formResponsesStore = new Map<string, any>();
  const auditsStore: any[] = [];
  const releasedLocks: string[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowExecution: {
      findUnique: jest.fn().mockImplementation(({ where, include }) => {
        const exec = executionsStore.get(where.id);
        if (!exec) return null;
        const result = { ...exec };
        if (include?.version) {
          result.version = versionsStore.get(exec.versionId);
        }
        if (include?.stepRuns) {
          result.stepRuns = Array.from(stepRunsStore.values()).filter(
            (s) => s.executionId === exec.id,
          );
        }
        return result;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return executionsStore.get(where.id) || null;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = executionsStore.get(where.id);
        const updated = { ...existing, ...data };
        executionsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowStepExecution: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `step_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, startedAt: new Date() };
        stepRunsStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = stepRunsStore.get(where.id);
        const updated = { ...existing, ...data };
        stepRunsStore.set(where.id, updated);
        return updated;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(stepRunsStore.values()).filter((s) => {
          if (where.executionId && s.executionId !== where.executionId) return false;
          if (where.status && s.status !== where.status) return false;
          return true;
        });
      }),
    },
    enterpriseWorkflowApprovalRequest: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        approvalRequestsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where, include }) => {
        return Array.from(approvalRequestsStore.values()).find((r) => {
          if (where.executionId && r.executionId !== where.executionId) return false;
          if (where.nodeKey && r.nodeKey !== where.nodeKey) return false;
          if (where.organisationId && r.organisationId !== where.organisationId) return false;
          if (where.id && r.id !== where.id) return false;
          return true;
        }) || null;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = approvalRequestsStore.get(where.id);
        const updated = { ...existing, ...data };
        approvalRequestsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowApprovalAssignment: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `asgn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, assignedAt: new Date() };
        assignmentsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowApprovalDecision: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `dec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, decidedAt: new Date() };
        decisionsStore.set(id, record);
        return record;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(decisionsStore.values()).filter((d) => d.requestId === where.requestId);
      }),
    },
    enterpriseWorkflowApprovalForm: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `form_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        formsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return formsStore.get(where.id) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(formsStore.values()).filter(
          (f) => f.organisationId === where.organisationId && f.isActive,
        );
      }),
    },
    enterpriseWorkflowApprovalFormResponse: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `resp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, submittedAt: new Date() };
        formResponsesStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowApprovalAudit: {
      create: jest.fn().mockImplementation(({ data }) => {
        auditsStore.push(data);
        return data;
      }),
    },
    enterpriseWorkflowSlaInstance: {
      create: jest.fn().mockImplementation(({ data }) => data),
    },
  };

  const mockStateMachine: any = {
    transition: jest.fn().mockImplementation((execId, status) => {
      const exec = executionsStore.get(execId);
      if (exec) {
        exec.status = status;
        executionsStore.set(execId, exec);
      }
      return Promise.resolve(exec);
    }),
  };

  const mockStepTracker: any = {
    startStep: jest.fn().mockResolvedValue({ id: 'step_track_001' }),
    completeStep: jest.fn().mockResolvedValue({}),
    failStep: jest.fn().mockResolvedValue({}),
  };

  const mockLockManager: any = {
    releaseLock: jest.fn().mockImplementation((key) => {
      releasedLocks.push(key);
      return Promise.resolve(true);
    }),
  };

  const mockActionRunner: any = {
    executeNode: jest.fn().mockResolvedValue({ success: true, data: {} }),
  };

  const mockInterpolator: any = {
    interpolate: jest.fn().mockImplementation((v) => v),
  };

  beforeEach(() => {
    executionsStore.clear();
    versionsStore.clear();
    stepRunsStore.clear();
    approvalRequestsStore.clear();
    assignmentsStore.clear();
    decisionsStore.clear();
    formsStore.clear();
    formResponsesStore.clear();
    auditsStore.length = 0;
    releasedLocks.length = 0;

    // Seed workflow version with APPROVAL node connected to ACTION node
    versionsStore.set('ver_dag_001', {
      id: 'ver_dag_001',
      nodes: [
        {
          id: 'n1',
          nodeKey: 'node_approval_1',
          nodeType: WORKFLOW_NODE_TYPE.APPROVAL,
          label: 'Customer Refund Approval',
          description: 'Approval required for refund > $500',
          config: {
            title: 'Customer Refund Approval',
            requiredRole: 'finance_manager',
            assignedRole: 'finance_manager',
          },
        },
        {
          id: 'n2',
          nodeKey: 'node_action_dispatch',
          nodeType: WORKFLOW_NODE_TYPE.ACTION,
          label: 'Execute Gateway Refund',
          config: {},
        },
      ],
      edges: [
        {
          id: 'e1',
          sourceNodeKey: 'node_approval_1',
          targetNodeKey: 'node_action_dispatch',
          label: 'approved',
        },
      ],
    });

    executionsStore.set('exec_hitl_001', {
      id: 'exec_hitl_001',
      versionId: 'ver_dag_001',
      organisationId: 'org_test',
      status: WORKFLOW_EXECUTION_STATUS.RUNNING,
      contextData: { refundAmount: 750, currency: 'USD' },
    });

    approvalService = new EnterpriseWorkflowApprovalService(mockPrisma);
    formService = new EnterpriseWorkflowFormService(mockPrisma);
    slaService = new EnterpriseWorkflowSlaService(mockPrisma);

    stepRuntime = new EnterpriseWorkflowStepRuntimeService(
      mockPrisma,
      mockStateMachine,
      mockStepTracker,
      mockLockManager,
      mockInterpolator,
      mockActionRunner,
      undefined,
      undefined,
      undefined,
      approvalService,
      slaService,
    );
  });

  it('1. should transition execution to WAITING and release worker lease when encountering APPROVAL node', async () => {
    const result = await stepRuntime.executeStep('exec_hitl_001', 'node_approval_1');

    expect(result.status).toBe(WORKFLOW_STEP_STATUS.WAITING);
    expect(result.nextReadyNodeKeys).toHaveLength(0);

    // Verify execution transitioned to WAITING
    const exec = executionsStore.get('exec_hitl_001');
    expect(exec.status).toBe(WORKFLOW_EXECUTION_STATUS.WAITING);

    // Verify worker execution lease was safely released
    expect(releasedLocks).toContain('wf:lock:exec_hitl_001');

    // Verify approval request was created in store
    const createdReq = Array.from(approvalRequestsStore.values()).find(
      (r) => r.executionId === 'exec_hitl_001',
    );
    expect(createdReq).toBeDefined();
    expect(createdReq.approvalTitle).toBe('Customer Refund Approval');
    expect(createdReq.status).toBe('pending');
  });

  it('2. should complete step and advance DAG to next node when approval request is approved', async () => {
    // Seed approved request
    approvalRequestsStore.set('req_approved', {
      id: 'req_approved',
      executionId: 'exec_hitl_001',
      nodeKey: 'node_approval_1',
      organisationId: 'org_test',
      status: 'approved',
      resolvedAt: new Date(),
      resolutionDetails: { resolvedBy: 'usr_cfo' },
    });

    const result = await stepRuntime.executeStep('exec_hitl_001', 'node_approval_1');

    expect(result.status).toBe(WORKFLOW_STEP_STATUS.COMPLETED);
    expect(result.outputData.status).toBe('approved');
    expect(result.nextReadyNodeKeys).toContain('node_action_dispatch');
  });

  it('3. should halt progression and throw error when approval request is rejected', async () => {
    // Seed rejected request
    approvalRequestsStore.set('req_rejected', {
      id: 'req_rejected',
      executionId: 'exec_hitl_001',
      nodeKey: 'node_approval_1',
      organisationId: 'org_test',
      status: 'rejected',
      resolutionDetails: { reason: 'Chargeback risk too high' },
    });

    const result = await stepRuntime.executeStep('exec_hitl_001', 'node_approval_1');
    expect(result.status).toBe(WORKFLOW_STEP_STATUS.FAILED);
    expect(result.error).toContain('Approval request "req_rejected" was rejected: Chargeback risk too high');
  });

  it('4. should validate interactive human form inputs against schema and conditional rules', async () => {
    const form = await formService.createForm('org_test', {
      name: 'Credit Limit Increase Form',
      title: 'Credit Assessment',
      schema: [
        { key: 'requestedLimit', label: 'Requested Limit', type: 'number', required: true },
        {
          key: 'requiresCollateral',
          label: 'Requires Collateral',
          type: 'checkbox',
          required: false,
        },
        {
          key: 'collateralAssetType',
          label: 'Collateral Asset Type',
          type: 'select',
          required: true,
          options: [
            { label: 'Real Estate', value: 'REAL_ESTATE' },
            { label: 'Securities', value: 'SECURITIES' },
          ],
          conditionalOn: { fieldKey: 'requiresCollateral', equals: true },
        },
      ],
    });

    // 1. Missing required numeric field -> fails
    const invalidRes = formService.validateFormData(form.schema as any, {
      requiresCollateral: false,
    });
    expect(invalidRes.isValid).toBe(false);
    expect(invalidRes.errors[0]).toContain('Requested Limit" is required');

    // 2. Valid data without collateral
    const validRes1 = formService.validateFormData(form.schema as any, {
      requestedLimit: 50000,
      requiresCollateral: false,
    });
    expect(validRes1.isValid).toBe(true);

    // 3. Collateral true but missing collateral asset type -> fails
    const invalidRes2 = formService.validateFormData(form.schema as any, {
      requestedLimit: 50000,
      requiresCollateral: true,
    });
    expect(invalidRes2.isValid).toBe(false);
    expect(invalidRes2.errors[0]).toContain('Collateral Asset Type" is required');

    // 4. Valid with collateral
    const validRes2 = formService.validateFormData(form.schema as any, {
      requestedLimit: 50000,
      requiresCollateral: true,
      collateralAssetType: 'REAL_ESTATE',
    });
    expect(validRes2.isValid).toBe(true);
  });

  it('5. should enforce tenant isolation preventing cross-tenant approval access', async () => {
    approvalRequestsStore.set('req_org_a', {
      id: 'req_org_a',
      organisationId: 'org_a',
      approvalTitle: 'Secret Mergers & Acquisitions',
      status: 'pending',
    });

    await expect(
      approvalService.getApprovalById('org_b', 'req_org_a'),
    ).rejects.toThrow(NotFoundException);
  });
});
