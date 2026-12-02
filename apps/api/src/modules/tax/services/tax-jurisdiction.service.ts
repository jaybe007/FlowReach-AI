// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX JURISDICTION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, OnModuleInit, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';
import { TAX_AUDIT_ACTION, TAX_JURISDICTION_TYPE } from '@flowreach/shared';
import { CreateTaxJurisdictionDto, UpdateTaxJurisdictionDto } from '../dto/tax.dto';

export interface DefaultJurisdictionSeed {
  code: string;
  name: string;
  type: string;
  countryCode: string;
  stateOrProvince?: string;
  taxAuthorityName: string;
  currency: string;
  parentCode?: string;
  isCompoundSupported?: boolean;
}

@Injectable()
export class TaxJurisdictionService implements OnModuleInit {
  private readonly logger = new Logger(TaxJurisdictionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: TaxAuditService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultJurisdictions();
  }

  /**
   * Seeds standard global baseline jurisdictions for global SaaS operations.
   */
  async seedDefaultJurisdictions(): Promise<void> {
    try {
      const count = await this.prisma.taxJurisdiction.count();
      if (count > 0) {
        return;
      }

      this.logger.log('Seeding baseline global tax jurisdictions...');

      const countrySeeds: DefaultJurisdictionSeed[] = [
        {
          code: 'NG',
          name: 'Nigeria (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'NG',
          taxAuthorityName: 'Federal Inland Revenue Service (FIRS)',
          currency: 'NGN',
        },
        {
          code: 'GB',
          name: 'United Kingdom',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'GB',
          taxAuthorityName: 'HM Revenue & Customs (HMRC)',
          currency: 'GBP',
        },
        {
          code: 'US',
          name: 'United States (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'US',
          taxAuthorityName: 'Internal Revenue Service (IRS)',
          currency: 'USD',
        },
        {
          code: 'DE',
          name: 'Germany (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'DE',
          taxAuthorityName: 'Bundeszentralamt für Steuern (BZSt)',
          currency: 'EUR',
        },
        {
          code: 'FR',
          name: 'France (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'FR',
          taxAuthorityName: 'Direction Générale des Finances Publiques (DGFiP)',
          currency: 'EUR',
        },
        {
          code: 'IE',
          name: 'Ireland (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'IE',
          taxAuthorityName: 'Revenue Commissioners',
          currency: 'EUR',
        },
        {
          code: 'CA',
          name: 'Canada (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'CA',
          taxAuthorityName: 'Canada Revenue Agency (CRA)',
          currency: 'CAD',
        },
        {
          code: 'AU',
          name: 'Australia (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'AU',
          taxAuthorityName: 'Australian Taxation Office (ATO)',
          currency: 'AUD',
        },
        {
          code: 'ZA',
          name: 'South Africa (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'ZA',
          taxAuthorityName: 'South African Revenue Service (SARS)',
          currency: 'ZAR',
        },
        {
          code: 'GH',
          name: 'Ghana (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'GH',
          taxAuthorityName: 'Ghana Revenue Authority (GRA)',
          currency: 'GHS',
        },
        {
          code: 'KE',
          name: 'Kenya (Federal)',
          type: TAX_JURISDICTION_TYPE.COUNTRY,
          countryCode: 'KE',
          taxAuthorityName: 'Kenya Revenue Authority (KRA)',
          currency: 'KES',
        },
      ];

      // Insert countries first
      const createdJurisdictions = new Map<string, string>();
      for (const c of countrySeeds) {
        const record = await this.prisma.taxJurisdiction.create({
          data: {
            code: c.code,
            name: c.name,
            type: c.type,
            countryCode: c.countryCode,
            taxAuthorityName: c.taxAuthorityName,
            currency: c.currency,
            isActive: true,
          },
        });
        createdJurisdictions.set(c.code, record.id);
      }

      // State / Province seeds linked to parent countries
      const subJurisdictionSeeds: DefaultJurisdictionSeed[] = [
        {
          code: 'US-CA',
          name: 'California (State)',
          type: TAX_JURISDICTION_TYPE.STATE_PROVINCE,
          countryCode: 'US',
          stateOrProvince: 'CA',
          taxAuthorityName: 'California Department of Tax and Fee Administration (CDTFA)',
          currency: 'USD',
          parentCode: 'US',
        },
        {
          code: 'US-NY',
          name: 'New York (State)',
          type: TAX_JURISDICTION_TYPE.STATE_PROVINCE,
          countryCode: 'US',
          stateOrProvince: 'NY',
          taxAuthorityName: 'New York State Department of Taxation and Finance',
          currency: 'USD',
          parentCode: 'US',
        },
        {
          code: 'US-TX',
          name: 'Texas (State)',
          type: TAX_JURISDICTION_TYPE.STATE_PROVINCE,
          countryCode: 'US',
          stateOrProvince: 'TX',
          taxAuthorityName: 'Texas Comptroller of Public Accounts',
          currency: 'USD',
          parentCode: 'US',
        },
        {
          code: 'CA-ON',
          name: 'Ontario (Province)',
          type: TAX_JURISDICTION_TYPE.STATE_PROVINCE,
          countryCode: 'CA',
          stateOrProvince: 'ON',
          taxAuthorityName: 'Canada Revenue Agency (CRA) - Ontario HST',
          currency: 'CAD',
          parentCode: 'CA',
        },
        {
          code: 'CA-QC',
          name: 'Quebec (Province)',
          type: TAX_JURISDICTION_TYPE.STATE_PROVINCE,
          countryCode: 'CA',
          stateOrProvince: 'QC',
          taxAuthorityName: 'Revenu Québec (QST)',
          currency: 'CAD',
          parentCode: 'CA',
          isCompoundSupported: true,
        },
      ];

      for (const s of subJurisdictionSeeds) {
        const parentId = s.parentCode ? createdJurisdictions.get(s.parentCode) : undefined;
        await this.prisma.taxJurisdiction.create({
          data: {
            code: s.code,
            name: s.name,
            type: s.type,
            countryCode: s.countryCode,
            stateOrProvince: s.stateOrProvince,
            taxAuthorityName: s.taxAuthorityName,
            currency: s.currency,
            parentId: parentId || null,
            isCompoundSupported: s.isCompoundSupported ?? false,
            isActive: true,
          },
        });
      }

      this.logger.log('Successfully seeded 16 baseline global tax jurisdictions');
    } catch (err: any) {
      this.logger.warn(`Baseline jurisdiction seeding warning: ${err.message}`);
    }
  }

