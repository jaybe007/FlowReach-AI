// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW NODE REGISTRY SERVICE
// Canonical registry for all 14 node archetypes with visual builder contracts.
// ==============================================================================

import { Injectable, NotFoundException } from '@nestjs/common';
import {
  WORKFLOW_NODE_TYPE,
  WORKFLOW_NODE_TYPE_ALIASES,
  canonicalizeNodeType,
  WorkflowNodeType,
} from '@flowreach/shared';

export interface INodePortDescriptor {
  id: string;
  name: string;
  type: string;
  description?: string;
}

export interface INodeArchetypeDescriptor {
  identifier: WorkflowNodeType;
  displayName: string;
  description: string;
  category: 'triggers' | 'logic' | 'actions' | 'integration' | 'governance' | 'terminal';
  availableInputPorts: INodePortDescriptor[];
  availableOutputPorts: INodePortDescriptor[];
  configSchema: Record<string, any>;
  requiredConfigFields: string[];
  isAvailableForPublication: boolean;
  requiresHumanApproval: boolean;
  aliases: string[];
}

@Injectable()
export class EnterpriseWorkflowNodeRegistryService {
  private readonly registry = new Map<WorkflowNodeType, INodeArchetypeDescriptor>();

  constructor() {
    this.registerArchetypes();
  }

