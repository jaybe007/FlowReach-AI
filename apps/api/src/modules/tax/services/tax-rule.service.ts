// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX RULE SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, OnModuleInit, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditService } from './tax-audit.service';
import {
  TAX_AUDIT_ACTION,
  TAX_CUSTOMER_TYPE,
  TaxCustomerType,
} from '@flowreach/shared';
import { CreateTaxRuleDto, UpdateTaxRuleDto } from '../dto/tax.dto';

export interface EvaluateTaxRuleParams {
  sellerCountryCode: string;
  customerCountryCode: string;
  customerStateOrProvince?: string;
  customerType: TaxCustomerType;
  isDigitalService?: boolean;
  hasVerifiedTaxId?: boolean;
  jurisdictionId: string;
  categoryId?: string;
}

export interface EvaluatedTaxRuleResult {
  ruleId?: string;
  ruleName: string;
  taxRateId: string;
  isReverseCharge: boolean;
  reverseChargeNote?: string;
  isExempt: boolean;
  notes?: string;
}

@Injectable()
export class TaxRuleService implements OnModuleInit {
  private readonly logger = new Logger(TaxRuleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: TaxAuditService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultRules();
  }

  /**
   * Seeds default compliance rules for cross-border B2B reverse charge and domestic VAT/GST.
   */
  async seedDefaultRules(): Promise<void> {
    try {
      const count = await this.prisma.taxRule.count();
      if (count > 0) return;

      const [ukJur, ukRateZero, ukRateStandard] = await Promise.all([
        this.prisma.taxJurisdiction.findUnique({ where: { code: 'GB' } }),
        this.prisma.taxRate.findUnique({ where: { code: 'UK_VAT_0' } }),
        this.prisma.taxRate.findUnique({ where: { code: 'UK_VAT_20' } }),
      ]);

      const ngJur = await this.prisma.taxJurisdiction.findUnique({ where: { code: 'NG' } });
      const ngRate = await this.prisma.taxRate.findUnique({ where: { code: 'NG_VAT_7_5' } });

      if (ukJur && ukRateZero) {
        // Cross-Border B2B Reverse Charge Rule (UK/Global)
        await this.prisma.taxRule.create({
          data: {
            name: 'Cross-Border B2B Reverse Charge (UK/International)',
            jurisdictionId: ukJur.id,
            sellerCountryCode: 'NG',
            customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
            isDigitalService: true,
            isB2BReverseChargeEligible: true,
            taxRateId: ukRateZero.id,
            priority: 10,
            isActive: true,
            conditions: {
              requireVerifiedTaxId: true,
              crossBorderOnly: true,
            },
          },
        });
      }

      if (ngJur && ngRate) {
        // Domestic Nigeria SaaS Rule
        await this.prisma.taxRule.create({
          data: {
            name: 'Nigeria Domestic SaaS VAT Rule',
            jurisdictionId: ngJur.id,
            sellerCountryCode: 'NG',
            customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
            isDigitalService: true,
            isB2BReverseChargeEligible: false,
            taxRateId: ngRate.id,
            priority: 100,
            isActive: true,
            conditions: {
              domesticOnly: true,
            },
          },
        });
      }

      this.logger.log('Seeded default tax determination rules');
    } catch (err: any) {
      this.logger.warn(`Tax rule seeding warning: ${err.message}`);
    }
  }

