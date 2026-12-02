// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX REGISTRATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';
import {
  TAX_AUDIT_ACTION,
  TAX_REGISTRATION_STATUS,
} from '@flowreach/shared';
import { CreateTaxRegistrationDto, VerifyTaxRegistrationDto } from '../dto/tax.dto';

@Injectable()
export class TaxRegistrationService {
  private readonly logger = new Logger(TaxRegistrationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: TaxAuditService,
  ) {}

  /**
   * Performs format syntax validation for common national tax IDs.
   */
  validateTaxIdFormat(countryCode: string, taxIdNumber: string): { isValid: boolean; reason?: string } {
    const cleaned = taxIdNumber.trim().toUpperCase().replace(/[\s-]/g, '');
    const country = countryCode.trim().toUpperCase();

    switch (country) {
      case 'NG': // Nigerian TIN: typically 8 to 12 digits
        if (/^\d{8,14}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Nigerian TIN must contain 8-14 numeric digits' };

      case 'GB': // UK VAT: GB followed by 9 or 12 digits, or 9 digits
        if (/^(GB)?\d{9}(\d{3})?$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'UK VAT number must contain 9 digits (optional GB prefix)' };

      case 'DE': // German USt-IdNr: DE + 9 digits
      case 'FR': // French TVA: FR + 2 characters + 9 digits
      case 'IE': // Irish VAT: IE + 7 digits + 1 or 2 letters
        if (cleaned.length >= 8 && cleaned.length <= 14) return { isValid: true };
        return { isValid: false, reason: 'EU VAT number format requires 8-14 alphanumeric characters' };

      case 'US': // US EIN: 9 digits
        if (/^\d{9}$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'US EIN must contain exactly 9 numeric digits' };

      case 'CA': // Canadian Business Number: 9 digits + RT0001 or 9 digits
        if (/^\d{9}(RT\d{4})?$/.test(cleaned)) return { isValid: true };
        return { isValid: false, reason: 'Canadian GST/HST number must contain 9 digits' };

      default:
        if (cleaned.length >= 5) return { isValid: true };
        return { isValid: false, reason: 'Tax ID number too short (minimum 5 characters)' };
    }
  }

  /**
   * Registers a customer or seller tax ID.
   */
  async createRegistration(dto: CreateTaxRegistrationDto, actorId?: string) {
    if (!dto.organisationId) {
      throw new BadRequestException('organisationId is required');
    }
    const org = await this.prisma.organisation.findUnique({ where: { id: dto.organisationId } });
    if (!org) {
      throw new NotFoundException(`Organisation '${dto.organisationId}' not found`);
    }

    const formatCheck = this.validateTaxIdFormat(dto.countryCode, dto.taxIdNumber);
    if (!formatCheck.isValid) {
      throw new BadRequestException(formatCheck.reason);
    }

    const registration = await this.prisma.taxRegistration.create({
      data: {
        organisationId: dto.organisationId,
        billingProfileId: dto.billingProfileId || null,
        taxIdNumber: dto.taxIdNumber.trim().toUpperCase(),
        taxType: (dto.taxType || 'VAT').toUpperCase(),
        countryCode: dto.countryCode.trim().toUpperCase(),
        jurisdictionCode: dto.jurisdictionCode?.trim().toUpperCase() || null,
        legalEntityName: dto.legalEntityName.trim(),
        registeredAddress: dto.registeredAddress || null,
        status: TAX_REGISTRATION_STATUS.PENDING,
        verificationEvidence: {
          submittedBy: actorId || 'SYSTEM',
          formatCheckPassed: true,
          submittedAt: new Date().toISOString(),
        },
      },
    });

    await this.auditService.recordEvent({
      organisationId: dto.organisationId,
      action: TAX_AUDIT_ACTION.REGISTRATION_CREATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: {
        taxIdNumber: registration.taxIdNumber,
        countryCode: registration.countryCode,
        status: registration.status,
      },
      notes: `Registered tax ID ${registration.taxIdNumber} for org ${dto.organisationId}`,
    });

    return registration;
  }

  /**
   * Verifies or rejects a tax registration.
   */
  async verifyRegistration(id: string, dto: VerifyTaxRegistrationDto, actorId?: string) {
    const existing = await this.prisma.taxRegistration.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tax registration '${id}' not found`);
    }

    const isVerified = dto.status === TAX_REGISTRATION_STATUS.VERIFIED;
    const updated = await this.prisma.taxRegistration.update({
      where: { id },
      data: {
        status: dto.status,
        verificationProvider: dto.verificationProvider || 'MANUAL_ADMIN',
        verifiedAt: isVerified ? new Date() : null,
        verificationEvidence: {
          ...((existing.verificationEvidence as any) || {}),
          evidence: dto.verificationEvidence || {},
          verifiedBy: actorId || 'ADMIN',
          decidedAt: new Date().toISOString(),
        },
      },
    });

    // Also update billingProfile if present and verified
    if (isVerified && updated.billingProfileId) {
      await this.prisma.billingProfile.update({
        where: { id: updated.billingProfileId },
        data: {
          taxId: updated.taxIdNumber,
        },
      });
    }

    await this.auditService.recordEvent({
      organisationId: updated.organisationId,
      action: TAX_AUDIT_ACTION.REGISTRATION_VERIFIED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      previousState: { status: existing.status },
      newState: { status: updated.status, verificationProvider: updated.verificationProvider },
      notes: `Tax registration ${updated.taxIdNumber} set to status ${updated.status}`,
    });

    return updated;
  }

  /**
   * Retrieves verified tax registration for an organisation in a given country.
   */
  async getVerifiedRegistration(organisationId: string, countryCode: string) {
    return this.prisma.taxRegistration.findFirst({
      where: {
        organisationId,
        countryCode: countryCode.toUpperCase(),
        status: TAX_REGISTRATION_STATUS.VERIFIED,
      },
    });
  }

  async getRegistrationsForOrg(organisationId: string) {
    return this.prisma.taxRegistration.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listRegistrations(filter?: { organisationId?: string; status?: string; countryCode?: string }) {
    const where: any = {};
    if (filter?.organisationId) where.organisationId = filter.organisationId;
    if (filter?.status) where.status = filter.status;
    if (filter?.countryCode) where.countryCode = filter.countryCode.toUpperCase();

    return this.prisma.taxRegistration.findMany({
      where,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRegistrationById(id: string) {
    const item = await this.prisma.taxRegistration.findUnique({
      where: { id },
      include: { organisation: true },
    });
    if (!item) {
      throw new NotFoundException(`Tax registration '${id}' not found`);
    }
    return item;
  }
}
