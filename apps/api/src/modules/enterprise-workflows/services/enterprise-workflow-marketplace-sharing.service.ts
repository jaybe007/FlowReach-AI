// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE SHARING SERVICE
// Phase 21, Stage 13: Granular Multi-Tenant Access Governance & Revocation
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ShareMarketplaceTemplateDto } from '../dto/enterprise-workflow-marketplace.dto';
import { MARKETPLACE_PERMISSION } from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowMarketplaceSharingService {
  private readonly logger = new Logger(EnterpriseWorkflowMarketplaceSharingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Shares a marketplace template with a target organization or specific user.
   */
  async shareTemplate(
    callerOrgId: string,
    callerUserId: string,
    templateId: string,
    dto: ShareMarketplaceTemplateDto,
  ) {
    // 1. Verify caller owns the template
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findFirst({
      where: {
        id: templateId,
        organisationId: callerOrgId,
      },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found in current organization.`);
    }

    if (!dto.targetOrgId && !dto.targetUserId) {
      throw new BadRequestException('Must specify either targetOrgId or targetUserId to share.');
    }

    // 2. Validate expiration date if provided
    let expiresAtDate: Date | null = null;
    if (dto.expiresAt) {
      expiresAtDate = new Date(dto.expiresAt);
      if (isNaN(expiresAtDate.getTime()) || expiresAtDate <= new Date()) {
        throw new BadRequestException('Expiration date must be a valid future ISO date.');
      }
    }

    const permissionLevel = dto.permissionLevel || MARKETPLACE_PERMISSION.IMPORT;

    // 3. Create or update share record
    const share = await this.prisma.$transaction(async (tx) => {
      const record = await tx.enterpriseWorkflowMarketplaceShare.create({
        data: {
          templateId,
          sharedByOrgId: callerOrgId,
          sharedWithOrgId: dto.targetOrgId || null,
          sharedWithUserId: dto.targetUserId || null,
          permissionLevel,
          expiresAt: expiresAtDate,
          isRevoked: false,
        },
      });

      // Audit log
      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: callerOrgId,
          userId: callerUserId,
          templateId,
          event: 'TEMPLATE_SHARED',
          details: {
            shareId: record.id,
            targetOrgId: dto.targetOrgId,
            targetUserId: dto.targetUserId,
            permissionLevel,
          },
        },
      });

      return record;
    });

    this.logger.log(`Template ${templateId} shared with target [Org: ${dto.targetOrgId}, User: ${dto.targetUserId}]`);
    return share;
  }

  /**
   * Lists all active and historical shares for a template.
   */
  async listTemplateShares(callerOrgId: string, templateId: string) {
    const template = await this.prisma.enterpriseWorkflowMarketplaceTemplate.findFirst({
      where: { id: templateId, organisationId: callerOrgId },
    });

    if (!template) {
      throw new NotFoundException(`Template ${templateId} not found.`);
    }

    return this.prisma.enterpriseWorkflowMarketplaceShare.findMany({
      where: { templateId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Revokes an existing share permission immediately.
   */
  async revokeShare(
    callerOrgId: string,
    callerUserId: string,
    templateId: string,
    shareId: string,
  ) {
    const share = await this.prisma.enterpriseWorkflowMarketplaceShare.findFirst({
      where: {
        id: shareId,
        templateId,
        sharedByOrgId: callerOrgId,
      },
    });

    if (!share) {
      throw new NotFoundException(`Share record ${shareId} not found or not owned by caller.`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.enterpriseWorkflowMarketplaceShare.update({
        where: { id: shareId },
        data: {
          isRevoked: true,
          revokedAt: new Date(),
          revokedById: callerUserId,
        },
      });

      await tx.enterpriseWorkflowMarketplaceAudit.create({
        data: {
          organisationId: callerOrgId,
          userId: callerUserId,
          templateId,
          event: 'TEMPLATE_SHARE_REVOKED',
          details: { shareId },
        },
      });
    });

    this.logger.log(`Revoked share ${shareId} on template ${templateId}`);
    return { success: true, shareId };
  }
}
