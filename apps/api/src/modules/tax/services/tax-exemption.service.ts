// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX EXEMPTION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';
import { Prisma } from '@prisma/client';
import {
  TAX_AUDIT_ACTION,
  TAX_EXEMPTION_STATUS,
} from '@flowreach/shared';
import {
  CreateTaxExemptionDto,
  ReviewTaxExemptionDto,
  UploadExemptionCertificateDto,
} from '../dto/tax.dto';

@Injectable()
export class TaxExemptionService {
  private readonly logger = new Logger(TaxExemptionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: TaxAuditService,
  ) {}

  /**
   * Submits a customer tax exemption request with optional certificate details.
   */
  async submitExemption(dto: CreateTaxExemptionDto, actorId?: string) {
    if (!dto.organisationId) {
      throw new BadRequestException('organisationId is required');
    }
    const org = await this.prisma.organisation.findUnique({ where: { id: dto.organisationId } });
    if (!org) {
      throw new NotFoundException(`Organisation '${dto.organisationId}' not found`);
    }

    const jurisdiction = await this.prisma.taxJurisdiction.findUnique({ where: { id: dto.jurisdictionId } });
    if (!jurisdiction) {
      throw new NotFoundException(`Tax jurisdiction '${dto.jurisdictionId}' not found`);
    }

    const validFrom = new Date(dto.validFrom);
    const validTo = dto.validTo ? new Date(dto.validTo) : null;
    if (validTo && validTo <= validFrom) {
      throw new BadRequestException('validTo must be strictly after validFrom');
    }

    const exemption = await this.prisma.taxExemption.create({
      data: {
        organisationId: dto.organisationId,
        billingProfileId: dto.billingProfileId || null,
        jurisdictionId: dto.jurisdictionId,
        reason: dto.reason,
        exemptionPercentage: new Prisma.Decimal(dto.exemptionPercentage ?? 100.0),
        certificateNumber: dto.certificateNumber || null,
        issuingAuthority: dto.issuingAuthority || null,
        validFrom,
        validTo,
        status: TAX_EXEMPTION_STATUS.PENDING,
      },
    });

    await this.auditService.recordEvent({
      organisationId: dto.organisationId,
      action: TAX_AUDIT_ACTION.EXEMPTION_SUBMITTED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: {
        exemptionId: exemption.id,
        jurisdictionId: dto.jurisdictionId,
        percentage: Number(exemption.exemptionPercentage),
      },
      notes: `Submitted exemption request for jurisdiction ${jurisdiction.code}`,
    });

    return exemption;
  }

  /**
   * Approves or rejects a customer tax exemption.
   */
  async reviewExemption(id: string, dto: ReviewTaxExemptionDto, actorId?: string) {
    const existing = await this.prisma.taxExemption.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tax exemption '${id}' not found`);
    }

    const isApproved = dto.status === TAX_EXEMPTION_STATUS.APPROVED;
    const updated = await this.prisma.taxExemption.update({
      where: { id },
      data: {
        status: dto.status,
        approvedByUserId: actorId || null,
        approvedAt: isApproved ? new Date() : null,
        metadata: {
          ...((existing.metadata as any) || {}),
          reviewNotes: dto.reviewNotes || null,
          reviewedBy: actorId || 'ADMIN',
          reviewedAt: new Date().toISOString(),
        },
      },
    });

    // Update billingProfile metadata if fully exempt
    if (isApproved && updated.billingProfileId && Number(updated.exemptionPercentage) === 100) {
      const profile = await this.prisma.billingProfile.findUnique({ where: { id: updated.billingProfileId } });
      if (profile) {
        await this.prisma.billingProfile.update({
          where: { id: updated.billingProfileId },
          data: {
            metadata: {
              ...((profile.metadata as any) || {}),
              isTaxExempt: true,
              taxExemptReason: updated.reason,
            },
          },
        });
      }
    }

    const auditAction = isApproved
      ? TAX_AUDIT_ACTION.EXEMPTION_APPROVED
      : TAX_AUDIT_ACTION.EXEMPTION_REJECTED;

    await this.auditService.recordEvent({
      organisationId: updated.organisationId,
      action: auditAction,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      previousState: { status: existing.status },
      newState: { status: updated.status, reviewNotes: dto.reviewNotes },
      notes: `Exemption ${updated.id} status changed to ${updated.status}`,
    });

    return updated;
  }

  /**
   * Attaches an uploaded certificate document to the exemption.
   */
  async attachCertificate(exemptionId: string, certDto: UploadExemptionCertificateDto) {
    const exemption = await this.prisma.taxExemption.findUnique({ where: { id: exemptionId } });
    if (!exemption) {
      throw new NotFoundException(`Tax exemption '${exemptionId}' not found`);
    }

    return this.prisma.taxExemptionCertificate.create({
      data: {
        taxExemptionId: exemptionId,
        certificateNumber: certDto.certificateNumber,
        documentUrl: certDto.documentUrl,
        filename: certDto.filename,
        fileSize: certDto.fileSize,
        mimeType: certDto.mimeType || 'application/pdf',
        contentHash: certDto.contentHash,
      },
    });
  }

  /**
   * Retrieves active, approved exemption for an organisation and jurisdiction.
   */
  async getActiveExemption(organisationId: string, jurisdictionId: string, referenceDate = new Date()) {
    return this.prisma.taxExemption.findFirst({
      where: {
        organisationId,
        jurisdictionId,
        status: TAX_EXEMPTION_STATUS.APPROVED,
        validFrom: { lte: referenceDate },
        OR: [
          { validTo: null },
          { validTo: { gte: referenceDate } },
        ],
      },
      include: {
        certificates: true,
      },
    });
  }

  async listExemptions(filter?: { organisationId?: string; jurisdictionId?: string; status?: string }) {
    const where: any = {};
    if (filter?.organisationId) where.organisationId = filter.organisationId;
    if (filter?.jurisdictionId) where.jurisdictionId = filter.jurisdictionId;
    if (filter?.status) where.status = filter.status;

    return this.prisma.taxExemption.findMany({
      where,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        jurisdiction: true,
        certificates: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getExemptionById(id: string, organisationId?: string) {
    const item = await this.prisma.taxExemption.findUnique({
      where: { id },
      include: {
        organisation: true,
        jurisdiction: true,
        certificates: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Tax exemption '${id}' not found`);
    }
    if (organisationId && item.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant tax exemption');
    }
    return item;
  }
}
