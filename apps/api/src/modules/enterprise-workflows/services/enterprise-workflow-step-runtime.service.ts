import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WORKFLOW_EXECUTION_STATUS,
  WORKFLOW_STEP_STATUS,
  WORKFLOW_NODE_TYPE,
  WorkflowExecutionStatus,
  WorkflowStepStatus,
} from '@flowreach/shared';
import { EnterpriseWorkflowStateMachineService } from './enterprise-workflow-state-machine.service';
import { EnterpriseWorkflowStepTrackerService } from './enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowLockManagerService } from './enterprise-workflow-lock-manager.service';
import { EnterpriseWorkflowInterpolationService } from './enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowActionRunnerService } from './enterprise-workflow-action-runner.service';
import { EnterpriseWorkflowAstExpressionService } from '../rules/ast-expression.service';
import { EnterpriseWorkflowRuleService } from './enterprise-workflow-rule.service';
import { EnterpriseWorkflowDecisionTableService } from './enterprise-workflow-decision-table.service';
import { EnterpriseWorkflowApprovalService } from './enterprise-workflow-approval.service';
import { EnterpriseWorkflowSlaService } from './enterprise-workflow-sla.service';

export interface StepExecutionResult {
  nodeKey: string;
  status: WorkflowStepStatus;
  outputData?: any;
  error?: string;
  durationMs: number;
  nextReadyNodeKeys: string[];
}

