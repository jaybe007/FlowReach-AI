// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI SIMULATION SERVICE
// Sandboxed DAG dry-run execution, branch tracing, synthetic input evaluation,
// virtual-time delays, compensation simulation & predictive latency analytics.
// ==============================================================================

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import {
  WORKFLOW_NODE_TYPE,
  AI_SIMULATION_STATUS,
} from '@flowreach/shared';

export interface ISimulationStepResult {
  nodeKey: string;
  nodeType: string;
  label: string;
  status: 'EXECUTED' | 'SKIPPED' | 'SIMULATED_WAIT' | 'FAILED';
  durationMs: number;
  outputSummary?: Record<string, any>;
  decisionBranch?: string;
  isBottleneck?: boolean;
}

export interface ISimulationExecutionTrace {
  scenarioName: string;
  simulatedPath: ISimulationStepResult[];
  estimatedDurationMs: number;
  identifiedBottlenecks: string[];
  slaBreachRiskPct: number;
  branchEvaluationTrace: any[];
  compensationSimulated: boolean;
  status: string;
}

@Injectable()
export class EnterpriseWorkflowAiSimulationService {
  private readonly logger = new Logger(EnterpriseWorkflowAiSimulationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly graphService: EnterpriseWorkflowGraphService,
  ) {}

