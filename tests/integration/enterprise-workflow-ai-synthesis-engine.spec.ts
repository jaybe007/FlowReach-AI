// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI SYNTHESIS ENGINE TEST SUITE
// Tests natural language interpretation, requirements completeness analysis,
// interactive clarification questioning, DAG synthesis & deterministic validation.
// ==============================================================================

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnterpriseWorkflowAiProviderService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-provider.service';
import { EnterpriseWorkflowAiInterpreterService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-interpreter.service';
import { EnterpriseWorkflowAiRequirementsService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-requirements.service';
import { EnterpriseWorkflowAiSynthesisService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-ai-synthesis.service';
import {
  WORKFLOW_NODE_TYPE,
  AI_SESSION_STATUS,
  AI_CLARIFICATION_CATEGORY,
} from '@flowreach/shared';

describe('Enterprise Workflow AI Synthesis Engine (Stage 10)', () => {
  let providerService: EnterpriseWorkflowAiProviderService;
  let interpreterService: EnterpriseWorkflowAiInterpreterService;
  let requirementsService: EnterpriseWorkflowAiRequirementsService;
  let synthesisService: EnterpriseWorkflowAiSynthesisService;

  const sessionsStore = new Map<string, any>();
  const requirementsStore = new Map<string, any>();
  const clarificationsStore = new Map<string, any>();
  const synthesesStore = new Map<string, any>();
  const workflowsStore = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowAiUsageRecord: {
      create: jest.fn().mockResolvedValue({ id: 'usage-1' }),
    },
    enterpriseWorkflowAiSession: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date(), updatedAt: new Date() };
        sessionsStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where, include }) => {
        const s = sessionsStore.get(where.id);
        if (!s) return null;
        if (where.organisationId && s.organisationId !== where.organisationId) return null;
        const res = { ...s };
        if (include?.requirements) {
          res.requirements = Array.from(requirementsStore.values()).filter(
            (r) => r.sessionId === s.id,
          );
        }
        return res;
      }),
      findUnique: jest.fn().mockImplementation(({ where }) => sessionsStore.get(where.id) || null),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = sessionsStore.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        sessionsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAiRequirement: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, createdAt: new Date() };
        requirementsStore.set(id, record);
        return record;
      }),
      updateMany: jest.fn().mockImplementation(({ where, data }) => {
        for (const [id, r] of requirementsStore.entries()) {
          if (r.sessionId === where.sessionId && r.organisationId === where.organisationId) {
            requirementsStore.set(id, { ...r, ...data });
          }
        }
        return { count: 1 };
      }),
    },
    enterpriseWorkflowAiClarification: {
      createMany: jest.fn().mockImplementation(({ data }) => {
        for (const item of data) {
          const id = `clar_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          clarificationsStore.set(id, { ...item, id, isAnswered: false, createdAt: new Date() });
        }
        return { count: data.length };
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(clarificationsStore.values()).filter((c) => {
          if (where.sessionId && c.sessionId !== where.sessionId) return false;
          if (where.organisationId && c.organisationId !== where.organisationId) return false;
          if (where.isAnswered !== undefined && c.isAnswered !== where.isAnswered) return false;
          return true;
        });
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return clarificationsStore.get(where.id) || null;
      }),
      count: jest.fn().mockImplementation(({ where }) => {
        return Array.from(clarificationsStore.values()).filter((c) => {
          if (where.sessionId && c.sessionId !== where.sessionId) return false;
          if (where.organisationId && c.organisationId !== where.organisationId) return false;
          if (where.isAnswered !== undefined && c.isAnswered !== where.isAnswered) return false;
          return true;
        }).length;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = clarificationsStore.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data };
        clarificationsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAiSynthesis: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `syn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const record = { ...data, id, isApplied: false, createdAt: new Date() };
        synthesesStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const syn = synthesesStore.get(where.id);
        if (!syn) return null;
        if (where.sessionId && syn.sessionId !== where.sessionId) return null;
        if (where.organisationId && syn.organisationId !== where.organisationId) return null;
        return syn;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = synthesesStore.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data };
        synthesesStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflow: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `wf_${Date.now()}`;
        const record = { ...data, id, activeVersion: 1 };
        workflowsStore.set(id, record);
        return record;
      }),
    },
  };

  const mockConfig: any = {
    get: jest.fn().mockImplementation((key) => {
      if (key === 'DEFAULT_AI_PROVIDER') return 'mock';
      return null;
    }),
  };

  const mockNodeRegistry: any = {
    resolveCanonicalType: jest.fn((t) => t),
  };

  const mockVersionService: any = {
    calculateDefinitionHash: jest.fn((nodes, edges) => `hash_${nodes.length}_${edges.length}`),
  };

  const mockGraphService: any = {
    saveGraph: jest.fn().mockResolvedValue({
      version: { id: 'draft-ver-1', version: 1 },
      nodes: [],
      edges: [],
    }),
  };

  beforeEach(() => {
    sessionsStore.clear();
    requirementsStore.clear();
    clarificationsStore.clear();
    synthesesStore.clear();
    workflowsStore.clear();
    jest.clearAllMocks();

    providerService = new EnterpriseWorkflowAiProviderService(mockPrisma, mockConfig);
    interpreterService = new EnterpriseWorkflowAiInterpreterService(providerService);
    requirementsService = new EnterpriseWorkflowAiRequirementsService(mockPrisma);
    synthesisService = new EnterpriseWorkflowAiSynthesisService(
      mockPrisma,
      mockNodeRegistry,
      mockVersionService,
      mockGraphService,
    );
  });

  const ORG_ID = 'org-corp-001';
  const USER_ID = 'usr-admin-001';

  it('1. should interpret free-form quotation business prompt into structured intermediate representation', async () => {
    const prompt =
      'Whenever a new customer submits a quotation request, assign the request to a sales representative, notify the sales manager, wait for the representative to contact the customer, and escalate the request if no response is recorded within 24 hours.';

    const ir = await interpreterService.interpretPrompt(ORG_ID, prompt, USER_ID);

    expect(ir).toBeDefined();
    expect(ir.businessObjective).toContain('quotation');
    expect(ir.trigger.sourceDomain).toBe('crm');
    expect(ir.actions.length).toBeGreaterThanOrEqual(1);
    expect(ir.delays.length).toBeGreaterThanOrEqual(1);
    expect(ir.approvals.length).toBeGreaterThanOrEqual(1);
    expect(ir.escalations.length).toBeGreaterThanOrEqual(1);
    expect(ir.confidenceScore).toBeGreaterThanOrEqual(0.8);
  });

  it('2. should fallback to deterministic rule interpreter if prompt is quotation-oriented', () => {
    const ir = interpreterService.fallbackRuleInterpreter(
      'Need quotation triage for inbound sales reps with 24 hour delay',
    );

    expect(ir.trigger.type).toBe('crm.lead_created');
    expect(ir.actions.some((a) => a.actionKey.includes('representative'))).toBe(true);
    expect(ir.delays[0].durationMinutes).toBe(1440);
    expect(ir.approvals[0].requiredRole).toBe('sales_manager');
  });

  it('3. should detect missing information and generate interactive clarification questions', () => {
    const incompleteIr: any = {
      businessObjective: 'Ambiguous process',
      trigger: { type: '', sourceDomain: '' },
      actions: [],
      conditions: [],
      delays: [{ delayKey: 'd1', durationMinutes: 60 }], // lacks business calendar
      approvals: [{ approvalKey: 'app1', title: 'Director Review' }], // lacks requiredRole
      escalations: [],
      integrations: [],
      confidenceScore: 0.7,
    };

    const analysis = requirementsService.analyzeRequirements(incompleteIr);

    expect(analysis.isComplete).toBe(false);
    expect(analysis.missingItems.length).toBeGreaterThan(0);
    expect(analysis.ambiguities.length).toBeGreaterThan(0);
    expect(analysis.clarificationQuestions.length).toBeGreaterThanOrEqual(3);

    const questionKeys = analysis.clarificationQuestions.map((q) => q.questionKey);
    expect(questionKeys).toContain('trigger_type');
    expect(questionKeys).toContain('primary_action');
    expect(questionKeys).toContain('approval_role_app1');
  });

  it('4. should validate requirements as complete when all essential fields are present', () => {
    const completeIr = interpreterService.fallbackRuleInterpreter('Quotation sales follow-up');
    const analysis = requirementsService.analyzeRequirements(completeIr);

    expect(analysis.isComplete).toBe(true);
    expect(analysis.missingItems.length).toBe(0);
    expect(analysis.clarificationQuestions.length).toBe(0);
  });

  it('5. should answer clarification question and advance session status from CLARIFICATION_REQUIRED to IN_PROGRESS', async () => {
    const session = await mockPrisma.enterpriseWorkflowAiSession.create({
      data: {
        organisationId: ORG_ID,
        userId: USER_ID,
        initialPrompt: 'Process refunds',
        status: AI_SESSION_STATUS.IN_PROGRESS,
      },
    });

    const incompleteIr: any = {
      businessObjective: 'Refund review',
      trigger: { type: 'webhook', sourceDomain: 'support' },
      actions: [{ actionKey: 'act1', domainAdapter: 'finance', actionName: 'refund' }],
      approvals: [{ approvalKey: 'app1', title: 'Refund Review' }], // missing role
    };

    const analysis = requirementsService.analyzeRequirements(incompleteIr);
    await requirementsService.persistRequirementsAndClarifications(ORG_ID, session.id, incompleteIr, analysis);

    const updatedSession = sessionsStore.get(session.id);
    expect(updatedSession.status).toBe(AI_SESSION_STATUS.CLARIFICATION_REQUIRED);

    const pending = await requirementsService.getPendingClarifications(ORG_ID, session.id);
    expect(pending.length).toBeGreaterThan(0);

    // Answer the clarification
    await requirementsService.answerClarification(ORG_ID, session.id, pending[0].id, 'finance_manager');

    const resolvedSession = sessionsStore.get(session.id);
    expect(resolvedSession.status).toBe(AI_SESSION_STATUS.IN_PROGRESS);
  });

  it('6. should synthesize complete Phase 21 DAG with canonical Trigger, Action, Delay, Approval and End nodes', () => {
    const ir = interpreterService.fallbackRuleInterpreter('Quotation sales workflow');
    const result = synthesisService.synthesizeDagFromRequirements(ir, {
      workflowName: 'Inbound Quote Orchestrator',
      department: 'sales',
    });

    expect(result.isValid).toBe(true);
    expect(result.workflowName).toBe('Inbound Quote Orchestrator');

    const nodeTypes = result.nodes.map((n) => n.nodeType);
    expect(nodeTypes).toContain(WORKFLOW_NODE_TYPE.TRIGGER);
    expect(nodeTypes).toContain(WORKFLOW_NODE_TYPE.ACTION);
    expect(nodeTypes).toContain(WORKFLOW_NODE_TYPE.DELAY);
    expect(nodeTypes).toContain(WORKFLOW_NODE_TYPE.APPROVAL);
    expect(nodeTypes).toContain(WORKFLOW_NODE_TYPE.END);

    // Check edges connect in sequential order
    expect(result.edges.length).toBe(result.nodes.length - 1);
  });

  it('7. should assign deterministic visual coordinates and compute unique definition hash', () => {
    const ir = interpreterService.fallbackRuleInterpreter('Quotation sales workflow');
    const result = synthesisService.synthesizeDagFromRequirements(ir);

    expect(result.definitionHash).toBeDefined();
    expect(result.definitionHash).toContain('hash_');

    // Verify X positions increment monotonically for horizontal visual layout
    for (let i = 0; i < result.nodes.length - 1; i++) {
      expect(result.nodes[i + 1].positionX).toBeGreaterThan(result.nodes[i].positionX);
    }
  });

  it('8. should pass deterministic in-memory graph validation on valid synthesized DAG', () => {
    const ir = interpreterService.fallbackRuleInterpreter('Quotation sales workflow');
    const result = synthesisService.synthesizeDagFromRequirements(ir);

    const validation = synthesisService.validateSynthesizedDagInMemory(result.nodes, result.edges);
    expect(validation.isValid).toBe(true);
    expect(validation.errors.length).toBe(0);
  });

  it('9. should fail validation if synthesized graph lacks trigger or has broken edge references', () => {
    const invalidNodes: any[] = [
      { nodeKey: 'act_1', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Orphan Action' },
      { nodeKey: 'end_1', nodeType: WORKFLOW_NODE_TYPE.END, label: 'End' },
    ];
    const invalidEdges: any[] = [
      { edgeKey: 'e1', sourceNodeKey: 'non_existent_node', targetNodeKey: 'end_1' },
    ];

    const validation = synthesisService.validateSynthesizedDagInMemory(invalidNodes, invalidEdges);
    expect(validation.isValid).toBe(false);
    expect(validation.errors.some((e) => e.errorCode === 'MISSING_TRIGGER')).toBe(true);
    expect(validation.errors.some((e) => e.errorCode === 'INVALID_EDGE_SOURCE')).toBe(true);
  });

  it('10. should apply validated synthesis into draft version in PostgreSQL without mutating published versions', async () => {
    const session = await mockPrisma.enterpriseWorkflowAiSession.create({
      data: {
        organisationId: ORG_ID,
        userId: USER_ID,
        initialPrompt: 'Quotation workflow',
        status: AI_SESSION_STATUS.IN_PROGRESS,
      },
    });

    const ir = interpreterService.fallbackRuleInterpreter('Quotation sales follow-up');
    const synthResult = synthesisService.synthesizeDagFromRequirements(ir);

    const synthesis = await mockPrisma.enterpriseWorkflowAiSynthesis.create({
      data: {
        sessionId: session.id,
        organisationId: ORG_ID,
        synthesisVersion: 1,
        workflowName: synthResult.workflowName,
        department: synthResult.department,
        category: synthResult.category,
        nodes: synthResult.nodes,
        edges: synthResult.edges,
        definitionHash: synthResult.definitionHash,
        isValid: true,
      },
    });

    const applied = await synthesisService.applySynthesisToDraft(
      ORG_ID,
      USER_ID,
      session.id,
      synthesis.id,
    );

    expect(applied).toBeDefined();
    expect(mockGraphService.saveGraph).toHaveBeenCalledTimes(1);

    const updatedSynthesis = synthesesStore.get(synthesis.id);
    expect(updatedSynthesis.isApplied).toBe(true);

    const updatedSession = sessionsStore.get(session.id);
    expect(updatedSession.status).toBe(AI_SESSION_STATUS.APPLIED);
  });
});
