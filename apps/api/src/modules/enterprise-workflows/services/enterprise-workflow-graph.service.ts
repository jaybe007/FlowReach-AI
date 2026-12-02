// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW GRAPH SERVICE
// Graph management, canvas snapshot persistence, and structural DAG validation.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowVersionService } from './enterprise-workflow-version.service';
import { EnterpriseWorkflowNodeRegistryService } from './enterprise-workflow-node-registry.service';
import {
  WORKFLOW_NODE_TYPE,
  WORKFLOW_CONSTRAINTS,
  canonicalizeNodeType,
} from '@flowreach/shared';
import {
  SaveEnterpriseWorkflowGraphDto,
  EnterpriseWorkflowNodeDto,
  EnterpriseWorkflowEdgeDto,
  UpdateEnterpriseWorkflowNodeDto,
  UpdateEnterpriseWorkflowEdgeDto,
} from '../dto/enterprise-workflow-graph.dto';

export interface IGraphValidationError {
  errorCode: string;
  message: string;
  targetId?: string; // affected nodeKey or edgeKey
  category: 'topology' | 'configuration' | 'connectivity' | 'ports' | 'governance';
  severity: 'error' | 'warning';
  suggestedCorrection?: string;
}

export interface IGraphValidationResult {
  isValid: boolean;
  errors: IGraphValidationError[];
  warnings: IGraphValidationError[];
}

@Injectable()
export class EnterpriseWorkflowGraphService {
  private readonly logger = new Logger(EnterpriseWorkflowGraphService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly versionService: EnterpriseWorkflowVersionService,
    private readonly nodeRegistry: EnterpriseWorkflowNodeRegistryService,
  ) {}

