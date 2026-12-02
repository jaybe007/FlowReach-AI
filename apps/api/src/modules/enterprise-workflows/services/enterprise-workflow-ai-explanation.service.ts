// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI EXPLANATION SERVICE
// Natural language workflow walkthroughs, contextual Q&A, failure explanation,
// branch delay diagnostics & strict credential/PII redaction.
// ==============================================================================

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import { EnterpriseWorkflowAiProviderService } from './enterprise-workflow-ai-provider.service';
import { AI_FEATURE_TYPE } from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowAiExplanationService {
  private readonly logger = new Logger(EnterpriseWorkflowAiExplanationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly graphService: EnterpriseWorkflowGraphService,
    private readonly providerService: EnterpriseWorkflowAiProviderService,
  ) {}

  /**
   * Explains how a workflow operates or answers a specific question regarding graph topology or executions.
   */
  async explainWorkflow(
    organisationId: string,
    workflowId: string,
    userId: string,
    question: string,
    executionId?: string,
    versionNumber?: number,
  ) {
    const graph = await this.graphService.getGraph(organisationId, workflowId, versionNumber);
    const nodes = graph.nodes;
    const edges = graph.edges;

    let executionRecord: any = null;
    let failedStep: any = null;

    if (executionId) {
      executionRecord = await this.prisma.enterpriseWorkflowExecution.findFirst({
        where: { id: executionId, workflowId, organisationId },
        include: { stepRuns: true },
      });
      if (executionRecord) {
        failedStep = executionRecord.stepRuns?.find((s: any) => s.status === 'failed');
      }
    }

    // Redact any potential credentials/tokens in graph context
    const scrubbedNodes = this.providerService.redactContext(
      nodes.map((n) => ({
        key: n.nodeKey,
        type: n.nodeType,
        label: n.label,
        adapter: n.domainAdapter,
        action: n.actionName,
        timeout: n.timeoutSeconds,
      })),
    );

    const contextSummary = {
      workflowName: graph.workflow?.name || 'Enterprise Workflow',
      activeVersion: graph.workflow?.activeVersion || 1,
      nodeCount: nodes.length,
      nodes: scrubbedNodes,
      executionStatus: executionRecord?.status || 'N/A',
      failedStepNodeKey: failedStep?.nodeKey || null,
      failedErrorMessage: failedStep?.errorMessage || null,
    };

    const systemPrompt = `You are the Lead Enterprise Technical Architect for FlowReach AI.
Your role is to clearly and concisely explain workflow structures, execution behavior, and failure causes to business and technical operators.

Strict Security Rules:
1. Never reveal raw API tokens, authorization headers, or passwords.
2. Only reference nodes, steps, and execution states present in the verified workflow context.
3. Structure your response into:
   - [VERIFIED CONFIGURATION]: What the workflow is designed to do.
   - [EXECUTION EVIDENCE]: What actually occurred (if execution context is provided).
   - [AI ANALYSIS]: Answer to the user's question.
   - [RECOMMENDATION]: Actionable advice for the operator.`;

    const userPrompt = `Workflow Context:\n${JSON.stringify(contextSummary, null, 2)}\n\nUser Question:\n${question}`;

    const completion = await this.providerService.complete(
      organisationId,
      AI_FEATURE_TYPE.EXPLANATION,
      {
        systemPrompt,
        userPrompt,
        temperature: 0.1,
      },
      userId,
    );

    let answerText = completion.content;
    if (
      !answerText ||
      answerText.length < 20 ||
      (completion.provider === 'mock' && !answerText.includes('[VERIFIED CONFIGURATION]'))
    ) {
      answerText = this.fallbackExplanation(question, contextSummary);
    }

    // Extract referenced node keys
    const referencedNodeKeys = nodes
      .map((n) => n.nodeKey)
      .filter((k) => answerText.toLowerCase().includes(k.toLowerCase()) || question.toLowerCase().includes(k.toLowerCase()));

    // Persist explanation record
    const explanation = await this.prisma.enterpriseWorkflowAiExplanation.create({
      data: {
        organisationId,
        workflowId,
        executionId: executionId || null,
        userId,
        question,
        explanationType: executionId ? 'failure_reason' : 'graph_overview',
        answerText,
        referencedNodeKeys: referencedNodeKeys as any,
        metadata: {
          nodeCount: nodes.length,
          executionId: executionId || null,
        },
      },
    });

    return explanation;
  }

  /**
   * Deterministic fallback explanation generator for offline/resilient mode.
   */
  private fallbackExplanation(question: string, context: any): string {
    const q = question.toLowerCase();

    if (q.includes('fail') && context.failedStepNodeKey) {
      return `### [VERIFIED CONFIGURATION]
Workflow '${context.workflowName}' contains ${context.nodeCount} configured nodes.

### [EXECUTION EVIDENCE]
Step '${context.failedStepNodeKey}' failed with error: "${context.failedErrorMessage || 'Execution error'}".

### [AI ANALYSIS]
The execution was interrupted because node '${context.failedStepNodeKey}' encountered a downstream error. In accordance with Phase 21 Saga failure policies, dependent branches were halted.

### [RECOMMENDATION]
Inspect the integration credentials and parameter bindings for node '${context.failedStepNodeKey}' or submit an automated repair request.`;
    }

    if (q.includes('approval') || q.includes('reject')) {
      return `### [VERIFIED CONFIGURATION]
Approval nodes in FlowReach AI enforce Human-in-the-Loop decision gating.

### [AI ANALYSIS]
When an approval decision is rejected, the approval engine marks the request as REJECTED. Under Phase 21 Saga policies, the workflow execution transitions to FAILED or triggers configured compensating actions in reverse topological order.

### [RECOMMENDATION]
Ensure alternative rejection paths or supervisory escalation policies are configured if automated recovery is required.`;
    }

    return `### [VERIFIED CONFIGURATION]
Workflow '${context.workflowName}' is configured with ${context.nodeCount} nodes across active version ${context.activeVersion}.

### [AI ANALYSIS]
The workflow initiates execution via the Trigger node, executes sequential and conditional actions through registered domain adapters, pauses as needed at delay and approval checkpoints, and concludes at terminal End nodes.

### [RECOMMENDATION]
Use the Sandboxed Simulation tool to observe dynamic branch evaluation and predictive execution latency.`;
  }
}
