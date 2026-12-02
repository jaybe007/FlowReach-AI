// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW PUBLISHING SERVICE
// Atomic publication governance, graph validation gates, and immutable hashing.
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
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import { PublishVersionDto } from '../dto/enterprise-workflow-version.dto';
import { WORKFLOW_NODE_TYPE } from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowPublishingService {
  private readonly logger = new Logger(EnterpriseWorkflowPublishingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly versionService: EnterpriseWorkflowVersionService,
    private readonly graphService: EnterpriseWorkflowGraphService,
  ) {}

  /**
   * Publishes an immutable workflow version with comprehensive pre-flight validation gates.
   */
  async publishVersion(
    organisationId: string,
    workflowId: string,
    versionNumber: number,
    userId: string,
    dto?: PublishVersionDto,
  ) {
    // 1. Confirm workflow exists in tenant and is not archived
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (workflow.status === 'archived') {
      throw new BadRequestException('Cannot publish an archived workflow. Restore it first.');
    }

    // 2. Confirm version exists in tenant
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
        `Version ${versionNumber} of workflow '${workflowId}' not found in organisation.`,
      );
    }

    // 3. Confirm version is a draft (immutable once published)
    if (version.isPublished) {
      throw new BadRequestException(
        `Version ${versionNumber} is already published. Published versions are immutable. Create a new draft version to publish changes.`,
      );
    }

    // 4. Validate complete graph integrity
    const validation = await this.graphService.validateGraph(
      organisationId,
      workflowId,
      versionNumber,
    );

    if (!validation.isValid) {
      const errorSummaries = validation.errors.map((e) => `[${e.category}] ${e.message}`);
      throw new BadRequestException({
        message: `Workflow graph validation failed. Cannot publish invalid version.`,
        errors: validation.errors,
        warnings: validation.warnings,
        errorSummaries,
      });
    }

    // 5. Governance Check: High-Risk Action Guard
    // Identifies high-risk action invocations (e.g., account termination, bulk deletion, financial payout)
    // and verifies that an approval node precedes them.
    const highRiskKeywords = ['delete', 'terminate', 'payout', 'revoke', 'wipe', 'drop'];
    const hasApprovalNode = version.nodes.some(
      (n) => n.nodeType === WORKFLOW_NODE_TYPE.APPROVAL,
    );

    for (const node of version.nodes) {
      if (node.nodeType === WORKFLOW_NODE_TYPE.ACTION) {
        const action = (node.actionName || '').toLowerCase();
        const isHighRisk = highRiskKeywords.some((k) => action.includes(k));
        if (isHighRisk && !hasApprovalNode) {
          throw new BadRequestException({
            message: `Publishing rejected: High-risk action '${node.actionName}' in node '${node.nodeKey}' requires a human Approval node in the workflow.`,
            targetNode: node.nodeKey,
          });
        }
      }
    }

    // 6. Calculate deterministic SHA-256 definition hash
    const definitionHash = this.versionService.calculateDefinitionHash(
      version.nodes,
      version.edges,
    );

    const publishedAt = new Date();

    // 7. Atomic publication transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Mark version published
      const publishedVersion = await tx.enterpriseWorkflowVersion.update({
        where: { id: version.id },
        data: {
          isPublished: true,
          publishedAt,
          publishedByUserId: userId,
          definitionHash,
          changeSummary: dto?.changeSummary || version.changeSummary || `Published version ${versionNumber}`,
        },
      });

      // Update parent workflow to active status and activeVersion pointer
      const updatedWorkflow = await tx.enterpriseWorkflow.update({
        where: { id: workflowId },
        data: {
          activeVersion: versionNumber,
          status: 'active',
          updatedById: userId,
        },
      });

      // Create immutable audit log
      await tx.enterpriseWorkflowAuditLog.create({
        data: {
          organisationId,
          workflowId,
          actorUserId: userId,
          actorType: 'user',
          action: 'workflow.published',
          details: {
            version: versionNumber,
            definitionHash,
            nodeCount: version.nodes.length,
            edgeCount: version.edges.length,
            previousActiveVersion: workflow.activeVersion,
          },
        },
      });

      return {
        workflow: updatedWorkflow,
        version: publishedVersion,
      };
    });

    this.logger.log(
      `Published workflow '${workflowId}' v${versionNumber} by user '${userId}' in tenant '${organisationId}'.`,
    );

    return {
      message: `Workflow version ${versionNumber} published successfully.`,
      workflow: {
        id: result.workflow.id,
        name: result.workflow.name,
        status: result.workflow.status,
        activeVersion: result.workflow.activeVersion,
        department: result.workflow.department,
        category: result.workflow.category,
      },
      version: {
        id: result.version.id,
        version: result.version.version,
        isPublished: result.version.isPublished,
        publishedAt: result.version.publishedAt,
        publishedByUserId: result.version.publishedByUserId,
        definitionHash: result.version.definitionHash,
        changeSummary: result.version.changeSummary,
      },
    };
  }
}