  /**
   * Retrieves complete workflow graph snapshot for canvas rendering.
   */
  async getGraph(organisationId: string, workflowId: string, versionNumber?: number) {
    let version;
    if (versionNumber !== undefined) {
      version = await this.versionService.getVersion(organisationId, workflowId, versionNumber);
    } else {
      version = await this.versionService.getDraftVersion(organisationId, workflowId);
      if (!version) {
        // Fall back to active published version
        const wf = await this.prisma.enterpriseWorkflow.findFirst({
          where: { id: workflowId, organisationId },
        });
        if (!wf) {
          throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
        }
        version = await this.versionService.getVersion(organisationId, workflowId, wf.activeVersion);
      }
    }

    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      select: {
        id: true,
        name: true,
        status: true,
        department: true,
        category: true,
        activeVersion: true,
      },
    });

    // Decorate nodes with registered archetype port definitions
    const decoratedNodes = version.nodes.map((node) => {
      let archetype;
      try {
        archetype = this.nodeRegistry.getNodeType(node.nodeType);
      } catch {
        archetype = null;
      }
      return {
        ...node,
        availableInputPorts: archetype?.availableInputPorts || [],
        availableOutputPorts: archetype?.availableOutputPorts || [],
      };
    });

    return {
      workflow,
      version: {
        id: version.id,
        version: version.version,
        isPublished: version.isPublished,
        definitionHash: version.definitionHash,
        canvasViewport: version.canvasViewport,
        createdAt: version.createdAt,
        changeSummary: version.changeSummary,
      },
      nodes: decoratedNodes,
      edges: version.edges,
    };
  }

  /**
   * Saves a complete graph snapshot into the current editable draft version.
   */
  async saveGraph(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: SaveEnterpriseWorkflowGraphDto,
  ) {
    // 1. Ensure editable draft exists
    const draft = await this.versionService.createOrGetDraftVersion(
      organisationId,
      workflowId,
      userId,
      dto.changeSummary,
    );

    // 2. Canonicalize node types
    const canonicalNodes = dto.nodes.map((n) => {
      const canonicalType = this.nodeRegistry.resolveCanonicalType(n.nodeType);
      return {
        ...n,
        nodeType: canonicalType,
      };
    });

    // 3. Compute new deterministic hash
    const definitionHash = this.versionService.calculateDefinitionHash(canonicalNodes, dto.edges);

    // 4. Atomically persist graph
    await this.prisma.$transaction(async (tx) => {
      // Clear existing draft nodes and edges
      await tx.enterpriseWorkflowEdge.deleteMany({ where: { versionId: draft.id } });
      await tx.enterpriseWorkflowNode.deleteMany({ where: { versionId: draft.id } });

      // Insert new nodes
      if (canonicalNodes.length > 0) {
        await tx.enterpriseWorkflowNode.createMany({
          data: canonicalNodes.map((n) => ({
            versionId: draft.id,
            nodeKey: n.nodeKey,
            nodeType: n.nodeType,
            label: n.label,
            description: n.description,
            positionX: n.positionX,
            positionY: n.positionY,
            domainAdapter: n.domainAdapter,
            actionName: n.actionName,
            config: n.config as any,
            inputSchema: (n.inputSchema || {}) as any,
            outputSchema: (n.outputSchema || {}) as any,
            retryPolicy: (n.retryPolicy || { maxAttempts: 3, backoff: 'exponential' }) as any,
            timeoutSeconds: n.timeoutSeconds || 300,
            isCompensation: Boolean(n.isCompensation),
          })),
        });
      }

      // Insert new edges
      if (dto.edges.length > 0) {
        await tx.enterpriseWorkflowEdge.createMany({
          data: dto.edges.map((e) => ({
            versionId: draft.id,
            edgeKey: e.edgeKey,
            sourceNodeKey: e.sourceNodeKey,
            targetNodeKey: e.targetNodeKey,
            sourcePort: e.sourcePort || 'default',
            targetPort: e.targetPort || 'default',
            conditionExpression: e.conditionExpression,
            label: e.label,
          })),
        });
      }

      // Update version metadata
      await tx.enterpriseWorkflowVersion.update({
        where: { id: draft.id },
        data: {
          definitionHash,
          canvasViewport: (dto.viewport || draft.canvasViewport) as any,
          changeSummary: dto.changeSummary || draft.changeSummary,
        },
      });

      // Audit log
      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'workflow.graph_saved',
          details: {
            version: draft.version,
            nodeCount: canonicalNodes.length,
            edgeCount: dto.edges.length,
            definitionHash,
          },
        },
      });
    });

    return this.getGraph(organisationId, workflowId, draft.version);
  }

  /**
   * Adds a single node to current draft version.
   */
  async addNode(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: EnterpriseWorkflowNodeDto,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);
    const canonicalType = this.nodeRegistry.resolveCanonicalType(dto.nodeType);

    const existing = await this.prisma.enterpriseWorkflowNode.findUnique({
      where: {
        versionId_nodeKey: {
          versionId: draft.id,
          nodeKey: dto.nodeKey,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(`Node with key '${dto.nodeKey}' already exists in draft version.`);
    }

    const node = await this.prisma.enterpriseWorkflowNode.create({
      data: {
        versionId: draft.id,
        nodeKey: dto.nodeKey,
        nodeType: canonicalType,
        label: dto.label,
        description: dto.description,
        positionX: dto.positionX,
        positionY: dto.positionY,
        domainAdapter: dto.domainAdapter,
        actionName: dto.actionName,
        config: dto.config as any,
        inputSchema: (dto.inputSchema || {}) as any,
        outputSchema: (dto.outputSchema || {}) as any,
        retryPolicy: (dto.retryPolicy || { maxAttempts: 3, backoff: 'exponential' }) as any,
        timeoutSeconds: dto.timeoutSeconds || 300,
        isCompensation: Boolean(dto.isCompensation),
      },
    });

    await this.syncDraftHash(draft.id);
    return node;
  }

  /**
   * Updates an existing node in draft version.
   */
  async updateNode(
    organisationId: string,
    workflowId: string,
    nodeIdOrKey: string,
    userId: string,
    dto: UpdateEnterpriseWorkflowNodeDto,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);

    const node = await this.prisma.enterpriseWorkflowNode.findFirst({
      where: {
        versionId: draft.id,
        OR: [{ id: nodeIdOrKey }, { nodeKey: nodeIdOrKey }],
      },
    });

    if (!node) {
      throw new NotFoundException(`Node '${nodeIdOrKey}' not found in draft version.`);
    }

    const updated = await this.prisma.enterpriseWorkflowNode.update({
      where: { id: node.id },
      data: {
        label: dto.label !== undefined ? dto.label : node.label,
        description: dto.description !== undefined ? dto.description : node.description,
        positionX: dto.positionX !== undefined ? dto.positionX : node.positionX,
        positionY: dto.positionY !== undefined ? dto.positionY : node.positionY,
        config: dto.config !== undefined ? (dto.config as any) : (node.config as any),
        retryPolicy: dto.retryPolicy !== undefined ? (dto.retryPolicy as any) : (node.retryPolicy as any),
        timeoutSeconds: dto.timeoutSeconds !== undefined ? dto.timeoutSeconds : node.timeoutSeconds,
      },
    });

    await this.syncDraftHash(draft.id);
    return updated;
  }

  /**
   * Removes a node and its connecting edges from draft version.
   */
  async removeNode(
    organisationId: string,
    workflowId: string,
    nodeIdOrKey: string,
    userId: string,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);

    const node = await this.prisma.enterpriseWorkflowNode.findFirst({
      where: {
        versionId: draft.id,
        OR: [{ id: nodeIdOrKey }, { nodeKey: nodeIdOrKey }],
      },
    });

    if (!node) {
      throw new NotFoundException(`Node '${nodeIdOrKey}' not found in draft version.`);
    }

    await this.prisma.$transaction(async (tx) => {
      // Remove connecting edges
      await tx.enterpriseWorkflowEdge.deleteMany({
        where: {
          versionId: draft.id,
          OR: [{ sourceNodeKey: node.nodeKey }, { targetNodeKey: node.nodeKey }],
        },
      });

      // Remove node
      await tx.enterpriseWorkflowNode.delete({ where: { id: node.id } });
    });

    await this.syncDraftHash(draft.id);
    return { success: true, message: `Node '${node.nodeKey}' removed.` };
  }

  /**
   * Adds an edge between two nodes in draft version.
   */
  async addEdge(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: EnterpriseWorkflowEdgeDto,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);

    // Verify source and target nodes exist in this draft
    const [source, target] = await Promise.all([
      this.prisma.enterpriseWorkflowNode.findUnique({
        where: { versionId_nodeKey: { versionId: draft.id, nodeKey: dto.sourceNodeKey } },
      }),
      this.prisma.enterpriseWorkflowNode.findUnique({
        where: { versionId_nodeKey: { versionId: draft.id, nodeKey: dto.targetNodeKey } },
      }),
    ]);

    if (!source) {
      throw new BadRequestException(`Source node '${dto.sourceNodeKey}' does not exist in draft graph.`);
    }
    if (!target) {
      throw new BadRequestException(`Target node '${dto.targetNodeKey}' does not exist in draft graph.`);
    }

    const existing = await this.prisma.enterpriseWorkflowEdge.findUnique({
      where: { versionId_edgeKey: { versionId: draft.id, edgeKey: dto.edgeKey } },
    });
    if (existing) {
      throw new BadRequestException(`Edge with key '${dto.edgeKey}' already exists in draft version.`);
    }

    const edge = await this.prisma.enterpriseWorkflowEdge.create({
      data: {
        versionId: draft.id,
        edgeKey: dto.edgeKey,
        sourceNodeKey: dto.sourceNodeKey,
        targetNodeKey: dto.targetNodeKey,
        sourcePort: dto.sourcePort || 'default',
        targetPort: dto.targetPort || 'default',
        conditionExpression: dto.conditionExpression,
        label: dto.label,
      },
    });

    await this.syncDraftHash(draft.id);
    return edge;
  }

  /**
   * Updates an edge in draft version.
   */
  async updateEdge(
    organisationId: string,
    workflowId: string,
    edgeIdOrKey: string,
    userId: string,
    dto: UpdateEnterpriseWorkflowEdgeDto,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);

    const edge = await this.prisma.enterpriseWorkflowEdge.findFirst({
      where: {
        versionId: draft.id,
        OR: [{ id: edgeIdOrKey }, { edgeKey: edgeIdOrKey }],
      },
    });

    if (!edge) {
      throw new NotFoundException(`Edge '${edgeIdOrKey}' not found in draft version.`);
    }

    const updated = await this.prisma.enterpriseWorkflowEdge.update({
      where: { id: edge.id },
      data: {
        sourcePort: dto.sourcePort !== undefined ? dto.sourcePort : edge.sourcePort,
        targetPort: dto.targetPort !== undefined ? dto.targetPort : edge.targetPort,
        conditionExpression: dto.conditionExpression !== undefined ? dto.conditionExpression : edge.conditionExpression,
        label: dto.label !== undefined ? dto.label : edge.label,
      },
    });

    await this.syncDraftHash(draft.id);
    return updated;
  }

  /**
   * Removes an edge from draft version.
   */
  async removeEdge(
    organisationId: string,
    workflowId: string,
    edgeIdOrKey: string,
    userId: string,
  ) {
    const draft = await this.versionService.createOrGetDraftVersion(organisationId, workflowId, userId);

    const edge = await this.prisma.enterpriseWorkflowEdge.findFirst({
      where: {
        versionId: draft.id,
        OR: [{ id: edgeIdOrKey }, { edgeKey: edgeIdOrKey }],
      },
    });

    if (!edge) {
      throw new NotFoundException(`Edge '${edgeIdOrKey}' not found in draft version.`);
    }

    await this.prisma.enterpriseWorkflowEdge.delete({ where: { id: edge.id } });
    await this.syncDraftHash(draft.id);
    return { success: true, message: `Edge '${edge.edgeKey}' removed.` };
  }

  /**
   * Internal helper to recalculate and sync version SHA-256 definition hash.
   */
  private async syncDraftHash(versionId: string): Promise<void> {
    const [nodes, edges] = await Promise.all([
      this.prisma.enterpriseWorkflowNode.findMany({ where: { versionId } }),
      this.prisma.enterpriseWorkflowEdge.findMany({ where: { versionId } }),
    ]);
    const definitionHash = this.versionService.calculateDefinitionHash(nodes, edges);
    await this.prisma.enterpriseWorkflowVersion.update({
      where: { id: versionId },
      data: { definitionHash },
    });
  }

  /**
   * Comprehensive graph integrity and semantic validation.
   */
  async validateGraph(
    organisationId: string,
    workflowId: string,
    versionNumber?: number,
  ): Promise<IGraphValidationResult> {
    let version;
    if (versionNumber !== undefined) {
      version = await this.versionService.getVersion(organisationId, workflowId, versionNumber);
    } else {
      version = await this.versionService.getDraftVersion(organisationId, workflowId);
      if (!version) {
        const wf = await this.prisma.enterpriseWorkflow.findFirst({
          where: { id: workflowId, organisationId },
        });
        if (!wf) {
          throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
        }
        version = await this.versionService.getVersion(organisationId, workflowId, wf.activeVersion);
      }
    }

    const nodes = version.nodes;
    const edges = version.edges;

    const errors: IGraphValidationError[] = [];
    const warnings: IGraphValidationError[] = [];

    // 1. Boundary nodes
    if (nodes.length === 0) {
      errors.push({
        errorCode: 'GRAPH_EMPTY',
        message: 'Workflow graph must contain at least one Trigger and one End node.',
        category: 'topology',
        severity: 'error',
        suggestedCorrection: 'Add a Trigger node and an End node to the canvas.',
      });
      return { isValid: false, errors, warnings };
    }

    if (nodes.length > WORKFLOW_CONSTRAINTS.MAX_NODES_PER_VERSION) {
      errors.push({
        errorCode: 'NODE_COUNT_EXCEEDED',
        message: `Node count (${nodes.length}) exceeds maximum limit of ${WORKFLOW_CONSTRAINTS.MAX_NODES_PER_VERSION}.`,
        category: 'topology',
        severity: 'error',
        suggestedCorrection: 'Split complex workflows into child subworkflows.',
      });
    }

    if (edges.length > WORKFLOW_CONSTRAINTS.MAX_EDGES_PER_VERSION) {
      errors.push({
        errorCode: 'EDGE_COUNT_EXCEEDED',
        message: `Edge count (${edges.length}) exceeds maximum limit of ${WORKFLOW_CONSTRAINTS.MAX_EDGES_PER_VERSION}.`,
        category: 'topology',
        severity: 'error',
      });
    }

    const nodeKeySet = new Set<string>();
    let triggerCount = 0;
    let endCount = 0;

    for (const node of nodes) {
      if (nodeKeySet.has(node.nodeKey)) {
        errors.push({
          errorCode: 'DUPLICATE_NODE_KEY',
          message: `Duplicate nodeKey detected: '${node.nodeKey}'.`,
          targetId: node.nodeKey,
          category: 'topology',
          severity: 'error',
          suggestedCorrection: 'Ensure all node keys are unique across the canvas.',
        });
      }
      nodeKeySet.add(node.nodeKey);

      const canonicalType = this.nodeRegistry.resolveCanonicalType(node.nodeType);
      if (canonicalType === WORKFLOW_NODE_TYPE.TRIGGER) triggerCount++;
      if (canonicalType === WORKFLOW_NODE_TYPE.END) endCount++;

      // Config validation against archetype schema
      let archetype;
      try {
        archetype = this.nodeRegistry.getNodeType(canonicalType);
      } catch {
        archetype = null;
      }

      if (archetype) {
        for (const reqField of archetype.requiredConfigFields) {
          const cfg = (node.config as any) || {};
          if (cfg[reqField] === undefined || cfg[reqField] === null || cfg[reqField] === '') {
            errors.push({
              errorCode: 'MISSING_REQUIRED_CONFIG',
              message: `Node '${node.nodeKey}' of archetype '${canonicalType}' is missing required field '${reqField}'.`,
              targetId: node.nodeKey,
              category: 'configuration',
              severity: 'error',
              suggestedCorrection: `Open the node inspector and configure '${reqField}'.`,
            });
          }
        }
      }

      // Loop iteration bound validation
      if (canonicalType === WORKFLOW_NODE_TYPE.LOOP) {
        const loopCfg = (node.config as any) || {};
        if (typeof loopCfg.maxIterations !== 'number' || loopCfg.maxIterations < 1 || loopCfg.maxIterations > 1000) {
          errors.push({
            errorCode: 'INVALID_LOOP_BOUND',
            message: `Loop node '${node.nodeKey}' maxIterations must be an integer between 1 and 1000.`,
            targetId: node.nodeKey,
            category: 'configuration',
            severity: 'error',
            suggestedCorrection: 'Configure safe maxIterations <= 1000 to prevent infinite loops.',
          });
        }
      }
    }

    if (triggerCount === 0) {
      errors.push({
        errorCode: 'MISSING_TRIGGER_NODE',
        message: 'Workflow must have at least one Trigger node.',
        category: 'topology',
        severity: 'error',
        suggestedCorrection: 'Add a Trigger node to establish workflow entry point.',
      });
    }

    if (endCount === 0) {
      errors.push({
        errorCode: 'MISSING_END_NODE',
        message: 'Workflow must have at least one End terminal node.',
        category: 'topology',
        severity: 'error',
        suggestedCorrection: 'Connect terminal branches to an End node.',
      });
    }

    // 2. Edge validation
    const edgeKeySet = new Set<string>();
    const inDegrees = new Map<string, number>();
    const outDegrees = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    for (const key of nodeKeySet) {
      inDegrees.set(key, 0);
      outDegrees.set(key, 0);
      adjacency.set(key, []);
    }

    for (const edge of edges) {
      if (edgeKeySet.has(edge.edgeKey)) {
        errors.push({
          errorCode: 'DUPLICATE_EDGE_KEY',
          message: `Duplicate edgeKey detected: '${edge.edgeKey}'.`,
          targetId: edge.edgeKey,
          category: 'topology',
          severity: 'error',
        });
      }
      edgeKeySet.add(edge.edgeKey);

      if (!nodeKeySet.has(edge.sourceNodeKey)) {
        errors.push({
          errorCode: 'DANGLING_EDGE_SOURCE',
          message: `Edge '${edge.edgeKey}' references non-existent source node '${edge.sourceNodeKey}'.`,
          targetId: edge.edgeKey,
          category: 'connectivity',
          severity: 'error',
        });
      }

      if (!nodeKeySet.has(edge.targetNodeKey)) {
        errors.push({
          errorCode: 'DANGLING_EDGE_TARGET',
          message: `Edge '${edge.edgeKey}' references non-existent target node '${edge.targetNodeKey}'.`,
          targetId: edge.edgeKey,
          category: 'connectivity',
          severity: 'error',
        });
      }

      if (nodeKeySet.has(edge.sourceNodeKey) && nodeKeySet.has(edge.targetNodeKey)) {
        inDegrees.set(edge.targetNodeKey, (inDegrees.get(edge.targetNodeKey) || 0) + 1);
        outDegrees.set(edge.sourceNodeKey, (outDegrees.get(edge.sourceNodeKey) || 0) + 1);
        adjacency.get(edge.sourceNodeKey)!.push(edge.targetNodeKey);
      }
    }

    // 3. Orphan node check
    for (const node of nodes) {
      const inDeg = inDegrees.get(node.nodeKey) || 0;
      const outDeg = outDegrees.get(node.nodeKey) || 0;
      const canonicalType = this.nodeRegistry.resolveCanonicalType(node.nodeType);

      if (nodes.length > 1 && inDeg === 0 && outDeg === 0) {
        warnings.push({
          errorCode: 'ORPHAN_NODE',
          message: `Node '${node.nodeKey}' (${node.label}) is disconnected from graph.`,
          targetId: node.nodeKey,
          category: 'connectivity',
          severity: 'warning',
          suggestedCorrection: 'Connect this node with edges or remove it.',
        });
      }

      // Trigger cannot have incoming edges
      if (canonicalType === WORKFLOW_NODE_TYPE.TRIGGER && inDeg > 0) {
        errors.push({
          errorCode: 'TRIGGER_HAS_INCOMING_EDGES',
          message: `Trigger node '${node.nodeKey}' cannot have incoming edges.`,
          targetId: node.nodeKey,
          category: 'topology',
          severity: 'error',
          suggestedCorrection: 'Remove incoming edges to the Trigger node.',
        });
      }

      // End node cannot have outgoing edges
      if (canonicalType === WORKFLOW_NODE_TYPE.END && outDeg > 0) {
        errors.push({
          errorCode: 'END_HAS_OUTGOING_EDGES',
          message: `End node '${node.nodeKey}' cannot have outgoing edges.`,
          targetId: node.nodeKey,
          category: 'topology',
          severity: 'error',
          suggestedCorrection: 'Remove outgoing edges from the End terminal node.',
        });
      }

      // Non-end nodes should have at least one outgoing edge
      if (canonicalType !== WORKFLOW_NODE_TYPE.END && nodes.length > 1 && outDeg === 0 && inDeg > 0) {
        errors.push({
          errorCode: 'DEAD_END_NODE',
          message: `Node '${node.nodeKey}' (${node.label}) is a dead end without transition edges.`,
          targetId: node.nodeKey,
          category: 'connectivity',
          severity: 'error',
          suggestedCorrection: 'Connect this node to an End node or subsequent step.',
        });
      }
    }

    // 4. Unreachable nodes from triggers (Reachability BFS)
    const reachable = new Set<string>();
    const queue: string[] = [];
    for (const node of nodes) {
      if (this.nodeRegistry.resolveCanonicalType(node.nodeType) === WORKFLOW_NODE_TYPE.TRIGGER) {
        reachable.add(node.nodeKey);
        queue.push(node.nodeKey);
      }
    }

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const neighbors = adjacency.get(curr) || [];
      for (const neighbor of neighbors) {
        if (!reachable.has(neighbor)) {
          reachable.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    for (const node of nodes) {
      if (!reachable.has(node.nodeKey) && nodes.length > 1) {
        warnings.push({
          errorCode: 'UNREACHABLE_NODE',
          message: `Node '${node.nodeKey}' is unreachable from any trigger entry point.`,
          targetId: node.nodeKey,
          category: 'connectivity',
          severity: 'warning',
          suggestedCorrection: 'Connect an edge from a reachable node to this node.',
        });
      }
    }

    // 5. Directed Acyclic Graph (DAG) Cycle Detection via Kahn's Algorithm
    const inDegCopy = new Map<string, number>(inDegrees);
    const zeroQueue: string[] = [];

    for (const [key, deg] of inDegCopy.entries()) {
      if (deg === 0) {
        zeroQueue.push(key);
      }
    }

    let processedCount = 0;
    while (zeroQueue.length > 0) {
      const u = zeroQueue.shift()!;
      processedCount++;
      const neighbors = adjacency.get(u) || [];
      for (const v of neighbors) {
        const newDeg = (inDegCopy.get(v) || 0) - 1;
        inDegCopy.set(v, newDeg);
        if (newDeg === 0) {
          zeroQueue.push(v);
        }
      }
    }

    if (processedCount < nodeKeySet.size) {
      const cyclicNodes = Array.from(inDegCopy.entries())
        .filter(([_, deg]) => deg > 0)
        .map(([k, _]) => k);

      errors.push({
        errorCode: 'DAG_CYCLE_DETECTED',
        message: `Graph contains an invalid cyclic dependency involving nodes: [${cyclicNodes.join(', ')}].`,
        category: 'topology',
        severity: 'error',
        suggestedCorrection: 'Remove circular edges. Use bounded Loop nodes for iteration instead of graph cycles.',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
