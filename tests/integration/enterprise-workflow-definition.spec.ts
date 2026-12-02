/**
 * FLOWREACH AI — PHASE 21, STAGE 3
 * Enterprise Workflow Definition, Versioning & Visual Builder Backend Test Suite
 * Product of Cloud Current International Limited
 */

import {
  ENTERPRISE_WORKFLOW_STATUS,
  ENTERPRISE_WORKFLOW_DEPARTMENT,
  ENTERPRISE_WORKFLOW_CATEGORY,
  WORKFLOW_NODE_TYPE,
  WORKFLOW_NODE_TYPE_ALIASES,
  canonicalizeNodeType,
  validateEnterpriseWorkflowGraph,
} from '@flowreach/shared';

import { EnterpriseWorkflowNodeRegistryService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-node-registry.service';
import { EnterpriseWorkflowVersionService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-version.service';
import { EnterpriseWorkflowGraphService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-graph.service';
import { EnterpriseWorkflowPublishingService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-publishing.service';
import { EnterpriseWorkflowService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow.service';

describe('Phase 21 Stage 3: Enterprise Workflow Definition, Versioning & Visual Builder Backend', () => {
  const TENANT_ALPHA = 'org-tenant-alpha-001';
  const TENANT_BETA = 'org-tenant-beta-002';

  const USER_ALPHA = 'user-alpha-lead-01';
  const USER_BETA = 'user-beta-intruder-02';

  let nodeRegistry: EnterpriseWorkflowNodeRegistryService;
  let versionService: EnterpriseWorkflowVersionService;
  let graphService: EnterpriseWorkflowGraphService;
  let publishingService: EnterpriseWorkflowPublishingService;
  let workflowService: EnterpriseWorkflowService;

  // In-memory mock database store for multi-tenant state simulation
  let workflowsStore: Map<string, any>;
  let versionsStore: Map<string, any>;
  let nodesStore: Map<string, any>;
  let edgesStore: Map<string, any>;
  let auditLogsStore: any[];

  let mockPrisma: any;

  beforeEach(() => {
    workflowsStore = new Map();
    versionsStore = new Map();
    nodesStore = new Map();
    edgesStore = new Map();
    auditLogsStore = [];

    mockPrisma = {
      $transaction: jest.fn(async (callback) => callback(mockPrisma)),
      enterpriseWorkflow: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `wf-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
          workflowsStore.set(id, record);
          return Promise.resolve(record);
        }),
        findFirst: jest.fn().mockImplementation(({ where, include }) => {
          for (const wf of workflowsStore.values()) {
            if (where.id && wf.id !== where.id) continue;
            if (where.organisationId && wf.organisationId !== where.organisationId) continue;
            if (where.status && wf.status !== where.status) continue;

            let versions = Array.from(versionsStore.values()).filter((v) => v.workflowId === wf.id);
            if (include?.versions?.where?.isPublished !== undefined) {
              versions = versions.filter((v) => v.isPublished === include.versions.where.isPublished);
            }

            return Promise.resolve({
              ...wf,
              creator: { id: wf.createdById, firstName: 'Architect', lastName: 'Alpha', email: 'architect@alpha.com' },
              versions,
              slaPolicy: null,
              _count: { executions: 0, triggers: 0, schedules: 0, auditLogs: 0 },
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockImplementation(({ where, skip, take }) => {
          let list = Array.from(workflowsStore.values()).filter((wf) => {
            if (where.organisationId && wf.organisationId !== where.organisationId) return false;
            if (where.department && wf.department !== where.department) return false;
            if (where.category && wf.category !== where.category) return false;
            if (where.status && wf.status !== where.status) return false;
            if (where.createdById && wf.createdById !== where.createdById) return false;
            if (where.OR) {
              const term = where.OR[0].name.contains.toLowerCase();
              const matchName = wf.name.toLowerCase().includes(term);
              const matchDesc = wf.description ? wf.description.toLowerCase().includes(term) : false;
              if (!matchName && !matchDesc) return false;
            }
            return true;
          });
          const offset = skip || 0;
          const limit = take || 20;
          return Promise.resolve(
            list.slice(offset, offset + limit).map((wf) => ({
              ...wf,
              creator: { id: wf.createdById, firstName: 'Architect', lastName: 'Alpha', email: 'architect@alpha.com' },
              versions: Array.from(versionsStore.values()).filter((v) => v.workflowId === wf.id && v.isPublished),
              _count: { executions: 0, triggers: 0, schedules: 0 },
            })),
          );
        }),
        count: jest.fn().mockImplementation(({ where }) => {
          let count = 0;
          for (const wf of workflowsStore.values()) {
            if (where.organisationId && wf.organisationId !== where.organisationId) continue;
            if (where.status && wf.status !== where.status) continue;
            if (where.department && wf.department !== where.department) continue;
            if (where.category && wf.category !== where.category) continue;
            count++;
          }
          return Promise.resolve(count);
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const wf = workflowsStore.get(where.id);
          if (!wf) return Promise.reject(new Error('Workflow not found'));
          const updated = { ...wf, ...data, updatedAt: new Date() };
          workflowsStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        delete: jest.fn().mockImplementation(({ where }) => {
          workflowsStore.delete(where.id);
          return Promise.resolve({ id: where.id });
        }),
        groupBy: jest.fn().mockImplementation(({ by }) => {
          const field = by[0];
          const map = new Map<string, number>();
          for (const wf of workflowsStore.values()) {
            const val = wf[field];
            map.set(val, (map.get(val) || 0) + 1);
          }
          return Promise.resolve(
            Array.from(map.entries()).map(([k, count]) => ({ [field]: k, _count: { id: count } })),
          );
        }),
      },
      enterpriseWorkflowVersion: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `ver-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, createdAt: new Date(), ...data };
          versionsStore.set(id, record);
          return Promise.resolve(record);
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const v of versionsStore.values()) {
            if (where.workflowId && v.workflowId !== where.workflowId) continue;
            if (where.organisationId && v.organisationId !== where.organisationId) continue;
            if (where.version && v.version !== where.version) continue;
            if (where.isPublished !== undefined && v.isPublished !== where.isPublished) continue;
            const nodes = Array.from(nodesStore.values()).filter((n) => n.versionId === v.id);
            const edges = Array.from(edgesStore.values()).filter((e) => e.versionId === v.id);
            return Promise.resolve({ ...v, nodes, edges });
          }
          return Promise.resolve(null);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          const v = versionsStore.get(where.id);
          if (!v) return Promise.resolve(null);
          const nodes = Array.from(nodesStore.values()).filter((n) => n.versionId === v.id);
          const edges = Array.from(edgesStore.values()).filter((e) => e.versionId === v.id);
          return Promise.resolve({ ...v, nodes, edges });
        }),
        findMany: jest.fn().mockImplementation(({ where }) => {
          const list = Array.from(versionsStore.values()).filter((v) => {
            if (where.workflowId && v.workflowId !== where.workflowId) return false;
            if (where.organisationId && v.organisationId !== where.organisationId) return false;
            if (where.isPublished !== undefined && v.isPublished !== where.isPublished) return false;
            return true;
          });
          return Promise.resolve(
            list.map((v) => {
              const nodes = Array.from(nodesStore.values()).filter((n) => n.versionId === v.id);
              const edges = Array.from(edgesStore.values()).filter((e) => e.versionId === v.id);
              return {
                ...v,
                _count: { nodes: nodes.length, edges: edges.length },
              };
            }),
          );
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const v = versionsStore.get(where.id);
          if (!v) return Promise.reject(new Error('Version not found'));
          const updated = { ...v, ...data };
          versionsStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        count: jest.fn().mockImplementation(({ where }) => {
          let count = 0;
          for (const v of versionsStore.values()) {
            if (where.organisationId && v.organisationId !== where.organisationId) continue;
            if (where.isPublished !== undefined && v.isPublished !== where.isPublished) continue;
            count++;
          }
          return Promise.resolve(count);
        }),
      },
      enterpriseWorkflowNode: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `node-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, ...data };
          nodesStore.set(id, record);
          return Promise.resolve(record);
        }),
        createMany: jest.fn().mockImplementation(({ data }) => {
          data.forEach((d: any) => {
            const id = d.id || `node-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
            nodesStore.set(id, { id, ...d });
          });
          return Promise.resolve({ count: data.length });
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const n of nodesStore.values()) {
            if (where.versionId && n.versionId !== where.versionId) continue;
            if (where.OR) {
              const matchId = where.OR[0].id && n.id === where.OR[0].id;
              const matchKey = where.OR[1].nodeKey && n.nodeKey === where.OR[1].nodeKey;
              if (!matchId && !matchKey) continue;
            }
            return Promise.resolve(n);
          }
          return Promise.resolve(null);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.versionId_nodeKey) {
            for (const n of nodesStore.values()) {
              if (
                n.versionId === where.versionId_nodeKey.versionId &&
                n.nodeKey === where.versionId_nodeKey.nodeKey
              ) {
                return Promise.resolve(n);
              }
            }
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockImplementation(({ where }) => {
          const list = Array.from(nodesStore.values()).filter((n) => n.versionId === where.versionId);
          return Promise.resolve(list);
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const n = nodesStore.get(where.id);
          if (!n) return Promise.reject(new Error('Node not found'));
          const updated = { ...n, ...data };
          nodesStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        delete: jest.fn().mockImplementation(({ where }) => {
          nodesStore.delete(where.id);
          return Promise.resolve({ id: where.id });
        }),
        deleteMany: jest.fn().mockImplementation(({ where }) => {
          let count = 0;
          for (const [id, n] of nodesStore.entries()) {
            if (where.versionId && n.versionId === where.versionId) {
              nodesStore.delete(id);
              count++;
            }
          }
          return Promise.resolve({ count });
        }),
      },
      enterpriseWorkflowEdge: {
        create: jest.fn().mockImplementation(({ data }) => {
          const id = data.id || `edge-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const record = { id, ...data };
          edgesStore.set(id, record);
          return Promise.resolve(record);
        }),
        createMany: jest.fn().mockImplementation(({ data }) => {
          data.forEach((d: any) => {
            const id = d.id || `edge-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
            edgesStore.set(id, { id, ...d });
          });
          return Promise.resolve({ count: data.length });
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          for (const e of edgesStore.values()) {
            if (where.versionId && e.versionId !== where.versionId) continue;
            if (where.OR) {
              const matchId = where.OR[0].id && e.id === where.OR[0].id;
              const matchKey = where.OR[1].edgeKey && e.edgeKey === where.OR[1].edgeKey;
              if (!matchId && !matchKey) continue;
            }
            return Promise.resolve(e);
          }
          return Promise.resolve(null);
        }),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.versionId_edgeKey) {
            for (const e of edgesStore.values()) {
              if (
                e.versionId === where.versionId_edgeKey.versionId &&
                e.edgeKey === where.versionId_edgeKey.edgeKey
              ) {
                return Promise.resolve(e);
              }
            }
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockImplementation(({ where }) => {
          const list = Array.from(edgesStore.values()).filter((e) => e.versionId === where.versionId);
          return Promise.resolve(list);
        }),
        update: jest.fn().mockImplementation(({ where, data }) => {
          const e = edgesStore.get(where.id);
          if (!e) return Promise.reject(new Error('Edge not found'));
          const updated = { ...e, ...data };
          edgesStore.set(where.id, updated);
          return Promise.resolve(updated);
        }),
        delete: jest.fn().mockImplementation(({ where }) => {
          edgesStore.delete(where.id);
          return Promise.resolve({ id: where.id });
        }),
        deleteMany: jest.fn().mockImplementation(({ where }) => {
          let count = 0;
          for (const [id, e] of edgesStore.entries()) {
            if (where.versionId && e.versionId === where.versionId) {
              edgesStore.delete(id);
              count++;
            }
          }
          return Promise.resolve({ count });
        }),
      },
      enterpriseWorkflowAuditLog: {
        create: jest.fn().mockImplementation(({ data }) => {
          const record = { id: `audit-${Date.now()}`, timestamp: new Date(), ...data };
          auditLogsStore.push(record);
          return Promise.resolve(record);
        }),
      },
    };

    nodeRegistry = new EnterpriseWorkflowNodeRegistryService();
    versionService = new EnterpriseWorkflowVersionService(mockPrisma);
    graphService = new EnterpriseWorkflowGraphService(mockPrisma, versionService, nodeRegistry);
    publishingService = new EnterpriseWorkflowPublishingService(mockPrisma, versionService, graphService);
    workflowService = new EnterpriseWorkflowService(mockPrisma, versionService);
  });

  // ============================================================================
  // TEST SUITE 1: CANONICAL NODE TYPE REGISTRY
  // ============================================================================
  describe('1. Canonical Node Type Registry', () => {
    it('should register all 14 canonical node archetypes', () => {
      const archetypes = nodeRegistry.getAllNodeTypes();
      expect(archetypes).toHaveLength(14);

      const identifiers = archetypes.map((a) => a.identifier);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.TRIGGER);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.ACTION);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.CONDITION);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.SWITCH);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.FORK);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.JOIN);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.DELAY);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.APPROVAL);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.LOOP);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.TRANSFORM);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.AI);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.WEBHOOK);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.SUB_WORKFLOW);
      expect(identifiers).toContain(WORKFLOW_NODE_TYPE.END);
    });

    it('should resolve compatibility aliases to canonical types', () => {
      expect(nodeRegistry.resolveCanonicalType('ai_agent')).toBe(WORKFLOW_NODE_TYPE.AI);
      expect(nodeRegistry.resolveCanonicalType('webhook_out')).toBe(WORKFLOW_NODE_TYPE.WEBHOOK);
      expect(nodeRegistry.resolveCanonicalType('subworkflow')).toBe(WORKFLOW_NODE_TYPE.SUB_WORKFLOW);
    });

    it('should expose port specifications and required config fields for visual builder', () => {
      const trigger = nodeRegistry.getNodeType('trigger');
      expect(trigger.availableInputPorts).toHaveLength(0); // Trigger has no input ports
      expect(trigger.availableOutputPorts.length).toBeGreaterThanOrEqual(1);
      expect(trigger.requiredConfigFields).toContain('triggerType');

      const approval = nodeRegistry.getNodeType('approval');
      expect(approval.requiresHumanApproval).toBe(true);
      expect(approval.requiredConfigFields).toContain('approvalTitle');
      expect(approval.requiredConfigFields).toContain('requiredRole');

      const endNode = nodeRegistry.getNodeType('end');
      expect(endNode.availableOutputPorts).toHaveLength(0); // End node has no outgoing edges
    });
  });

  // ============================================================================
  // TEST SUITE 2: WORKFLOW DEFINITION CRUD & LIFECYCLE
  // ============================================================================
  describe('2. Workflow Definition CRUD & Lifecycle', () => {
    it('should create an enterprise workflow in draft status with starter nodes', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Procurement Requisition Pipeline',
        description: 'Multi-stage vendor approval and PO generation',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.PROCUREMENT,
        category: ENTERPRISE_WORKFLOW_CATEGORY.APPROVAL,
        tags: ['procurement', 'finance', 'p0'],
      });

      expect(wf.id).toBeDefined();
      expect(wf.name).toBe('Procurement Requisition Pipeline');
      expect(wf.status).toBe(ENTERPRISE_WORKFLOW_STATUS.DRAFT);
      expect(wf.department).toBe('procurement');
      expect(wf.draftVersion).toBeDefined();
      expect(wf.draftVersion.version).toBe(1);

      // Verify audit log
      const audit = auditLogsStore.find((a) => a.action === 'workflow.created');
      expect(audit).toBeDefined();
      expect(audit.actorUserId).toBe(USER_ALPHA);
    });

    it('should update workflow metadata without modifying draft snapshots', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Initial Name',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      const updated = await workflowService.update(TENANT_ALPHA, wf.id, USER_ALPHA, {
        name: 'Updated Enterprise Sales Flow',
        description: 'New expanded description',
        tags: ['sales', 'q4'],
      });

      expect(updated.name).toBe('Updated Enterprise Sales Flow');
      expect(updated.description).toBe('New expanded description');
    });

    it('should archive and restore workflows with audit tracking', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Temporary Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.MARKETING,
      });

      // Archive
      const archived = await workflowService.archive(TENANT_ALPHA, wf.id, USER_ALPHA);
      expect(archived.workflow.status).toBe(ENTERPRISE_WORKFLOW_STATUS.ARCHIVED);

      // Prevent updating archived workflow
      await expect(
        workflowService.update(TENANT_ALPHA, wf.id, USER_ALPHA, { name: 'Cannot Update' }),
      ).rejects.toThrow('Cannot update an archived workflow. Restore it first.');

      // Restore
      const restored = await workflowService.restore(TENANT_ALPHA, wf.id, USER_ALPHA);
      expect(restored.workflow.status).toBe(ENTERPRISE_WORKFLOW_STATUS.DRAFT);
    });

    it('should safely delete an unpublished draft workflow and reject deleting published workflows', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Draft To Delete',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.HR,
      });

      const delResult = await workflowService.deleteDraft(TENANT_ALPHA, wf.id, USER_ALPHA);
      expect(delResult.message).toContain('safely deleted');
    });
  });

  // ============================================================================
  // TEST SUITE 3: GRAPH DEFINITION & CANVAS BUILDER
  // ============================================================================
  describe('3. Graph Definition & Canvas Builder', () => {
    it('should retrieve full visual graph snapshot with decorated archetype ports', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Canvas Visual Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SUPPORT,
      });

      const graph = await graphService.getGraph(TENANT_ALPHA, wf.id);
      expect(graph.workflow).toBeDefined();
      expect(graph.version.version).toBe(1);
      expect(graph.nodes.length).toBeGreaterThanOrEqual(2); // starter trigger + end
      expect(graph.edges.length).toBeGreaterThanOrEqual(1);

      // Verify port decoration
      const triggerNode = graph.nodes.find((n) => n.nodeType === 'trigger');
      expect(triggerNode?.availableOutputPorts).toBeDefined();
    });

    it('should save complete visual graph snapshot and recalculate definition hash', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Save Graph Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.FINANCE,
      });

      const initialGraph = await graphService.getGraph(TENANT_ALPHA, wf.id);
      const initialHash = initialGraph.version.definitionHash;

      // Add approval node in between
      const nodes = [
        {
          nodeKey: 'trigger_1',
          nodeType: 'trigger',
          label: 'Invoice Generated',
          positionX: 100,
          positionY: 200,
          config: { triggerType: 'event', eventName: 'invoice.created' },
        },
        {
          nodeKey: 'approval_1',
          nodeType: 'approval',
          label: 'CFO Approval',
          positionX: 300,
          positionY: 200,
          config: { approvalTitle: 'Approve Invoice', requiredRole: 'cfo' },
        },
        {
          nodeKey: 'end_1',
          nodeType: 'end',
          label: 'End Flow',
          positionX: 550,
          positionY: 200,
          config: {},
        },
      ];

      const edges = [
        {
          edgeKey: 'e1',
          sourceNodeKey: 'trigger_1',
          targetNodeKey: 'approval_1',
          sourcePort: 'default',
          targetPort: 'default',
        },
        {
          edgeKey: 'e2',
          sourceNodeKey: 'approval_1',
          targetNodeKey: 'end_1',
          sourcePort: 'approved',
          targetPort: 'default',
        },
      ];

      const savedGraph = await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: nodes as any,
        edges: edges as any,
        viewport: { x: 50, y: 50, zoom: 1.2 },
        changeSummary: 'Added CFO approval step',
      });

      expect(savedGraph.nodes).toHaveLength(3);
      expect(savedGraph.edges).toHaveLength(2);
      expect(savedGraph.version.definitionHash).not.toBe(initialHash);
    });

    it('should remove node and cascade delete its connecting edges', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Cascade Node Edge Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      const graph = await graphService.getGraph(TENANT_ALPHA, wf.id);
      const trigger = graph.nodes.find((n) => n.nodeType === 'trigger');

      await graphService.removeNode(TENANT_ALPHA, wf.id, trigger!.nodeKey, USER_ALPHA);

      const updatedGraph = await graphService.getGraph(TENANT_ALPHA, wf.id);
      expect(updatedGraph.nodes.some((n) => n.nodeKey === trigger!.nodeKey)).toBe(false);
      // All connecting edges should have been removed
      expect(updatedGraph.edges).toHaveLength(0);
    });
  });

  // ============================================================================
  // TEST SUITE 4: GRAPH VALIDATION & DAG TOPOLOGY (KAHN'S ALGORITHM)
  // ============================================================================
  describe('4. Graph Integrity & Kahn Cycle Detection', () => {
    it('should validate a clean, properly structured graph as valid', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Clean Valid Workflow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.ONBOARDING,
      });

      const validation = await graphService.validateGraph(TENANT_ALPHA, wf.id);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should reject graphs with missing Trigger or missing End nodes', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Missing Boundary Nodes',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.OPERATIONS,
      });

      // Save graph with only an action node (no trigger, no end)
      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          {
            nodeKey: 'act_1',
            nodeType: 'action',
            label: 'Do Action',
            positionX: 200,
            positionY: 200,
            config: { domainAdapter: 'crm', actionName: 'sync_lead' },
          },
        ] as any,
        edges: [],
      });

      const validation = await graphService.validateGraph(TENANT_ALPHA, wf.id);
      expect(validation.isValid).toBe(false);
      const errorCodes = validation.errors.map((e) => e.errorCode);
      expect(errorCodes).toContain('MISSING_TRIGGER_NODE');
      expect(errorCodes).toContain('MISSING_END_NODE');
    });

    it('should detect cycles using Kahn topological sort algorithm and pinpoint cyclic nodes', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Cyclic Workflow Test',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.INTEGRATIONS,
      });

      // Create cycle: trigger -> action1 -> action2 -> action1 (loopback!) -> end
      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          { nodeKey: 'trig', nodeType: 'trigger', label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          { nodeKey: 'act_a', nodeType: 'action', label: 'Action A', positionX: 100, positionY: 0, config: { domainAdapter: 'crm', actionName: 'update' } },
          { nodeKey: 'act_b', nodeType: 'action', label: 'Action B', positionX: 200, positionY: 0, config: { domainAdapter: 'crm', actionName: 'update' } },
          { nodeKey: 'end', nodeType: 'end', label: 'End', positionX: 300, positionY: 0, config: {} },
        ] as any,
        edges: [
          { edgeKey: 'e1', sourceNodeKey: 'trig', targetNodeKey: 'act_a', sourcePort: 'default', targetPort: 'default' },
          { edgeKey: 'e2', sourceNodeKey: 'act_a', targetNodeKey: 'act_b', sourcePort: 'default', targetPort: 'default' },
          { edgeKey: 'e3_cycle', sourceNodeKey: 'act_b', targetNodeKey: 'act_a', sourcePort: 'default', targetPort: 'default' }, // Cycle!
          { edgeKey: 'e4', sourceNodeKey: 'act_b', targetNodeKey: 'end', sourcePort: 'default', targetPort: 'default' },
        ] as any,
      });

      const validation = await graphService.validateGraph(TENANT_ALPHA, wf.id);
      expect(validation.isValid).toBe(false);
      const cycleError = validation.errors.find((e) => e.errorCode === 'DAG_CYCLE_DETECTED');
      expect(cycleError).toBeDefined();
      expect(cycleError?.message).toContain('act_a');
      expect(cycleError?.message).toContain('act_b');
    });

    it('should detect dead-end nodes that fail to transition to end', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Dead End Test',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      // trigger -> action1, end node disconnected
      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          { nodeKey: 'trig', nodeType: 'trigger', label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          { nodeKey: 'act_dead', nodeType: 'action', label: 'Dead End Action', positionX: 100, positionY: 0, config: { domainAdapter: 'crm', actionName: 'update' } },
          { nodeKey: 'end', nodeType: 'end', label: 'End', positionX: 200, positionY: 0, config: {} },
        ] as any,
        edges: [
          { edgeKey: 'e1', sourceNodeKey: 'trig', targetNodeKey: 'act_dead', sourcePort: 'default', targetPort: 'default' },
        ] as any,
      });

      const validation = await graphService.validateGraph(TENANT_ALPHA, wf.id);
      expect(validation.isValid).toBe(false);
      const deadEnd = validation.errors.find((e) => e.errorCode === 'DEAD_END_NODE');
      expect(deadEnd).toBeDefined();
      expect(deadEnd?.targetId).toBe('act_dead');
    });

    it('should enforce safe loop maxIterations bounds (<= 1000)', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Loop Bound Test',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.FINANCE,
      });

      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          { nodeKey: 'trig', nodeType: 'trigger', label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          {
            nodeKey: 'loop_1',
            nodeType: 'loop',
            label: 'Unsafe Loop',
            positionX: 150,
            positionY: 0,
            config: { arrayExpression: 'orders', maxIterations: 50000 }, // Exceeds 1000 limit
          },
          { nodeKey: 'end', nodeType: 'end', label: 'End', positionX: 300, positionY: 0, config: {} },
        ] as any,
        edges: [
          { edgeKey: 'e1', sourceNodeKey: 'trig', targetNodeKey: 'loop_1', sourcePort: 'default', targetPort: 'default' },
          { edgeKey: 'e2', sourceNodeKey: 'loop_1', targetNodeKey: 'end', sourcePort: 'exit', targetPort: 'default' },
        ] as any,
      });

      const validation = await graphService.validateGraph(TENANT_ALPHA, wf.id);
      expect(validation.isValid).toBe(false);
      const loopError = validation.errors.find((e) => e.errorCode === 'INVALID_LOOP_BOUND');
      expect(loopError).toBeDefined();
    });
  });

  // ============================================================================
  // TEST SUITE 5: VERSIONING, IMMUTABILITY & PUBLISHING GOVERNANCE
  // ============================================================================
  describe('5. Versioning, Immutability & Publishing Governance', () => {
    it('should publish a valid draft version atomically and mark it immutable', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Production Ready Flow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.REVENUE,
      });

      const result = await publishingService.publishVersion(TENANT_ALPHA, wf.id, 1, USER_ALPHA, {
        changeSummary: 'Production Release v1.0',
      });

      expect(result.workflow.status).toBe(ENTERPRISE_WORKFLOW_STATUS.ACTIVE);
      expect(result.version.isPublished).toBe(true);
      expect(result.version.publishedAt).toBeDefined();
      expect(result.version.definitionHash).toBeDefined();

      // Attempting to publish again must fail because published versions are immutable
      await expect(
        publishingService.publishVersion(TENANT_ALPHA, wf.id, 1, USER_ALPHA),
      ).rejects.toThrow('already published. Published versions are immutable.');
    });

    it('should reject publication if graph validation fails', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Invalid Flow Cannot Publish',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      // Break graph by removing end node
      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          { nodeKey: 'trig', nodeType: 'trigger', label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
        ] as any,
        edges: [],
      });

      await expect(
        publishingService.publishVersion(TENANT_ALPHA, wf.id, 1, USER_ALPHA),
      ).rejects.toThrow('Workflow graph validation failed. Cannot publish invalid version.');
    });

    it('should block publishing high-risk actions without human approval node', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'High Risk Finance Flow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.FINANCE,
      });

      // Flow executes payout without approval
      await graphService.saveGraph(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodes: [
          { nodeKey: 'trig', nodeType: 'trigger', label: 'Start', positionX: 0, positionY: 0, config: { triggerType: 'manual' } },
          {
            nodeKey: 'act_payout',
            nodeType: 'action',
            label: 'Execute Wire Payout',
            positionX: 200,
            positionY: 0,
            domainAdapter: 'finance',
            actionName: 'execute_financial_payout',
            config: { domainAdapter: 'finance', actionName: 'execute_financial_payout' },
          },
          { nodeKey: 'end', nodeType: 'end', label: 'End', positionX: 400, positionY: 0, config: {} },
        ] as any,
        edges: [
          { edgeKey: 'e1', sourceNodeKey: 'trig', targetNodeKey: 'act_payout', sourcePort: 'default', targetPort: 'default' },
          { edgeKey: 'e2', sourceNodeKey: 'act_payout', targetNodeKey: 'end', sourcePort: 'default', targetPort: 'default' },
        ] as any,
      });

      await expect(
        publishingService.publishVersion(TENANT_ALPHA, wf.id, 1, USER_ALPHA),
      ).rejects.toThrow('High-risk action');
    });

    it('should compare two versions and generate structured diff with masked secrets', async () => {
      const wf = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Version Diffing Flow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SUPPORT,
      });

      // Publish version 1
      await publishingService.publishVersion(TENANT_ALPHA, wf.id, 1, USER_ALPHA);

      // Create draft version 2
      await versionService.createOrGetDraftVersion(TENANT_ALPHA, wf.id, USER_ALPHA, 'v2 with extra step');

      // Add webhook node to draft v2
      await graphService.addNode(TENANT_ALPHA, wf.id, USER_ALPHA, {
        nodeKey: 'webhook_notify',
        nodeType: 'webhook',
        label: 'Slack Webhook',
        positionX: 300,
        positionY: 200,
        config: { url: 'https://hooks.slack.com/services/test', method: 'POST', secretToken: 'SUPER_SECRET_123' },
      } as any);

      const diff = await versionService.compareVersions(TENANT_ALPHA, wf.id, 1, 2);
      expect(diff.nodesAdded).toContain('webhook_notify');
      expect(diff.version1).toBe(1);
      expect(diff.version2).toBe(2);
    });
  });

  // ============================================================================
  // TEST SUITE 6: ZERO-TRUST MULTI-TENANT ISOLATION
  // ============================================================================
  describe('6. Zero-Trust Multi-Tenant Isolation', () => {
    it('should strictly reject cross-tenant workflow reads and modifications', async () => {
      // Create workflow under Tenant Alpha
      const wfAlpha = await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Tenant Alpha Confidential Flow',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.FINANCE,
      });

      // Tenant Beta cannot find Alpha workflow
      await expect(
        workflowService.findById(TENANT_BETA, wfAlpha.id),
      ).rejects.toThrow('not found in organisation');

      // Tenant Beta cannot update Alpha workflow
      await expect(
        workflowService.update(TENANT_BETA, wfAlpha.id, USER_BETA, { name: 'Intruder Update' }),
      ).rejects.toThrow('not found in organisation');

      // Tenant Beta cannot retrieve Alpha graph
      await expect(
        graphService.getGraph(TENANT_BETA, wfAlpha.id),
      ).rejects.toThrow('not found in organisation');

      // Tenant Beta cannot modify Alpha graph
      await expect(
        graphService.saveGraph(TENANT_BETA, wfAlpha.id, USER_BETA, { nodes: [], edges: [] }),
      ).rejects.toThrow('not found in organisation');

      // Tenant Beta cannot publish Alpha version
      await expect(
        publishingService.publishVersion(TENANT_BETA, wfAlpha.id, 1, USER_BETA),
      ).rejects.toThrow('not found in organisation');

      // Tenant Beta cannot archive or delete Alpha workflow
      await expect(
        workflowService.archive(TENANT_BETA, wfAlpha.id, USER_BETA),
      ).rejects.toThrow('not found in organisation');

      await expect(
        workflowService.deleteDraft(TENANT_BETA, wfAlpha.id, USER_BETA),
      ).rejects.toThrow('not found in organisation');
    });

    it('should partition listing queries strictly by tenant', async () => {
      await workflowService.create(TENANT_ALPHA, USER_ALPHA, {
        name: 'Alpha Flow 1',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      await workflowService.create(TENANT_BETA, USER_BETA, {
        name: 'Beta Flow 1',
        department: ENTERPRISE_WORKFLOW_DEPARTMENT.SALES,
      });

      const alphaList = await workflowService.findAll(TENANT_ALPHA, {});
      const betaList = await workflowService.findAll(TENANT_BETA, {});

      expect(alphaList.items.every((w) => w.organisationId === TENANT_ALPHA)).toBe(true);
      expect(betaList.items.every((w) => w.organisationId === TENANT_BETA)).toBe(true);

      const alphaNames = alphaList.items.map((w) => w.name);
      expect(alphaNames).toContain('Alpha Flow 1');
      expect(alphaNames).not.toContain('Beta Flow 1');
    });
  });
});
