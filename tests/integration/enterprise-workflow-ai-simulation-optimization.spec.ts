// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI SIMULATION & OPTIMIZATION TEST SUITE
// Tests graph optimization detection, parallelization, timeout tuning, SLA protection,
// sandboxed dry-run DAG simulation, branch evaluation & predictive latency analytics.
// ==============================================================================

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowAiOptimizationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-optimization.service';
import { EnterpriseWorkflowAiSimulationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-simulation.service';
import {
  AI_OPTIMIZATION_TYPE,
  AI_OPTIMIZATION_STATUS,
  WORKFLOW_NODE_TYPE,
} from '@flowreach/shared';

describe('Enterprise Workflow AI Simulation & Optimization (Stage 10)', () => {
  let optimizationService: EnterpriseWorkflowAiOptimizationService;
  let simulationService: EnterpriseWorkflowAiSimulationService;

  const optimizationsStore = new Map<string, any>();
  const simulationReportsStore = new Map<string, any>();

  const mockGraphNodes = [
    {
      nodeKey: 'trig_1',
      nodeType: WORKFLOW_NODE_TYPE.TRIGGER,
      label: 'New Lead Created',
      domainAdapter: 'crm',
      timeoutSeconds: 30,
    },
    {
      nodeKey: 'act_crm_enrich',
      nodeType: WORKFLOW_NODE_TYPE.ACTION,
      label: 'Enrich Lead Profile',
      domainAdapter: 'crm',
      timeoutSeconds: 400, // Excessive timeout for internal CRM query
    },
    {
      nodeKey: 'act_ops_notify',
      nodeType: WORKFLOW_NODE_TYPE.ACTION,
      label: 'Send Slack Notification',
      domainAdapter: 'operations',
      timeoutSeconds: 60,
    },
    {
      nodeKey: 'cond_tier',
      nodeType: WORKFLOW_NODE_TYPE.CONDITION,
      label: 'Check Amount > 1000',
      config: { expression: 'amount > 1000' },
    },
    {
      nodeKey: 'appr_manager',
      nodeType: WORKFLOW_NODE_TYPE.APPROVAL,
      label: 'Deal Approval',
      config: { timeoutHours: 72 }, // High timeout presenting SLA breach risk
    },
    {
      nodeKey: 'end_done',
      nodeType: WORKFLOW_NODE_TYPE.END,
      label: 'Finished',
    },
  ];

  const mockGraphEdges = [
    { edgeKey: 'e1', sourceNodeKey: 'trig_1', targetNodeKey: 'act_crm_enrich', sourcePort: 'default' },
    { edgeKey: 'e2', sourceNodeKey: 'act_crm_enrich', targetNodeKey: 'act_ops_notify', sourcePort: 'default' },
    { edgeKey: 'e3', sourceNodeKey: 'act_ops_notify', targetNodeKey: 'cond_tier', sourcePort: 'default' },
    { edgeKey: 'e4', sourceNodeKey: 'cond_tier', targetNodeKey: 'appr_manager', sourcePort: 'true_branch' },
    { edgeKey: 'e5', sourceNodeKey: 'appr_manager', targetNodeKey: 'end_done', sourcePort: 'default' },
  ];

  const mockPrisma: any = {
    enterpriseWorkflowAiOptimization: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `opt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        optimizationsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const o = optimizationsStore.get(where.id);
        if (!o) return null;
        if (where.workflowId && o.workflowId !== where.workflowId) return null;
        if (where.organisationId && o.organisationId !== where.organisationId) return null;
        return o;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(optimizationsStore.values()).filter(
          (o) => o.organisationId === where.organisationId && o.workflowId === where.workflowId,
        );
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = optimizationsStore.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data };
        optimizationsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAiSimulationReport: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `sim_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        simulationReportsStore.set(id, record);
        return record;
      }),
    },
  };

  const mockGraphService: any = {
    getGraph: jest.fn().mockImplementation(() => ({
      workflow: { id: 'wf-101', name: 'Sales Pipeline Flow', activeVersion: 1 },
      version: { id: 'ver-1', version: 1 },
      nodes: [...mockGraphNodes],
      edges: [...mockGraphEdges],
    })),
    saveGraph: jest.fn().mockResolvedValue({
      version: { id: 'draft-ver-2', version: 2 },
      nodes: mockGraphNodes,
      edges: mockGraphEdges,
    }),
  };

  beforeEach(() => {
    optimizationsStore.clear();
    simulationReportsStore.clear();
    jest.clearAllMocks();

    optimizationService = new EnterpriseWorkflowAiOptimizationService(mockPrisma, mockGraphService);
    simulationService = new EnterpriseWorkflowAiSimulationService(mockPrisma, mockGraphService);
  });

  const ORG_ID = 'org-fin-777';
  const WORKFLOW_ID = 'wf-101';
  const USER_ID = 'usr-lead-001';

  it('1. should detect parallelization opportunities between independent sequential actions', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);

    const parallelOpt = opts.find((o) => o.optimizationType === AI_OPTIMIZATION_TYPE.PARALLELIZATION);
    expect(parallelOpt).toBeDefined();
    expect(parallelOpt?.affectedNodeKeys).toContain('act_crm_enrich');
    expect(parallelOpt?.affectedNodeKeys).toContain('act_ops_notify');
    expect(parallelOpt?.expectedBenefit).toContain('latency');
  });

  it('2. should detect SLA escalation risks for human approval nodes with excessive or unset timeouts', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);

    const slaOpt = opts.find((o) => o.optimizationType === AI_OPTIMIZATION_TYPE.SLA_PROTECTION);
    expect(slaOpt).toBeDefined();
    expect(slaOpt?.affectedNodeKeys).toContain('appr_manager');
    expect((slaOpt?.proposedConfig as any)?.timeoutHours).toBe(24);
  });

  it('3. should detect timeout tuning opportunities for low-latency domain adapters', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);

    const timeoutOpt = opts.find((o) => o.optimizationType === AI_OPTIMIZATION_TYPE.TIMEOUT_TUNING);
    expect(timeoutOpt).toBeDefined();
    expect(timeoutOpt?.affectedNodeKeys).toContain('act_crm_enrich');
    expect((timeoutOpt?.proposedConfig as any)?.timeoutSeconds).toBe(60);
  });

  it('4. should never remove or optimize away mandatory approval, security, or compensation nodes', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);

    // Ensure no optimization proposes deleting nodes
    for (const opt of opts) {
      expect((opt.proposedConfig as any)?.action).not.toBe('DELETE_NODE');
      expect((opt.proposedConfig as any)?.deleteNode).toBeUndefined();
    }
  });

  it('5. should apply approved optimization recommendation into editable draft version upon human authorization', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);
    const timeoutOpt = opts.find((o) => o.optimizationType === AI_OPTIMIZATION_TYPE.TIMEOUT_TUNING);

    const applied = await optimizationService.applyOptimization(
      ORG_ID,
      WORKFLOW_ID,
      timeoutOpt!.id,
      USER_ID,
    );

    expect(applied.status).toBe(AI_OPTIMIZATION_STATUS.APPLIED);
    expect(applied.reviewedByUserId).toBe(USER_ID);
    expect(mockGraphService.saveGraph).toHaveBeenCalledTimes(1);
  });

  it('6. should reject applying an optimization that has already been applied', async () => {
    const opts = await optimizationService.generateOptimizations(ORG_ID, WORKFLOW_ID, 1);
    const opt = opts[0];

    // Apply once
    await optimizationService.applyOptimization(ORG_ID, WORKFLOW_ID, opt.id, USER_ID);

    // Apply second time must throw BadRequestException
    await expect(
      optimizationService.applyOptimization(ORG_ID, WORKFLOW_ID, opt.id, USER_ID),
    ).rejects.toThrow(BadRequestException);
  });

  it('7. should execute sandboxed dry-run simulation across conditional branches and virtual delays', async () => {
    const trace = await simulationService.simulateWorkflow(
      ORG_ID,
      WORKFLOW_ID,
      { amount: 1500 }, // Triggers true_branch
      'High Value Deal Simulation',
      1,
    );

    expect(trace).toBeDefined();
    expect(trace.scenarioName).toBe('High Value Deal Simulation');
    expect(trace.simulatedPath.length).toBeGreaterThan(0);

    const conditionStep = trace.simulatedPath.find((s) => s.nodeKey === 'cond_tier');
    expect(conditionStep).toBeDefined();
    expect(conditionStep?.decisionBranch).toBe('true_branch');

    const approvalStep = trace.simulatedPath.find((s) => s.nodeKey === 'appr_manager');
    expect(approvalStep).toBeDefined();
    expect(approvalStep?.status).toBe('SIMULATED_WAIT');
  });

  it('8. should calculate realistic predictive duration and identify bottleneck nodes', async () => {
    const trace = await simulationService.simulateWorkflow(
      ORG_ID,
      WORKFLOW_ID,
      { amount: 500 },
      'Standard Test',
      1,
    );

    expect(trace.estimatedDurationMs).toBeGreaterThan(1000); // Account for simulated human wait
    expect(trace.identifiedBottlenecks).toContain('appr_manager');
  });

  it('9. should compute SLA breach risk percentage and trace branch evaluations', async () => {
    const trace = await simulationService.simulateWorkflow(
      ORG_ID,
      WORKFLOW_ID,
      { amount: 2000 },
      'SLA Breach Risk Scenario',
      1,
    );

    expect(trace.slaBreachRiskPct).toBeGreaterThanOrEqual(5.0);
    expect(trace.branchEvaluationTrace.length).toBeGreaterThanOrEqual(1);
    expect(trace.branchEvaluationTrace[0].evaluatedTo).toBe(true);
  });

  it('10. should record simulation reports with complete trace in PostgreSQL', async () => {
    await simulationService.simulateWorkflow(
      ORG_ID,
      WORKFLOW_ID,
      { amount: 1200 },
      'Persisted Scenario',
      1,
    );

    expect(simulationReportsStore.size).toBe(1);
    const report = Array.from(simulationReportsStore.values())[0];
    expect(report.workflowId).toBe(WORKFLOW_ID);
    expect(report.organisationId).toBe(ORG_ID);
    expect(report.status).toBe('COMPLETED');
  });
});
