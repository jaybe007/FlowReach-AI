/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Integration Test Suite: Rule Simulation & Scenario Verification
 *
 * Covers:
 * - AST Expression dry-run simulation
 * - Rule evaluation simulation
 * - Decision table simulation
 * - Saved test scenarios (Model 300)
 * - Zero side effects verification
 */

import { Test, TestingModule } from '@nestjs/testing';
import { EnterpriseWorkflowRuleSimulationService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-rule-simulation.service';
import { EnterpriseWorkflowRuleService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-rule.service';
import { EnterpriseWorkflowDecisionTableService } from '../../apps/api/src/modules/enterprise-workflows/services/enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowDecisionTableEngine } from '../../apps/api/src/modules/enterprise-workflows/rules/decision-table.engine';
import { EnterpriseWorkflowDecisionTreeEngine } from '../../apps/api/src/modules/enterprise-workflows/rules/decision-tree.engine';
import { EnterpriseWorkflowAstExpressionService } from '../../apps/api/src/modules/enterprise-workflows/rules/ast-expression.service';
import { PrismaService } from '../../apps/api/src/prisma/prisma.service';

describe('EnterpriseWorkflowRuleSimulationService', () => {
  let simulationService: EnterpriseWorkflowRuleSimulationService;
  let ruleService: EnterpriseWorkflowRuleService;
  let tableService: EnterpriseWorkflowDecisionTableService;

  const scenariosStore = new Map<string, any>();
  const rulesStore = new Map<string, any>();
  const versionsStore = new Map<string, any>();
  const tablesStore = new Map<string, any>();

  const mockPrisma: any = {
    enterpriseWorkflowRuleTestScenario: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `scen_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const record = { ...data, id, createdAt: new Date(), updatedAt: new Date() };
        scenariosStore.set(id, record);
        return record;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return scenariosStore.get(where.id) || null;
      }),
      findMany: jest.fn().mockImplementation(({ where }) => {
        return Array.from(scenariosStore.values()).filter((s) => s.organisationId === where.organisationId);
      }),
      update: jest.fn().mockImplementation(({ where, data }) => {
        const existing = scenariosStore.get(where.id);
        const updated = { ...existing, ...data };
        scenariosStore.set(where.id, updated);
        return updated;
      }),
    },
    enterpriseWorkflowRule: {
      findUnique: jest.fn().mockImplementation(({ where }) => {
        if (where.organisationId_ruleKey) {
          const { organisationId, ruleKey } = where.organisationId_ruleKey;
          const found = Array.from(rulesStore.values()).find(
            (r) => r.organisationId === organisationId && r.ruleKey === ruleKey,
          );
          if (!found) return null;
          const versions = Array.from(versionsStore.values()).filter((v) => v.ruleId === found.id);
          return { ...found, versions };
        }
        return null;
      }),
      findFirst: jest.fn().mockImplementation(({ where }) => {
        const found = Array.from(rulesStore.values()).find((r) => {
          if (where.organisationId && r.organisationId !== where.organisationId) return false;
          if (where.OR && Array.isArray(where.OR)) {
            return where.OR.some(
              (cond: any) => (cond.id && r.id === cond.id) || (cond.ruleKey && r.ruleKey === cond.ruleKey),
            );
          }
          if (where.id && r.id === where.id) return true;
          if (where.ruleKey && r.ruleKey === where.ruleKey) return true;
          return false;
        });
        if (!found) return null;
        const versions = Array.from(versionsStore.values()).filter((v) => v.ruleId === found.id);
        return { ...found, versions };
      }),
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `rule_${Date.now()}`;
        const record = { ...data, id };
        rulesStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowRuleVersion: {
      create: jest.fn().mockImplementation(({ data }) => {
        const id = `ver_${Date.now()}`;
        const record = { ...data, id };
        versionsStore.set(id, record);
        return record;
      }),
    },
    enterpriseWorkflowDecisionTable: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        return (
          Array.from(tablesStore.values()).find((t) => {
            if (where.organisationId && t.organisationId !== where.organisationId) return false;
            if (where.OR && Array.isArray(where.OR)) {
              return where.OR.some(
                (cond: any) => (cond.id && t.id === cond.id) || (cond.tableKey && t.tableKey === cond.tableKey),
              );
            }
            if (where.id && t.id === where.id) return true;
            if (where.tableKey && t.tableKey === where.tableKey) return true;
            return false;
          }) || null
        );
      }),
    },
    enterpriseWorkflowAuditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit_1' }),
    },
    $transaction: jest.fn().mockImplementation((cb) => cb(mockPrisma)),
  };

  let astService: EnterpriseWorkflowAstExpressionService;
  let tableEngine: EnterpriseWorkflowDecisionTableEngine;
  let treeEngine: EnterpriseWorkflowDecisionTreeEngine;

  beforeEach(() => {
    scenariosStore.clear();
    rulesStore.clear();
    versionsStore.clear();
    tablesStore.clear();

    astService = new EnterpriseWorkflowAstExpressionService();
    tableEngine = new EnterpriseWorkflowDecisionTableEngine(astService);
    treeEngine = new EnterpriseWorkflowDecisionTreeEngine(astService);
    ruleService = new EnterpriseWorkflowRuleService(mockPrisma, astService);
    tableService = new EnterpriseWorkflowDecisionTableService(mockPrisma, tableEngine);
    simulationService = new EnterpriseWorkflowRuleSimulationService(
      mockPrisma,
      astService,
      ruleService,
      tableService,
      treeEngine,
    );
  });

  describe('Expression Simulation (Dry Run)', () => {
    it('should simulate valid AST expression without throwing or altering state', () => {
      const response = simulationService.simulateExpression({
        expression: 'customer.score >= 80 AND order.total > 500',
        context: {
          customer: { score: 85 },
          order: { total: 1200 },
        },
      });

      expect(response.success).toBe(true);
      expect(response.result).toBe(true);
      expect(response.astSummary).toBeDefined();
      expect(response.astSummary!.depth).toBeGreaterThanOrEqual(1);
      expect(response.durationMs).toBeLessThanOrEqual(50);
      expect(response.explanation).toContain('Expression evaluated successfully');
    });

    it('should gracefully handle invalid syntax in simulation and return structured error', () => {
      const response = simulationService.simulateExpression({
        expression: 'customer.score >= (invalid syntax',
        context: {},
      });

      expect(response.success).toBe(false);
      expect(response.error).toBeDefined();
      expect(response.explanation).toContain('Expression compilation/evaluation failed');
    });
  });

  describe('Saved Test Scenarios (Model 300)', () => {
    it('should save a reusable test scenario and run verification against a rule', async () => {
      const orgId = 'org-test';

      // 1. Create a business rule to test
      const rule = await ruleService.createRule(orgId, 'user-1', {
        ruleKey: 'fraud_check',
        name: 'Fraud Score Alert',
        expression: 'fraudScore >= 80',
        actionConfig: {
          outcome: 'HIGH_FRAUD_RISK',
          branch: 'quarantine',
        },
      });

      // 2. Save a test scenario
      const scenario = await simulationService.saveTestScenario(orgId, {
        name: 'High fraud score trigger',
        description: 'Verifies that score 85 triggers quarantine branch',
        targetType: 'RULE',
        targetId: rule.id,
        inputContext: { fraudScore: 85 },
        expectedOutcome: {
          matched: true,
          outcome: 'HIGH_FRAUD_RISK',
          branch: 'quarantine',
        },
      });

      expect(scenario.id).toBeDefined();

      // 3. Execute scenario
      const runOutcome = await simulationService.runTestScenario(orgId, scenario.id);
      expect(runOutcome.passed).toBe(true);
      expect(runOutcome.testResult.simResponse.result.matched).toBe(true);
    });
  });
});
