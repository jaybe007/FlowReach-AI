// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW VERSION SERVICE
// Immutable semantic versioning, SHA-256 graph hashing, and structured diffing.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  EnterpriseWorkflowVersion,
  EnterpriseWorkflowNode,
  EnterpriseWorkflowEdge,
} from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

export interface IVersionComparisonResult {
  workflowId: string;
  version1: number;
  version2: number;
  nodesAdded: string[];
  nodesRemoved: string[];
  nodesModified: Array<{
    nodeKey: string;
    changedFields: string[];
    configDiff?: Record<string, { before: any; after: any }>;
  }>;
  edgesAdded: string[];
  edgesRemoved: string[];
  edgesModified: Array<{
    edgeKey: string;
    changedFields: string[];
  }>;
  summary: {
    totalNodesV1: number;
    totalNodesV2: number;
    totalEdgesV1: number;
    totalEdgesV2: number;
  };
}

@Injectable()
export class EnterpriseWorkflowVersionService {
  private readonly logger = new Logger(EnterpriseWorkflowVersionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a deterministic SHA-256 hash from a workflow's nodes and edges.
   */
  calculateDefinitionHash(nodes: any[], edges: any[]): string {
    const canonicalNodes = (nodes || [])
      .map((n) => ({
        nodeKey: n.nodeKey,
        nodeType: n.nodeType,
        domainAdapter: n.domainAdapter || null,
        actionName: n.actionName || null,
        config: n.config || {},
        inputSchema: n.inputSchema || {},
        outputSchema: n.outputSchema || {},
        retryPolicy: n.retryPolicy || {},
        timeoutSeconds: n.timeoutSeconds || 300,
        isCompensation: Boolean(n.isCompensation),
      }))
      .sort((a, b) => a.nodeKey.localeCompare(b.nodeKey));

    const canonicalEdges = (edges || [])
      .map((e) => ({
        edgeKey: e.edgeKey,
        sourceNodeKey: e.sourceNodeKey,
        targetNodeKey: e.targetNodeKey,
        sourcePort: e.sourcePort || 'default',
        targetPort: e.targetPort || 'default',
        conditionExpression: e.conditionExpression || null,
      }))
      .sort((a, b) => a.edgeKey.localeCompare(b.edgeKey));

    const canonicalJson = JSON.stringify({ nodes: canonicalNodes, edges: canonicalEdges });
    return crypto.createHash('sha256').update(canonicalJson).digest('hex');
  }

  /**
   * Masks sensitive credentials in configuration objects before diffing or exposing.
   */
  private maskSensitiveConfig(config: Record<string, any>): Record<string, any> {
    if (!config || typeof config !== 'object') return {};
    const masked: Record<string, any> = {};
    const sensitiveKeys = ['secret', 'token', 'password', 'apikey', 'auth', 'privatekey'];

    for (const [key, value] of Object.entries(config)) {
      const lower = key.toLowerCase();
      if (sensitiveKeys.some((s) => lower.includes(s))) {
        masked[key] = '***REDACTED***';
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        masked[key] = this.maskSensitiveConfig(value);
      } else {
        masked[key] = value;
      }
    }
    return masked;
  }

  /**
   * Retrieves a specific version by version number with tenant validation.
   */
  async getVersion(organisationId: string, workflowId: string, versionNumber: number) {
    const version = await this.prisma.enterpriseWorkflowVersion.findFirst({
      where: {
        workflowId,
        organisationId,
        version: versionNumber,
      },
      include: {
        nodes: true,
        edges: true,
      },
    });

    if (!version) {
      throw new NotFoundException(
        `Version ${versionNumber} for workflow '${workflowId}' not found in organisation.`,
      );
    }

    return version;
  }

  /**
   * Lists all versions of a workflow in descending order.
   */
  async listVersions(organisationId: string, workflowId: string) {
    // Assert workflow exists in organisation
    const wf = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      select: { id: true, activeVersion: true, status: true },
    });
    if (!wf) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    return this.prisma.enterpriseWorkflowVersion.findMany({
      where: { workflowId, organisationId },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        workflowId: true,
        version: true,
        definitionHash: true,
        changeSummary: true,
        isPublished: true,
        publishedAt: true,
        publishedByUserId: true,
        createdAt: true,
        canvasViewport: true,
        _count: {
          select: {
            nodes: true,
            edges: true,
          },
        },
      },
    });
  }

  /**
   * Retrieves the current editable draft version or returns null if none exists.
   */
  async getDraftVersion(organisationId: string, workflowId: string) {
    return this.prisma.enterpriseWorkflowVersion.findFirst({
      where: {
        workflowId,
        organisationId,
        isPublished: false,
      },
      include: {
        nodes: true,
        edges: true,
      },
      orderBy: { version: 'desc' },
    });
  }

  /**
   * Creates or returns an editable draft version for a workflow.
   * If a draft already exists, it is reused.
   * If all versions are published, creates a new draft version incremented from highest version.
   */
  async createOrGetDraftVersion(
    organisationId: string,
    workflowId: string,
    userId: string,
    changeSummary?: string,
  ): Promise<
    EnterpriseWorkflowVersion & {
      nodes: EnterpriseWorkflowNode[];
      edges: EnterpriseWorkflowEdge[];
    }
  > {
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
          include: {
            nodes: true,
            edges: true,
          },
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (workflow.status === 'archived') {
      throw new BadRequestException('Cannot create draft version for an archived workflow.');
    }

    // Check if an unpublished draft version already exists
    const existingDraft = await this.getDraftVersion(organisationId, workflowId);
    if (existingDraft) {
      if (changeSummary && changeSummary !== existingDraft.changeSummary) {
        return this.prisma.enterpriseWorkflowVersion.update({
          where: { id: existingDraft.id },
          data: { changeSummary },
          include: { nodes: true, edges: true },
        });
      }
      return existingDraft;
    }

    // Latest version to clone from
    const latestVersion = workflow.versions[0];
    const newVersionNumber = latestVersion ? latestVersion.version + 1 : 1;

    const sourceNodes = latestVersion?.nodes || [];
    const sourceEdges = latestVersion?.edges || [];
    const definitionHash = this.calculateDefinitionHash(sourceNodes, sourceEdges);

    // Create new draft version
    const newDraft = await this.prisma.enterpriseWorkflowVersion.create({
      data: {
        workflowId,
        organisationId,
        version: newVersionNumber,
        definitionHash,
        changeSummary: changeSummary || `Draft version ${newVersionNumber}`,
        canvasViewport: latestVersion?.canvasViewport || { x: 0, y: 0, zoom: 1 },
        isPublished: false,
      },
    });

    // Copy nodes and edges into new draft
    if (sourceNodes.length > 0) {
      await this.prisma.enterpriseWorkflowNode.createMany({
        data: sourceNodes.map((n) => ({
          versionId: newDraft.id,
          nodeKey: n.nodeKey,
          nodeType: n.nodeType,
          label: n.label,
          description: n.description,
          positionX: n.positionX,
          positionY: n.positionY,
          domainAdapter: n.domainAdapter,
          actionName: n.actionName,
          config: n.config as any,
          inputSchema: n.inputSchema as any,
          outputSchema: n.outputSchema as any,
          retryPolicy: n.retryPolicy as any,
          timeoutSeconds: n.timeoutSeconds,
          isCompensation: n.isCompensation,
        })),
      });
    }

    if (sourceEdges.length > 0) {
      await this.prisma.enterpriseWorkflowEdge.createMany({
        data: sourceEdges.map((e) => ({
          versionId: newDraft.id,
          edgeKey: e.edgeKey,
          sourceNodeKey: e.sourceNodeKey,
          targetNodeKey: e.targetNodeKey,
          sourcePort: e.sourcePort,
          targetPort: e.targetPort,
          conditionExpression: e.conditionExpression,
          label: e.label,
        })),
      });
    }

    // Audit log
    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.draft_created',
        details: {
          version: newVersionNumber,
          sourceVersion: latestVersion?.version || null,
        },
      },
    });

    const created = await this.prisma.enterpriseWorkflowVersion.findUnique({
      where: { id: newDraft.id },
      include: { nodes: true, edges: true },
    });

    if (!created) {
      throw new NotFoundException(`Failed to retrieve newly created draft version ${newDraft.id}`);
    }

    return created;
  }

  /**
   * Compares two workflow versions and returns structured diff.
   */
  async compareVersions(
    organisationId: string,
    workflowId: string,
    v1Num: number,
    v2Num: number,
  ): Promise<IVersionComparisonResult> {
    const [v1, v2] = await Promise.all([
      this.getVersion(organisationId, workflowId, v1Num),
      this.getVersion(organisationId, workflowId, v2Num),
    ]);

    const v1Nodes = new Map(v1.nodes.map((n) => [n.nodeKey, n]));
    const v2Nodes = new Map(v2.nodes.map((n) => [n.nodeKey, n]));

    const nodesAdded: string[] = [];
    const nodesRemoved: string[] = [];
    const nodesModified: Array<{
      nodeKey: string;
      changedFields: string[];
      configDiff?: Record<string, { before: any; after: any }>;
    }> = [];

    // Check v2 against v1
    for (const [key, n2] of v2Nodes.entries()) {
      const n1 = v1Nodes.get(key);
      if (!n1) {
        nodesAdded.push(key);
      } else {
        const changedFields: string[] = [];
        if (n1.label !== n2.label) changedFields.push('label');
        if (n1.nodeType !== n2.nodeType) changedFields.push('nodeType');
        if (n1.domainAdapter !== n2.domainAdapter) changedFields.push('domainAdapter');
        if (n1.actionName !== n2.actionName) changedFields.push('actionName');
        if (n1.positionX !== n2.positionX || n1.positionY !== n2.positionY) changedFields.push('position');
        if (n1.timeoutSeconds !== n2.timeoutSeconds) changedFields.push('timeoutSeconds');
        if (n1.isCompensation !== n2.isCompensation) changedFields.push('isCompensation');

        const c1 = this.maskSensitiveConfig(n1.config as any);
        const c2 = this.maskSensitiveConfig(n2.config as any);
        const configDiff: Record<string, { before: any; after: any }> = {};

        const allKeys = new Set([...Object.keys(c1), ...Object.keys(c2)]);
        let configChanged = false;
        for (const ck of allKeys) {
          if (JSON.stringify(c1[ck]) !== JSON.stringify(c2[ck])) {
            configDiff[ck] = { before: c1[ck], after: c2[ck] };
            configChanged = true;
          }
        }
        if (configChanged) {
          changedFields.push('config');
        }

        if (changedFields.length > 0) {
          nodesModified.push({ nodeKey: key, changedFields, configDiff });
        }
      }
    }

    for (const key of v1Nodes.keys()) {
      if (!v2Nodes.has(key)) {
        nodesRemoved.push(key);
      }
    }

    // Diff edges
    const v1Edges = new Map(v1.edges.map((e) => [e.edgeKey, e]));
    const v2Edges = new Map(v2.edges.map((e) => [e.edgeKey, e]));

    const edgesAdded: string[] = [];
    const edgesRemoved: string[] = [];
    const edgesModified: Array<{ edgeKey: string; changedFields: string[] }> = [];

    for (const [key, e2] of v2Edges.entries()) {
      const e1 = v1Edges.get(key);
      if (!e1) {
        edgesAdded.push(key);
      } else {
        const changedFields: string[] = [];
        if (e1.sourceNodeKey !== e2.sourceNodeKey) changedFields.push('sourceNodeKey');
        if (e1.targetNodeKey !== e2.targetNodeKey) changedFields.push('targetNodeKey');
        if (e1.sourcePort !== e2.sourcePort) changedFields.push('sourcePort');
        if (e1.targetPort !== e2.targetPort) changedFields.push('targetPort');
        if (e1.conditionExpression !== e2.conditionExpression) changedFields.push('conditionExpression');
        if (e1.label !== e2.label) changedFields.push('label');

        if (changedFields.length > 0) {
          edgesModified.push({ edgeKey: key, changedFields });
        }
      }
    }

    for (const key of v1Edges.keys()) {
      if (!v2Edges.has(key)) {
        edgesRemoved.push(key);
      }
    }

    return {
      workflowId,
      version1: v1Num,
      version2: v2Num,
      nodesAdded,
      nodesRemoved,
      nodesModified,
      edgesAdded,
      edgesRemoved,
      edgesModified,
      summary: {
        totalNodesV1: v1.nodes.length,
        totalNodesV2: v2.nodes.length,
        totalEdgesV1: v1.edges.length,
        totalEdgesV2: v2.edges.length,
      },
    };
  }
}