  /**
   * Executes a sandboxed dry-run of a workflow DAG using provided or synthetic test inputs.
   */
  async simulateWorkflow(
    organisationId: string,
    workflowId: string,
    inputPayload: Record<string, any> = {},
    scenarioName: string = 'Standard Dry-Run Test Scenario',
    versionNumber?: number,
    sessionId?: string,
  ): Promise<ISimulationExecutionTrace> {
    const graph = await this.graphService.getGraph(organisationId, workflowId, versionNumber);
    const nodes = graph.nodes;
    const edges = graph.edges;

    if (!nodes || nodes.length === 0) {
      throw new NotFoundException(`Workflow '${workflowId}' has no nodes in graph.`);
    }

    const nodeMap = new Map<string, any>();
    for (const n of nodes) {
      nodeMap.set(n.nodeKey, n);
    }

    // Identify trigger
    const trigger = nodes.find((n) => n.nodeType === WORKFLOW_NODE_TYPE.TRIGGER) || nodes[0];

    const simulatedPath: ISimulationStepResult[] = [];
    const branchEvaluationTrace: any[] = [];
    let totalDurationMs = 0;
    const bottlenecks: string[] = [];
    let compensationSimulated = false;

    let currentNodeKey: string | null = trigger.nodeKey;
    const visited = new Set<string>();

    while (currentNodeKey && !visited.has(currentNodeKey)) {
      visited.add(currentNodeKey);
      const node = nodeMap.get(currentNodeKey);
      if (!node) break;

      let stepDuration = 50; // standard 50ms synthetic computation
      let stepStatus: 'EXECUTED' | 'SKIPPED' | 'SIMULATED_WAIT' | 'FAILED' = 'EXECUTED';
      let decisionBranch: string | undefined = undefined;

      switch (node.nodeType) {
        case WORKFLOW_NODE_TYPE.TRIGGER:
          stepDuration = 10;
          break;

        case WORKFLOW_NODE_TYPE.ACTION:
          // Simulate action latency based on domain adapter
          if (node.domainAdapter === 'crm') stepDuration = 120;
          else if (node.domainAdapter === 'finance') stepDuration = 350;
          else if (node.domainAdapter === 'custom_api') stepDuration = 500;
          else stepDuration = 80;

          // If action is compensation
          if (node.isCompensation) {
            compensationSimulated = true;
          }
          break;

        case WORKFLOW_NODE_TYPE.CONDITION:
          stepDuration = 15;
          // Deterministic synthetic condition evaluation
          const expr = (node.config as any)?.expression || '';
          const passes = this.evaluateSimulatedCondition(expr, inputPayload);
          decisionBranch = passes ? 'true_branch' : 'false_branch';
          branchEvaluationTrace.push({
            conditionKey: node.nodeKey,
            expression: expr,
            evaluatedTo: passes,
            selectedBranch: decisionBranch,
          });
          break;

        case WORKFLOW_NODE_TYPE.DELAY:
          const delayMinutes = (node.config as any)?.durationMinutes || 60;
          stepStatus = 'SIMULATED_WAIT';
          stepDuration = delayMinutes * 60 * 1000; // virtual duration
          bottlenecks.push(node.nodeKey);
          break;

        case WORKFLOW_NODE_TYPE.APPROVAL:
          const timeoutHours = (node.config as any)?.timeoutHours || 24;
          stepStatus = 'SIMULATED_WAIT';
          // Estimated typical human review time = 4 hours
          stepDuration = Math.min(4, timeoutHours) * 3600 * 1000;
          bottlenecks.push(node.nodeKey);
          break;

        case WORKFLOW_NODE_TYPE.END:
          stepDuration = 5;
          break;
      }

      totalDurationMs += stepDuration;

      simulatedPath.push({
        nodeKey: node.nodeKey,
        nodeType: node.nodeType,
        label: node.label,
        status: stepStatus,
        durationMs: stepDuration,
        decisionBranch,
        isBottleneck: bottlenecks.includes(node.nodeKey),
      });

      // Find next node via outgoing edges
      const outgoingEdges = edges.filter((e) => e.sourceNodeKey === node.nodeKey);
      if (outgoingEdges.length === 0) {
        break; // terminal leaf
      }

      if (node.nodeType === WORKFLOW_NODE_TYPE.CONDITION && decisionBranch) {
        const matchingEdge = outgoingEdges.find((e) => e.sourcePort === decisionBranch) || outgoingEdges[0];
        currentNodeKey = matchingEdge?.targetNodeKey || null;
      } else {
        currentNodeKey = outgoingEdges[0]?.targetNodeKey || null;
      }
    }

    // Compute SLA breach risk score
    let slaBreachRiskPct = 5.0; // baseline 5%
    if (bottlenecks.length > 2) slaBreachRiskPct += 25.0;
    if (totalDurationMs > 86400000) slaBreachRiskPct += 40.0; // > 24 hours
    slaBreachRiskPct = Math.min(95.0, slaBreachRiskPct);

    const result: ISimulationExecutionTrace = {
      scenarioName,
      simulatedPath,
      estimatedDurationMs: totalDurationMs,
      identifiedBottlenecks: bottlenecks,
      slaBreachRiskPct,
      branchEvaluationTrace,
      compensationSimulated,
      status: AI_SIMULATION_STATUS.COMPLETED,
    };

    // Persist simulation report
    await this.prisma.enterpriseWorkflowAiSimulationReport.create({
      data: {
        organisationId,
        workflowId,
        sessionId: sessionId || null,
        scenarioName,
        inputPayload: inputPayload as any,
        simulatedPath: simulatedPath as any,
        estimatedDurationMs: totalDurationMs,
        identifiedBottlenecks: bottlenecks as any,
        slaBreachRiskPct,
        branchEvaluationTrace: branchEvaluationTrace as any,
        compensationSimulated,
        status: AI_SIMULATION_STATUS.COMPLETED,
      },
    });

    return result;
  }

  /**
   * Evaluates simulated boolean conditions against test payload.
   */
  private evaluateSimulatedCondition(expr: string, payload: Record<string, any>): boolean {
    if (!expr) return true;
    try {
      if (expr.includes('>') && payload.amount !== undefined) {
        const parts = expr.split('>');
        const threshold = parseFloat(parts[1]?.trim() || '0');
        return payload.amount > threshold;
      }
      if (expr.includes('==') && payload.contactStatus) {
        return expr.includes(payload.contactStatus);
      }
    } catch {
      return true;
    }
    return true;
  }
}