  private registerArchetypes(): void {
    // 1. TRIGGER
    this.registry.set(WORKFLOW_NODE_TYPE.TRIGGER, {
      identifier: WORKFLOW_NODE_TYPE.TRIGGER,
      displayName: 'Workflow Trigger',
      description: 'Listens for domain events, incoming webhooks, schedules, or manual invocations to start execution.',
      category: 'triggers',
      availableInputPorts: [], // Trigger nodes do not receive incoming execution edges
      availableOutputPorts: [
        { id: 'default', name: 'Start Flow', type: 'main', description: 'Flow starts upon trigger event arrival' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          triggerType: {
            type: 'string',
            enum: ['event', 'schedule', 'webhook', 'manual', 'metric_threshold', 'data_change', 'subworkflow', 'legacy_automation'],
          },
          eventName: { type: 'string' },
          filterExpression: { type: 'string' },
          cronExpression: { type: 'string' },
          timezone: { type: 'string', default: 'UTC' },
          debounceWindowMs: { type: 'number', minimum: 0 },
        },
        required: ['triggerType'],
      },
      requiredConfigFields: ['triggerType'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 2. ACTION
    this.registry.set(WORKFLOW_NODE_TYPE.ACTION, {
      identifier: WORKFLOW_NODE_TYPE.ACTION,
      displayName: 'Domain Action',
      description: 'Executes an automated action within FlowReach domains (CRM, Sales, Marketing, Support, Finance, HR).',
      category: 'actions',
      availableInputPorts: [
        { id: 'default', name: 'Execute', type: 'main', description: 'Triggers action execution' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Success', type: 'main', description: 'Emitted when action succeeds' },
        { id: 'error', name: 'On Error', type: 'error', description: 'Emitted when action fails' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          domainAdapter: { type: 'string', enum: ['crm', 'sales', 'marketing', 'support', 'finance', 'hr', 'operations', 'custom_api'] },
          actionName: { type: 'string' },
          params: { type: 'object' },
          isCompensatable: { type: 'boolean', default: false },
          compensationHandler: { type: 'string' },
        },
        required: ['domainAdapter', 'actionName'],
      },
      requiredConfigFields: ['domainAdapter', 'actionName'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 3. CONDITION
    this.registry.set(WORKFLOW_NODE_TYPE.CONDITION, {
      identifier: WORKFLOW_NODE_TYPE.CONDITION,
      displayName: 'Boolean Condition',
      description: 'Evaluates dynamic boolean rules against current workflow context and splits into true/false branches.',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Evaluate', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'true', name: 'True Branch', type: 'true', description: 'Followed when expression evaluates to true' },
        { id: 'false', name: 'False Branch', type: 'false', description: 'Followed when expression evaluates to false' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          expression: { type: 'string', minLength: 1 },
          truePort: { type: 'string', default: 'true' },
          falsePort: { type: 'string', default: 'false' },
        },
        required: ['expression'],
      },
      requiredConfigFields: ['expression'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 4. SWITCH
    this.registry.set(WORKFLOW_NODE_TYPE.SWITCH, {
      identifier: WORKFLOW_NODE_TYPE.SWITCH,
      displayName: 'Multi-Way Switch',
      description: 'Matches an expression value against multiple configured cases with a fallback default branch.',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Evaluate', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'Default', type: 'default', description: 'Fallback when no cases match' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          expression: { type: 'string', minLength: 1 },
          cases: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                caseKey: { type: 'string' },
                matchValue: {},
                targetPort: { type: 'string' },
              },
              required: ['caseKey', 'targetPort'],
            },
            minItems: 2,
          },
          defaultPort: { type: 'string', default: 'default' },
        },
        required: ['expression', 'cases'],
      },
      requiredConfigFields: ['expression', 'cases'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 5. FORK
    this.registry.set(WORKFLOW_NODE_TYPE.FORK, {
      identifier: WORKFLOW_NODE_TYPE.FORK,
      displayName: 'Parallel Fork',
      description: 'Splits workflow execution into concurrent parallel execution branches.',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Split', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'branch_1', name: 'Branch 1', type: 'branch' },
        { id: 'branch_2', name: 'Branch 2', type: 'branch' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          branchKeys: { type: 'array', items: { type: 'string' }, minItems: 2 },
        },
        required: ['branchKeys'],
      },
      requiredConfigFields: ['branchKeys'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 6. JOIN
    this.registry.set(WORKFLOW_NODE_TYPE.JOIN, {
      identifier: WORKFLOW_NODE_TYPE.JOIN,
      displayName: 'Synchronization Join',
      description: 'Synchronization barrier waiting for multiple parallel branches (ALL, ANY, or N_OF_M quorum).',
      category: 'logic',
      availableInputPorts: [
        { id: 'in_1', name: 'Branch 1', type: 'main' },
        { id: 'in_2', name: 'Branch 2', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'Resume Flow', type: 'main' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          joinPolicy: { type: 'string', enum: ['all', 'any', 'n_of_m'] },
          requiredCount: { type: 'number', minimum: 1 },
          timeoutSeconds: { type: 'number', minimum: 1 },
        },
        required: ['joinPolicy'],
      },
      requiredConfigFields: ['joinPolicy'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 7. DELAY
    this.registry.set(WORKFLOW_NODE_TYPE.DELAY, {
      identifier: WORKFLOW_NODE_TYPE.DELAY,
      displayName: 'Timer / Delay',
      description: 'Suspends execution for a relative duration or until a specified absolute timestamp.',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Schedule Delay', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Resume', type: 'main' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          delayType: { type: 'string', enum: ['relative', 'absolute'] },
          durationSeconds: { type: 'number', minimum: 1 },
          resumeAtTimestamp: { type: 'string' },
        },
        required: ['delayType'],
      },
      requiredConfigFields: ['delayType'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 8. APPROVAL
    this.registry.set(WORKFLOW_NODE_TYPE.APPROVAL, {
      identifier: WORKFLOW_NODE_TYPE.APPROVAL,
      displayName: 'Human Approval Request',
      description: 'Pauses workflow execution until authorized approver reviews request via Web, Mobile, or Telegram.',
      category: 'governance',
      availableInputPorts: [
        { id: 'default', name: 'Request Approval', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'approved', name: 'Approved', type: 'approved', description: 'Followed when decision is Approved' },
        { id: 'rejected', name: 'Rejected', type: 'rejected', description: 'Followed when decision is Rejected' },
        { id: 'timeout', name: 'Timed Out', type: 'timeout', description: 'Followed when approval expires' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          approvalTitle: { type: 'string', minLength: 3 },
          approvalDescription: { type: 'string' },
          requiredRole: { type: 'string' },
          approvalType: { type: 'string', enum: ['single', 'multi_sequential', 'multi_parallel', 'four_eyes'] },
          minimumApprovals: { type: 'number', minimum: 1 },
          expiresAfterMinutes: { type: 'number', minimum: 1 },
          escalationAction: { type: 'string', enum: ['auto_reject', 'auto_approve', 'escalate_manager', 'alert_admin'] },
        },
        required: ['approvalTitle', 'requiredRole'],
      },
      requiredConfigFields: ['approvalTitle', 'requiredRole'],
      isAvailableForPublication: true,
      requiresHumanApproval: true,
      aliases: [],
    });

    // 9. LOOP
    this.registry.set(WORKFLOW_NODE_TYPE.LOOP, {
      identifier: WORKFLOW_NODE_TYPE.LOOP,
      displayName: 'Bounded Loop',
      description: 'Iterates through an array with strictly bounded iteration counts (for_each, while, count).',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Enter Loop', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'body', name: 'Loop Body', type: 'body', description: 'Executes per item iteration' },
        { id: 'exit', name: 'Loop Exit', type: 'exit', description: 'Followed when loop finishes' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          arrayExpression: { type: 'string' },
          itemAlias: { type: 'string', default: 'item' },
          concurrencyLimit: { type: 'number', minimum: 1, maximum: 20, default: 1 },
          maxIterations: { type: 'number', minimum: 1, maximum: 1000, default: 100 },
        },
        required: ['arrayExpression', 'maxIterations'],
      },
      requiredConfigFields: ['arrayExpression', 'maxIterations'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 10. TRANSFORM
    this.registry.set(WORKFLOW_NODE_TYPE.TRANSFORM, {
      identifier: WORKFLOW_NODE_TYPE.TRANSFORM,
      displayName: 'Data Transformation',
      description: 'Restructures, maps, and shapes JSON context payloads between workflow steps.',
      category: 'actions',
      availableInputPorts: [
        { id: 'default', name: 'Transform', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Complete', type: 'main' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          mappingRules: { type: 'object' },
          targetVariable: { type: 'string' },
        },
        required: ['mappingRules'],
      },
      requiredConfigFields: ['mappingRules'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });

    // 11. AI (Canonical, alias: ai_agent)
    this.registry.set(WORKFLOW_NODE_TYPE.AI, {
      identifier: WORKFLOW_NODE_TYPE.AI,
      displayName: 'AI Agent / LLM Synthesis',
      description: 'Invokes OpenAI / Gemini models for intelligent reasoning, summarization, extraction, or agentic tasks.',
      category: 'actions',
      availableInputPorts: [
        { id: 'default', name: 'Prompt Agent', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Generated', type: 'main' },
        { id: 'error', name: 'On AI Error', type: 'error' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          promptTemplate: { type: 'string', minLength: 1 },
          model: { type: 'string', default: 'gpt-4o' },
          temperature: { type: 'number', minimum: 0, maximum: 2, default: 0.7 },
          maxTokens: { type: 'number', minimum: 1, maximum: 8192 },
          targetVariable: { type: 'string' },
          outputFormat: { type: 'string', enum: ['json', 'text'], default: 'text' },
        },
        required: ['promptTemplate'],
      },
      requiredConfigFields: ['promptTemplate'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: ['ai_agent'],
    });

    // 12. WEBHOOK (Canonical, alias: webhook_out)
    this.registry.set(WORKFLOW_NODE_TYPE.WEBHOOK, {
      identifier: WORKFLOW_NODE_TYPE.WEBHOOK,
      displayName: 'Outbound Webhook',
      description: 'Dispatches authenticated HTTP requests to external third-party endpoints or connectors.',
      category: 'integration',
      availableInputPorts: [
        { id: 'default', name: 'Dispatch', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Success (2xx)', type: 'main' },
        { id: 'error', name: 'On Failure (4xx/5xx)', type: 'error' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          url: { type: 'string', format: 'uri' },
          method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], default: 'POST' },
          headers: { type: 'object' },
          bodyTemplate: {},
          timeoutMs: { type: 'number', minimum: 100, maximum: 60000, default: 10000 },
          authConnectorId: { type: 'string' },
        },
        required: ['url', 'method'],
      },
      requiredConfigFields: ['url', 'method'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: ['webhook_out'],
    });

    // 13. SUB_WORKFLOW (Canonical, alias: subworkflow)
    this.registry.set(WORKFLOW_NODE_TYPE.SUB_WORKFLOW, {
      identifier: WORKFLOW_NODE_TYPE.SUB_WORKFLOW,
      displayName: 'Subworkflow Invocation',
      description: 'Executes a child enterprise workflow synchronously or asynchronously with isolated context.',
      category: 'logic',
      availableInputPorts: [
        { id: 'default', name: 'Invoke Subworkflow', type: 'main' },
      ],
      availableOutputPorts: [
        { id: 'default', name: 'On Child Complete', type: 'main' },
        { id: 'error', name: 'On Child Failed', type: 'error' },
      ],
      configSchema: {
        type: 'object',
        properties: {
          subWorkflowId: { type: 'string', minLength: 1 },
          version: { type: 'number', minimum: 1 },
          inputMappings: { type: 'object' },
          waitForCompletion: { type: 'boolean', default: true },
          targetVariable: { type: 'string' },
        },
        required: ['subWorkflowId'],
      },
      requiredConfigFields: ['subWorkflowId'],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: ['subworkflow'],
    });

    // 14. END
    this.registry.set(WORKFLOW_NODE_TYPE.END, {
      identifier: WORKFLOW_NODE_TYPE.END,
      displayName: 'Terminal End Node',
      description: 'Marks workflow execution conclusion with final return payload and terminal status.',
      category: 'terminal',
      availableInputPorts: [
        { id: 'default', name: 'End Execution', type: 'main' },
      ],
      availableOutputPorts: [], // Terminal node has zero outgoing edges
      configSchema: {
        type: 'object',
        properties: {
          returnPayloadExpression: { type: 'string' },
          executionStatus: { type: 'string', enum: ['completed', 'cancelled'], default: 'completed' },
        },
      },
      requiredConfigFields: [],
      isAvailableForPublication: true,
      requiresHumanApproval: false,
      aliases: [],
    });
  }

  /**
   * Resolves canonical node type from raw identifier or compatibility alias.
   */
  resolveCanonicalType(identifierOrAlias: string): WorkflowNodeType {
    const canonical = canonicalizeNodeType(identifierOrAlias);
    if (!this.registry.has(canonical as WorkflowNodeType)) {
      throw new NotFoundException(`Node type archetype '${identifierOrAlias}' is not registered.`);
    }
    return canonical as WorkflowNodeType;
  }

  /**
   * Returns metadata for all 14 canonical node archetypes.
   */
  getAllNodeTypes(): INodeArchetypeDescriptor[] {
    return Array.from(this.registry.values());
  }

  /**
   * Returns metadata for a single archetype by canonical identifier or alias.
   */
  getNodeType(identifierOrAlias: string): INodeArchetypeDescriptor {
    const canonical = this.resolveCanonicalType(identifierOrAlias);
    const descriptor = this.registry.get(canonical);
    if (!descriptor) {
      throw new NotFoundException(`Node type archetype '${identifierOrAlias}' not found.`);
    }
    return descriptor;
  }

  /**
   * Checks whether a node archetype requires human approval before execution.
   */
  requiresApproval(identifierOrAlias: string): boolean {
    const descriptor = this.getNodeType(identifierOrAlias);
    return descriptor.requiresHumanApproval;
  }
}
