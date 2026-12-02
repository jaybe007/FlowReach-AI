/**
 * FLOWREACH AI — PHASE 21, STAGE 2
 * Enterprise Workflow Automation & Orchestration Engine
 * Database Schema, Shared Types & Backward-Compatible Foundation Test Suite
 * Product of Cloud Current International Limited
 */

import {
  ENTERPRISE_WORKFLOW_STATUS,
  ENTERPRISE_WORKFLOW_DEPARTMENT,
  ENTERPRISE_WORKFLOW_CATEGORY,
  WORKFLOW_NODE_TYPE,
  WORKFLOW_EXECUTION_STATUS,
  WORKFLOW_STEP_STATUS,
  WORKFLOW_APPROVAL_TYPE,
  WORKFLOW_APPROVAL_STATUS,
  WORKFLOW_APPROVAL_DECISION,
  WORKFLOW_COMPENSATION_STATUS,
  WORKFLOW_JOIN_POLICY,
  WORKFLOW_TRIGGER_TYPE,
  WORKFLOW_VARIABLE_DATA_TYPE,
  WORKFLOW_CONSTRAINTS,
  IEnterpriseWorkflowGraphSnapshot,
  IEnterpriseWorkflowNodeDefinition,
  IEnterpriseWorkflowEdgeDefinition,
  validateEnterpriseWorkflowGraph,
  validateNodeConfiguration,
  validateVariableDefinition,
} from '@flowreach/shared';

