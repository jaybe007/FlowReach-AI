// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE PUBLISHING SERVICE
// Phase 21, Stage 13: Template Sanitization, DAG Validation, Versioning & Submission
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowGraphService } from './enterprise-workflow-graph.service';
import {
  PublishMarketplaceTemplateDto,
  PublishNewVersionDto,
} from '../dto/enterprise-workflow-marketplace.dto';
import {
  MARKETPLACE_STATUS,
  MARKETPLACE_VISIBILITY,
  IMarketplaceSanitizationResult,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowMarketplacePublishingService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplacePublishingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly graphService: EnterpriseWorkflowGraphService,
  ) {}

  /**
   * Sanitizes a workflow graph for public/shared marketplace distribution.
   * Replaces credentials, tokens, webhook secrets, and tenant identifiers with safe placeholders.
   */
  sanitizeWorkflowGraph(nodes: any[], edges: any[]): IMarketplaceSanitizationResult {
    let scrubbedSecretsCount = 0;
    const detectedIntegrations = new Set<string>();
    const placeholdersInserted: string[] = [];
    const validationWarnings: string[] = [];
    const validationErrors: string[] = [];

    // Clone nodes deeply to avoid mutating originals
    const sanitizedNodes = nodes.map((node) => {
      const cloned = JSON.parse(JSON.stringify(node));
      const config = cloned.config || {};

      // Detect integrations
      if (cloned.type === 'action' && config.domainAdapter) {
        detectedIntegrations.add(config.domainAdapter.toLowerCase());
      }
      if (config.adapter) {
        detectedIntegrations.add(String(config.adapter).toLowerCase());
      }
      if (config.service) {
        detectedIntegrations.add(String(config.service).toLowerCase());
      }

      // Sanitize node config
      for (const [key, val] of Object.entries(config)) {
        if (typeof val === 'string') {
          // Detect integrations mentioned in URLs, hostnames, or services
          const integrationMatch = val.match(/(slack|stripe|salesforce|sendgrid|zendesk|netsuite|hubspot|pagerduty|twilio)/i);
          if (integrationMatch) {
            detectedIntegrations.add(integrationMatch[1].toLowerCase());
          }

          // Detect organizationId in config
          if (/organisation[_-]?id|organization[_-]?id/i.test(key)) {
            config[key] = '{{ORGANISATION_ID}}';
            if (!placeholdersInserted.includes('{{ORGANISATION_ID}}')) {
              placeholdersInserted.push('{{ORGANISATION_ID}}');
            }
            scrubbedSecretsCount++;
          }
          // Detect API Keys / Secrets / Tokens / Passwords / Authorization
          else if (
            /api[_-]?key|secret|token|password|bearer|private[_-]?key/i.test(key) ||
            /sk_live_|eyJhbGciOi/i.test(val)
          ) {
            config[key] = '{{CONFIGURE_API_KEY}}';
            if (!placeholdersInserted.includes('{{CONFIGURE_API_KEY}}')) {
              placeholdersInserted.push('{{CONFIGURE_API_KEY}}');
            }
            scrubbedSecretsCount++;
          }
          // Replace hardcoded webhook URLs
          else if (/https?:\/\/[^\s]+/i.test(val) && !val.includes('flowreach.ai')) {
            if (/webhook|callback|endpoint/i.test(key)) {
              config[key] = '{{CONFIGURE_ENDPOINT_URL}}';
              if (!placeholdersInserted.includes('{{CONFIGURE_ENDPOINT_URL}}')) {
                placeholdersInserted.push('{{CONFIGURE_ENDPOINT_URL}}');
              }
              scrubbedSecretsCount++;
            }
          }
        } else if (typeof val === 'object' && val !== null) {
          // Sub-object sanitization (e.g. headers: { Authorization: "Bearer ..." })
          for (const [subKey, subVal] of Object.entries(val)) {
            if (typeof subVal === 'string') {
              if (/authorization/i.test(subKey) && subVal.startsWith('Bearer ')) {
                (val as any)[subKey] = 'Bearer {{CONFIGURE_API_KEY}}';
                if (!placeholdersInserted.includes('{{CONFIGURE_API_KEY}}')) {
                  placeholdersInserted.push('{{CONFIGURE_API_KEY}}');
                }
                scrubbedSecretsCount++;
              } else if (
                /api[_-]?key|secret|token|password|auth/i.test(subKey) ||
                /sk_live_|eyJhbGciOi/i.test(subVal)
              ) {
                (val as any)[subKey] = '{{CONFIGURE_API_KEY}}';
                if (!placeholdersInserted.includes('{{CONFIGURE_API_KEY}}')) {
                  placeholdersInserted.push('{{CONFIGURE_API_KEY}}');
                }
                scrubbedSecretsCount++;
              }
            }
          }
        }
      }

      // Scrub tenant-specific identifiers
      delete cloned.organisationId;
      delete cloned.workflowId;

      return {
        ...cloned,
        config,
      };
    });

    // Validate sanitized graph has at least 1 trigger and 1 end node
    const hasTrigger = sanitizedNodes.some((n) => n.type === 'trigger');
    const hasEnd = sanitizedNodes.some((n) => n.type === 'end');

    if (!hasTrigger) {
      validationWarnings.push('Workflow graph has no designated Trigger node.');
    }
    if (!hasEnd) {
      validationWarnings.push('Workflow graph has no explicit End node.');
    }

    return {
      isValid: validationErrors.length === 0,
      sanitizedGraph: {
        nodes: sanitizedNodes,
        edges,
      },
      scrubbedSecretsCount,
      detectedIntegrations: Array.from(detectedIntegrations),
      placeholdersInserted,
      validationWarnings,
      validationErrors,
    };
  }

  /**
   * Publishes or drafts a workflow as a reusable marketplace template.
   */
  async publishTemplate(
    orgId: string,
    userId: string,
    userName: string,
    userEmail: string,
    dto: PublishMarketplaceTemplateDto,
  ) {
    // 1. Verify source workflow ownership and tenant isolation
    const sourceWorkflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: {
        id: dto.sourceWorkflowId,
        organisationId: orgId,
      },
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

    if (!sourceWorkflow) {
      throw new NotFoundException(
        `Source workflow ${dto.sourceWorkflowId} not found in current organization.`,
      );
    }

    const latestVersion = sourceWorkflow.versions[0];
    if (!latestVersion) {
      throw new BadRequestException('Source workflow has no published versions to template.');
    }

    // 2. Perform automated sanitization on latest version graph
    const sanitization = this.sanitizeWorkflowGraph(
      latestVersion.nodes || [],
      latestVersion.edges || [],
    );

    if (!sanitization.isValid) {
      throw new BadRequestException(
        `Template graph validation failed: ${sanitization.validationErrors.join(', ')}`,
      );
    }

    // 3. Generate unique slug and template key
    const baseSlug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const uniqueSuffix = Date.now().toString(36);
    const slug = `${baseSlug}-${uniqueSuffix}`;
    const templateKey = `mkt_${baseSlug.replace(/-/g, '_')}_${uniqueSuffix}`;

    const visibility = dto.visibility || MARKETPLACE_VISIBILITY.PUBLIC;
    // Internal organization templates are auto-approved; public templates require moderation
    const status =
      visibility === MARKETPLACE_VISIBILITY.PUBLIC
        ? MARKETPLACE_STATUS.SUBMITTED
        : MARKETPLACE_STATUS.PUBLISHED;

    // 4. Create marketplace template in Prisma transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const template = await tx.enterpriseWorkflowMarketplaceTemplate.create({
        data: {
          organisationId: orgId,
          sourceWorkflowId: dto.sourceWorkflowId,
          templateKey,
          name: dto.name,
          slug,
          summary: dto.summary,
          description: dto.description,
          department: dto.department,
          category: dto.category,
          industry: dto.industry || 'general',
          visibility,
          status,
          licenseType: dto.licenseType || 'MIT_REUSABLE',
          authorName: userName || 'FlowReach Enterprise Architect',
          authorEmail: userEmail,
          activeVersion: '1.0.0',
          requiredIntegrations: sanitization.detectedIntegrations,
          requiredPermissions: [],
          estimatedComplexity: dto.estimatedComplexity || 'MEDIUM',
          iconUrl: dto.iconUrl,
          bannerUrl: dto.bannerUrl,
          createdById: userId,
          publishedAt: status === MARKETPLACE_STATUS.PUBLISHED ? new Date() : null,
        },
      });

      // Create initial version record (v1.0.0)
      const version = await tx.enterpriseWorkflowMarketplaceVersion.create({
        data: {
          templateId: template.id,
          version: '1.0.0',
          versionCode: 1,
          releaseNotes: 'Initial marketplace release.',
          changelog: 'First public version snapshot.',
          workflowGraphSnapshot: sanitization.sanitizedGraph as any,
          nodeCount: sanitization.sanitizedGraph.nodes.length,
          triggerType: (latestVersion.nodes[0] as any)?.nodeType || 'webhook',
          publishedById: userId,
        },
      });

      // Handle tags
      if (dto.tags && dto.tags.length > 0) {
        for (const tagName of dto.tags) {
          const cleanTagName = tagName.trim().toLowerCase();
          if (!cleanTagName) continue;
          const tagSlug = cleanTagName.replace(/[^a-z0-9]+/g, '-');

          // Upsert tag
          const tag = await tx.enterpriseWorkflowMarketplaceTag.upsert({
            where: { slug: tagSlug },
            create: { name: cleanTagName, slug: tagSlug, usageCount: 1 },
            update: { usageCount: { increment: 1 } },
          });

          // Link template to tag
          await tx.enterpriseWorkflowMarketplaceTemplateTag.create({
            data: {
              templateId: template.id,
              tagId: tag.id,
            },
          });
        }
      }

      // Record audit ledger
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: orgId,
          userId,
          templateId: template.id,
          event: 'TEMPLATE_PUBLISHED',
          details: {
            templateKey,
            version: '1.0.0',
            visibility,
            status,
            scrubbedSecretsCount: sanitization.scrubbedSecretsCount,
          },
        },
      });

      return { template, version, sanitization };
    });

    this.logger.log(
      `Marketplace template "${dto.name}" created [ID: ${result.template.id}, Status: ${status}] by user ${userId}`,
    );

    return result;
  }

  /**
   * Publishes an immutable update version for an existing marketplace template.
   */
  async publishNewVersion(
    orgId: string,
    userId: string,
    templateId: string,
    dto: PublishNewVersionDto,
  ) {
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findFirst({
      where: {
        id: templateId,
        organisationId: orgId,
      },
      include: {
        versions: {
          orderBy: { versionCode: 'desc' },
          take: 1,
        },
      },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found in current organization.`);
    }

    const latestVersion = template.versions[0];
    const newVersionCode = (latestVersion?.versionCode || 1) + 1;

    // Check version uniqueness
    const existingVer = await this.prisma.enterpriseWorkflowMarketplaceVersion.findUnique({
      where: {
        templateId_version: {
          templateId,
          version: dto.version,
        },
      },
    });

    if (existingVer) {
      throw new BadRequestException(`Version ${dto.version} already exists for this template.`);
    }

    // Resolve source workflow graph
    const sourceWorkflowId = dto.sourceWorkflowId || template.sourceWorkflowId;
    if (!sourceWorkflowId) {
      throw new BadRequestException('No source workflow specified for version snapshot.');
    }

    const sourceWorkflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: sourceWorkflowId, organisationId: orgId },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
          include: { nodes: true, edges: true },
        },
      },
    });

    if (!sourceWorkflow || !sourceWorkflow.versions[0]) {
      throw new BadRequestException('Source workflow or its active version could not be found.');
    }

    const sanitization = this.sanitizeWorkflowGraph(
      sourceWorkflow.versions[0].nodes || [],
      sourceWorkflow.versions[0].edges || [],
    );

    const version = await this.prisma.$transaction(async (tx) => {
      const ver = await tx.enterpriseWorkflowMarketplaceVersion.create({
        data: {
          templateId,
          version: dto.version,
          versionCode: newVersionCode,
          changelog: dto.changelog || 'Incremental version update.',
          releaseNotes: dto.releaseNotes,
          workflowGraphSnapshot: sanitization.sanitizedGraph as any,
          nodeCount: sanitization.sanitizedGraph.nodes.length,
          triggerType: (sourceWorkflow.versions[0].nodes[0] as any)?.nodeType || 'webhook',
          publishedById: userId,
        },
      });

      // Update template active version
      await tx.enterpriseWorkflowMarketplaceTemplate.update({
        where: { id: templateId },
        data: {
          activeVersion: dto.version,
          requiredIntegrations: sanitization.detectedIntegrations,
          updatedAt: new Date(),
        },
      });

      // Audit log
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: orgId,
          userId,
          templateId,
          event: 'TEMPLATE_VERSION_PUBLISHED',
          details: {
            newVersion: dto.version,
            versionCode: newVersionCode,
          },
        },
      });

      return ver;
    });

    this.logger.log(`Published new version ${dto.version} for template ${templateId}`);
    return version;
  }
}
