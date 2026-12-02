// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI REPAIR SERVICE
// Post-mortem failure diagnostics, root-cause classification, configuration patch synthesis,
// and human-authorized repair application into draft workflows.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import { EnterpriseWorkflowAiProviderService } from './enterprise-workflow-ai-provider.service';
import {
  AI_ERROR_CATEGORY,
  AI_REPAIR_STATUS,
  AI_FEATURE_TYPE,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowAiRepairService {
  private readonly logger = new Logger(EnterpriseWorkflowAiRepairService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly graphService: EnterpriseWorkflowGraphService,
    private readonly providerService: EnterpriseWorkflowAiProviderService,
  ) {}

  /**
   * Diagnoses a failed execution and generates a structured repair proposal.
   */
  async diagnoseExecution(
    organisationId: string,
    executionId: string,
    additionalContext?: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id: executionId, organisationId },
      include: {
        stepRuns: true,
        workflow: true,
      },
    });

    if (!execution) {
      throw new NotFoundException(`Execution '${executionId}' not found.`);
    }

    if (execution.status !== 'failed') {
      throw new BadRequestException(`Execution '${executionId}' is in status '${execution.status}', not failed.`);
    }

    const stepRuns = (execution as any).stepRuns || [];
    const failedStep = stepRuns.find((s: any) => s.status === 'failed') || stepRuns[0];
    const failedNodeKey = execution.failedNodeKey || failedStep?.nodeKey || 'unknown_node';
    const errorMessage = execution.errorMessage || failedStep?.errorMessage || 'Unknown execution failure';

    // 1. Classify error category
    const errorCategory = this.classifyError(errorMessage);

    // 2. Synthesize root cause analysis and patch proposal
    const analysis = this.generateRootCauseAndPatch(
      failedNodeKey,
      errorCategory,
      errorMessage,
      additionalContext,
    );

    // 3. Persist proposal
    const proposal = await this.prisma.enterpriseWorkflowAiRepairProposal.create({
      data: {
        organisationId,
        workflowId: execution.workflowId,
        executionId: execution.id,
        failedNodeKey,
        errorCategory,
        rootCauseAnalysis: analysis.rootCauseAnalysis,
        suggestedCorrection: analysis.suggestedCorrection,
        patchConfig: analysis.patchConfig as any,
        requiresApproval: true,
        status: AI_REPAIR_STATUS.PROPOSED,
      },
    });

    return proposal;
  }

  /**
   * Classifies error messages into canonical error categories.
   */
  public classifyError(errorMessage: string): string {
    const msg = errorMessage.toLowerCase();
    if (msg.includes('rate limit') || msg.includes('429') || msg.includes('too many requests')) {
      return AI_ERROR_CATEGORY.RATE_LIMIT;
    }
    if (msg.includes('401') || msg.includes('403') || msg.includes('unauthorized') || msg.includes('credential') || msg.includes('token expired')) {
      return AI_ERROR_CATEGORY.CREDENTIAL;
    }
    if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('deadline')) {
      return AI_ERROR_CATEGORY.TIMEOUT;
    }
    if (msg.includes('validation') || msg.includes('invalid') || msg.includes('schema mismatch')) {
      return AI_ERROR_CATEGORY.VALIDATION;
    }
    if (msg.includes('connection refused') || msg.includes('503') || msg.includes('service unavailable')) {
      return AI_ERROR_CATEGORY.DEPENDENCY;
    }
    return AI_ERROR_CATEGORY.UNHANDLED;
  }

  /**
   * Generates root-cause analysis and configuration patch based on classified error.
   */
  private generateRootCauseAndPatch(
    failedNodeKey: string,
    errorCategory: string,
    errorMessage: string,
    additionalContext?: string,
  ) {
    let rootCauseAnalysis = '';
    let suggestedCorrection = '';
    let patchConfig: Record<string, any> = {};

    switch (errorCategory) {
      case AI_ERROR_CATEGORY.RATE_LIMIT:
        rootCauseAnalysis = `Downstream integration throttled requests for node '${failedNodeKey}' (${errorMessage}). The current retry policy does not introduce sufficient exponential backoff.`;
        suggestedCorrection = 'Increase retry backoff delay from 2s to 10s and cap concurrency.';
        patchConfig = {
          nodeKey: failedNodeKey,
          retryPolicy: { maxAttempts: 5, backoff: 'exponential', initialIntervalMs: 10000 },
        };
        break;

      case AI_ERROR_CATEGORY.CREDENTIAL:
        rootCauseAnalysis = `Authentication failure when executing node '${failedNodeKey}' (${errorMessage}). Target connector credentials appear invalid or expired.`;
        suggestedCorrection = 'Reconnect and re-authenticate the enterprise connector credentials.';
        patchConfig = {
          nodeKey: failedNodeKey,
          reconnectRequired: true,
        };
        break;

      case AI_ERROR_CATEGORY.TIMEOUT:
        rootCauseAnalysis = `Node '${failedNodeKey}' timed out before receiving a response from the downstream service (${errorMessage}).`;
        suggestedCorrection = 'Extend node execution timeout from 30s to 120s and enable circuit breaker.';
        patchConfig = {
          nodeKey: failedNodeKey,
          timeoutSeconds: 120,
        };
        break;

      case AI_ERROR_CATEGORY.VALIDATION:
        rootCauseAnalysis = `Input payload validation failed for node '${failedNodeKey}': ${errorMessage}.`;
        suggestedCorrection = 'Update parameter interpolation bindings to handle null values defensively.';
        patchConfig = {
          nodeKey: failedNodeKey,
          fallbackDefaultValues: true,
        };
        break;

      default:
        rootCauseAnalysis = `Downstream system failure on node '${failedNodeKey}': ${errorMessage}.`;
        suggestedCorrection = 'Add an automated fallback branch or retry policy to tolerate transient outages.';
        patchConfig = {
          nodeKey: failedNodeKey,
          retryPolicy: { maxAttempts: 3, backoff: 'exponential' },
        };
        break;
    }

    if (additionalContext) {
      rootCauseAnalysis += ` Additional context: ${additionalContext}`;
    }

    return {
      rootCauseAnalysis,
      suggestedCorrection,
      patchConfig,
    };
  }

  /**
   * Applies an authorized repair proposal patch to the workflow's editable draft version.
   */
  async applyRepairPatch(
    organisationId: string,
    proposalId: string,
    userId: string,
    approved: boolean,
    reviewNotes?: string,
  ) {
    const proposal = await this.prisma.enterpriseWorkflowAiRepairProposal.findFirst({
      where: { id: proposalId, organisationId },
    });

    if (!proposal) {
      throw new NotFoundException(`Repair proposal '${proposalId}' not found.`);
    }

    if (proposal.status !== AI_REPAIR_STATUS.PROPOSED) {
      throw new BadRequestException(`Proposal is already in status '${proposal.status}'.`);
    }

    if (!approved) {
      return this.prisma.enterpriseWorkflowAiRepairProposal.update({
        where: { id: proposalId },
        data: {
          status: AI_REPAIR_STATUS.REJECTED,
          reviewedByUserId: userId,
          reviewedAt: new Date(),
        },
      });
    }

    // Apply patch to editable draft version
    const graph = await this.graphService.getGraph(organisationId, proposal.workflowId);
    const nodes = [...graph.nodes];
    const patch = proposal.patchConfig as Record<string, any>;

    const targetNode = nodes.find((n) => n.nodeKey === proposal.failedNodeKey);
    if (targetNode) {
      if (patch.timeoutSeconds) {
        targetNode.timeoutSeconds = patch.timeoutSeconds;
      }
      if (patch.retryPolicy) {
        targetNode.retryPolicy = patch.retryPolicy;
      }
      if (patch.reconnectRequired) {
        targetNode.config = {
          ...(targetNode.config as any),
          credentialRefreshFlag: true,
        };
      }

      await this.graphService.saveGraph(organisationId, proposal.workflowId, userId, {
        nodes: nodes as any,
        edges: graph.edges as any,
        changeSummary: `Applied AI Repair Patch for node '${proposal.failedNodeKey}' (${proposal.errorCategory})`,
      });
    }

    return this.prisma.enterpriseWorkflowAiRepairProposal.update({
      where: { id: proposalId },
      data: {
        status: AI_REPAIR_STATUS.APPLIED,
        reviewedByUserId: userId,
        reviewedAt: new Date(),
        appliedAt: new Date(),
      },
    });
  }

  /**
   * Lists repair proposals for an organization or workflow.
   */
  async listRepairProposals(organisationId: string, workflowId?: string) {
    const where: any = { organisationId };
    if (workflowId) {
      where.workflowId = workflowId;
    }
    return this.prisma.enterpriseWorkflowAiRepairProposal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }
}