  /**
   * Creates a new tax jurisdiction.
   */
  async createJurisdiction(dto: CreateTaxJurisdictionDto, actorId?: string) {
    const existing = await this.prisma.taxJurisdiction.findUnique({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Tax jurisdiction with code '${dto.code}' already exists`);
    }

    const jurisdiction = await this.prisma.taxJurisdiction.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        type: dto.type || TAX_JURISDICTION_TYPE.COUNTRY,
        countryCode: dto.countryCode.toUpperCase(),
        stateOrProvince: dto.stateOrProvince?.toUpperCase() || null,
        city: dto.city || null,
        taxAuthorityName: dto.taxAuthorityName,
        currency: (dto.currency || 'USD').toUpperCase(),
        parentId: dto.parentId || null,
        isCompoundSupported: dto.isCompoundSupported ?? false,
        isActive: dto.isActive ?? true,
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.JURISDICTION_CREATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: { code: jurisdiction.code, name: jurisdiction.name },
      notes: `Created tax jurisdiction ${jurisdiction.code}`,
    });

    return jurisdiction;
  }

  /**
   * Updates an existing tax jurisdiction.
   */
  async updateJurisdiction(id: string, dto: UpdateTaxJurisdictionDto, actorId?: string) {
    const existing = await this.prisma.taxJurisdiction.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tax jurisdiction '${id}' not found`);
    }

    const updated = await this.prisma.taxJurisdiction.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.taxAuthorityName ? { taxAuthorityName: dto.taxAuthorityName } : {}),
        ...(dto.currency ? { currency: dto.currency.toUpperCase() } : {}),
        ...(dto.isCompoundSupported !== undefined ? { isCompoundSupported: dto.isCompoundSupported } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.metadata ? { metadata: dto.metadata } : {}),
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.JURISDICTION_UPDATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      previousState: { name: existing.name, isActive: existing.isActive },
      newState: { name: updated.name, isActive: updated.isActive },
      notes: `Updated tax jurisdiction ${updated.code}`,
    });

    return updated;
  }

  /**
   * Finds the most specific applicable jurisdiction for a location.
   * State/Province takes precedence over Country if found.
   */
  async findApplicableJurisdiction(countryCode: string, stateOrProvince?: string) {
    const upperCountry = countryCode.toUpperCase();
    const upperState = stateOrProvince?.toUpperCase();

    if (upperState) {
      const stateJurisdiction = await this.prisma.taxJurisdiction.findFirst({
        where: {
          countryCode: upperCountry,
          stateOrProvince: upperState,
          isActive: true,
        },
      });
      if (stateJurisdiction) return stateJurisdiction;
    }

    return this.prisma.taxJurisdiction.findFirst({
      where: {
        countryCode: upperCountry,
        type: TAX_JURISDICTION_TYPE.COUNTRY,
        isActive: true,
      },
    });
  }

  async getJurisdictionById(id: string) {
    const item = await this.prisma.taxJurisdiction.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        rates: { where: { isActive: true } },
      },
    });
    if (!item) {
      throw new NotFoundException(`Tax jurisdiction '${id}' not found`);
    }
    return item;
  }

  async getJurisdictionByCode(code: string) {
    const item = await this.prisma.taxJurisdiction.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        parent: true,
        children: true,
        rates: { where: { isActive: true } },
      },
    });
    if (!item) {
      throw new NotFoundException(`Tax jurisdiction code '${code}' not found`);
    }
    return item;
  }

  async listJurisdictions(filter?: { countryCode?: string; type?: string; isActive?: boolean }) {
    const where: any = {};
    if (filter?.countryCode) where.countryCode = filter.countryCode.toUpperCase();
    if (filter?.type) where.type = filter.type;
    if (filter?.isActive !== undefined) where.isActive = filter.isActive;

    return this.prisma.taxJurisdiction.findMany({
      where,
      include: {
        parent: { select: { id: true, code: true, name: true } },
        rates: { where: { isActive: true } },
      },
      orderBy: [{ countryCode: 'asc' }, { code: 'asc' }],
    });
  }
}
