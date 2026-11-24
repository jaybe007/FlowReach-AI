import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class GlobalTaxComplianceService {
  private readonly logger = new Logger(GlobalTaxComplianceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Configure or update a jurisdiction tax rule
   */
  async createTaxRule(
    jurisdictionCode: string,
    taxName: string,
    taxRate: number,
    isInclusive: boolean = false,
    taxIdType?: string,
    requiresTaxId: boolean = false,
  ) {
    const rule = await this.prisma.globalTaxRule.upsert({
      where: { jurisdictionCode: jurisdictionCode.toUpperCase() },
      create: {
        jurisdictionCode: jurisdictionCode.toUpperCase(),
        taxName,
        taxRate: new Prisma.Decimal(taxRate),
        isInclusive,
        taxIdType,
        requiresTaxId,
        isActive: true,
      },
      update: {
        taxName,
        taxRate: new Prisma.Decimal(taxRate),
        isInclusive,
        taxIdType,
        requiresTaxId,
        isActive: true,
      },
    });

    this.logger.log(`Configured Tax Rule: ${rule.jurisdictionCode} [${rule.taxName}] at ${rule.taxRate}%`);
    return rule;
  }

  /**
   * Calculate tax breakdown for a transaction
   */
  async calculateTax(jurisdictionCode: string, subtotal: number, customerTaxId?: string) {
    const rule = await this.prisma.globalTaxRule.findUnique({
      where: { jurisdictionCode: jurisdictionCode.toUpperCase() },
    });

    if (!rule || !rule.isActive) {
      return {
        subtotal,
        taxAmount: 0.0,
        total: subtotal,
        taxName: 'None',
        taxRate: 0.0,
        isExempt: false,
        jurisdictionCode,
      };
    }

    // Check for tax exemption if customer provided a validated business Tax ID
    const isExempt = !!customerTaxId && customerTaxId.trim().length > 5;
    if (isExempt) {
      return {
        subtotal,
        taxAmount: 0.0,
        total: subtotal,
        taxName: rule.taxName,
        taxRate: 0.0,
        isExempt: true,
        customerTaxId,
        jurisdictionCode,
      };
    }

    const rate = Number(rule.taxRate);
    let taxAmount = 0.0;
    let total = subtotal;

    if (rule.isInclusive) {
      // Tax is included inside price: Tax = Total - (Total / (1 + rate/100))
      taxAmount = Math.round((subtotal - subtotal / (1.0 + rate / 100.0)) * 100) / 100;
      total = subtotal;
    } else {
      // Tax added on top: Tax = subtotal * (rate / 100)
      taxAmount = Math.round(((subtotal * rate) / 100.0) * 100) / 100;
      total = Math.round((subtotal + taxAmount) * 100) / 100;
    }

    return {
      subtotal,
      taxAmount,
      total,
      taxName: rule.taxName,
      taxRate: rate,
      isInclusive: rule.isInclusive,
      isExempt: false,
      jurisdictionCode,
    };
  }

  /**
   * List all configured jurisdiction tax rules
   */
  async listTaxRules() {
    return this.prisma.globalTaxRule.findMany({
      orderBy: { jurisdictionCode: 'asc' },
    });
  }
}