@Injectable()
export class EnterpriseWorkflowStepRuntimeService {
  private readonly logger = new Logger(EnterpriseWorkflowStepRuntimeService.name);
  private readonly astEngine: EnterpriseWorkflowAstExpressionService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: EnterpriseWorkflowStateMachineService,
    private readonly stepTracker: EnterpriseWorkflowStepTrackerService,
    private readonly lockManager: EnterpriseWorkflowLockManagerService,
    private readonly interpolator: EnterpriseWorkflowInterpolationService,
    private readonly actionRunner: EnterpriseWorkflowActionRunnerService,
    private readonly astService?: EnterpriseWorkflowAstExpressionService,
    private readonly ruleService?: EnterpriseWorkflowRuleService,
    private readonly tableService?: EnterpriseWorkflowDecisionTableService,
    private readonly approvalService?: EnterpriseWorkflowApprovalService,
    private readonly slaService?: EnterpriseWorkflowSlaService,
  ) {
    this.astEngine = this.astService || new EnterpriseWorkflowAstExpressionService();
  }

  /**
   * Dispatches initial nodes (triggers or zero in-degree root nodes) of an execution.
   */
  public async startExecutionFlow(executionId: string): Promise<{ executionId: string; initialNodeKeys: string[] }> {
    const execution = await this.prisma.enterpriseWorkflowExecution.findUnique({
      where: { id: executionId },
      include: {
        version: {
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution "${executionId}" not found`);
    }

    // 1. Transition to running
    await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.RUNNING, {
      actorType: 'worker',
      reason: 'Execution dispatched by worker',
    });

    const nodes = execution.version.nodes;
    const edges = execution.version.edges;

    // 2. Identify initial nodes (nodes with no incoming edges or marked trigger)
    const targetNodeKeys = new Set(edges.map((e) => e.targetNodeKey));
    const initialNodes = nodes.filter(
      (n) => !targetNodeKeys.has(n.nodeKey) || n.nodeType === WORKFLOW_NODE_TYPE.TRIGGER,
    );

    const initialKeys = initialNodes.map((n) => n.nodeKey);

    // Update current active nodes on execution
    await this.prisma.enterpriseWorkflowExecution.update({
      where: { id: executionId },
      data: {
        currentNodeKeys: initialKeys,
      },
    });

    this.logger.log(
      `Dispatched initial nodes for execution "${executionId}": [${initialKeys.join(', ')}]`,
    );

    return { executionId, initialNodeKeys: initialKeys };
  }

  /**
   * Executes a single step node within the workflow DAG graph.
   * Handles idempotency, node execution, dependency evaluation, context merging, and next-node discovery.
   */
  public async executeStep(executionId: string, nodeKey: string): Promise<StepExecutionResult> {
    const execution = await this.prisma.enterpriseWorkflowExecution.findUnique({
      where: { id: executionId },
      include: {
        version: {
          include: {
            nodes: true,
            edges: true,
          },
        },
        stepRuns: true,
      },
    });

    if (!execution) {
      throw new NotFoundException(`Workflow execution "${executionId}" not found`);
    }

    // Cancellation & Pause Guard: Halt step if execution was cancelled or paused
    if (
      execution.status === WORKFLOW_EXECUTION_STATUS.CANCELLED ||
      execution.status === WORKFLOW_EXECUTION_STATUS.PAUSED
    ) {
      this.logger.warn(
        `Step "${nodeKey}" suppressed: execution "${executionId}" is currently in state "${execution.status}"`,
      );
      return {
        nodeKey,
        status: WORKFLOW_STEP_STATUS.SKIPPED,
        durationMs: 0,
        nextReadyNodeKeys: [],
      };
    }

    const node = execution.version.nodes.find((n) => n.nodeKey === nodeKey);
    if (!node) {
      throw new NotFoundException(`Node "${nodeKey}" not found in workflow version "${execution.versionId}"`);
    }

    // Idempotency: Check if step has already completed successfully
    const existingRun = execution.stepRuns.find(
      (s) => s.nodeKey === nodeKey && s.status === WORKFLOW_STEP_STATUS.COMPLETED,
    );
    if (existingRun) {
      this.logger.debug(`Step "${nodeKey}" already completed for execution "${executionId}". Reusing output.`);
      const nextNodes = await this.findNextReadyNodes(execution, nodeKey);
      return {
        nodeKey,
        status: WORKFLOW_STEP_STATUS.COMPLETED,
        outputData: existingRun.outputData,
        durationMs: existingRun.durationMs,
        nextReadyNodeKeys: nextNodes,
      };
    }

    const contextData = (execution.contextData as Record<string, any>) || {};
    const startTime = Date.now();

    // 1. Record step commencement in Model 284
    const stepRecord = await this.stepTracker.startStep(
      executionId,
      nodeKey,
      node.nodeType,
      node.config as any,
      1,
    );

    let outputData: any = {};
    let stepError: string | null = null;
    let stepStatus: WorkflowStepStatus = WORKFLOW_STEP_STATUS.COMPLETED;

    try {
      // 2. Execute node behavior based on archetype
      switch (node.nodeType) {
        case WORKFLOW_NODE_TYPE.TRIGGER: {
          outputData = execution.triggerPayload || {};
          break;
        }

        case WORKFLOW_NODE_TYPE.ACTION: {
          // Delegate to Action Runner
          const actionOutput = await this.actionRunner.executeNode({
            organisationId: execution.organisationId,
            executionId,
            node: {
              nodeKey: node.nodeKey,
              nodeType: node.nodeType,
              domainAdapter: node.domainAdapter || (node.config as any)?.domainAdapter,
              actionName: node.actionName || (node.config as any)?.actionName,
              config: node.config as any,
              timeoutSeconds: node.timeoutSeconds || 300,
              retryPolicy: (node.retryPolicy as any) || { maxAttempts: 3 },
            },
            contextData,
          });

          if (!actionOutput.success) {
            throw new Error(actionOutput.error || `Action "${nodeKey}" failed`);
          }
          outputData = actionOutput.data;
          break;
        }

        case WORKFLOW_NODE_TYPE.TRANSFORM: {
          const mappingRules = (node.config as any)?.mappingRules || {};
          const transformed: Record<string, any> = {};
          for (const [targetKey, sourceExpression] of Object.entries(mappingRules)) {
            transformed[targetKey] = this.interpolator.interpolate(sourceExpression, contextData);
          }
          outputData = transformed;
          break;
        }

        case WORKFLOW_NODE_TYPE.CONDITION: {
          const config = (node.config as any) || {};
          let conditionPassed = false;
          let selectedBranch = 'false';
          let explanation = '';

          if ((config.ruleId || config.ruleKey) && this.ruleService) {
            const ruleResult = await this.ruleService.evaluateRule(
              execution.organisationId,
              config.ruleId || config.ruleKey,
              contextData,
              config.ruleVersion,
            );
            conditionPassed = ruleResult.matched;
            selectedBranch = ruleResult.branch || (conditionPassed ? 'true' : 'false');
            explanation = ruleResult.explanation || '';
            outputData = {
              conditionPassed,
              selectedBranch,
              ruleId: ruleResult.ruleId,
              ruleKey: ruleResult.ruleKey,
              version: ruleResult.version,
              outcome: ruleResult.outcome,
              returnValues: ruleResult.returnValues,
              explanation,
            };
          } else if ((config.tableId || config.tableKey) && this.tableService) {
            const tableResult = await this.tableService.evaluateTable(
              execution.organisationId,
              config.tableId || config.tableKey,
              contextData,
              config.tableVersion,
            );
            conditionPassed = tableResult.matchedRows.length > 0;
            selectedBranch = (tableResult.output as any)?.branch || (conditionPassed ? 'true' : 'false');
            outputData = {
              conditionPassed,
              selectedBranch,
              tableId: tableResult.tableId,
              version: tableResult.version,
              matchedRows: tableResult.matchedRows,
              output: tableResult.output,
              explanation: tableResult.explanation,
            };
          } else {
            const expression = config.expression || '';
            conditionPassed = this.astEngine.evaluateBooleanCondition(expression, contextData);
            selectedBranch = conditionPassed ? 'true' : 'false';
            outputData = { conditionPassed, selectedBranch, expression };
          }
          break;
        }

        case WORKFLOW_NODE_TYPE.SWITCH: {
          const config = (node.config as any) || {};
          let selectedBranch = 'default';
          let switchOutput: any = {};

          if ((config.tableId || config.tableKey) && this.tableService) {
            const tableResult = await this.tableService.evaluateTable(
              execution.organisationId,
              config.tableId || config.tableKey,
              contextData,
              config.tableVersion,
            );
            selectedBranch = (tableResult.output as any)?.branch || 'default';
            switchOutput = tableResult.output;
          } else if (Array.isArray(config.cases)) {
            for (const c of config.cases) {
              if (c.expression && this.astEngine.evaluateBooleanCondition(c.expression, contextData)) {
                selectedBranch = c.branch;
                break;
              }
            }
            if (selectedBranch === 'default' && config.defaultBranch) {
              selectedBranch = config.defaultBranch;
            }
          }
          outputData = { selectedBranch, switchOutput };
          break;
        }

        case WORKFLOW_NODE_TYPE.DELAY: {
          const delaySeconds = Math.min((node.config as any)?.delaySeconds || 0, 10);
          if (delaySeconds > 0) {
            await new Promise((resolve) => setTimeout(resolve, delaySeconds * 1000));
          }
          outputData = { delayedSeconds: delaySeconds };
          break;
        }

        case WORKFLOW_NODE_TYPE.APPROVAL:
        case 'human_interaction': {
          const config = (node.config as any) || {};

          let approvalRequest = await this.prisma.enterpriseWorkflowApprovalRequest.findFirst({
            where: {
              executionId,
              nodeKey: node.nodeKey,
              organisationId: execution.organisationId,
            },
            include: { decisions: true, policy: true, assignments: true },
          });

          if (!approvalRequest) {
            const nodeLabel = node.label || (config.name as string) || (config.title as string) || 'Approval Required';
            const nodeRole = (config.requiredRole as string) || 'manager';

            // Create new approval request
            if (this.approvalService) {
              const assignedTargets = Array.isArray(config.assignments)
                ? config.assignments
                : [
                    {
                      assignedType: config.assignedType || 'role',
                      assignedToId: config.assignedRole || config.assignedTo || nodeRole,
                    },
                  ];

              approvalRequest = await this.approvalService.createApprovalRequest(
                execution.organisationId,
                {
                  executionId,
                  nodeKey: node.nodeKey,
                  approvalTitle: config.title || nodeLabel,
                  approvalDescription: config.description || node.description || null,
                  requiredRole: nodeRole,
                  approvalType: config.approvalType || 'single',
                  priority: config.priority || 'normal',
                  policyId: config.policyId || null,
                  formId: config.formId || null,
                  chainLevel: 1,
                  maxChainLevels: config.maxChainLevels || 1,
                  minimumApprovals: config.minimumApprovals || 1,
                  expiresInMinutes: config.expiresInMinutes || null,
                  assignments: assignedTargets,
                },
              );
            } else {
              approvalRequest = await this.prisma.enterpriseWorkflowApprovalRequest.create({
                data: {
                  executionId,
                  organisationId: execution.organisationId,
                  nodeKey: node.nodeKey,
                  approvalTitle: config.title || nodeLabel,
                  approvalDescription: config.description || node.description || null,
                  requiredRole: nodeRole,
                  approvalType: config.approvalType || 'single',
                  status: 'pending',
                },
                include: { decisions: true, policy: true, assignments: true },
              });
            }

            // Start SLA timer if configured
            if (config.targetDurationMinutes && this.slaService) {
              await this.slaService.createSlaInstance(execution.organisationId, {
                executionId,
                requestId: approvalRequest.id,
                targetDurationMinutes: config.targetDurationMinutes,
                businessCalendar: config.businessCalendar || 'DEFAULT',
                timeZone: config.timeZone || 'UTC',
              });
            }

            // Transition execution state to WAITING
            await this.stateMachine.transition(
              executionId,
              WORKFLOW_EXECUTION_STATUS.WAITING,
              {
                actorType: 'system',
                reason: `Awaiting approval for node "${node.nodeKey}" (Request: ${approvalRequest.id})`,
              },
            );

            // Safely release execution lease so worker is free
            await this.lockManager.releaseLock(
              `wf:lock:${executionId}`,
              'waiting-release',
            );

            // Update step run record to WAITING
            await this.stepTracker.completeStep(
              stepRecord.id,
              { approvalRequestId: approvalRequest.id, status: 'waiting_for_approval' },
              Date.now() - startTime,
              [{ level: 'info', message: `Step awaiting human decision [Request: ${approvalRequest.id}]` }],
            );

            return {
              nodeKey,
              status: WORKFLOW_STEP_STATUS.WAITING,
              outputData: { approvalRequestId: approvalRequest.id, status: 'waiting_for_approval' },
              durationMs: Date.now() - startTime,
              nextReadyNodeKeys: [],
            };
          }

          if (approvalRequest.status === 'approved') {
            outputData = {
              approvalRequestId: approvalRequest.id,
              status: 'approved',
              resolvedAt: approvalRequest.resolvedAt,
              resolutionDetails: approvalRequest.resolutionDetails,
            };
            break;
          } else if (approvalRequest.status === 'rejected') {
            throw new Error(
              `Approval request "${approvalRequest.id}" was rejected: ${
                (approvalRequest.resolutionDetails as any)?.reason || 'Rejected by approver'
              }`,
            );
          } else {
            return {
              nodeKey,
              status: WORKFLOW_STEP_STATUS.WAITING,
              outputData: { approvalRequestId: approvalRequest.id, status: approvalRequest.status },
              durationMs: Date.now() - startTime,
              nextReadyNodeKeys: [],
            };
          }
        }

        case WORKFLOW_NODE_TYPE.END: {
          outputData = { status: 'reached_end_node' };
          break;
        }

        default: {
          // Clean pass-through for other archetypes
          outputData = { nodeType: node.nodeType, status: 'processed' };
          break;
        }
      }
    } catch (err: any) {
      stepStatus = WORKFLOW_STEP_STATUS.FAILED;
      stepError = err.message || 'Step execution encountered an unhandled error';
    }

    const durationMs = Date.now() - startTime;

    // 3. Finalize step in Model 284
    if (stepStatus === WORKFLOW_STEP_STATUS.COMPLETED) {
      await this.stepTracker.completeStep(stepRecord.id, outputData, durationMs, [
        { level: 'info', message: `Step "${nodeKey}" completed successfully in ${durationMs}ms`, details: outputData },
      ]);

      // Update context store
      const updatedContext = {
        ...contextData,
        steps: {
          ...(contextData.steps || {}),
          [nodeKey]: outputData,
        },
      };

      await this.prisma.enterpriseWorkflowExecution.update({
        where: { id: executionId },
        data: { contextData: updatedContext },
      });

      // 4. Discover downstream nodes whose incoming dependencies are now fully satisfied
      const nextReadyNodes = await this.findNextReadyNodes(execution, nodeKey, outputData);

      // Check if execution is fully finished (no more ready nodes and all branches complete)
      if (nextReadyNodes.length === 0) {
        await this.checkAndCompleteExecution(executionId);
      } else {
        await this.prisma.enterpriseWorkflowExecution.update({
          where: { id: executionId },
          data: { currentNodeKeys: nextReadyNodes },
        });
      }

      return {
        nodeKey,
        status: stepStatus,
        outputData,
        durationMs,
        nextReadyNodeKeys: nextReadyNodes,
      };
    } else {
      // Step failed
      await this.stepTracker.failStep(stepRecord.id, stepError || 'Execution failed', durationMs);

      // Transition execution to failed
      await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.FAILED, {
        actorType: 'worker',
        errorMessage: stepError,
        failedNodeKey: nodeKey,
        reason: `Node "${nodeKey}" encountered an unrecoverable failure: ${stepError}`,
      });

      return {
        nodeKey,
        status: stepStatus,
        error: stepError || undefined,
        durationMs,
        nextReadyNodeKeys: [],
      };
    }
  }

  /**
   * Traverses outgoing edges from a completed node and determines which downstream nodes
   * have all prerequisite inbound dependencies satisfied.
   */
  private async findNextReadyNodes(
    execution: any,
    completedNodeKey: string,
    nodeOutput?: any,
  ): Promise<string[]> {
    const edges = execution.version.edges;

    // Fetch fresh completed steps from database to account for concurrent parallel branches
    const freshCompleted = await this.prisma.enterpriseWorkflowStepExecution.findMany({
      where: {
        executionId: execution.id,
        status: WORKFLOW_STEP_STATUS.COMPLETED,
      },
      select: { nodeKey: true },
    });

    const completedStepKeys = new Set(freshCompleted.map((s: any) => s.nodeKey));
    completedStepKeys.add(completedNodeKey);

    // Get all outgoing edges from this node
    let outgoingEdges = edges.filter((e: any) => e.sourceNodeKey === completedNodeKey);

    // If source node was a condition or switch, filter edges based on condition outcome or selected branch
    if (nodeOutput && typeof nodeOutput.conditionPassed === 'boolean') {
      const portFilter = nodeOutput.selectedBranch || (nodeOutput.conditionPassed ? 'true' : 'false');
      outgoingEdges = outgoingEdges.filter(
        (e: any) => !e.sourcePort || e.sourcePort === portFilter || e.sourcePort === 'default',
      );
    } else if (nodeOutput && nodeOutput.selectedBranch) {
      outgoingEdges = outgoingEdges.filter(
        (e: any) => !e.sourcePort || e.sourcePort === nodeOutput.selectedBranch || e.sourcePort === 'default',
      );
    }

    // Filter edges whose conditionExpression evaluates to false
    outgoingEdges = outgoingEdges.filter((e: any) => {
      if (e.conditionExpression && e.conditionExpression.trim()) {
        return this.astEngine.evaluateBooleanCondition(
          e.conditionExpression,
          execution.contextData || {},
        );
      }
      return true;
    });

    const candidateTargetKeys = Array.from(new Set(outgoingEdges.map((e: any) => e.targetNodeKey))) as string[];
    const readyNodes: string[] = [];

    // For each candidate, verify its incoming dependencies
    for (const targetKey of candidateTargetKeys) {
      const incomingEdges = edges.filter((e: any) => e.targetNodeKey === targetKey);
      const targetNode = execution.version.nodes.find((n: any) => n.nodeKey === targetKey);
      const joinPolicy = (targetNode?.config as any)?.joinPolicy || 'any';

      let isReady = false;
      if (joinPolicy === 'all') {
        isReady = incomingEdges.every((ie: any) => completedStepKeys.has(ie.sourceNodeKey));
      } else {
        // By default for converging branches and condition paths, any completed inbound edge makes the node ready
        isReady = incomingEdges.some((ie: any) => completedStepKeys.has(ie.sourceNodeKey));
      }

      if (isReady && !completedStepKeys.has(targetKey)) {
        readyNodes.push(targetKey);
      }
    }

    return readyNodes;
  }

  /**
   * Evaluates if workflow execution has completed all reachable DAG nodes.
   */
  private async checkAndCompleteExecution(executionId: string) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findUnique({
      where: { id: executionId },
      include: {
        stepRuns: true,
        version: { include: { nodes: true } },
      },
    });

    if (!execution || execution.status !== WORKFLOW_EXECUTION_STATUS.RUNNING) {
      return;
    }

    const hasFailedStep = execution.stepRuns.some((s) => s.status === WORKFLOW_STEP_STATUS.FAILED);
    if (hasFailedStep) {
      await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.FAILED, {
        actorType: 'worker',
        reason: 'One or more steps failed in workflow execution',
      });
      return;
    }

    // Transition execution to completed
    await this.stateMachine.transition(executionId, WORKFLOW_EXECUTION_STATUS.COMPLETED, {
      actorType: 'worker',
      reason: 'All graph branches completed successfully',
    });
  }

  /**
   * Lightweight condition evaluator for branching nodes.
   */
  private evaluateSimpleCondition(expression: string, context: Record<string, any>): boolean {
    if (!expression || expression.trim() === '') return true;

    try {
      // Evaluate comparison operators: ===, !==, >, >=, <, <=, includes
      if (expression.includes('===')) {
        const [left, right] = expression.split('===').map((s) => s.trim());
        const leftVal = this.interpolator.resolvePath(context, left);
        const cleanRight = right.replace(/['"]/g, '');
        return String(leftVal) === cleanRight;
      }

      if (expression.includes('>')) {
        const [left, right] = expression.split('>').map((s) => s.trim());
        const leftVal = Number(this.interpolator.resolvePath(context, left));
        const rightVal = Number(right);
        return leftVal > rightVal;
      }

      if (expression.includes('<')) {
        const [left, right] = expression.split('<').map((s) => s.trim());
        const leftVal = Number(this.interpolator.resolvePath(context, left));
        const rightVal = Number(right);
        return leftVal < rightVal;
      }

      const truthyVal = this.interpolator.resolvePath(context, expression.trim());
      return Boolean(truthyVal);
    } catch {
      return false;
    }
  }
}
