// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI SYNTHESIS SERVICE
// Transforms structured business requirements into verified, executable Phase 21 DAGs,
// deterministic coordinate layout, graph hashing & safety validation.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowNodeRegistryService } from './enterprise-workflow-node-registry.service';
import { EnterpriseWorkflowVersionService } from './enterprise-workflow-version.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import {
  WORKFLOW_NODE_TYPE,
  AI_SESSION_STATUS,
  IWorkflowIntermediateRepresentation,
} from '@flowreach/shared';
import {
  EnterpriseWorkflowNodeDto,
  EnterpriseWorkflowEdgeDto,
} from '../dto/enterprise-workflow-graph.dto';

export interface ISynthesizedDagResult {
  workflowName: string;
  department: string;
  category: string;
  nodes: EnterpriseWorkflowNodeDto[];
  edges: EnterpriseWorkflowEdgeDto[];
  definitionHash: string;
  isValid: boolean;
  validationErrors: any[];
  validationWarnings: any[];
  rationale: string;
}

@Injectable()
export class EnterpriseWorkflowAiSynthesisService {
  private readonly logger = new Logger(EnterpriseWorkflowAiSynthesisService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly nodeRegistry: EnterpriseWorkflowNodeRegistryService,
    private readonly versionService: EnterpriseWorkflowVersionService,
    private readonly graphService: EnterpriseWorkflowGraphService,
  ) {}

