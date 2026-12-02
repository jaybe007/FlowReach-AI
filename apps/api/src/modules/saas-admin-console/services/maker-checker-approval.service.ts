// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: MAKER-CHECKER DUAL-AUTHORIZATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { MAKER_CHECKER_DEFAULTS, SAAS_ADMIN_AUDIT_ACTIONS } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  RequestMakerCheckerApprovalDto,
  ReviewMakerCheckerApprovalDto,
} from '../dto/saas-admin-console.dto';
import { SaasAdminAuditService } from './saas-admin-audit.service';

@Injectable()
export class MakerCheckerApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: SaasAdminAuditService,
  ) {}

  async requestApproval(
    dto: RequestMakerCheckerApprovalDto,
    requesterUserId: string,
    ipAddress?: string,
  ) {
    const now = new Date();
    const expiryHours = dto.expiryHours ?? MAKER_CHECKER_DEFAULTS.EXPIRY_HOURS;
    const expiresAt = new Date(now.getTime() + expiryHours * 60 * 60 * 1000);
    const referenceCode = `MC-${now.getUTCFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const created = await this.prisma.makerCheckerApproval.create({
      data: {
        referenceCode,
        organisationId: dto.organisationId ?? null,
        actionType: dto.actionType,
        targetEntityType: dto.targetEntityType,
        targetEntityId: dto.targetEntityId,
        amountMinorUnits:
          dto.amountMinorUnits !== undefined ? BigInt(dto.amountMinorUnits) : null,
        currency: dto.currency ? dto.currency.toUpperCase() : null,
        payloadJson: (dto.payloadJson || {}) as any,
        justification: dto.justification.trim(),
        requestedByUserId: requesterUserId,
        status: 'PENDING',
        expiresAt,
      },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditService?.record({
      organisationId: created.organisationId,
      actorUserId: requesterUserId,
      category: 'APPROVAL',
      action: SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_REQUESTED,
      targetEntityType: 'MakerCheckerApproval',
      targetEntityId: created.id,
      ipAddress,
      details: {
        referenceCode: created.referenceCode,
        actionType: created.actionType,
        targetEntityType: created.targetEntityType,
        targetEntityId: created.targetEntityId,
      },
    });

    return this.serializeApproval(created);
  }

  /**
   * Enforces strict four-eyes separation:
   * A maker (requester) can NEVER approve or reject their own approval request.
   */
  async reviewApproval(
    id: string,
    dto: ReviewMakerCheckerApprovalDto,
    reviewerUserId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.makerCheckerApproval.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Maker-checker approval '${id}' not found.`);
    }

    if (existing.requestedByUserId === reviewerUserId) {
      throw new ForbiddenException(
        'Four-eyes maker-checker policy violation: the requester cannot review their own approval request.',
      );
    }

    if (existing.status !== 'PENDING') {
      throw new BadRequestException(
        `Approval request '${existing.referenceCode}' cannot be reviewed because its status is ${existing.status}.`,
      );
    }

    const now = new Date();
    if (existing.expiresAt && existing.expiresAt < now) {
      await this.prisma.makerCheckerApproval.update({
        where: { id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException(
        `Approval request '${existing.referenceCode}' has expired and must be re-requested.`,
      );
    }

    const updated = await this.prisma.makerCheckerApproval.update({
      where: { id },
      data: {
        status: dto.decision,
        reviewedByUserId: reviewerUserId,
        reviewNotes: dto.reviewNotes?.trim() || null,
        reviewedAt: now,
      },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditService?.record({
      organisationId: updated.organisationId,
      actorUserId: reviewerUserId,
      category: 'APPROVAL',
      action:
        dto.decision === 'APPROVED'
          ? SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_APPROVED
          : SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_REJECTED,
      targetEntityType: 'MakerCheckerApproval',
      targetEntityId: updated.id,
      ipAddress,
      details: {
        referenceCode: updated.referenceCode,
        actionType: updated.actionType,
        decision: dto.decision,
      },
    });

    return this.serializeApproval(updated);
  }

  async markExecuted(id: string, actorUserId: string, ipAddress?: string) {
    const existing = await this.prisma.makerCheckerApproval.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Maker-checker approval '${id}' not found.`);
    }
    if (existing.status !== 'APPROVED') {
      throw new BadRequestException(
        `Only APPROVED requests can be marked EXECUTED (current status: ${existing.status}).`,
      );
    }

    const updated = await this.prisma.makerCheckerApproval.update({
      where: { id },
      data: {
        status: 'EXECUTED',
        executedAt: new Date(),
      },
    });

    await this.auditService?.record({
      organisationId: updated.organisationId,
      actorUserId,
      category: 'APPROVAL',
      action: SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_EXECUTED,
      targetEntityType: 'MakerCheckerApproval',
      targetEntityId: updated.id,
      ipAddress,
      details: { referenceCode: updated.referenceCode, actionType: updated.actionType },
    });

    return this.serializeApproval(updated);
  }

  async cancelApproval(id: string, requesterUserId: string, ipAddress?: string) {
    const existing = await this.prisma.makerCheckerApproval.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Maker-checker approval '${id}' not found.`);
    }
    if (existing.requestedByUserId !== requesterUserId) {
      throw new ForbiddenException('Only the original requester may cancel a pending approval.');
    }
    if (existing.status !== 'PENDING') {
      throw new BadRequestException(`Cannot cancel request in status ${existing.status}.`);
    }

    const updated = await this.prisma.makerCheckerApproval.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    await this.auditService?.record({
      organisationId: updated.organisationId,
      actorUserId: requesterUserId,
      category: 'APPROVAL',
      action: SAAS_ADMIN_AUDIT_ACTIONS.APPROVAL_CANCELLED,
      targetEntityType: 'MakerCheckerApproval',
      targetEntityId: updated.id,
      ipAddress,
      details: { referenceCode: updated.referenceCode },
    });

    return this.serializeApproval(updated);
  }

  async listApprovals(filters?: { status?: string; actionType?: string; organisationId?: string }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.actionType) where.actionType = filters.actionType;
    if (filters?.organisationId) where.organisationId = filters.organisationId;

    const rows = await this.prisma.makerCheckerApproval.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    return rows.map((r) => this.serializeApproval(r));
  }

  private serializeApproval(row: any) {
    return {
      ...row,
      amountMinorUnits:
        typeof row.amountMinorUnits === 'bigint'
          ? row.amountMinorUnits.toString()
          : row.amountMinorUnits,
    };
  }
}