  /**
   * Creates a new tax rule.
   */
  async createRule(dto: CreateTaxRuleDto, actorId?: string) {
    const rate = await this.prisma.taxRate.findUnique({ where: { id: dto.taxRateId } });
    if (!rate) {
      throw new NotFoundException(`Tax rate '${dto.taxRateId}' not found`);
    }

    const jurisdiction = await this.prisma.taxJurisdiction.findUnique({ where: { id: dto.jurisdictionId } });
    if (!jurisdiction) {
      throw new NotFoundException(`Tax jurisdiction '${dto.jurisdictionId}' not found`);
    }

    const rule = await this.prisma.taxRule.create({
      data: {
        name: dto.name,
        jurisdictionId: dto.jurisdictionId,
        sellerCountryCode: (dto.sellerCountryCode || 'NG').toUpperCase(),
        customerType: dto.customerType || TAX_CUSTOMER_TYPE.BUSINESS_B2B,
        isDigitalService: dto.isDigitalService ?? true,
        isB2BReverseChargeEligible: dto.isB2BReverseChargeEligible ?? false,
        taxRateId: dto.taxRateId,
        priority: dto.priority ?? 100,
        isActive: dto.isActive ?? true,
        conditions: dto.conditions || {},
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.RULE_CREATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: { name: rule.name, jurisdictionId: rule.jurisdictionId },
      notes: `Created tax rule ${rule.name}`,
    });

    return rule;
  }

  /**
   * Updates an existing tax rule.
   */
  async updateRule(id: string, dto: UpdateTaxRuleDto, actorId?: string) {
    const existing = await this.prisma.taxRule.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tax rule '${id}' not found`);
    }

    const updated = await this.prisma.taxRule.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.sellerCountryCode ? { sellerCountryCode: dto.sellerCountryCode.toUpperCase() } : {}),
        ...(dto.customerType ? { customerType: dto.customerType } : {}),
        ...(dto.isDigitalService !== undefined ? { isDigitalService: dto.isDigitalService } : {}),
        ...(dto.isB2BReverseChargeEligible !== undefined ? { isB2BReverseChargeEligible: dto.isB2BReverseChargeEligible } : {}),
        ...(dto.taxRateId ? { taxRateId: dto.taxRateId } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.conditions ? { conditions: dto.conditions } : {}),
        ...(dto.metadata ? { metadata: dto.metadata } : {}),
      },
    });

    await this.auditService.recordEvent({
      action: TAX_AUDIT_ACTION.RULE_UPDATED,
      actorId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      newState: { name: updated.name, isActive: updated.isActive },
      notes: `Updated tax rule ${updated.name}`,
    });

    return updated;
  }

  /**
   * Evaluates rules against context to determine applicable tax rate and reverse charge status.
   */
  async evaluateTaxRule(params: EvaluateTaxRuleParams): Promise<EvaluatedTaxRuleResult | null> {
    const isCrossBorder = params.sellerCountryCode.toUpperCase() !== params.customerCountryCode.toUpperCase();
    const isB2B = params.customerType === TAX_CUSTOMER_TYPE.BUSINESS_B2B;

    // 1. Fetch matching active rules ordered by priority ascending (lower number = higher priority)
    const candidateRules = await this.prisma.taxRule.findMany({
      where: {
        jurisdictionId: params.jurisdictionId,
        isActive: true,
        customerType: params.customerType,
      },
      include: {
        taxRate: true,
      },
      orderBy: { priority: 'asc' },
    });

    for (const rule of candidateRules) {
      const conditions = (rule.conditions as any) || {};

      // Check cross border requirement
      if (conditions.crossBorderOnly && !isCrossBorder) {
        continue;
      }
      if (conditions.domesticOnly && isCrossBorder) {
        continue;
      }

      // Check verified tax ID requirement
      if (conditions.requireVerifiedTaxId && !params.hasVerifiedTaxId) {
        continue;
      }

      // Reverse charge scenario
      if (rule.isB2BReverseChargeEligible && isCrossBorder && isB2B && params.hasVerifiedTaxId) {
        return {
          ruleId: rule.id,
          ruleName: rule.name,
          taxRateId: rule.taxRateId,
          isReverseCharge: true,
          reverseChargeNote: 'B2B Reverse Charge applies: Tax to be accounted for by the customer under local provisions.',
          isExempt: false,
        };
      }

      // Normal matched rule
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        taxRateId: rule.taxRateId,
        isReverseCharge: false,
        isExempt: false,
      };
    }

    return null;
  }

  async listRules(filter?: { jurisdictionId?: string; customerType?: string; isActive?: boolean }) {
    const where: any = {};
    if (filter?.jurisdictionId) where.jurisdictionId = filter.jurisdictionId;
    if (filter?.customerType) where.customerType = filter.customerType;
    if (filter?.isActive !== undefined) where.isActive = filter.isActive;

    return this.prisma.taxRule.findMany({
      where,
      include: {
        jurisdiction: true,
        taxRate: true,
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getRuleById(id: string) {
    const item = await this.prisma.taxRule.findUnique({
      where: { id },
      include: { jurisdiction: true, taxRate: true },
    });
    if (!item) {
      throw new NotFoundException(`Tax rule '${id}' not found`);
    }
    return item;
  }
}