  /**
   * Transforms structured requirements into a complete, validated Phase 21 DAG.
   */
  public synthesizeDagFromRequirements(
    ir: IWorkflowIntermediateRepresentation,
    options?: { workflowName?: string; department?: string; category?: string },
  ): ISynthesizedDagResult {
    const nodes: EnterpriseWorkflowNodeDto[] = [];
    const edges: EnterpriseWorkflowEdgeDto[] = [];

    let currentX = 100;
    let currentY = 200;
    const X_STEP = 240;

    // 1. TRIGGER Node
    const triggerKey = 'trigger_1';
    nodes.push({
      nodeKey: triggerKey,
      nodeType: WORKFLOW_NODE_TYPE.TRIGGER,
      label: 'Trigger: ' + (ir.trigger.type || 'Event Ingestion'),
      description: ir.trigger.description || 'Workflow initiating domain event',
      positionX: currentX,
      positionY: currentY,
      domainAdapter: ir.trigger.sourceDomain || 'operations',
      actionName: ir.trigger.type,
      config: {
        eventType: ir.trigger.type,
        eventFilter: ir.trigger.eventFilter || {},
      },
      inputSchema: {},
      outputSchema: { type: 'object' },
      retryPolicy: { maxAttempts: 3, backoff: 'exponential' },
      timeoutSeconds: 300,
      isCompensation: false,
    });

    let lastNodeKey = triggerKey;
    currentX += X_STEP;

    // 2. Sequential / Parallel Actions
    let actionIndex = 1;
    for (const act of ir.actions || []) {
      const actKey = `action_${act.actionKey || actionIndex}`;
      nodes.push({
        nodeKey: actKey,
        nodeType: WORKFLOW_NODE_TYPE.ACTION,
        label: act.description || act.actionName,
        description: act.description || `Execute ${act.actionName}`,
        positionX: currentX,
        positionY: currentY,
        domainAdapter: act.domainAdapter || 'operations',
        actionName: act.actionName,
        config: act.requiredInputs || {},
        inputSchema: { type: 'object' },
        outputSchema: { type: 'object' },
        retryPolicy: { maxAttempts: 3, backoff: 'exponential' },
        timeoutSeconds: 300,
        isCompensation: false,
      });

      edges.push({
        edgeKey: `edge_${lastNodeKey}_to_${actKey}`,
        sourceNodeKey: lastNodeKey,
        targetNodeKey: actKey,
        sourcePort: 'default',
        targetPort: 'default',
      });

      lastNodeKey = actKey;
      currentX += X_STEP;
      actionIndex++;
    }

    // 3. Condition Nodes
    for (const cond of ir.conditions || []) {
      const condKey = `condition_${cond.conditionKey}`;
      nodes.push({
        nodeKey: condKey,
        nodeType: WORKFLOW_NODE_TYPE.CONDITION,
        label: `Condition: ${cond.expression}`,
        description: `Evaluates ${cond.expression}`,
        positionX: currentX,
        positionY: currentY,
        config: {
          expression: cond.expression,
        },
        inputSchema: { type: 'object' },
        outputSchema: { type: 'boolean' },
        retryPolicy: { maxAttempts: 1, backoff: 'none' },
        timeoutSeconds: 60,
        isCompensation: false,
      });

      edges.push({
        edgeKey: `edge_${lastNodeKey}_to_${condKey}`,
        sourceNodeKey: lastNodeKey,
        targetNodeKey: condKey,
        sourcePort: 'default',
        targetPort: 'default',
      });

      lastNodeKey = condKey;
      currentX += X_STEP;
    }

    // 4. Delays & SLA Timers
    for (const delay of ir.delays || []) {
      const delayKey = `delay_${delay.delayKey}`;
      nodes.push({
        nodeKey: delayKey,
        nodeType: WORKFLOW_NODE_TYPE.DELAY,
        label: `Wait ${delay.durationMinutes}m`,
        description: `Pause execution for ${delay.durationMinutes} minutes`,
        positionX: currentX,
        positionY: currentY,
        config: {
          durationMinutes: delay.durationMinutes,
          businessCalendar: delay.businessCalendar || 'STANDARD_BUSINESS_HOURS',
        },
        inputSchema: {},
        outputSchema: {},
        retryPolicy: { maxAttempts: 1, backoff: 'none' },
        timeoutSeconds: 86400,
        isCompensation: false,
      });

      edges.push({
        edgeKey: `edge_${lastNodeKey}_to_${delayKey}`,
        sourceNodeKey: lastNodeKey,
        targetNodeKey: delayKey,
        sourcePort: 'default',
        targetPort: 'default',
      });

      lastNodeKey = delayKey;
      currentX += X_STEP;
    }

    // 5. Approvals (Human-in-the-Loop)
    for (const app of ir.approvals || []) {
      const appKey = `approval_${app.approvalKey}`;
      nodes.push({
        nodeKey: appKey,
        nodeType: WORKFLOW_NODE_TYPE.APPROVAL,
        label: app.title,
        description: `Requires approval from ${app.requiredRole || 'Manager'}`,
        positionX: currentX,
        positionY: currentY,
        config: {
          title: app.title,
          requiredRole: app.requiredRole || 'manager',
          consensusPolicy: app.consensusPolicy || 'ALL_APPROVE',
          timeoutHours: app.timeoutHours || 24,
        },
        inputSchema: { type: 'object' },
        outputSchema: { type: 'object' },
        retryPolicy: { maxAttempts: 1, backoff: 'none' },
        timeoutSeconds: 86400 * 2,
        isCompensation: false,
      });

      edges.push({
        edgeKey: `edge_${lastNodeKey}_to_${appKey}`,
        sourceNodeKey: lastNodeKey,
        targetNodeKey: appKey,
        sourcePort: 'default',
        targetPort: 'default',
      });

      lastNodeKey = appKey;
      currentX += X_STEP;
    }

    // 6. END Node
    const endKey = 'end_terminal';
    nodes.push({
      nodeKey: endKey,
      nodeType: WORKFLOW_NODE_TYPE.END,
      label: 'End Workflow',
      description: 'Terminal node concluding workflow execution',
      positionX: currentX,
      positionY: currentY,
      config: {
        completionStatus: 'SUCCESS',
        description: ir.completionCondition || 'Execution completed successfully',
      },
      inputSchema: {},
      outputSchema: {},
      retryPolicy: { maxAttempts: 1, backoff: 'none' },
      timeoutSeconds: 30,
      isCompensation: false,
    });

    edges.push({
      edgeKey: `edge_${lastNodeKey}_to_${endKey}`,
      sourceNodeKey: lastNodeKey,
      targetNodeKey: endKey,
      sourcePort: 'default',
      targetPort: 'default',
    });

    // Compute deterministic graph definition hash
    const definitionHash = this.versionService.calculateDefinitionHash(nodes, edges);

    // Perform in-memory deterministic structural graph validation
    const validation = this.validateSynthesizedDagInMemory(nodes, edges);

    const workflowName = options?.workflowName || ir.businessObjective.slice(0, 50);
    const department = options?.department || 'sales';
    const category = options?.category || 'general';

    return {
      workflowName,
      department,
      category,
      nodes,
      edges,
      definitionHash,
      isValid: validation.isValid,
      validationErrors: validation.errors,
      validationWarnings: validation.warnings,
      rationale: `Synthesized DAG containing ${nodes.length} nodes and ${edges.length} edges conforming to Phase 21 execution contracts.`,
    };
  }

