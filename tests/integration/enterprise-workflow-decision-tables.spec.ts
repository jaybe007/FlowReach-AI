/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Integration Test Suite: Decision Table Engine & Decision Trees
 *
 * Covers:
 * - Tiered transaction decision table (prompt specification)
 * - Hit policies: FIRST, PRIORITY, ALL, UNIQUE
 * - Range syntax, operator syntax, wildcards
 * - Conflict detection & duplicate rule detection
 * - Nested decision trees with default fallbacks
 * - Multi-tenant isolation
 */

import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowDecisionTableService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowDecisionTableEngine } from '../../apps/api/src/modules/enterprise-workflows/rules/decision-table.engine';
import { EnterpriseWorkflowDecisionTreeEngine } from '../../apps/api/src/modules/enterprise-workflows/rules/decision-tree.engine';
import { EnterpriseWorkflowAstExpressionService } from '../../apps/api/src/modules/enterprise-workflows/rules/ast-expression.service';
import { PrismaService } from '../../apps/api/src/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { DECISION_TABLE_HIT_POLICY, RULE_STATUS } from '@flowreach/shared';

describe('EnterpriseWorkflowDecisionTableEngine & Service', () => {
  let service: EnterpriseWorkflowDecisionTableService;
  let tableEngine: EnterpriseWorkflowDecisionTableEngine;
  let treeEngine: EnterpriseWorkflowDecisionTreeEngine;

  const tablesStore = new Map<string, any>();
  const versionsStore = new Map<string, any>();
  const auditLogs: any[] = [];

  const mockPrisma: any = {
    enterpriseWorkflowDecisionTable: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.organisationId_tableKey) {
          const { organisationId, tableKey } = where.organisationId_tableKey;
          const found = Array.from(tablesStore.values()).find(
            (t) => t.organisationId === organisationId && t.tableKey === tableKey,
          );
          if (!found) return null;
          const versions = Array.from(versionsStore.values())
            .filter((v) => v.tableId === found.id)
            .sort((a, b) => b.version - a.version);
          return { ...found, versions };
        }
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = Array.from(tablesStore.values()).find((t) => {
          if (t.organisationId !== where.organisationId) return false;
          if (where.id && t.id === where.id) return true;
          if (where.OR) {
            return where.OR.some((cond: any) => cond.id === t.id || cond.tableKey === t.tableKey);
          }
          return false;
        });
        if (!found) return null;
        const versions = Array.from(versionsStore.values())
          .filter((v) => v.tableId === found.id)
          .sort((a, b) => b.version - a.version);
        return { ...found, versions };
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(tablesStore.values()).filter((t) => {
          if (t.organisationId !== where.organisationId) return false;
          return true;
        });
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `tbl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const record = { ...data, id, createdAt: new Date(), updatedAt: new Date() };
        tablesStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = tablesStore.get(where.id);
        if (!existing) throw new NotFoundException('Table not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        tablesStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowDecisionTableVersion: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `tblver_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const record = { ...data, id, createdAt: new Date() };
        versionsStore.set(id, record);
        return record;
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = versionsStore.get(where.id);
        if (!existing) throw new NotFoundException('Table version not found');
        const updated = { ...existing, ...data };
        versionsStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockImplementation(({ data }) => {
        auditLogs.push(data);
        return { id: `audit_${Date.now()}`, ...data };
      }),
    },
    $transaction: jest.fn().mockImplementation((cb) => cb(mockPrisma)),
  };

  let astService: EnterpriseWorkflowAstExpressionService;

  beforeEach(() => {
    tablesStore.clear();
    versionsStore.clear();
    auditLogs.length = 0;

    astService = new EnterpriseWorkflowAstExpressionService();
    tableEngine = new EnterpriseWorkflowDecisionTableEngine(astService);
    treeEngine = new EnterpriseWorkflowDecisionTreeEngine(astService);
    service = new EnterpriseWorkflowDecisionTableService(mockPrisma, tableEngine);
  });

  describe('Prompt Specification Decision Table: Tiered Approvals', () => {
    const approvalTableDefinition = {
      tableKey: 'approval_policy',
      name: 'Transaction Approval Matrix',
      hitPolicy: DECISION_TABLE_HIT_POLICY.FIRST,
      inputColumns: [
        {
          columnKey: 'customerTier',
          label: 'Customer Tier',
          expression: 'customer.tier',
          dataType: 'string' as const,
        },
        {
          columnKey: 'amount',
          label: 'Transaction Amount',
          expression: 'order.amount',
          dataType: 'number' as const,
        },
      ],
      outputColumns: [
        {
          columnKey: 'decision',
          label: 'Approval Decision',
          dataType: 'string' as const,
        },
        {
          columnKey: 'requiresReview',
          label: 'Requires Review',
          dataType: 'boolean' as const,
        },
      ],
      rules: [
        // Row 1: Standard, Below 10,000 -> Auto approve
        {
          rowId: 'row_std_low',
          priority: 100,
          conditionCells: {
            customerTier: 'Standard',
            amount: '< 10000',
          },
          outputCells: {
            decision: 'Auto approve',
            requiresReview: false,
          },
          description: 'Standard tier low amount auto approve',
        },
        // Row 2: Standard, 10,000–50,000 -> Manual review
        {
          rowId: 'row_std_med',
          priority: 90,
          conditionCells: {
            customerTier: 'Standard',
            amount: '10000..50000',
          },
          outputCells: {
            decision: 'Manual review',
            requiresReview: true,
          },
          description: 'Standard tier medium amount manual review',
        },
        // Row 3: Enterprise, Below 100,000 -> Auto approve
        {
          rowId: 'row_ent_low',
          priority: 80,
          conditionCells: {
            customerTier: 'Enterprise',
            amount: '< 100000',
          },
          outputCells: {
            decision: 'Auto approve',
            requiresReview: false,
          },
          description: 'Enterprise tier high threshold auto approve',
        },
        // Row 4: Enterprise, 100,000+ -> Executive approval
        {
          rowId: 'row_ent_high',
          priority: 70,
          conditionCells: {
            customerTier: 'Enterprise',
            amount: '>= 100000',
          },
          outputCells: {
            decision: 'Executive approval',
            requiresReview: true,
          },
          description: 'Enterprise tier six-figure executive approval',
        },
      ],
      defaultOutput: {
        decision: 'Default reject',
        requiresReview: false,
      },
    };

    it('should evaluate Standard tier below 10,000 to "Auto approve"', () => {
      const outcome = tableEngine.evaluate(approvalTableDefinition, {
        customer: { tier: 'Standard' },
        order: { amount: 5000 },
      });

      expect(outcome.matchedRows).toHaveLength(1);
      expect(outcome.matchedRows[0].rowId).toBe('row_std_low');
      expect(outcome.output.decision).toBe('Auto approve');
      expect(outcome.output.requiresReview).toBe(false);
    });

    it('should evaluate Standard tier 10,000-50,000 to "Manual review" via range syntax', () => {
      const outcome = tableEngine.evaluate(approvalTableDefinition, {
        customer: { tier: 'Standard' },
        order: { amount: 25000 },
      });

      expect(outcome.matchedRows).toHaveLength(1);
      expect(outcome.matchedRows[0].rowId).toBe('row_std_med');
      expect(outcome.output.decision).toBe('Manual review');
      expect(outcome.output.requiresReview).toBe(true);
    });

    it('should evaluate Enterprise tier below 100,000 to "Auto approve"', () => {
      const outcome = tableEngine.evaluate(approvalTableDefinition, {
        customer: { tier: 'Enterprise' },
        order: { amount: 85000 },
      });

      expect(outcome.matchedRows).toHaveLength(1);
      expect(outcome.matchedRows[0].rowId).toBe('row_ent_low');
      expect(outcome.output.decision).toBe('Auto approve');
      expect(outcome.output.requiresReview).toBe(false);
    });

    it('should evaluate Enterprise tier 100,000+ to "Executive approval"', () => {
      const outcome = tableEngine.evaluate(approvalTableDefinition, {
        customer: { tier: 'Enterprise' },
        order: { amount: 250000 },
      });

      expect(outcome.matchedRows).toHaveLength(1);
      expect(outcome.matchedRows[0].rowId).toBe('row_ent_high');
      expect(outcome.output.decision).toBe('Executive approval');
      expect(outcome.output.requiresReview).toBe(true);
    });

    it('should fallback to default output when no rules match (e.g. Standard > 50,000)', () => {
      const outcome = tableEngine.evaluate(approvalTableDefinition, {
        customer: { tier: 'Standard' },
        order: { amount: 60000 },
      });

      expect(outcome.matchedRows).toHaveLength(0);
      expect(outcome.output.decision).toBe('Default reject');
    });
  });

  describe('Hit Policies: ALL, PRIORITY & UNIQUE', () => {
    const multiMatchTable = {
      hitPolicy: DECISION_TABLE_HIT_POLICY.ALL,
      inputColumns: [
        { columnKey: 'role', label: 'User Role', expression: 'user.role', dataType: 'string' as const },
        { columnKey: 'score', label: 'Score', expression: 'user.score', dataType: 'number' as const },
      ],
      outputColumns: [
        { columnKey: 'permission', label: 'Permission', dataType: 'string' as const },
      ],
      rules: [
        {
          rowId: 'r1',
          priority: 10,
          conditionCells: { role: 'admin', score: '>= 50' },
          outputCells: { permission: 'CAN_DELETE' },
        },
        {
          rowId: 'r2',
          priority: 20,
          conditionCells: { role: 'admin', score: '>= 0' },
          outputCells: { permission: 'CAN_EDIT' },
        },
      ],
    };

    it('should collect all matching rows under ALL hit policy', () => {
      const outcome = tableEngine.evaluate(multiMatchTable, {
        user: { role: 'admin', score: 75 },
      });

      expect(outcome.matchedRows).toHaveLength(2);
      expect(outcome.output.permission).toEqual(['CAN_DELETE', 'CAN_EDIT']);
    });

    it('should select highest priority row under PRIORITY hit policy', () => {
      const priorityTable = {
        ...multiMatchTable,
        hitPolicy: DECISION_TABLE_HIT_POLICY.PRIORITY,
      };

      const outcome = tableEngine.evaluate(priorityTable, {
        user: { role: 'admin', score: 75 },
      });

      expect(outcome.matchedRows).toHaveLength(2);
      expect(outcome.output.permission).toBe('CAN_EDIT'); // r2 has priority 20 > r1 priority 10
    });

    it('should detect violation under UNIQUE hit policy if multiple rows match', () => {
      const uniqueTable = {
        ...multiMatchTable,
        hitPolicy: DECISION_TABLE_HIT_POLICY.UNIQUE,
      };

      const outcome = tableEngine.evaluate(uniqueTable, {
        user: { role: 'admin', score: 75 },
      });

      expect(outcome.conflicts).toBeDefined();
      expect(outcome.conflicts![0]).toMatch(/UNIQUE hit policy violation/);
    });
  });

  describe('Conflict & Duplicate Detection Engine', () => {
    it('should detect duplicate rules with identical conditions and outputs', () => {
      const tableWithDuplicates = {
        inputColumns: [{ columnKey: 'c1', label: 'C1', expression: 'c1', dataType: 'string' as const }],
        outputColumns: [{ columnKey: 'o1', label: 'O1', dataType: 'string' as const }],
        rules: [
          { rowId: 'row1', priority: 1, conditionCells: { c1: 'A' }, outputCells: { o1: 'X' } },
          { rowId: 'row2', priority: 1, conditionCells: { c1: 'A' }, outputCells: { o1: 'X' } },
        ],
      };

      const analysis = tableEngine.detectConflicts(tableWithDuplicates);
      expect(analysis.duplicates).toHaveLength(1);
      expect(analysis.duplicates[0].row1).toBe('row1');
      expect(analysis.duplicates[0].row2).toBe('row2');
    });

    it('should detect conflicting rules with identical conditions but conflicting outputs', () => {
      const tableWithConflicts = {
        inputColumns: [{ columnKey: 'c1', label: 'C1', expression: 'c1', dataType: 'string' as const }],
        outputColumns: [{ columnKey: 'o1', label: 'O1', dataType: 'string' as const }],
        rules: [
          { rowId: 'row1', priority: 1, conditionCells: { c1: 'A' }, outputCells: { o1: 'X' } },
          { rowId: 'row2', priority: 1, conditionCells: { c1: 'A' }, outputCells: { o1: 'Y' } }, // Contradiction
        ],
      };

      const analysis = tableEngine.detectConflicts(tableWithConflicts);
      expect(analysis.conflicts).toHaveLength(1);
      expect(analysis.conflicts[0].row1).toBe('row1');
      expect(analysis.conflicts[0].row2).toBe('row2');
    });
  });

  describe('Complex Decision Tree Engine', () => {
    it('should evaluate nested decision tree with binary branches and fallbacks', () => {
      const decisionTree = {
        id: 'root_risk_check',
        condition: 'customer.isFlagged === true',
        trueBranch: {
          id: 'leaf_manual_fraud_review',
          outcome: 'BLOCK_AND_REVIEW',
          returnValues: { riskLevel: 'HIGH', team: 'fraud_ops' },
        },
        falseBranch: {
          id: 'node_amount_check',
          condition: 'order.amount >= 50000',
          trueBranch: {
            id: 'leaf_vip_concierge',
            outcome: 'HIGH_VALUE_CONCIERGE',
            returnValues: { riskLevel: 'LOW', priorityQueue: true },
          },
          falseBranch: {
            id: 'leaf_standard_pass',
            outcome: 'STANDARD_APPROVAL',
            returnValues: { riskLevel: 'LOW', priorityQueue: false },
          },
        },
      };

      // Flagged customer -> fraud review
      const res1 = treeEngine.evaluate(decisionTree, {
        customer: { isFlagged: true },
        order: { amount: 1000 },
      });
      expect(res1.selectedNodeId).toBe('leaf_manual_fraud_review');
      expect(res1.outcome).toBe('BLOCK_AND_REVIEW');
      expect(res1.pathTaken).toEqual(['root_risk_check', 'leaf_manual_fraud_review']);

      // Unflagged high value -> concierge
      const res2 = treeEngine.evaluate(decisionTree, {
        customer: { isFlagged: false },
        order: { amount: 75000 },
      });
      expect(res2.selectedNodeId).toBe('leaf_vip_concierge');
      expect(res2.outcome).toBe('HIGH_VALUE_CONCIERGE');
      expect(res2.pathTaken).toEqual(['root_risk_check', 'node_amount_check', 'leaf_vip_concierge']);
    });
  });

  describe('Decision Table Service Multi-Tenant Isolation', () => {
    it('should isolate decision tables between organizations', async () => {
      const tblAlpha = await service.createTable('org-alpha', 'user-001', {
        tableKey: 'pricing_matrix',
        name: 'Alpha Pricing Matrix',
        inputColumns: [{ columnKey: 'x', label: 'X', expression: 'x', dataType: 'number' }],
        outputColumns: [{ columnKey: 'y', label: 'Y', dataType: 'number' }],
        rules: [{ rowId: 'r1', priority: 10, conditionCells: { x: '> 0' }, outputCells: { y: 10 } }],
      });

      // Org Beta trying to read Org Alpha's table by ID
      await expect(service.getTableById('org-beta', tblAlpha.id)).rejects.toThrow(NotFoundException);

      // Org Beta trying to evaluate Org Alpha's table
      await expect(service.evaluateTable('org-beta', 'pricing_matrix', { x: 5 })).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
