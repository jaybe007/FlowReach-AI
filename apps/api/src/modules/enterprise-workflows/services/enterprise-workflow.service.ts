// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW SERVICE
// Core definition management, tenant-scoped querying, lifecycle state transitions.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowVersionService } from './enterprise-workflow-version.service';
import {
  CreateEnterpriseWorkflowDto,
  UpdateEnterpriseWorkflowDto,
  QueryEnterpriseWorkflowDto,
} from '../dto/enterprise-workflow.dto';
import {
  ENTERPRISE_WORKFLOW_STATUS,
  WORKFLOW_NODE_TYPE,
  EnterpriseWorkflowStatus,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowService {
  private readonly logger = new Logger(EnterpriseWorkflowService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly versionService: EnterpriseWorkflowVersionService,
  ) {}

  /**
   * Creates a new enterprise workflow definition with an initial starter draft version.
   */
  async create(
    organisationId: string,
    userId: string,
    dto: CreateEnterpriseWorkflowDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Create root workflow entity
      const workflow = await tx.enterpriseWorkflow.create({
        data: {
          organisationId,
          name: dto.name,
          description: dto.description,
          department: dto.department,
          category: dto.category || 'general',
          tags: (dto.tags || []) as any,
          slaPolicyId: dto.slaPolicyId,
          legacyWorkflowId: dto.legacyWorkflowId,
          status: ENTERPRISE_WORKFLOW_STATUS.DRAFT,
          activeVersion: 1,
          createdById: userId,
          updatedById: userId,
        },
      });

      // 2. Starter nodes: Trigger and End node connected by edge
      const starterNodes = [
        {
          nodeKey: 'trigger_start',
          nodeType: WORKFLOW_NODE_TYPE.TRIGGER,
          label: 'Start Flow',
          description: 'Entry trigger for workflow execution',
          positionX: 100,
          positionY: 200,
          config: { triggerType: 'manual' },
          inputSchema: {},
          outputSchema: {},
          retryPolicy: { maxAttempts: 3, backoff: 'exponential' },
          timeoutSeconds: 300,
          isCompensation: false,
        },
        {
          nodeKey: 'end_terminal',
          nodeType: WORKFLOW_NODE_TYPE.END,
          label: 'End Flow',
          description: 'Terminal step of workflow',
          positionX: 500,
          positionY: 200,
          config: { executionStatus: 'completed' },
          inputSchema: {},
          outputSchema: {},
          retryPolicy: { maxAttempts: 3, backoff: 'exponential' },
          timeoutSeconds: 300,
          isCompensation: false,
        },
      ];

      const starterEdges = [
        {
          edgeKey: 'edge_start_to_end',
          sourceNodeKey: 'trigger_start',
          targetNodeKey: 'end_terminal',
          sourcePort: 'default',
          targetPort: 'default',
          conditionExpression: null,
          label: 'Default Path',
        },
      ];

      const definitionHash = this.versionService.calculateDefinitionHash(
        starterNodes,
        starterEdges,
      );

      // 3. Create initial draft version
      const draftVersion = await tx.enterpriseWorkflowVersion.create({
        data: {
          workflowId: workflow.id,
          organisationId,
          version: 1,
          definitionHash,
          changeSummary: 'Initial draft version generated at workflow creation.',
          canvasViewport: { x: 0, y: 0, zoom: 1 } as any,
          isPublished: false,
        },
      });

      // 4. Create initial nodes
      await tx.enterpriseWorkflowNode.createMany({
        data: starterNodes.map((n) => ({
          versionId: draftVersion.id,
          nodeKey: n.nodeKey,
          nodeType: n.nodeType,
          label: n.label,
          description: n.description,
          positionX: n.positionX,
          positionY: n.positionY,
          config: n.config as any,
          inputSchema: n.inputSchema as any,
          outputSchema: n.outputSchema as any,
          retryPolicy: n.retryPolicy as any,
          timeoutSeconds: n.timeoutSeconds,
          isCompensation: n.isCompensation,
        })),
      });

      // 5. Create initial edge
      await tx.enterpriseWorkflowEdge.createMany({
        data: starterEdges.map((e) => ({
          versionId: draftVersion.id,
          edgeKey: e.edgeKey,
          sourceNodeKey: e.sourceNodeKey,
          targetNodeKey: e.targetNodeKey,
          sourcePort: e.sourcePort,
          targetPort: e.targetPort,
          conditionExpression: e.conditionExpression,
          label: e.label,
        })),
      });

      // 6. Audit log
      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId: workflow.id,
          actorUserId: userId,
          actorType: 'user',
          action: 'workflow.created',
          details: {
            name: workflow.name,
            department: workflow.department,
            category: workflow.category,
            initialVersion: 1,
          },
        },
      });

      return {
        ...workflow,
        draftVersion: {
          id: draftVersion.id,
          version: draftVersion.version,
          definitionHash: draftVersion.definitionHash,
          isPublished: false,
        },
      };
    });
  }

  /**
   * Retrieves single workflow by ID with tenant security check.
   */
  async findById(organisationId: string, workflowId: string) {
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        versions: {
          orderBy: { version: 'desc' },
          select: {
            id: true,
            version: true,
            isPublished: true,
            publishedAt: true,
            publishedByUserId: true,
            changeSummary: true,
            definitionHash: true,
            createdAt: true,
            _count: {
              select: { nodes: true, edges: true },
            },
          },
        },
        slaPolicy: true,
        _count: {
          select: {
            executions: true,
            triggers: true,
            schedules: true,
            auditLogs: true,
          },
        },
      },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    const publishedVersion = workflow.versions.find((v) => v.isPublished && v.version === workflow.activeVersion)
      || workflow.versions.find((v) => v.isPublished) || null;
    const draftVersion = workflow.versions.find((v) => !v.isPublished) || null;

    return {
      ...workflow,
      publishedVersion,
      draftVersion,
    };
  }

  /**
   * Lists organisation workflows with search, filters, pagination, and sorting.
   */
  async findAll(organisationId: string, query: QueryEnterpriseWorkflowDto) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = { organisationId };

    if (query.department) where.department = query.department;
    if (query.category) where.category = query.category;
    if (query.status) where.status = query.status;
    if (query.createdById) where.createdById = query.createdById;

    if (query.search && query.search.trim().length > 0) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    const orderByField = query.sortBy || 'updatedAt';
    const sortDirection = query.sortOrder || 'desc';

    const [total, items] = await Promise.all([
      this.prisma.enterpriseWorkflow.count({ where }),
      this.prisma.enterpriseWorkflow.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderByField]: sortDirection },
        include: {
          creator: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          versions: {
            where: { isPublished: true },
            orderBy: { version: 'desc' },
            take: 1,
            select: { version: true, publishedAt: true },
          },
          _count: {
            select: { executions: true, triggers: true, schedules: true },
          },
        },
      }),
    ]);

    const decorated = items.map((wf) => {
      const latestPublished = wf.versions[0] || null;
      return {
        ...wf,
        latestPublishedVersion: latestPublished?.version || null,
        publishedAt: latestPublished?.publishedAt || null,
      };
    });

    return {
      items: decorated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Updates metadata of a workflow. Does not modify graph snapshots directly.
   */
  async update(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: UpdateEnterpriseWorkflowDto,
  ) {
    const existing = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!existing) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (existing.status === 'archived') {
      throw new BadRequestException('Cannot update an archived workflow. Restore it first.');
    }

    const data: any = { updatedById: userId };
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.department !== undefined) data.department = dto.department;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.tags !== undefined) data.tags = dto.tags as any;
    if (dto.slaPolicyId !== undefined) data.slaPolicyId = dto.slaPolicyId;
    if (dto.status !== undefined) data.status = dto.status;

    const updated = await this.prisma.enterpriseWorkflow.update({
      where: { id: workflowId },
      data,
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.metadata_updated',
        details: { updatedFields: Object.keys(data) },
      },
    });

    return updated;
  }

  /**
   * Archives a workflow, pausing future triggers while preserving historical runs.
   */
  async archive(organisationId: string, workflowId: string, userId: string) {
    const existing = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!existing) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (existing.status === 'archived') {
      throw new BadRequestException('Workflow is already archived.');
    }

    const archived = await this.prisma.enterpriseWorkflow.update({
      where: { id: workflowId },
      data: {
        status: ENTERPRISE_WORKFLOW_STATUS.ARCHIVED,
        updatedById: userId,
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.archived',
        details: { previousStatus: existing.status },
      },
    });

    return {
      message: `Workflow '${archived.name}' has been archived.`,
      workflow: archived,
    };
  }

  /**
   * Restores an archived workflow back to draft or active state.
   */
  async restore(organisationId: string, workflowId: string, userId: string) {
    const existing = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      include: {
        versions: { where: { isPublished: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (existing.status !== 'archived') {
      throw new BadRequestException('Workflow is not archived.');
    }

    // If workflow has published versions, restore to active; otherwise draft
    const targetStatus = existing.versions.length > 0
      ? ENTERPRISE_WORKFLOW_STATUS.ACTIVE
      : ENTERPRISE_WORKFLOW_STATUS.DRAFT;

    const restored = await this.prisma.enterpriseWorkflow.update({
      where: { id: workflowId },
      data: {
        status: targetStatus,
        updatedById: userId,
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.restored',
        details: { restoredToStatus: targetStatus },
      },
    });

    return {
      message: `Workflow '${restored.name}' has been restored to ${targetStatus}.`,
      workflow: restored,
    };
  }

  /**
   * Safely deletes an unpublished draft workflow. Rejects deletion if published or has executions.
   */
  async deleteDraft(organisationId: string, workflowId: string, userId: string) {
    const existing = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
      include: {
        versions: { where: { isPublished: true } },
        _count: { select: { executions: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (existing.versions.length > 0 || existing._count.executions > 0) {
      throw new ForbiddenException(
        'Cannot delete a workflow that has published versions or execution history. Archive it instead to preserve audit integrity.',
      );
    }

    await this.prisma.enterpriseWorkflow.delete({
      where: { id: workflowId },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.deleted',
        details: { workflowId, name: existing.name },
      },
    });

    return {
      message: `Draft workflow '${existing.name}' has been safely deleted.`,
    };
  }

  /**
   * Retrieves high-level workflow metrics and distribution for organisation.
   */
  async getStats(organisationId: string) {
    const [
      total,
      draftCount,
      activeCount,
      pausedCount,
      archivedCount,
      departmentGroups,
      categoryGroups,
      publishedVersionsCount,
    ] = await Promise.all([
      this.prisma.enterpriseWorkflow.count({ where: { organisationId } }),
      this.prisma.enterpriseWorkflow.count({ where: { organisationId, status: 'draft' } }),
      this.prisma.enterpriseWorkflow.count({ where: { organisationId, status: 'active' } }),
      this.prisma.enterpriseWorkflow.count({ where: { organisationId, status: 'paused' } }),
      this.prisma.enterpriseWorkflow.count({ where: { organisationId, status: 'archived' } }),
      this.prisma.enterpriseWorkflow.groupBy({
        by: ['department'],
        where: { organisationId },
        _count: { id: true },
      }),
      this.prisma.enterpriseWorkflow.groupBy({
        by: ['category'],
        where: { organisationId },
        _count: { id: true },
      }),
      this.prisma.enterpriseWorkflowVersion.count({
        where: { organisationId, isPublished: true },
      }),
    ]);

    const byDepartment: Record<string, number> = {};
    departmentGroups.forEach((g) => {
      byDepartment[g.department] = g._count.id;
    });

    const byCategory: Record<string, number> = {};
    categoryGroups.forEach((g) => {
      byCategory[g.category] = g._count.id;
    });

    return {
      total,
      draft: draftCount,
      active: activeCount,
      paused: pausedCount,
      archived: archivedCount,
      publishedVersions: publishedVersionsCount,
      byDepartment,
      byCategory,
    };
  }
}