  /**
   * Validates in-memory synthesized DAG nodes and edges using structural graph rules.
   */
  public validateSynthesizedDagInMemory(
    nodes: EnterpriseWorkflowNodeDto[],
    edges: EnterpriseWorkflowEdgeDto[],
  ): { isValid: boolean; errors: any[]; warnings: any[] } {
    const errors: any[] = [];
    const warnings: any[] = [];

    if (!nodes || nodes.length === 0) {
      errors.push({ errorCode: 'EMPTY_GRAPH', message: 'Synthesized workflow has no nodes.' });
      return { isValid: false, errors, warnings };
    }

    const triggerNodes = nodes.filter((n) => n.nodeType === WORKFLOW_NODE_TYPE.TRIGGER);
    const endNodes = nodes.filter((n) => n.nodeType === WORKFLOW_NODE_TYPE.END);

    if (triggerNodes.length === 0) {
      errors.push({ errorCode: 'MISSING_TRIGGER', message: 'Graph must contain a Trigger node.' });
    }
    if (endNodes.length === 0) {
      errors.push({ errorCode: 'MISSING_END', message: 'Graph must contain at least one End node.' });
    }

    // Check unique node keys
    const nodeKeys = new Set<string>();
    for (const n of nodes) {
      if (nodeKeys.has(n.nodeKey)) {
        errors.push({ errorCode: 'DUPLICATE_KEY', message: `Duplicate nodeKey '${n.nodeKey}' detected.` });
      }
      nodeKeys.add(n.nodeKey);
    }

    // Check edge references
    for (const e of edges) {
      if (!nodeKeys.has(e.sourceNodeKey)) {
        errors.push({ errorCode: 'INVALID_EDGE_SOURCE', message: `Edge source '${e.sourceNodeKey}' does not exist.` });
      }
      if (!nodeKeys.has(e.targetNodeKey)) {
        errors.push({ errorCode: 'INVALID_EDGE_TARGET', message: `Edge target '${e.targetNodeKey}' does not exist.` });
      }
    }

    const isValid = errors.length === 0;
    return { isValid, errors, warnings };
  }

  /**
   * Synthesizes and persists a workflow proposal for an active AI session.
   */
  async synthesizeAndPersistForSession(
    organisationId: string,
    sessionId: string,
    options?: { workflowName?: string; department?: string; category?: string },
  ) {
    const session = await this.prisma.enterpriseWorkflowAiSession.findFirst({
      where: { id: sessionId, organisationId },
      include: { requirements: true },
    });

    if (!session) {
      throw new NotFoundException(`AI session '${sessionId}' not found.`);
    }

    const requirement = session.requirements[0];
    if (!requirement) {
      throw new BadRequestException('Session has no interpreted requirements to synthesize from.');
    }

    const ir: IWorkflowIntermediateRepresentation = requirement.rawInterpretation as any;
    const result = this.synthesizeDagFromRequirements(ir, options);

    const synthesis = await this.prisma.enterpriseWorkflowAiSynthesis.create({
      data: {
        sessionId,
        organisationId,
        synthesisVersion: 1,
        workflowName: result.workflowName,
        department: result.department,
        category: result.category,
        nodes: result.nodes as any,
        edges: result.edges as any,
        viewport: { x: 0, y: 0, zoom: 1 },
        definitionHash: result.definitionHash,
        isValid: result.isValid,
        validationErrors: result.validationErrors as any,
        validationWarnings: result.validationWarnings as any,
        rationale: result.rationale,
      },
    });

    // Update session status
    await this.prisma.enterpriseWorkflowAiSession.update({
      where: { id: sessionId },
      data: {
        status: result.isValid ? AI_SESSION_STATUS.SYNTHESIZED : AI_SESSION_STATUS.IN_PROGRESS,
      },
    });

    return synthesis;
  }

  /**
   * Applies a validated synthesis into an editable draft version in PostgreSQL.
   */
  async applySynthesisToDraft(
    organisationId: string,
    userId: string,
    sessionId: string,
    synthesisId: string,
  ) {
    const synthesis = await this.prisma.enterpriseWorkflowAiSynthesis.findFirst({
      where: { id: synthesisId, sessionId, organisationId },
    });

    if (!synthesis) {
      throw new NotFoundException(`Synthesis '${synthesisId}' not found.`);
    }

    if (!synthesis.isValid) {
      throw new BadRequestException('Cannot apply an invalid workflow synthesis.');
    }

    const session = await this.prisma.enterpriseWorkflowAiSession.findUnique({
      where: { id: sessionId },
    });

    let workflowId = session?.workflowId;

    // If no workflow exists for session, create one
    if (!workflowId) {
      const newWf = await this.prisma.enterpriseWorkflow.create({
        data: {
          organisationId,
          createdById: userId,
          name: synthesis.workflowName,
          department: synthesis.department,
          category: synthesis.category,
          status: 'draft',
        },
      });
      workflowId = newWf.id;

      await this.prisma.enterpriseWorkflowAiSession.update({
        where: { id: sessionId },
        data: { workflowId },
      });
    }

    // Save graph into workflow draft
    const graphResult = await this.graphService.saveGraph(
      organisationId,
      workflowId,
      userId,
      {
        nodes: synthesis.nodes as any,
        edges: synthesis.edges as any,
        viewport: synthesis.viewport as any,
        changeSummary: 'Applied AI synthesized workflow DAG',
      },
    );

    // Mark synthesis as applied
    await this.prisma.enterpriseWorkflowAiSynthesis.update({
      where: { id: synthesisId },
      data: {
        isApplied: true,
        appliedToDraftId: graphResult.version.id,
      },
    });

    await this.prisma.enterpriseWorkflowAiSession.update({
      where: { id: sessionId },
      data: { status: AI_SESSION_STATUS.APPLIED },
    });

    return graphResult;
  }
}
