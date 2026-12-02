// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX RATE & CATEGORY SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, OnModuleInit, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';
import { Prisma } from '@prisma/client';
import {
  TAX_AUDIT_ACTION,
  TAX_RATE_TYPE,
  TAX_TREATMENT,
} from '@flowreach/shared';
import {
  CreateTaxCategoryDto,
  CreateTaxRateDto,
  UpdateTaxRateDto,
} from '../dto/tax.dto';

@Injectable()
export class TaxRateService implements OnModuleInit {
  private readonly logger = new Logger(TaxRateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: TaxAuditService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultCategories();
    await this.seedDefaultRates();
  }

  /**
   * Seeds standard tax categories for SaaS, digital supplies, consulting, and exemptions.
   */
  async seedDefaultCategories(): Promise<void> {
    try {
      const count = await this.prisma.taxCategory.count();
      if (count > 0) return;

      const categories = [
        {
          code: 'SAAS_SUBSCRIPTION',
          name: 'Software as a Service (SaaS)',
          description: 'Cloud-hosted recurring software subscriptions and seat licenses',
          isDefault: true,
        },
        {
          code: 'DIGITAL_SERVICES',
          name: 'Digital Services & Electronic Supplies',
          description: 'API access, automated data pipelines, electronic content',
          isDefault: false,
        },
        {
          code: 'CONSULTING',
          name: 'Professional Services & Consulting',
          description: 'Custom implementation, enterprise architectural guidance, and onboarding',
          isDefault: false,
        },
        {
          code: 'EXEMPT_SUPPLIES',
          name: 'Exempt & Zero-Rated Supplies',
          description: 'Services qualifying for statutory exemption or zero-rating',
          isDefault: false,
        },
      ];

      for (const cat of categories) {
        await this.prisma.taxCategory.create({
          data: {
            code: cat.code,
            name: cat.name,
            description: cat.description,
            isDefault: cat.isDefault,
          },
        });
      }

      this.logger.log('Seeded standard tax categories');
    } catch (err: any) {
      this.logger.warn(`Tax category seeding warning: ${err.message}`);
    }
  }

  /**
   * Seeds baseline rates for default jurisdictions.
   */
  async seedDefaultRates(): Promise<void> {
    try {
      const count = await this.prisma.taxRate.count();
      if (count > 0) return;

      const jurisdictions = await this.prisma.taxJurisdiction.findMany();
      if (jurisdictions.length === 0) return;

      const jurMap = new Map(jurisdictions.map((j) => [j.code, j.id]));
      const saasCategory = await this.prisma.taxCategory.findUnique({
        where: { code: 'SAAS_SUBSCRIPTION' },
      });

      const ratesToSeed = [
        { jur: 'NG', code: 'NG_VAT_7_5', name: 'Nigeria VAT (7.50%)', rate: 7.50, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'GB', code: 'UK_VAT_20', name: 'UK Standard VAT (20.00%)', rate: 20.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'GB', code: 'UK_VAT_5', name: 'UK Reduced VAT (5.00%)', rate: 5.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'GB', code: 'UK_VAT_0', name: 'UK Zero-Rate VAT (0.00%)', rate: 0.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'DE', code: 'DE_MWST_19', name: 'Germany MwSt (19.00%)', rate: 19.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'FR', code: 'FR_TVA_20', name: 'France TVA (20.00%)', rate: 20.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'IE', code: 'IE_VAT_23', name: 'Ireland Standard VAT (23.00%)', rate: 23.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'US-CA', code: 'US_CA_SALES_TAX_7_25', name: 'California State Sales Tax (7.25%)', rate: 7.25, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'US-NY', code: 'US_NY_SALES_TAX_8_875', name: 'New York Combined Sales Tax (8.875%)', rate: 8.875, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'US-TX', code: 'US_TX_SALES_TAX_6_25', name: 'Texas State Sales Tax (6.25%)', rate: 6.25, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'CA', code: 'CA_GST_5', name: 'Canada Federal GST (5.00%)', rate: 5.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'CA-ON', code: 'CA_ON_HST_13', name: 'Ontario Harmonized Sales Tax (13.00%)', rate: 13.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'CA-QC', code: 'CA_QC_QST_9_975', name: 'Quebec Sales Tax (9.975%)', rate: 9.975, treatment: TAX_TREATMENT.COMPOUND, isCompound: true, compoundPriority: 2 },
        { jur: 'AU', code: 'AU_GST_10', name: 'Australia GST (10.00%)', rate: 10.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'ZA', code: 'ZA_VAT_15', name: 'South Africa VAT (15.00%)', rate: 15.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'GH', code: 'GH_VAT_15', name: 'Ghana VAT (15.00%)', rate: 15.00, treatment: TAX_TREATMENT.EXCLUSIVE },
        { jur: 'KE', code: 'KE_VAT_16', name: 'Kenya VAT (16.00%)', rate: 16.00, treatment: TAX_TREATMENT.EXCLUSIVE },
      ];

      const effectiveDate = new Date('2020-01-01T00:00:00Z');

      for (const r of ratesToSeed) {
        const jurId = jurMap.get(r.jur);
        if (!jurId) continue;

        await this.prisma.taxRate.create({
          data: {
            code: r.code,
            name: r.name,
            jurisdictionId: jurId,
            categoryId: saasCategory?.id || null,
            ratePercentage: new Prisma.Decimal(r.rate),
            rateType: TAX_RATE_TYPE.PERCENTAGE,
            treatment: r.treatment,
            isCompound: r.isCompound ?? false,
            compoundPriority: r.compoundPriority ?? 1,
            effectiveFrom: effectiveDate,
            isActive: true,
            versionNumber: 1,
          },
        });
      }

      this.logger.log('Seeded standard baseline tax rates');
    } catch (err: any) {
      this.logger.warn(`Tax rate seeding warning: ${err.message}`);
    }
  }

