import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateTaxConfigDto } from '../dto/billing.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SaasTaxService implements OnModuleInit {
  private readonly logger = new Logger(SaasTaxService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedDefaultTaxes();
  }

  async seedDefaultTaxes(): Promise<void> {
    try {
      const count = await this.prisma.saasTaxConfiguration.count();
      if (count > 0) return;

      const defaults = [
        { countryCode: 'NG', taxName: 'VAT', taxRate: 7.5, isInclusive: false },
        { countryCode: 'GB', taxName: 'VAT', taxRate: 20.0, isInclusive: false },
        { countryCode: 'US', taxName: 'Sales Tax', taxRate: 7.25, isInclusive: false },
        { countryCode: 'ZA', taxName: 'VAT', taxRate: 15.0, isInclusive: false },
        { countryCode: 'GH', taxName: 'VAT', taxRate: 15.0, isInclusive: false },
        { countryCode: 'KE', taxName: 'VAT', taxRate: 16.0, isInclusive: false },
        { countryCode: 'DE', taxName: 'MwSt', taxRate: 19.0, isInclusive: false },
      ];

      for (const d of defaults) {
        await this.prisma.saasTaxConfiguration.create({
          data: {
            countryCode: d.countryCode,
            taxName: d.taxName,
            taxRate: new Prisma.Decimal(d.taxRate),
            isInclusive: d.isInclusive,
            isActive: true,
          },
        });
      }

      this.logger.log('Seeded default SaaS tax configurations');
    } catch (e: any) {
      this.logger.warn(`Could not seed default taxes: ${e.message}`);
    }
  }

  async createTaxConfig(dto: CreateTaxConfigDto) {
    return this.prisma.saasTaxConfiguration.create({
      data: {
        countryCode: dto.countryCode.toUpperCase(),
        stateOrProvince: dto.stateOrProvince?.toUpperCase() || null,
        taxName: dto.taxName,
        taxRate: new Prisma.Decimal(dto.taxRate),
        isInclusive: dto.isInclusive ?? false,
        taxRegistrationNumber: dto.taxRegistrationNumber || null,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async listTaxConfigs() {
    return this.prisma.saasTaxConfiguration.findMany({
      orderBy: { countryCode: 'asc' },
    });
  }

  async getTaxForCountry(countryCode?: string, stateOrProvince?: string) {
    if (!countryCode) return null;

    let tax = null;
    if (stateOrProvince) {
      tax = await this.prisma.saasTaxConfiguration.findFirst({
        where: {
          countryCode: countryCode.toUpperCase(),
          stateOrProvince: stateOrProvince.toUpperCase(),
          isActive: true,
        },
      });
    }

    if (!tax) {
      tax = await this.prisma.saasTaxConfiguration.findFirst({
        where: {
          countryCode: countryCode.toUpperCase(),
          isActive: true,
        },
      });
    }

    return tax;
  }

  calculateTax(subtotal: number, taxRatePercentage: number): {
    taxRate: number;
    taxAmount: number;
    totalAmount: number;
  } {
    const rate = Number(taxRatePercentage) || 0;
    const taxAmount = Number(((subtotal * rate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    return {
      taxRate: rate,
      taxAmount,
      totalAmount,
    };
  }
}
