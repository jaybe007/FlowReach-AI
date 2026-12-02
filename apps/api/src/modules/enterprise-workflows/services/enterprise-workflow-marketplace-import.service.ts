// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE IMPORT SERVICE
// Phase 21, Stage 13: Secure Isolated Instantiation, Credential Replacement & Updates
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ImportMarketplaceTemplateDto,
} from '../dto/enterprise-workflow-marketplace.dto';
import {
  MARKETPLACE_STATUS,
  MARKETPLACE_VISIBILITY,
  IMarketplaceImportResult,
} from '@flowreach/shared';
import { randomUUID } from 'crypto';

@Injectable()
export class EnterpriseWorkflowMarketplaceImportService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplaceImportService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Imports a marketplace template as a new, editable, isolated draft workflow
   * within the caller's organization. Guarantees zero mutation of source template.
   */
  async importTemplate(
    callerOrgId: string,
    callerUserId: string,
    templateIdOrSlug: string,
    dto: ImportMarketplaceTemplateDto,
  ): Promise<IMarketplaceImportResult> {
    // 1. Fetch template with version snapshots and share verification
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findFirst({
      where: {
        OR: [{ id: templateIdOrSlug }, { slug: templateIdOrSlug }],
      },
      include: {
        versions: true,
        shares: {
          where: { isRevoked: false },
        },
      },
    });

    if (!template) {
      throw new NotFoundException(`Marketplace template "${templateIdOrSlug}" not found.`);
    }

    // 2. Validate visibility and authorization
    const isPublic =
      template.visibility === MARKETPLACE_VISIBILITY.PUBLIC &&
      template.status === MARKETPLACE_STATUS.PUBLISHED;
    const isSameOrg = template.organisationId === callerOrgId;
    const isShared = template.shares.some(
      (s) =>
        (s.sharedWithOrgId === callerOrgId || s.sharedWithUserId === callerUserId) &&
        ['IMPORT', 'MANAGE'].includes(s.permissionLevel),
    );

    if (!isPublic && !isSameOrg && !isShared) {
      throw new ForbiddenException(
        'You do not have permission to import this restricted marketplace template.',
      );
    }

    // 3. Resolve target version snapshot
    const targetVersionStr = dto.version || template.activeVersion;
    const versionRecord = template.versions.find((v) => v.version === targetVersionStr);

    if (!versionRecord) {
      throw new BadRequestException(
        `Version "${targetVersionStr}" not found for template "${template.name}".`,
      );
    }

    const rawGraphSnapshot = versionRecord.workflowGraphSnapshot as any;
    const rawNodes: any[] = rawGraphSnapshot?.nodes || [];
    const rawEdges: any[] = rawGraphSnapshot?.edges || [];

    // 4. Detect placeholders that require configuration
    const placeholdersToConfigure: string[] = [];
    rawNodes.forEach((node) => {
      const cfg = node.config || {};
      for (const [k, v] of Object.entries(cfg)) {
        if (typeof v === 'string' && v.startsWith('{{') && v.endsWith('}}')) {
          placeholdersToConfigure.push(`${node.name || node.nodeKey}: ${k} -> ${v}`);
        }
      }
    });

    // 5. Transactionally instantiate new isolated draft workflow
    const importResult = await this.prisma.$transaction(async (tx) => {
      // Map old node keys to newly generated node keys to preserve edge relationships
      const nodeKeyMap = new Map<string, string>();
      const workflowName = dto.customName || `${template.name} (Draft)`;

      // Create local EnterpriseWorkflow header
      const newWorkflow = await tx.enterpriseWorkflow.create({
        data: {
          organisationId: callerOrgId,
          name: workflowName,
          description: `Imported from Marketplace: "${template.name}" v${versionRecord.version}. Original Author: ${template.authorName}. ${template.summary}`,
          department: template.department,
          category: template.category,
          status: 'draft', // MUST remain unpublished draft until local configuration is completed
          activeVersion: 1,
          isLocked: false,
          createdById: callerUserId,
          tags: [`marketplace`, `tpl-${template.category}`],
        },
      });

      // Create Version 1 for this new workflow
      const newVersion = await tx.enterpriseWorkflowVersion.create({
        data: {
          workflowId: newWorkflow.id,
          organisationId: callerOrgId,
          version: 1,
          definitionHash: `hash_imported_${Date.now()}`,
          changeSummary: `Initial import from Marketplace blueprint "${template.name}" (v${versionRecord.version}).`,
          isPublished: false,
        },
      });

      // Instantiate nodes with new unique IDs
      for (const node of rawNodes) {
        const oldKey = node.nodeKey;
        const newKey = `node_${randomUUID().substring(0, 8)}`;
        nodeKeyMap.set(oldKey, newKey);

        await tx.enterpriseWorkflowNode.create({
          data: {
            versionId: newVersion.id,
            nodeKey: newKey,
            nodeType: node.nodeType || node.type || 'action',
            label: node.label || node.name || 'Workflow Step',
            description: node.description || null,
            positionX: node.positionX ?? node.x ?? 0,
            positionY: node.positionY ?? node.y ?? 0,
            config: node.config || {},
            timeoutSeconds: node.timeoutSeconds || 300,
          },
        });
      }

      // Instantiate edges connecting the newly generated node keys
      for (const edge of rawEdges) {
        const mappedSource = nodeKeyMap.get(edge.sourceNodeKey) || edge.sourceNodeKey;
        const mappedTarget = nodeKeyMap.get(edge.targetNodeKey) || edge.targetNodeKey;

        await tx.enterpriseWorkflowEdge.create({
          data: {
            versionId: newVersion.id,
            edgeKey: `edge_${randomUUID().substring(0, 8)}`,
            sourceNodeKey: mappedSource,
            targetNodeKey: mappedTarget,
            label: edge.label || null,
            sourcePort: edge.sourcePort || 'default',
            targetPort: edge.targetPort || 'default',
          },
        });
      }

      // Check if this org has previously imported this template
      const previousImport = await tx.enterpriseWorkflowMarketplaceImport.findFirst({
        where: {
          templateId: template.id,
          importingOrgId: callerOrgId,
        },
      });

      // Record import transaction in Model 330
      const importRecord = await tx.enterpriseWorkflowMarketplaceImport.create({
        data: {
          templateId: template.id,
          versionId: versionRecord.id,
          importingOrgId: callerOrgId,
          importedByUserId: callerUserId,
          generatedWorkflowId: newWorkflow.id,
          appliedVersion: versionRecord.version,
          hasCustomizations: false,
          status: 'COMPLETED',
        },
      });

      // Increment template metrics
      await tx.enterpriseWorkflowMarketplaceTemplate.update({
        where: { id: template.id },
        data: {
          totalImports: { increment: 1 },
          uniqueOrgsImported: previousImport ? undefined : { increment: 1 },
        },
      });

      // Record audit ledger
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: callerOrgId,
          userId: callerUserId,
          templateId: template.id,
          event: 'TEMPLATE_IMPORTED',
          details: {
            version: versionRecord.version,
            generatedWorkflowId: newWorkflow.id,
          },
        },
      });

      return {
        importId: importRecord.id,
        templateId: template.id,
        templateName: template.name,
        generatedWorkflowId: newWorkflow.id,
        appliedVersion: versionRecord.version,
        requiredIntegrations: template.requiredIntegrations as string[],
        placeholdersToConfigure,
        createdAt: importRecord.createdAt.toISOString(),
      };
    });

    this.logger.log(
      `Imported template ${template.name} into org ${callerOrgId} as workflow ${importResult.generatedWorkflowId}`,
    );

    return importResult;
  }

  /**
   * Checks if an imported workflow has newer template versions available in the marketplace.
   */
  async checkUpdates(callerOrgId: string, workflowId: string) {
    const importRecord = await this.prisma.enterpriseWorkflowMarketplaceImport.findFirst({
      where: {
        generatedWorkflowId: workflowId,
        importingOrgId: callerOrgId,
      },
      include: {
        template: {
          include: {
            versions: {
              orderBy: { versionCode: 'desc' },
            },
          },
        },
      },
    });

    if (!importRecord) {
      return {
        isImported: false,
        hasUpdate: false,
      };
    }

    const currentVersion = importRecord.appliedVersion;
    const latestVersion = importRecord.template.activeVersion;
    const hasUpdate = currentVersion !== latestVersion;

    return {
      isImported: true,
      importId: importRecord.id,
      templateId: importRecord.templateId,
      templateName: importRecord.template.name,
      currentAppliedVersion: currentVersion,
      latestAvailableVersion: latestVersion,
      hasUpdate,
      latestReleaseNotes: importRecord.template.versions[0]?.releaseNotes,
    };
  }

  /**
   * Retrieves all workflow imports for the calling organization.
   */
  async listOrgImports(callerOrgId: string) {
    const imports = await this.prisma.enterpriseWorkflowMarketplaceImport.findMany({
      where: { importingOrgId: callerOrgId },
      orderBy: { createdAt: 'desc' },
      include: {
        template: {
          select: {
            name: true,
            slug: true,
            department: true,
            category: true,
            activeVersion: true,
          },
        },
      },
    });

    return imports.map((i) => ({
      id: i.id,
      templateId: i.templateId,
      templateName: i.template.name,
      templateSlug: i.template.slug,
      department: i.template.department,
      appliedVersion: i.appliedVersion,
      latestVersion: i.template.activeVersion,
      hasUpdate: i.appliedVersion !== i.template.activeVersion,
      generatedWorkflowId: i.generatedWorkflowId,
      importedAt: i.createdAt.toISOString(),
    }));
  }
}