  /**
   * Creates a new tax rate.
   */
  async createRate(dto: CreateTaxRateDto, actorId?: string) {
    const existing = await this.prisma.taxRate.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Tax rate code '${dto.code}' already exists`);
    }

    const jurisdiction = await this.prisma.taxJurisdiction.findUnique({
      where: { id: dto.jurisdictionId },
    });
    if (!jurisdiction) {
      throw new NotFoundException(`Tax jurisdiction '${dto.jurisdictionId}' not found`);
    }

    const effectiveFrom = new Date(dto.effectiveFrom);
    const effectiveTo = dto.effectiveTo ? new Date(dto.effectiveTo) : null;

    if (effectiveTo && effectiveTo <= effectiveFrom) {
      throw new BadRequestException('effectiveTo must be strictly later than effectiveFrom');
    }

    // Check for overlapping conflicting active rates on the same jurisdiction, category, and priority
    if (dto.isActive !== false && this.prisma.taxRate.findMany) {
      const existingRates = await this.prisma.taxRate.findMany({
        where: {
          jurisdictionId: dto.jurisdictionId,
          categoryId: dto.categoryId || null,
          compoundPriority: dto.compoundPriority ?? 1,
          isCompound: dto.isCompound ?? false,
          isActive: true,
        },
      });
      const hasOverlap = (existingRates || []).some((r) => {
        const rStart = new Date(r.effectiveFrom).getTime();
        const rEnd = r.effectiveTo ? new Date(r.effectiveTo).getTime() : Number.POSITIVE_INFINITY;
        const newStart = effectiveFrom.getTime();
        const newEnd = effectiveTo ? effectiveTo.getTime() : Number.POSITIVE_INFINITY;
        return newStart <= rEnd && rStart <= newEnd;
      });
      if (hasOverlap) {
        throw new ConflictException(
          `An overlapping active tax rate already exists for jurisdiction '${dto.jurisdictionId}' with the same category and priority. Set an explicit effectiveTo on the prior rate or assign a distinct compoundPriority.`,
        );
      }
    }

    const rate = await this.prisma.taxRate.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        jurisdictionId: dto.jurisdictionId,
        categoryId: dto.categoryId || null,
        ratePercentage: new Prisma.Decimal(dto.ratePercentage),
        rateType: dto.rateType || TAX_RATE_TYPE.PERCENTAGE,
        treatment: dto.treatment || TAX_TREATMENT.EXCLUSIVE,
        isCompound: dto.isCompound ?? false,
        compoundPriority: dto.compoundPriority ?? 1,
        effectiveFrom,
        effectiveTo,
        isActive: dto.isActive ?? true,
        versionNumber: 1,
        description: dto.description || null,
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.RATE_CREATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: { code: rate.code, percentage: Number(rate.ratePercentage) },
      notes: `Created tax rate ${rate.code} (${rate.ratePercentage}%)`,
    });

    return rate;
  }

  /**
   * Updates an existing tax rate with immutable historical rate versioning.
   */
  async updateRate(id: string, dto: UpdateTaxRateDto, actorId?: string) {
    const existing = await this.prisma.taxRate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tax rate '${id}' not found`);
    }

    const isRateChange =
      (dto.ratePercentage !== undefined && Number(existing.ratePercentage) !== Number(dto.ratePercentage)) ||
      (dto.treatment !== undefined && existing.treatment !== dto.treatment);

    // If rate percentage or treatment changed, archive current version in TaxRateVersion
    if (isRateChange) {
      await this.prisma.taxRateVersion.create({
        data: {
          taxRateId: existing.id,
          jurisdictionId: existing.jurisdictionId,
          categoryId: existing.categoryId,
          versionNumber: existing.versionNumber,
          ratePercentage: existing.ratePercentage,
          treatment: existing.treatment,
          effectiveFrom: existing.effectiveFrom,
          effectiveTo: dto.effectiveFrom ? new Date(dto.effectiveFrom) : new Date(),
          changeReason: dto.changeReason || 'Rate update applied',
          metadata: existing.metadata as any,
        },
      });

      await this.auditService.recordEvent({
        action: TAX_AUDIT_ACTION.RATE_VERSIONED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: {
          version: existing.versionNumber,
          ratePercentage: Number(existing.ratePercentage),
          treatment: existing.treatment,
        },
        newState: {
          version: existing.versionNumber + 1,
          ratePercentage: dto.ratePercentage !== undefined ? dto.ratePercentage : Number(existing.ratePercentage),
          treatment: dto.treatment || existing.treatment,
        },
        notes: `Archived version ${existing.versionNumber} for rate ${existing.code}`,
      });
    }

    const updated = await this.prisma.taxRate.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.ratePercentage !== undefined ? { ratePercentage: new Prisma.Decimal(dto.ratePercentage) } : {}),
        ...(dto.treatment ? { treatment: dto.treatment } : {}),
        ...(dto.isCompound !== undefined ? { isCompound: dto.isCompound } : {}),
        ...(dto.compoundPriority !== undefined ? { compoundPriority: dto.compoundPriority } : {}),
        ...(dto.effectiveFrom ? { effectiveFrom: new Date(dto.effectiveFrom) } : {}),
        ...(dto.effectiveTo ? { effectiveTo: new Date(dto.effectiveTo) } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description ? { description: dto.description } : {}),
        ...(isRateChange ? { versionNumber: existing.versionNumber + 1 } : {}),
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.RATE_UPDATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: { code: updated.code, ratePercentage: Number(updated.ratePercentage), version: updated.versionNumber },
      notes: `Updated tax rate ${updated.code}`,
    });

    return updated;
  }

  /**
   * Finds currently effective tax rates for a jurisdiction and optional category.
   * Uses explicit AND composition so effective-date bounds are NEVER overwritten by category filters.
   * Also filters in-memory as defense-in-depth so expired or future rates cannot activate.
   */
  async getEffectiveRates(jurisdictionId: string, effectiveDate = new Date(), categoryId?: string) {
    const andClauses: any[] = [
      {
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: effectiveDate } },
        ],
      },
    ];

    if (categoryId) {
      andClauses.push({
        OR: [
          { categoryId },
          { categoryId: null },
        ],
      });
    }

    const where: any = {
      jurisdictionId,
      isActive: true,
      effectiveFrom: { lte: effectiveDate },
      AND: andClauses,
    };

    const rates = await this.prisma.taxRate.findMany({
      where,
      include: {
        category: true,
        jurisdiction: true,
      },
      orderBy: [
        { isCompound: 'asc' },
        { compoundPriority: 'asc' },
      ],
    });

    // Defense-in-depth date filtering (protects against future or expired rates)
    const refTime = effectiveDate.getTime();
    const validRates = (rates || []).filter((r) => {
      if (r.isActive === false) return false;
      if (r.effectiveFrom && new Date(r.effectiveFrom).getTime() > refTime) return false;
      if (r.effectiveTo && new Date(r.effectiveTo).getTime() < refTime) return false;
      return true;
    });

    // Category specificity: if explicit rates exist for the requested categoryId,
    // use those instead of generic fallback (categoryId: null) rates.
    if (categoryId) {
      const categorySpecific = validRates.filter((r) => r.categoryId === categoryId);
      if (categorySpecific.length > 0) {
        return categorySpecific;
      }
    }

    return validRates;
  }

  async getRateById(id: string) {
    const item = await this.prisma.taxRate.findUnique({
      where: { id },
      include: {
        jurisdiction: true,
        category: true,
        versions: { orderBy: { versionNumber: 'desc' } },
      },
    });
    if (!item) {
      throw new NotFoundException(`Tax rate '${id}' not found`);
    }
    return item;
  }

  async listRates(filter?: { jurisdictionId?: string; isActive?: boolean }) {
    const where: any = {};
    if (filter?.jurisdictionId) where.jurisdictionId = filter.jurisdictionId;
    if (filter?.isActive !== undefined) where.isActive = filter.isActive;

    return this.prisma.taxRate.findMany({
      where,
      include: {
        jurisdiction: { select: { id: true, code: true, name: true, countryCode: true } },
        category: { select: { id: true, code: true, name: true } },
      },
      orderBy: [{ jurisdiction: { code: 'asc' } }, { code: 'asc' }],
    });
  }

  // --- Category Management ---
  async createCategory(dto: CreateTaxCategoryDto) {
    const existing = await this.prisma.taxCategory.findUnique({ where: { code: dto.code.toUpperCase() } });
    if (existing) {
      throw new ConflictException(`Tax category code '${dto.code}' already exists`);
    }
    return this.prisma.taxCategory.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        description: dto.description || null,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async listCategories() {
    return this.prisma.taxCategory.findMany({
      orderBy: { code: 'asc' },
    });
  }
}
