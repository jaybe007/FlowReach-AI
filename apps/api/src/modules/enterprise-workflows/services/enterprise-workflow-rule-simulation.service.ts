/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow Rule Simulation & Testing Service
 *
 * Provides a sandboxed simulation environment for rules, decision tables,
 * and AST expressions. Guarantees zero side effects and persists reusable test scenarios.
 */

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowAstExpressionService } from '../rules/ast-expression.service';
import { EnterpriseWorkflowRuleService } from './enterprise-workflow-rule.service';
import { EnterpriseWorkflowDecisionTableService } from './enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowDecisionTreeEngine } from '../rules/decision-tree.engine';
import {
  CreateTestScenarioDto,
  SimulateExpressionDto,
} from '../dto/enterprise-workflow-simulation.dto';
import {
  IRuleSimulationResponse,
  CONDITION_TYPE,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowRuleSimulationService {
  private readonly logger = new Logger(EnterpriseWorkflowRuleSimulationService.name);
  private readonly astService: EnterpriseWorkflowAstExpressionService;
  private readonly treeEngine: EnterpriseWorkflowDecisionTreeEngine;

  constructor(
    private readonly prisma: PrismaService,
    astService: EnterpriseWorkflowAstExpressionService,
    private readonly ruleService: EnterpriseWorkflowRuleService,
    private readonly tableService: EnterpriseWorkflowDecisionTableService,
    treeEngine?: EnterpriseWorkflowDecisionTreeEngine,
  ) {
    this.astService = astService || new EnterpriseWorkflowAstExpressionService();
    this.treeEngine = treeEngine || new EnterpriseWorkflowDecisionTreeEngine(this.astService);
  }

  /**
   * Simulates an arbitrary AST expression safely without side effects.
   */
  public simulateExpression(dto: SimulateExpressionDto): IRuleSimulationResponse {
    const startTime = Date.now();
    try {
      const { ast, profiling } = this.astService.compile(dto.expression);
      const evalOutcome = this.astService.evaluate(ast, dto.context);
      const durationMs = Date.now() - startTime;

      return {
        success: true,
        result: evalOutcome.result,
        durationMs,
        explanation: `Expression evaluated successfully to: ${JSON.stringify(evalOutcome.result)}`,
        astSummary: {
          depth: profiling.depth,
          nodeCount: profiling.nodeCount,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        result: null,
        durationMs: Date.now() - startTime,
        explanation: `Expression compilation/evaluation failed: ${err.message}`,
        error: err.message,
      };
    }
  }

  /**
   * Simulates execution of a business rule against provided context.
   */
  public async simulateRule(
    organisationId: string,
    ruleIdOrKey: string,
    context: Record<string, any>,
    version?: number,
  ): Promise<IRuleSimulationResponse> {
    const startTime = Date.now();
    try {
      const rule = await this.ruleService.getRuleById(organisationId, ruleIdOrKey).catch(async () => {
        return this.ruleService.getRuleByKey(organisationId, ruleIdOrKey);
      });

      const targetVer = version
        ? rule.versions.find((v) => v.version === version)
        : rule.versions[0];

      if (!targetVer) {
        throw new NotFoundException(`Rule version ${version || 'latest'} not found`);
      }

      if (targetVer.conditionType === CONDITION_TYPE.DECISION_TREE && targetVer.decisionTree) {
        // Decision tree simulation
        const treeResult = this.treeEngine.evaluate(targetVer.decisionTree as any, context);
        return {
          success: true,
          result: treeResult,
          durationMs: Date.now() - startTime,
          explanation: treeResult.explanation,
        };
      }

      // Expression rule simulation
      const ruleOutcome = await this.ruleService.evaluateRule(
        organisationId,
        rule.id,
        context,
        targetVer.version,
      );

      const durationMs = Date.now() - startTime;
      return {
        success: true,
        result: ruleOutcome,
        durationMs,
        explanation: ruleOutcome.explanation || 'Rule simulated successfully',
      };
    } catch (err: any) {
      return {
        success: false,
        result: null,
        durationMs: Date.now() - startTime,
        explanation: `Rule simulation failed: ${err.message}`,
        error: err.message,
      };
    }
  }

  /**
   * Simulates execution of a decision table against provided context.
   */
  public async simulateDecisionTable(
    organisationId: string,
    tableIdOrKey: string,
    context: Record<string, any>,
    version?: number,
  ): Promise<IRuleSimulationResponse> {
    const startTime = Date.now();
    try {
      const result = await this.tableService.evaluateTable(
        organisationId,
        tableIdOrKey,
        context,
        version,
      );

      return {
        success: true,
        result,
        durationMs: Date.now() - startTime,
        explanation: result.explanation,
        conflicts: result.conflicts,
      };
    } catch (err: any) {
      return {
        success: false,
        result: null,
        durationMs: Date.now() - startTime,
        explanation: `Decision table simulation failed: ${err.message}`,
        error: err.message,
      };
    }
  }

  /**
   * Saves a reusable test scenario for regression testing.
   */
  public async saveTestScenario(organisationId: string, dto: CreateTestScenarioDto) {
    return this.prisma.enterpriseWorkflowRuleTestScenario.create({
      data: {
        organisationId,
        name: dto.name,
        description: dto.description,
        targetType: dto.targetType,
        targetId: dto.targetId,
        targetVersion: dto.targetVersion,
        inputContext: dto.inputContext as any,
        expectedOutcome: dto.expectedOutcome as any,
      },
    });
  }

  /**
   * Executes a saved test scenario and compares actual outcome to expected outcome.
   */
  public async runTestScenario(organisationId: string, scenarioId: string) {
    const scenario = await this.prisma.enterpriseWorkflowRuleTestScenario.findFirst({
      where: { id: scenarioId, organisationId },
    });

    if (!scenario) {
      throw new NotFoundException(`Test scenario with ID "${scenarioId}" not found`);
    }

    let simResponse: IRuleSimulationResponse;

    if (scenario.targetType === 'RULE') {
      simResponse = await this.simulateRule(
        organisationId,
        scenario.targetId!,
        scenario.inputContext as any,
        scenario.targetVersion || undefined,
      );
    } else if (scenario.targetType === 'DECISION_TABLE') {
      simResponse = await this.simulateDecisionTable(
        organisationId,
        scenario.targetId!,
        scenario.inputContext as any,
        scenario.targetVersion || undefined,
      );
    } else {
      simResponse = this.simulateExpression({
        expression: String(scenario.targetId),
        context: scenario.inputContext as any,
      });
    }

    // Compare actual result with expected outcome
    const expected = scenario.expectedOutcome as any;
    let passed = false;

    if (simResponse.success && simResponse.result) {
      // Check if actual result matches expected outcome keys
      passed = Object.entries(expected).every(([key, val]) => {
        const actualVal = (simResponse.result as any)[key];
        return JSON.stringify(actualVal) === JSON.stringify(val);
      });
    }

    const testResult = {
      passed,
      simResponse,
      expected,
      executedAt: new Date().toISOString(),
    };

    // Update scenario with last run status
    await this.prisma.enterpriseWorkflowRuleTestScenario.update({
      where: { id: scenario.id },
      data: {
        lastRunAt: new Date(),
        lastResult: testResult as any,
      },
    });

    return {
      scenarioId: scenario.id,
      name: scenario.name,
      passed,
      testResult,
    };
  }

  /**
   * Lists saved test scenarios.
   */
  public async listTestScenarios(organisationId: string, targetType?: string, targetId?: string) {
    const where: any = { organisationId };
    if (targetType) where.targetType = targetType;
    if (targetId) where.targetId = targetId;

    return this.prisma.enterpriseWorkflowRuleTestScenario.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
  }
}
