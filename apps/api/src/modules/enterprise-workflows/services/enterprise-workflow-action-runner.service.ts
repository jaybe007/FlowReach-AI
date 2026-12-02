import { Injectable, Logger, BadRequestException, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  IActionResult,
  IActionExecutionContext,
  WORKFLOW_CONSTRAINTS,
  ACTION_ERROR_CODE,
} from '@flowreach/shared';
import { EnterpriseWorkflowAdapterRegistryService } from './enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowInterpolationService } from './enterprise-workflow-interpolation.service';
import { EnterpriseWorkflowStepTrackerService } from './enterprise-workflow-step-tracker.service';
import { EnterpriseWorkflowCompensationService } from './enterprise-workflow-compensation.service';
import { EnterpriseWorkflowCredentialService } from './enterprise-workflow-credential.service';

export interface ExecuteNodeInput {
  organisationId: string;
  executionId: string;
  node: {
    nodeKey: string;
    nodeType: string;
    domainAdapter?: string;
    actionName?: string;
    config: Record<string, any>;
    timeoutSeconds?: number;
    retryPolicy?: {
      maxAttempts?: number;
      backoffRate?: number;
      initialIntervalMs?: number;
      maxIntervalMs?: number;
    };
  };
  contextData: Record<string, any>;
  userId?: string;
}

export interface ExecuteNodeOutput extends IActionResult {
  stepExecutionId: string;
  nodeKey: string;
  durationMs: number;
  attemptCount: number;
  updatedContextData: Record<string, any>;
}

@Injectable()
export class EnterpriseWorkflowActionRunnerService {
  private readonly logger = new Logger(EnterpriseWorkflowActionRunnerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adapterRegistry: EnterpriseWorkflowAdapterRegistryService,
    private readonly interpolator: EnterpriseWorkflowInterpolationService,
    private readonly stepTracker: EnterpriseWorkflowStepTrackerService,
    private readonly compensationService: EnterpriseWorkflowCompensationService,
    private readonly credentialService?: EnterpriseWorkflowCredentialService,
  ) {}

