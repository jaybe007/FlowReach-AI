// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI OPTIMIZATION SERVICE
// Inspects workflow DAGs, identifies concurrency bottlenecks, generates non-destructive
// optimization recommendations, and applies human-approved structural enhancements.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import {
  AI_OPTIMIZATION_TYPE,
  AI_OPTIMIZATION_STATUS,
  WORKFLOW_NODE_TYPE,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowAiOptimizationService {
  private readonly logger = new Logger(EnterpriseWorkflowAiOptimizationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly graphService: EnterpriseWorkflowGraphService,
  ) {}

  /**
   * Analyzes an existing workflow graph and generates non-destructive optimization proposals.
   */
  async generateOptimizations(
    organisationId: string,
    workflowId: string,
    versionNumber?: number,
  ) {
    const graph = await this.graphService.getGraph(organisationId, workflowId, versionNumber);
    const nodes = graph.nodes;
    const edges = graph.edges;
    const currentVersion = graph.version.version;

    const proposals: Array<{
      optimizationType: string;
      title: string;
      affectedNodeKeys: string[];
      currentConfig: Record<string, any>;
      proposedConfig: Record<string, any>;
      reason: string;
      expectedBenefit: string;
      potentialRisk?: string;
      confidenceScore: number;
    }> = [];

    // 1. Parallelization Opportunity (Independent sequential actions)
    const actionNodes = nodes.filter((n) => n.nodeType === WORKFLOW_NODE_TYPE.ACTION);
    if (actionNodes.length >= 2) {
      // Check if 2 consecutive actions do not share state/dependency
      for (let i = 0; i < actionNodes.length - 1; i++) {
        const first = actionNodes[i];
        const second = actionNodes[i + 1];

        const hasDirectEdge = edges.some(
          (e) => e.sourceNodeKey === first.nodeKey && e.targetNodeKey === second.nodeKey,
        );

        // If they are executed sequentially but represent different domain adapters (e.g. crm + marketing/operations)
        if (hasDirectEdge && first.domainAdapter !== second.domainAdapter) {
          proposals.push({
            optimizationType: AI_OPTIMIZATION_TYPE.PARALLELIZATION,
            title: `Execute '${first.label}' and '${second.label}' concurrently in parallel fork`,
            affectedNodeKeys: [first.nodeKey, second.nodeKey],
            currentConfig: { executionMode: 'SEQUENTIAL' },
            proposedConfig: {
              executionMode: 'PARALLEL_FORK_JOIN',
              forkKey: `fork_${first.nodeKey}_${second.nodeKey}`,
              joinKey: `join_${first.nodeKey}_${second.nodeKey}`,
            },
            reason: `Action '${first.nodeKey}' and '${second.nodeKey}' operate on independent domain adapters ('${first.domainAdapter}' and '${second.domainAdapter}'). They can be scheduled concurrently.`,
            expectedBenefit: 'Reduces end-to-end execution latency by up to 45% by executing asynchronous tasks in parallel.',
            potentialRisk: 'Requires both services to handle concurrent operations without race conditions.',
            confidenceScore: 0.92,
          });
          break; // Suggest one top parallelization per run
        }
      }
    }

    // 2. SLA Escalation Protection (Approval nodes lacking escalation ladders)
    const approvalNodes = nodes.filter((n) => n.nodeType === WORKFLOW_NODE_TYPE.APPROVAL);
    for (const app of approvalNodes) {
      const config = (app.config as Record<string, any>) || {};
      if (!config.timeoutHours || config.timeoutHours > 48) {
        proposals.push({
          optimizationType: AI_OPTIMIZATION_TYPE.SLA_PROTECTION,
          title: `Configure SLA escalation threshold on '${app.label}'`,
          affectedNodeKeys: [app.nodeKey],
          currentConfig: { timeoutHours: config.timeoutHours || 'UNSET' },
          proposedConfig: {
            timeoutHours: 24,
            escalationAction: 'REASSIGN_MANAGER',
            escalationCalendar: 'STANDARD_BUSINESS_HOURS',
          },
          reason: `Approval node '${app.label}' has an unbounded or high timeout, presenting SLA breach risks for pending human reviews.`,
          expectedBenefit: 'Guarantees human review turnaround within 24 business hours with automated managerial escalation.',
          potentialRisk: 'May escalate to supervisory roles if reviewers are temporarily unavailable.',
          confidenceScore: 0.95,
        });
      }
    }

    // 3. Timeout Tuning (Excessive timeouts on low-latency domain adapters)
    for (const node of nodes) {
      if (node.nodeType === WORKFLOW_NODE_TYPE.ACTION && (node.timeoutSeconds || 0) > 300) {
        proposals.push({
          optimizationType: AI_OPTIMIZATION_TYPE.TIMEOUT_TUNING,
          title: `Tighten execution timeout for '${node.label}' from ${node.timeoutSeconds}s to 60s`,
          affectedNodeKeys: [node.nodeKey],
          currentConfig: { timeoutSeconds: node.timeoutSeconds },
          proposedConfig: { timeoutSeconds: 60 },
          reason: `Action '${node.label}' performs standard internal operations which should complete within seconds. A 300s+ timeout holds worker threads unnecessarily during downstream outages.`,
          expectedBenefit: 'Releases distributed worker locks faster during external system degradation.',
          potentialRisk: 'Slow network connections may trigger premature timeout retries.',
          confidenceScore: 0.88,
        });
      }
    }

    // Persist recommendations
    const persisted = [];
    for (const p of proposals) {
      const rec = await this.prisma.enterpriseWorkflowAiOptimization.create({
        data: {
          organisationId,
          workflowId,
          versionNumber: currentVersion,
          optimizationType: p.optimizationType,
          title: p.title,
          affectedNodeKeys: p.affectedNodeKeys as any,
          currentConfig: p.currentConfig as any,
          proposedConfig: p.proposedConfig as any,
          reason: p.reason,
          expectedBenefit: p.expectedBenefit,
          potentialRisk: p.potentialRisk || null,
          confidenceScore: p.confidenceScore,
          status: AI_OPTIMIZATION_STATUS.PENDING,
        },
      });
      persisted.push(rec);
    }

    return persisted;
  }

  /**
   * Lists optimization recommendations for a workflow.
   */
  async listOptimizations(organisationId: string, workflowId: string) {
    return this.prisma.enterpriseWorkflowAiOptimization.findMany({
      where: { organisationId, workflowId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Applies an approved optimization recommendation to the editable draft version.
   */
  async applyOptimization(
    organisationId: string,
    workflowId: string,
    optimizationId: string,
    userId: string,
  ) {
    const opt = await this.prisma.enterpriseWorkflowAiOptimization.findFirst({
      where: { id: optimizationId, workflowId, organisationId },
    });

    if (!opt) {
      throw new NotFoundException(`Optimization recommendation '${optimizationId}' not found.`);
    }

    if (opt.status === AI_OPTIMIZATION_STATUS.APPLIED) {
      throw new BadRequestException('This optimization has already been applied.');
    }

    // Apply configuration patch based on optimization type
    const graph = await this.graphService.getGraph(organisationId, workflowId);
    const nodes = [...graph.nodes];
    const affectedKeys = (opt.affectedNodeKeys as string[]) || [];

    if (opt.optimizationType === AI_OPTIMIZATION_TYPE.TIMEOUT_TUNING) {
      const targetTimeout = (opt.proposedConfig as any)?.timeoutSeconds || 60;
      for (const n of nodes) {
        if (affectedKeys.includes(n.nodeKey)) {
          n.timeoutSeconds = targetTimeout;
        }
      }
    } else if (opt.optimizationType === AI_OPTIMIZATION_TYPE.SLA_PROTECTION) {
      const proposed = opt.proposedConfig as any;
      for (const n of nodes) {
        if (affectedKeys.includes(n.nodeKey)) {
          n.config = {
            ...(n.config as any),
            timeoutHours: proposed.timeoutHours || 24,
            escalationAction: proposed.escalationAction || 'REASSIGN_MANAGER',
          };
        }
      }
    }

    // Save updated graph to draft
    await this.graphService.saveGraph(organisationId, workflowId, userId, {
      nodes: nodes as any,
      edges: graph.edges as any,
      changeSummary: `Applied AI Optimization: ${opt.title}`,
    });

    // Mark optimization as APPLIED
    return this.prisma.enterpriseWorkflowAiOptimization.update({
      where: { id: optimizationId },
      data: {
        status: AI_OPTIMIZATION_STATUS.APPLIED,
        reviewedByUserId: userId,
        reviewedAt: new Date(),
      },
    });
  }
}