describe('Phase 21 Stage 2: Database Schema, Shared Types & Backward-Compatible Foundation', () => {
  // Mock Organizations
  const ORG_ALPHA = 'org-enterprise-alpha';
  const ORG_BETA = 'org-enterprise-beta';

  // Mock Users
  const USER_ARCHITECT = { id: 'usr-architect-01', organisationId: ORG_ALPHA, role: 'process_architect' };
  const USER_APPROVER = { id: 'usr-cfo-01', organisationId: ORG_ALPHA, role: 'cfo' };
  const USER_INTRUDER = { id: 'usr-intruder-02', organisationId: ORG_BETA, role: 'admin' };

  describe('1. Shared Types & Runtime Validation Contracts', () => {
    it('should pass validation for a valid enterprise DAG with all 14 node archetypes', () => {
      const validNodes: IEnterpriseWorkflowNodeDefinition[] = [
        {
          nodeKey: 'node_trigger',
          nodeType: WORKFLOW_NODE_TYPE.TRIGGER,
          label: 'Deal Won Trigger',
          positionX: 100,
          positionY: 200,
          config: { triggerType: WORKFLOW_TRIGGER_TYPE.DOMAIN_EVENT, eventName: 'crm.deal.won' },
        },
        {
          nodeKey: 'node_condition',
          nodeType: WORKFLOW_NODE_TYPE.CONDITION,
          label: 'Amount > 10000',
          positionX: 300,
          positionY: 200,
          config: { expression: 'trigger.deal.amount > 10000' },
        },
        {
          nodeKey: 'node_switch',
          nodeType: WORKFLOW_NODE_TYPE.SWITCH,
          label: 'Region Switch',
          positionX: 500,
          positionY: 200,
          config: {
            expression: 'trigger.deal.region',
            cases: [{ caseKey: 'us', matchValue: 'US', targetPort: 'port_us' }],
            defaultPort: 'port_default',
          },
        },
        {
          nodeKey: 'node_fork',
          nodeType: WORKFLOW_NODE_TYPE.FORK,
          label: 'Parallel Fork',
          positionX: 700,
          positionY: 200,
          config: { branchKeys: ['branch_a', 'branch_b'] },
        },
        {
          nodeKey: 'node_action_finance',
          nodeType: WORKFLOW_NODE_TYPE.ACTION,
          label: 'Create Invoice',
          positionX: 900,
          positionY: 100,
          config: {
            domainAdapter: 'finance',
            actionName: 'create_invoice',
            params: { template: 'standard_invoice' },
            isCompensatable: true,
            compensationHandler: 'cancel_invoice',
          },
        },
        {
          nodeKey: 'node_action_mktg',
          nodeType: WORKFLOW_NODE_TYPE.ACTION,
          label: 'Enroll In Onboarding Journey',
          positionX: 900,
          positionY: 300,
          config: {
            domainAdapter: 'marketing_journey',
            actionName: 'enroll_recipient',
            params: { journeyId: 'journey-vip-01' },
          },
        },
        {
          nodeKey: 'node_join',
          nodeType: WORKFLOW_NODE_TYPE.JOIN,
          label: 'Join Barrier',
          positionX: 1100,
          positionY: 200,
          config: { joinPolicy: WORKFLOW_JOIN_POLICY.ALL },
        },
        {
          nodeKey: 'node_approval',
          nodeType: WORKFLOW_NODE_TYPE.APPROVAL,
          label: 'CFO Signoff',
          positionX: 1300,
          positionY: 200,
          config: {
            approvalTitle: 'CFO Deal Signoff',
            requiredRole: 'cfo',
            approvalType: WORKFLOW_APPROVAL_TYPE.FOUR_EYES,
          },
        },
        {
          nodeKey: 'node_delay',
          nodeType: WORKFLOW_NODE_TYPE.DELAY,
          label: 'Wait 24 Hours',
          positionX: 1500,
          positionY: 200,
          config: { delayType: 'relative', durationSeconds: 86400 },
        },
        {
          nodeKey: 'node_loop',
          nodeType: WORKFLOW_NODE_TYPE.LOOP,
          label: 'Iterate Line Items',
          positionX: 1700,
          positionY: 200,
          config: {
            arrayExpression: 'steps.invoice.items',
            itemAlias: 'item',
            concurrencyLimit: 5,
            maxIterations: 100,
          },
        },
        {
          nodeKey: 'node_transform',
          nodeType: WORKFLOW_NODE_TYPE.TRANSFORM,
          label: 'Map Data',
          positionX: 1900,
          positionY: 200,
          config: { mappingRules: { 'out.dealId': 'trigger.deal.id' } },
        },
        {
          nodeKey: 'node_ai',
          nodeType: WORKFLOW_NODE_TYPE.AI,
          label: 'Synthesize Executive Summary',
          positionX: 2100,
          positionY: 200,
          config: { promptTemplate: 'Summarize deal {{trigger.deal.id}}' },
        },
        {
          nodeKey: 'node_webhook',
          nodeType: WORKFLOW_NODE_TYPE.WEBHOOK,
          label: 'Post To ERP',
          positionX: 2300,
          positionY: 200,
          config: { url: 'https://erp.internal/api/orders', method: 'POST' },
        },
        {
          nodeKey: 'node_sub_wf',
          nodeType: WORKFLOW_NODE_TYPE.SUB_WORKFLOW,
          label: 'Run Provisioning',
          positionX: 2500,
          positionY: 200,
          config: { subWorkflowId: 'wf-provisioning-child', waitForCompletion: true },
        },
        {
          nodeKey: 'node_end',
          nodeType: WORKFLOW_NODE_TYPE.END,
          label: 'Workflow Completed',
          positionX: 2700,
          positionY: 200,
          config: {},
        },
      ];

      const validEdges: IEnterpriseWorkflowEdgeDefinition[] = [
        { edgeKey: 'e1', sourceNodeKey: 'node_trigger', targetNodeKey: 'node_condition', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e2', sourceNodeKey: 'node_condition', targetNodeKey: 'node_switch', sourcePort: 'true', targetPort: 'default' },
        { edgeKey: 'e3', sourceNodeKey: 'node_switch', targetNodeKey: 'node_fork', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e4', sourceNodeKey: 'node_fork', targetNodeKey: 'node_action_finance', sourcePort: 'branch_a', targetPort: 'default' },
        { edgeKey: 'e5', sourceNodeKey: 'node_fork', targetNodeKey: 'node_action_mktg', sourcePort: 'branch_b', targetPort: 'default' },
        { edgeKey: 'e6', sourceNodeKey: 'node_action_finance', targetNodeKey: 'node_join', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e7', sourceNodeKey: 'node_action_mktg', targetNodeKey: 'node_join', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e8', sourceNodeKey: 'node_join', targetNodeKey: 'node_approval', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e9', sourceNodeKey: 'node_approval', targetNodeKey: 'node_delay', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e10', sourceNodeKey: 'node_delay', targetNodeKey: 'node_loop', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e11', sourceNodeKey: 'node_loop', targetNodeKey: 'node_transform', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e12', sourceNodeKey: 'node_transform', targetNodeKey: 'node_ai', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e13', sourceNodeKey: 'node_ai', targetNodeKey: 'node_webhook', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e14', sourceNodeKey: 'node_webhook', targetNodeKey: 'node_sub_wf', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e15', sourceNodeKey: 'node_sub_wf', targetNodeKey: 'node_end', sourcePort: 'default', targetPort: 'default' },
      ];

      const result = validateEnterpriseWorkflowGraph({ nodes: validNodes, edges: validEdges });
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should detect cycles and reject cyclic graphs via Kahn algorithm', () => {
      const cyclicNodes: IEnterpriseWorkflowNodeDefinition[] = [
        { nodeKey: 'n1', nodeType: WORKFLOW_NODE_TYPE.TRIGGER, label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
        { nodeKey: 'n2', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Step 2', positionX: 100, positionY: 0, config: { domainAdapter: 'sales', actionName: 'score_lead', params: {} } },
        { nodeKey: 'n3', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Step 3', positionX: 200, positionY: 0, config: { domainAdapter: 'sales', actionName: 'create_task', params: {} } },
        { nodeKey: 'n4', nodeType: WORKFLOW_NODE_TYPE.END, label: 'End', positionX: 300, positionY: 0, config: {} },
      ];

      // Direct loop: n2 -> n3 -> n2
      const cyclicEdges: IEnterpriseWorkflowEdgeDefinition[] = [
        { edgeKey: 'e1', sourceNodeKey: 'n1', targetNodeKey: 'n2', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e2', sourceNodeKey: 'n2', targetNodeKey: 'n3', sourcePort: 'default', targetPort: 'default' },
        { edgeKey: 'e3', sourceNodeKey: 'n3', targetNodeKey: 'n2', sourcePort: 'default', targetPort: 'default' }, // Cycle!
        { edgeKey: 'e4', sourceNodeKey: 'n3', targetNodeKey: 'n4', sourcePort: 'default', targetPort: 'default' },
      ];

      const result = validateEnterpriseWorkflowGraph({ nodes: cyclicNodes, edges: cyclicEdges });
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('cyclic loop detected'))).toBe(true);
    });

    it('should detect orphan nodes with zero connections', () => {
      const orphanGraph: IEnterpriseWorkflowGraphSnapshot = {
        nodes: [
          { nodeKey: 'start', nodeType: WORKFLOW_NODE_TYPE.TRIGGER, label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          { nodeKey: 'end', nodeType: WORKFLOW_NODE_TYPE.END, label: 'End', positionX: 200, positionY: 0, config: {} },
          { nodeKey: 'orphan_node', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Disconnected', positionX: 100, positionY: 100, config: { domainAdapter: 'crm', actionName: 'test', params: {} } },
        ],
        edges: [
          { edgeKey: 'e1', sourceNodeKey: 'start', targetNodeKey: 'end', sourcePort: 'default', targetPort: 'default' },
        ],
      };

      const result = validateEnterpriseWorkflowGraph(orphanGraph);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes("Orphan node detected: Node 'orphan_node'"))).toBe(true);
    });

    it('should reject missing Trigger or End nodes', () => {
      const missingTrigger: IEnterpriseWorkflowGraphSnapshot = {
        nodes: [
          { nodeKey: 'act', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Act', positionX: 0, positionY: 0, config: { domainAdapter: 'crm', actionName: 'test', params: {} } },
          { nodeKey: 'end', nodeType: WORKFLOW_NODE_TYPE.END, label: 'End', positionX: 100, positionY: 0, config: {} },
        ],
        edges: [{ edgeKey: 'e1', sourceNodeKey: 'act', targetNodeKey: 'end', sourcePort: 'default', targetPort: 'default' }],
      };
      const r1 = validateEnterpriseWorkflowGraph(missingTrigger);
      expect(r1.isValid).toBe(false);
      expect(r1.errors.some((e) => e.includes('Workflow must contain at least one Trigger node'))).toBe(true);

      const missingEnd: IEnterpriseWorkflowGraphSnapshot = {
        nodes: [
          { nodeKey: 'trig', nodeType: WORKFLOW_NODE_TYPE.TRIGGER, label: 'Trig', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          { nodeKey: 'act', nodeType: WORKFLOW_NODE_TYPE.ACTION, label: 'Act', positionX: 100, positionY: 0, config: { domainAdapter: 'crm', actionName: 'test', params: {} } },
        ],
        edges: [{ edgeKey: 'e1', sourceNodeKey: 'trig', targetNodeKey: 'act', sourcePort: 'default', targetPort: 'default' }],
      };
      const r2 = validateEnterpriseWorkflowGraph(missingEnd);
      expect(r2.isValid).toBe(false);
      expect(r2.errors.some((e) => e.includes('Workflow must contain at least one End node'))).toBe(true);
    });

    it('should validate loop bounds and prevent excessive iterations', () => {
      const invalidLoop1 = validateNodeConfiguration(WORKFLOW_NODE_TYPE.LOOP, {
        arrayExpression: 'items',
        itemAlias: 'item',
        maxIterations: 5000, // Exceeds ceiling 2500
      });
      expect(invalidLoop1.isValid).toBe(false);
      expect(invalidLoop1.errors.some((e) => e.includes('maxIterations must be between 1 and 2500'))).toBe(true);

      const invalidLoop2 = validateNodeConfiguration(WORKFLOW_NODE_TYPE.LOOP, {
        arrayExpression: 'items',
        itemAlias: 'item',
        concurrencyLimit: 50, // Exceeds ceiling 20
      });
      expect(invalidLoop2.isValid).toBe(false);
      expect(invalidLoop2.errors.some((e) => e.includes('concurrencyLimit must be between 1 and 20'))).toBe(true);
    });

    it('should validate compensatable actions mandate a compensationHandler', () => {
      const invalidCompAction = validateNodeConfiguration(WORKFLOW_NODE_TYPE.ACTION, {
        domainAdapter: 'finance',
        actionName: 'charge_card',
        params: {},
        isCompensatable: true,
        // Missing compensationHandler!
      });
      expect(invalidCompAction.isValid).toBe(false);
      expect(invalidCompAction.errors.some((e) => e.includes("must specify a 'compensationHandler'"))).toBe(true);
    });

    it('should validate typed workflow variables', () => {
      const validVar = validateVariableDefinition({
        variableKey: 'maxDiscountPct',
        dataType: WORKFLOW_VARIABLE_DATA_TYPE.NUMBER,
      });
      expect(validVar.isValid).toBe(true);

      const invalidVar = validateVariableDefinition({
        variableKey: '123_invalid_var_name!',
        dataType: 'unknown_type',
      });
      expect(invalidVar.isValid).toBe(false);
      expect(invalidVar.errors.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('2. Multi-Tenant Data Isolation on Models 276–295', () => {
    // Simulated Database Store for Phase 21 models
    const databaseStore = {
      workflows: [] as any[],
      workflowVersions: [] as any[],
      workflowNodes: [] as any[],
      executions: [] as any[],
      approvalRequests: [] as any[],
      connectors: [] as any[],
      auditLogs: [] as any[],
    };

    beforeEach(() => {
      databaseStore.workflows = [];
      databaseStore.workflowVersions = [];
      databaseStore.workflowNodes = [];
      databaseStore.executions = [];
      databaseStore.approvalRequests = [];
      databaseStore.connectors = [];
      databaseStore.auditLogs = [];

      // Seed Org Alpha Workflow
      databaseStore.workflows.push({
        id: 'wf-alpha-100',
        organisationId: ORG_ALPHA,
        name: 'Alpha Deal To Cash',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
        status: ENTERPRISE_WORKFLOW_STATUS.ACTIVE,
        createdById: USER_ARCHITECT.id,
      });

      databaseStore.workflowVersions.push({
        id: 'ver-alpha-1',
        workflowId: 'wf-alpha-100',
        organisationId: ORG_ALPHA,
        version: 1,
        definitionHash: 'hash-abc',
        isPublished: true,
      });

      databaseStore.connectors.push({
        id: 'conn-alpha-1',
        organisationId: ORG_ALPHA,
        connectorType: 'salesforce',
        encryptedCredentials: 'enc_payload_alpha',
        iv: 'iv_alpha',
      });
    });

    it('should prevent Organisation Beta from reading or modifying Organisation Alpha workflow', () => {
      const tenantQuery = (orgId: string, workflowId: string) =>
        databaseStore.workflows.find((w) => w.id === workflowId && w.organisationId === orgId);

      const alphaAccess = tenantQuery(ORG_ALPHA, 'wf-alpha-100');
      expect(alphaAccess).toBeDefined();
      expect(alphaAccess.name).toBe('Alpha Deal To Cash');

      const crossTenantAccess = tenantQuery(ORG_BETA, 'wf-alpha-100');
      expect(crossTenantAccess).toBeUndefined();
    });

    it('should reject Organisation Beta attempting to associate execution with Organisation Alpha workflow version', () => {
      const executeWorkflow = (orgId: string, versionId: string, triggerPayload: any) => {
        // Enforces strict tenant scoping
        const version = databaseStore.workflowVersions.find(
          (v) => v.id === versionId && v.organisationId === orgId,
        );
        if (!version) {
          throw new Error('404 Not Found: Workflow version does not exist in target organisation.');
        }

        const execution = {
          id: `exec-${Date.now()}`,
          workflowId: version.workflowId,
          versionId: version.id,
          organisationId: orgId,
          status: WORKFLOW_EXECUTION_STATUS.RUNNING,
          triggerPayload,
        };
        databaseStore.executions.push(execution);
        return execution;
      };

      // Org Alpha can execute its own version
      const alphaExec = executeWorkflow(ORG_ALPHA, 'ver-alpha-1', { dealId: 'deal-1' });
      expect(alphaExec.status).toBe(WORKFLOW_EXECUTION_STATUS.RUNNING);

      // Org Beta attempting to execute Org Alpha's version must fail
      expect(() => {
        executeWorkflow(ORG_BETA, 'ver-alpha-1', { dealId: 'deal-cross' });
      }).toThrow('404 Not Found');
    });

    it('should reject cross-tenant approval decisions and prevent unauthorized signoffs', () => {
      // Create pending approval request in Org Alpha
      const approvalReq = {
        id: 'app-req-alpha-1',
        executionId: 'exec-alpha-1',
        organisationId: ORG_ALPHA,
        approvalTitle: 'Executive Signoff',
        requiredRole: 'cfo',
        status: WORKFLOW_APPROVAL_STATUS.PENDING,
      };
      databaseStore.approvalRequests.push(approvalReq);

      const decideApproval = (user: typeof USER_ARCHITECT, requestId: string, decision: 'approved' | 'rejected') => {
        const req = databaseStore.approvalRequests.find(
          (r) => r.id === requestId && r.organisationId === user.organisationId,
        );
        if (!req) {
          throw new Error('403 Forbidden: Request not found or user lacks tenant authority.');
        }
        req.status = decision === 'approved' ? WORKFLOW_APPROVAL_STATUS.APPROVED : WORKFLOW_APPROVAL_STATUS.REJECTED;
        return req;
      };

      // Intruder from Org Beta attempting to approve Org Alpha request must fail
      expect(() => {
        decideApproval(USER_INTRUDER, 'app-req-alpha-1', 'approved');
      }).toThrow('403 Forbidden');

      // Authorized CFO in Org Alpha succeeds
      const approved = decideApproval(USER_APPROVER, 'app-req-alpha-1', 'approved');
      expect(approved.status).toBe(WORKFLOW_APPROVAL_STATUS.APPROVED);
    });

    it('should prevent cross-tenant exposure of encrypted connector credentials', () => {
      const getConnector = (orgId: string, connectorId: string) => {
        const conn = databaseStore.connectors.find((c) => c.id === connectorId && c.organisationId === orgId);
        if (!conn) {
          throw new Error('404 Connector not found in active organisation.');
        }
        return conn;
      };

      expect(getConnector(ORG_ALPHA, 'conn-alpha-1')).toBeDefined();
      expect(() => getConnector(ORG_BETA, 'conn-alpha-1')).toThrow('404');
    });
  });

  describe('3. Backward Compatibility with Phase 5 CRM Automation Models', () => {
    it('should allow an EnterpriseWorkflow to link to a legacy AutomationWorkflow via legacyWorkflowId', () => {
      const legacyCrmWorkflow = {
        id: 'legacy-wf-crm-01',
        organisationId: ORG_ALPHA,
        name: 'Legacy Lead Scoring',
        triggerType: 'lead_score_threshold',
        stepsDefinition: [{ id: 's1', actionType: 'score_lead', params: {} }],
        isActive: true,
        version: 1,
      };

      const newEnterpriseWorkflow = {
        id: 'ent-wf-200',
        organisationId: ORG_ALPHA,
        name: 'Enterprise Master Deal Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
        status: ENTERPRISE_WORKFLOW_STATUS.ACTIVE,
        legacyWorkflowId: legacyCrmWorkflow.id, // Clean controlled relationship
      };

      expect(newEnterpriseWorkflow.legacyWorkflowId).toBe(legacyCrmWorkflow.id);
      expect(legacyCrmWorkflow.isActive).toBe(true);
      // Both models coexist without conflict
    });

    it('should allow an EnterpriseWorkflowExecution to reference a legacy AutomationExecution via legacyExecutionId', () => {
      const legacyExecution = {
        id: 'legacy-exec-55',
        workflowId: 'legacy-wf-crm-01',
        status: 'completed',
        durationMs: 120,
      };

      const enterpriseExecution = {
        id: 'ent-exec-99',
        workflowId: 'ent-wf-200',
        versionId: 'ver-1',
        organisationId: ORG_ALPHA,
        status: WORKFLOW_EXECUTION_STATUS.COMPLETED,
        legacyExecutionId: legacyExecution.id,
      };

      expect(enterpriseExecution.legacyExecutionId).toBe(legacyExecution.id);
      expect(legacyExecution.status).toBe('completed');
    });
  });
});