  /**
   * Executes a single action node within an execution flow, handling parameter interpolation,
   * retries with exponential backoff, timeout enforcement, step checkpointing, and Saga registration.
   */
  public async executeNode(input: ExecuteNodeInput): Promise<ExecuteNodeOutput> {
    const { organisationId, executionId, node, contextData, userId } = input;
    const { nodeKey, nodeType, config } = node;

    // Resolve adapterKey and actionName (from node top-level or config)
    const adapterKey = node.domainAdapter || config.domainAdapter;
    const actionName = node.actionName || config.actionName;

    if (!adapterKey || !actionName) {
      throw new BadRequestException(
        `Action node "${nodeKey}" must specify both domainAdapter and actionName`,
      );
    }

    const adapter = this.adapterRegistry.getAdapter(adapterKey);
    if (!adapter) {
      throw new NotFoundException(`Domain adapter "${adapterKey}" is not registered`);
    }

    // 0. Version compatibility check
    if (this.adapterRegistry.validateVersionCompatibility) {
      const requestedVersion = config.actionVersion || config.version;
      const versionCheck = this.adapterRegistry.validateVersionCompatibility(adapterKey, actionName, requestedVersion);
      if (!versionCheck.compatible) {
        throw new BadRequestException(versionCheck.message);
      }
    }

    // Check deprecation
    let isDeprecated = false;
    let depReason: string | undefined;
    if (this.adapterRegistry.isActionDeprecated) {
      const depCheck = this.adapterRegistry.isActionDeprecated(adapterKey, actionName);
      if (depCheck.deprecated) {
        isDeprecated = true;
        depReason = depCheck.deprecationReason;
        this.logger.warn(`Action ${adapterKey}.${actionName} is deprecated: ${depCheck.deprecationReason || 'N/A'}`);
      }
    }

    // 1. Dynamic Parameter Interpolation
    const rawParams = config.params || {};
    const interpolatedParams = this.interpolator.interpolate(rawParams, contextData);

    // 2. Pre-flight parameter validation against adapter action schema
    const validation = this.adapterRegistry.validateActionParams(adapterKey, actionName, interpolatedParams);
    if (!validation.valid) {
      this.logger.warn(`Parameter validation failed for node ${nodeKey}: ${validation.errors.join(', ')}`);
    }

    // 3. Retry and Timeout Configuration
    const maxAttempts = Math.min(
      Math.max(1, node.retryPolicy?.maxAttempts ?? WORKFLOW_CONSTRAINTS.DEFAULT_RETRY_MAX_ATTEMPTS),
      WORKFLOW_CONSTRAINTS.MAX_RETRY_ATTEMPTS,
    );
    const initialIntervalMs = Math.max(10, node.retryPolicy?.initialIntervalMs ?? 200);
    const backoffRate = Math.max(1, node.retryPolicy?.backoffRate ?? 2);
    const maxIntervalMs = Math.max(initialIntervalMs, node.retryPolicy?.maxIntervalMs ?? 10000);
    const timeoutSeconds = Math.min(
      Math.max(1, node.timeoutSeconds ?? WORKFLOW_CONSTRAINTS.DEFAULT_NODE_TIMEOUT_SECONDS),
      WORKFLOW_CONSTRAINTS.MAX_NODE_TIMEOUT_SECONDS,
    );

    // 4. Record Step Commencement Checkpoint (sanitizing sensitive credentials if present)
    const sanitizedParams = this.credentialService
      ? this.credentialService.maskSensitiveData(interpolatedParams)
      : interpolatedParams;

    const stepExecution = await this.stepTracker.startStep(
      executionId,
      nodeKey,
      nodeType,
      sanitizedParams,
      1,
    );

    const actionContext: IActionExecutionContext = {
      organisationId,
      executionId,
      nodeKey,
      contextData,
      stepExecutionId: stepExecution.id,
      userId,
      connectorId: config.connectorId,
    };

    let attempt = 1;
    let lastResult: IActionResult = { success: false, error: 'Execution not started' };
    const accumulatedLogs: Array<{ level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any }> = [];
    const executionStartTime = Date.now();

    if (isDeprecated) {
      accumLogs(accumulatedLogs, {
        level: 'warn',
        message: `Deprecation warning: action ${adapterKey}.${actionName} is deprecated. ${depReason || ''}`,
      });
    }

    // 5. Execution Loop with Retry & Timeout
    while (attempt <= maxAttempts) {
      try {
        accumLogs(accumulatedLogs, {
          level: 'debug',
          message: `Executing node "${nodeKey}" (${adapterKey}.${actionName}) - Attempt ${attempt}/${maxAttempts}`,
        });

        // Timeout wrapper
        const timeoutPromise = new Promise<IActionResult>((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Action timeout after ${timeoutSeconds}s`));
          }, timeoutSeconds * 1000);
        });

        const executionPromise = adapter.executeAction(actionName, interpolatedParams, actionContext);
        lastResult = await Promise.race([executionPromise, timeoutPromise]);

        if (lastResult.logs) {
          accumulatedLogs.push(...lastResult.logs);
        }

        if (lastResult.success) {
          break; // Action succeeded
        }

        // Check if retryable
        if (!lastResult.retryable || attempt === maxAttempts) {
          break;
        }
      } catch (err: any) {
        lastResult = {
          success: false,
          error: err.message || 'Unknown execution error',
          errorCode: ACTION_ERROR_CODE.EXECUTION_ERROR,
          retryable: attempt < maxAttempts,
        };
        accumLogs(accumulatedLogs, {
          level: 'error',
          message: `Attempt ${attempt} failed: ${err.message}`,
          details: { attempt, error: err.message },
        });

        if (attempt === maxAttempts) {
          break;
        }
      }

      // Backoff delay before next attempt
      const backoffDelay = Math.min(initialIntervalMs * Math.pow(backoffRate, attempt - 1), maxIntervalMs);
      await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      attempt++;
    }

    const totalDurationMs = Date.now() - executionStartTime;
    lastResult.executionDurationMs = totalDurationMs;

    // 6. Finalize Step Telemetry
    if (lastResult.success) {
      // Validate Output Schema if configured
      if (this.adapterRegistry.validateActionOutput) {
        const outputValidation = this.adapterRegistry.validateActionOutput(adapterKey, actionName, lastResult.data);
        if (!outputValidation.valid) {
          accumLogs(accumulatedLogs, {
            level: 'warn',
            message: `Output schema validation warnings: ${outputValidation.warnings.join('; ')}`,
          });
        }
      }

      await this.stepTracker.completeStep(
        stepExecution.id,
        lastResult.data || {},
        totalDurationMs,
        accumulatedLogs,
      );

      // Register Saga Compensation Action if defined
      const isCompensatable =
        config.isCompensatable ??
        this.adapterRegistry.getActionMetadata(adapterKey, actionName)?.isCompensatable ??
        false;

      const compensationHandler =
        config.compensationHandler ||
        this.adapterRegistry.getActionMetadata(adapterKey, actionName)?.compensationHandler;

      if (isCompensatable && compensationHandler) {
        const compPayload = config.compensationParams
          ? this.interpolator.interpolate(config.compensationParams, {
              ...contextData,
              output: lastResult.data,
              input: interpolatedParams,
            })
          : { ...lastResult.data, ...interpolatedParams };

        await this.compensationService.registerCompensation(
          executionId,
          nodeKey,
          compensationHandler,
          compPayload,
          true,
        );
      }
    } else {
      await this.stepTracker.failStep(
        stepExecution.id,
        lastResult.error || 'Action execution failed',
        totalDurationMs,
        accumulatedLogs,
      );
    }

    // 7. Update Execution Context Store
    const updatedContextData = {
      ...contextData,
      steps: {
        ...(contextData.steps || {}),
        [nodeKey]: lastResult.data || null,
      },
    };

    // Commit updated contextData to DB execution record
    await this.prisma.enterpriseWorkflowExecution.update({
      where: { id: executionId },
      data: {
        contextData: updatedContextData,
      },
    });

    return {
      ...lastResult,
      stepExecutionId: stepExecution.id,
      nodeKey,
      durationMs: totalDurationMs,
      attemptCount: attempt,
      updatedContextData,
    };
  }

  /**
   * Performs an isolated test execution of an action node with sample context data.
   * Does not write execution state to the database, ideal for visual builder live testing.
   */
  public async testRunAction(
    organisationId: string,
    adapterKey: string,
    actionName: string,
    rawParams: Record<string, any>,
    contextData: Record<string, any> = {},
    connectorId?: string,
  ): Promise<IActionResult> {
    const adapter = this.adapterRegistry.getAdapter(adapterKey);
    if (!adapter) {
      throw new NotFoundException(`Domain adapter "${adapterKey}" is not registered`);
    }

    // 1. Interpolate parameters
    const interpolatedParams = this.interpolator.interpolate(rawParams, contextData);

    // 2. Validate
    const validation = this.adapterRegistry.validateActionParams(adapterKey, actionName, interpolatedParams);
    if (!validation.valid) {
      return {
        success: false,
        error: `Parameter validation failed: ${validation.errors.join('; ')}`,
        errorCode: ACTION_ERROR_CODE.VALIDATION_ERROR,
        retryable: false,
      };
    }

    const testContext: IActionExecutionContext = {
      organisationId,
      executionId: `test_run_${Date.now()}`,
      nodeKey: 'test_node',
      contextData,
      connectorId,
    };

    return adapter.executeAction(actionName, interpolatedParams, testContext);
  }
}

function accumLogs(
  logs: Array<{ level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any }>,
  entry: { level: 'debug' | 'info' | 'warn' | 'error'; message: string; details?: any },
) {
  logs.push(entry);
}
