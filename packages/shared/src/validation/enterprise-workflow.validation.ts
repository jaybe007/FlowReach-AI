// ==============================================================================
// FLOWREACH AI — PHASE 21 ENTERPRISE WORKFLOW RUNTIME VALIDATION
// ==============================================================================

import {
  WORKFLOW_NODE_TYPE,
  WORKFLOW_CONSTRAINTS,
  WORKFLOW_JOIN_POLICY,
  WORKFLOW_TRIGGER_TYPE,
  WORKFLOW_VARIABLE_DATA_TYPE,
  WORKFLOW_APPROVAL_TYPE,
  WorkflowNodeType,
  canonicalizeNodeType,
} from '../constants/enterprise-workflow.constants';
import {
  IEnterpriseWorkflowGraphSnapshot,
  IEnterpriseWorkflowNodeDefinition,
  IEnterpriseWorkflowEdgeDefinition,
} from '../types/enterprise-workflow.types';

export interface IValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

/**
 * Validates complete visual DAG graph snapshot.
 * Enforces:
 * 1. Node count within bounds.
 * 2. Edge count within bounds.
 * 3. At least one trigger/start node.
 * 4. At least one end node.
 * 5. Unique nodeKeys and edgeKeys.
 * 6. Edges reference existing source and target nodes.
 * 7. Directed Acyclic Graph (DAG) cycle detection using Kahn's algorithm.
 * 8. Identification of orphan nodes (nodes with 0 incoming and 0 outgoing edges).
 */
export function validateEnterpriseWorkflowGraph(
  graph: IEnterpriseWorkflowGraphSnapshot,
): IValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return { isValid: false, errors: ['Graph definition must contain valid nodes and edges arrays.'] };
  }

  // 1. Node bounds
  if (graph.nodes.length === 0) {
    errors.push('Workflow must contain at least one node.');
    return { isValid: false, errors };
  }
  if (graph.nodes.length > WORKFLOW_CONSTRAINTS.MAX_NODES_PER_VERSION) {
    errors.push(
      `Workflow node count (${graph.nodes.length}) exceeds maximum ceiling of ${WORKFLOW_CONSTRAINTS.MAX_NODES_PER_VERSION}.`,
    );
  }

  // 2. Edge bounds
  if (graph.edges.length > WORKFLOW_CONSTRAINTS.MAX_EDGES_PER_VERSION) {
    errors.push(
      `Workflow edge count (${graph.edges.length}) exceeds maximum ceiling of ${WORKFLOW_CONSTRAINTS.MAX_EDGES_PER_VERSION}.`,
    );
  }

  // 3. Unique keys & Type validation
  const nodeKeys = new Set<string>();
  let triggerCount = 0;
  let endCount = 0;

  for (const node of graph.nodes) {
    if (!node.nodeKey || typeof node.nodeKey !== 'string') {
      errors.push('Every node must have a non-empty string nodeKey.');
      continue;
    }
    if (nodeKeys.has(node.nodeKey)) {
      errors.push(`Duplicate nodeKey detected: '${node.nodeKey}'. Node keys must be unique.`);
    }
    nodeKeys.add(node.nodeKey);

    const canonicalType = canonicalizeNodeType(node.nodeType);
    const validNodeTypes = Object.values(WORKFLOW_NODE_TYPE) as string[];
    if (!validNodeTypes.includes(canonicalType)) {
      errors.push(`Node '${node.nodeKey}' has invalid nodeType: '${node.nodeType}'.`);
    }

    if (canonicalType === WORKFLOW_NODE_TYPE.TRIGGER) {
      triggerCount++;
    }
    if (canonicalType === WORKFLOW_NODE_TYPE.END) {
      endCount++;
    }

    // Validate archetype-specific config
    const nodeConfigVal = validateNodeConfiguration(canonicalType, node.config);
    if (!nodeConfigVal.isValid) {
      nodeConfigVal.errors.forEach((e) => errors.push(`[Node: ${node.nodeKey}] ${e}`));
    }
  }

  if (triggerCount === 0) {
    errors.push('Workflow must contain at least one Trigger node.');
  }
  if (endCount === 0) {
    errors.push('Workflow must contain at least one End node.');
  }

  // 4. Validate Edges
  const edgeKeys = new Set<string>();
  const inDegree = new Map<string, number>();
  const outDegree = new Map<string, number>();
  const adjacencyList = new Map<string, string[]>();

  nodeKeys.forEach((k) => {
    inDegree.set(k, 0);
    outDegree.set(k, 0);
    adjacencyList.set(k, []);
  });

  for (const edge of graph.edges) {
    if (!edge.edgeKey || typeof edge.edgeKey !== 'string') {
      errors.push('Every edge must have a non-empty string edgeKey.');
      continue;
    }
    if (edgeKeys.has(edge.edgeKey)) {
      errors.push(`Duplicate edgeKey detected: '${edge.edgeKey}'. Edge keys must be unique.`);
    }
    edgeKeys.add(edge.edgeKey);

    if (!nodeKeys.has(edge.sourceNodeKey)) {
      errors.push(
        `Edge '${edge.edgeKey}' references non-existent sourceNodeKey: '${edge.sourceNodeKey}'.`,
      );
    }
    if (!nodeKeys.has(edge.targetNodeKey)) {
      errors.push(
        `Edge '${edge.edgeKey}' references non-existent targetNodeKey: '${edge.targetNodeKey}'.`,
      );
    }

    if (edge.sourceNodeKey === edge.targetNodeKey) {
      errors.push(
        `Self-referencing cycle detected: Edge '${edge.edgeKey}' loops node '${edge.sourceNodeKey}' onto itself.`,
      );
    }

    if (nodeKeys.has(edge.sourceNodeKey) && nodeKeys.has(edge.targetNodeKey)) {
      inDegree.set(edge.targetNodeKey, (inDegree.get(edge.targetNodeKey) || 0) + 1);
      outDegree.set(edge.sourceNodeKey, (outDegree.get(edge.sourceNodeKey) || 0) + 1);
      adjacencyList.get(edge.sourceNodeKey)!.push(edge.targetNodeKey);
    }
  }

  // 5. Orphan Node Detection (Skip if workflow only has 1 node)
  if (graph.nodes.length > 1) {
    for (const nodeKey of nodeKeys) {
      const ins = inDegree.get(nodeKey) || 0;
      const outs = outDegree.get(nodeKey) || 0;
      if (ins === 0 && outs === 0) {
        errors.push(`Orphan node detected: Node '${nodeKey}' has no incoming or outgoing connections.`);
      }
    }
  }

  // 6. DAG Cycle Detection (Kahn's Algorithm)
  // Nodes with in-degree 0 can be processed first.
  const queue: string[] = [];
  const inDegreeCopy = new Map<string, number>(inDegree);

  for (const [k, deg] of inDegreeCopy.entries()) {
    if (deg === 0) {
      queue.push(k);
    }
  }

  let visitedCount = 0;
  while (queue.length > 0) {
    const current = queue.shift()!;
    visitedCount++;

    const neighbors = adjacencyList.get(current) || [];
    for (const neighbor of neighbors) {
      const remaining = inDegreeCopy.get(neighbor)! - 1;
      inDegreeCopy.set(neighbor, remaining);
      if (remaining === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (visitedCount < nodeKeys.size) {
    errors.push('Directed cyclic loop detected in workflow graph. Workflows must be strict Directed Acyclic Graphs (DAGs).');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates archetype-specific configuration properties for the 14 node types.
 */
export function validateNodeConfiguration(
  nodeType: string,
  config: any,
): IValidationResult {
  const errors: string[] = [];
  const canonical = canonicalizeNodeType(nodeType);

  if (!config || typeof config !== 'object') {
    return { isValid: false, errors: ['Node configuration must be a valid JSON object.'] };
  }

  switch (canonical) {
    case WORKFLOW_NODE_TYPE.TRIGGER: {
      const validTriggers = Object.values(WORKFLOW_TRIGGER_TYPE) as string[];
      if (!config.triggerType || !validTriggers.includes(config.triggerType)) {
        errors.push(`Trigger node requires valid 'triggerType' (${validTriggers.join(', ')}).`);
      }
      if (config.debounceWindowMs !== undefined) {
        if (typeof config.debounceWindowMs !== 'number' || config.debounceWindowMs < 0) {
          errors.push('Trigger debounceWindowMs must be a non-negative number.');
        }
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.ACTION: {
      if (!config.domainAdapter || typeof config.domainAdapter !== 'string') {
        errors.push("Action node requires a non-empty string 'domainAdapter'.");
      }
      if (!config.actionName || typeof config.actionName !== 'string') {
        errors.push("Action node requires a non-empty string 'actionName'.");
      }
      if (config.isCompensatable && !config.compensationHandler) {
        errors.push("Compensatable action nodes must specify a 'compensationHandler' identifier.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.CONDITION: {
      if (!config.expression || typeof config.expression !== 'string') {
        errors.push("Condition node requires a non-empty string 'expression'.");
      } else if (config.expression.length > WORKFLOW_CONSTRAINTS.MAX_AST_EXPRESSION_LENGTH) {
        errors.push(`Expression exceeds maximum character length of ${WORKFLOW_CONSTRAINTS.MAX_AST_EXPRESSION_LENGTH}.`);
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.SWITCH: {
      if (!config.expression || typeof config.expression !== 'string') {
        errors.push("Switch node requires a non-empty string 'expression'.");
      }
      if (!Array.isArray(config.cases) || config.cases.length === 0) {
        errors.push("Switch node requires a non-empty array of 'cases'.");
      }
      if (!config.defaultPort || typeof config.defaultPort !== 'string') {
        errors.push("Switch node requires a string 'defaultPort'.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.FORK: {
      if (!Array.isArray(config.branchKeys) || config.branchKeys.length < 2) {
        errors.push("Fork node requires at least 2 branch keys in 'branchKeys'.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.JOIN: {
      const validPolicies = Object.values(WORKFLOW_JOIN_POLICY) as string[];
      if (!config.joinPolicy || !validPolicies.includes(config.joinPolicy)) {
        errors.push(`Join node requires a valid 'joinPolicy' (${validPolicies.join(', ')}).`);
      }
      if (config.joinPolicy === WORKFLOW_JOIN_POLICY.N_OF_M) {
        if (!config.requiredCount || typeof config.requiredCount !== 'number' || config.requiredCount < 1) {
          errors.push("Join node with 'n_of_m' policy requires a positive integer 'requiredCount'.");
        }
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.DELAY: {
      if (!config.delayType || !['relative', 'absolute'].includes(config.delayType)) {
        errors.push("Delay node requires 'delayType' to be 'relative' or 'absolute'.");
      }
      if (config.delayType === 'relative') {
        if (!config.durationSeconds || typeof config.durationSeconds !== 'number' || config.durationSeconds <= 0) {
          errors.push("Relative delay node requires positive number 'durationSeconds'.");
        }
      }
      if (config.delayType === 'absolute') {
        if (!config.resumeAtTimestamp || isNaN(Date.parse(config.resumeAtTimestamp))) {
          errors.push("Absolute delay node requires valid ISO timestamp 'resumeAtTimestamp'.");
        }
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.APPROVAL: {
      if (!config.approvalTitle || typeof config.approvalTitle !== 'string') {
        errors.push("Approval node requires a non-empty string 'approvalTitle'.");
      }
      if (!config.requiredRole || typeof config.requiredRole !== 'string') {
        errors.push("Approval node requires a non-empty string 'requiredRole'.");
      }
      const validTypes = Object.values(WORKFLOW_APPROVAL_TYPE) as string[];
      if (!config.approvalType || !validTypes.includes(config.approvalType)) {
        errors.push(`Approval node requires valid 'approvalType' (${validTypes.join(', ')}).`);
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.LOOP: {
      if (!config.arrayExpression || typeof config.arrayExpression !== 'string') {
        errors.push("Loop node requires a non-empty string 'arrayExpression'.");
      }
      if (!config.itemAlias || typeof config.itemAlias !== 'string') {
        errors.push("Loop node requires a non-empty string 'itemAlias'.");
      }
      const concurrency = config.concurrencyLimit ?? WORKFLOW_CONSTRAINTS.DEFAULT_LOOP_CONCURRENCY;
      if (typeof concurrency !== 'number' || concurrency < 1 || concurrency > WORKFLOW_CONSTRAINTS.MAX_LOOP_CONCURRENCY) {
        errors.push(`Loop concurrencyLimit must be between 1 and ${WORKFLOW_CONSTRAINTS.MAX_LOOP_CONCURRENCY}.`);
      }
      const maxIter = config.maxIterations ?? WORKFLOW_CONSTRAINTS.DEFAULT_MAX_LOOP_ITERATIONS;
      if (typeof maxIter !== 'number' || maxIter < 1 || maxIter > WORKFLOW_CONSTRAINTS.MAX_LOOP_ITERATIONS_CEILING) {
        errors.push(`Loop maxIterations must be between 1 and ${WORKFLOW_CONSTRAINTS.MAX_LOOP_ITERATIONS_CEILING}.`);
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.TRANSFORM: {
      if (!config.mappingRules || typeof config.mappingRules !== 'object') {
        errors.push("Transform node requires a valid 'mappingRules' dictionary.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.AI: {
      if (!config.promptTemplate || typeof config.promptTemplate !== 'string') {
        errors.push("AI node requires a non-empty string 'promptTemplate'.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.WEBHOOK: {
      if (!config.url || typeof config.url !== 'string') {
        errors.push("Webhook node requires a valid 'url'.");
      }
      const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
      if (!config.method || !validMethods.includes(config.method)) {
        errors.push(`Webhook node requires valid HTTP method (${validMethods.join(', ')}).`);
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.SUB_WORKFLOW: {
      if (!config.subWorkflowId || typeof config.subWorkflowId !== 'string') {
        errors.push("Sub-workflow node requires a non-empty string 'subWorkflowId'.");
      }
      break;
    }

    case WORKFLOW_NODE_TYPE.END: {
      // End node has optional returnPayloadExpression
      break;
    }

    default:
      errors.push(`Unrecognized node type '${nodeType}'.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validates typed workflow variable definition.
 */
export function validateVariableDefinition(variable: any): IValidationResult {
  const errors: string[] = [];

  if (!variable || typeof variable !== 'object') {
    return { isValid: false, errors: ['Variable definition must be an object.'] };
  }

  if (!variable.variableKey || typeof variable.variableKey !== 'string') {
    errors.push("Variable requires a non-empty string 'variableKey'.");
  } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(variable.variableKey)) {
    errors.push(`Variable key '${variable.variableKey}' must be a valid alphanumeric identifier.`);
  }

  const validDataTypes = Object.values(WORKFLOW_VARIABLE_DATA_TYPE) as string[];
  if (!variable.dataType || !validDataTypes.includes(variable.dataType)) {
    errors.push(`Variable dataType must be one of: ${validDataTypes.join(', ')}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
