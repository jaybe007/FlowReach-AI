// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: MULTI-CURRENCY PRICE BOOK SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { Prisma } from '@prisma/client';
import {
  COMMERCIAL_STATUS,
  CURRENCY_METADATA,
  SupportedCurrency,
  COMMERCIAL_DOMAIN_EVENTS,
} from '@flowreach/shared';
import { CreatePriceDto, UpdatePriceDto } from '../dto/commercial-catalogue.dto';

@Injectable()
export class CommercialPriceBookService {
  private readonly logger = new Logger(CommercialPriceBookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Helper: validates currency and calculates integer minor units and formatted display string.
   */
  public computePriceFinancials(
    currency: SupportedCurrency,
    amountDecimal: number,
    billingInterval: string,
  ): {
    amountMinorUnits: bigint;
    amountDecimalFormatted: Prisma.Decimal;
    displayFormatted: string;
  } {
    const meta = CURRENCY_METADATA[currency];
    if (!meta) {
      throw new BadRequestException(
        `Unsupported ISO currency code: "${currency}". Supported: ${Object.keys(CURRENCY_METADATA).join(', ')}`,
      );
    }

    if (amountDecimal < 0) {
      throw new BadRequestException('Price amount cannot be negative.');
    }

    // Multiply decimal by minorUnitMultiplier (e.g. 100 for cents/kobo) and round to avoid float inaccuracy
    const minorUnits = Math.round(amountDecimal * meta.minorUnitMultiplier);
    const amountMinorUnits = BigInt(minorUnits);
    const amountDecimalFormatted = new Prisma.Decimal(amountDecimal.toFixed(meta.decimalPlaces));

    // Formatted display representation
    const formattedAmount = amountDecimal.toLocaleString('en-US', {
      minimumFractionDigits: meta.decimalPlaces,
      maximumFractionDigits: meta.decimalPlaces,
    });
    const intervalMap: Record<string, string> = {
      monthly: 'month',
      annual: 'year',
      quarterly: 'quarter',
      one_time: '',
    };
    const suffix =
      intervalMap[billingInterval] !== undefined
        ? intervalMap[billingInterval]
        : billingInterval.replace('_', ' ');
    const intervalSuffix = suffix ? ` / ${suffix}` : '';
    const displayFormatted = `${meta.symbol}${formattedAmount}${intervalSuffix}`;

    return {
      amountMinorUnits,
      amountDecimalFormatted,
      displayFormatted,
    };
  }

  /**
   * Creates a multi-currency price book entry for a plan or add-on.
   */
  async createPrice(dto: CreatePriceDto, userId?: string) {
    if (!dto.planId && !dto.addonId) {
      throw new BadRequestException('A price must reference either a planId or an addonId.');
    }

    const market = (dto.market || 'GLOBAL').toUpperCase();
    const currency = dto.currency.toUpperCase() as SupportedCurrency;
    const billingInterval = dto.billingInterval.toLowerCase() as any;

    // Check for ambiguous duplicate active price
    const existingActive = await this.prisma.commercialPrice.findFirst({
      where: {
        planId: dto.planId || null,
        addonId: dto.addonId || null,
        currency,
        billingInterval,
        market,
        status: COMMERCIAL_STATUS.ACTIVE,
      },
    });

    if (existingActive) {
      throw new ConflictException(
        `An active price already exists for ${dto.planId ? `plan "${dto.planId}"` : `addon "${dto.addonId}"`} in ${currency} (${billingInterval}, market: ${market}). Retire or update the existing price first.`,
      );
    }

    const { amountMinorUnits, amountDecimalFormatted, displayFormatted } =
      this.computePriceFinancials(currency, dto.amountDecimal, billingInterval);

    const price = await this.prisma.commercialPrice.create({
      data: {
        planId: dto.planId || null,
        addonId: dto.addonId || null,
        currency,
        billingInterval,
        amountMinorUnits,
        amountDecimal: amountDecimalFormatted,
        displayFormatted: dto.displayFormatted || displayFormatted,
        status: dto.status || COMMERCIAL_STATUS.ACTIVE,
        market,
        effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : new Date(),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        isPublic: dto.isPublic !== undefined ? dto.isPublic : true,
        metadata: dto.metadata || {},
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPrice',
      resourceId: price.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRICE_CREATED,
        currency: price.currency,
        amount: price.amountDecimal.toString(),
        interval: price.billingInterval,
        market: price.market,
      },
    });

    this.logger.log(`Created price ${price.id}: ${displayFormatted} (Market: ${market})`);
    return this.serializePrice(price);
  }

  /**
   * Updates an existing price entry.
   */
  async updatePrice(id: string, dto: UpdatePriceDto, userId?: string) {
    const price = await this.prisma.commercialPrice.findUnique({ where: { id } });
    if (!price) {
      throw new NotFoundException(`Commercial price "${id}" not found.`);
    }

    const data: Prisma.CommercialPriceUpdateInput = {};

    if (dto.amountDecimal !== undefined) {
      const { amountMinorUnits, amountDecimalFormatted, displayFormatted } =
        this.computePriceFinancials(
          price.currency as SupportedCurrency,
          dto.amountDecimal,
          price.billingInterval,
        );
      data.amountMinorUnits = amountMinorUnits;
      data.amountDecimal = amountDecimalFormatted;
      data.displayFormatted = dto.displayFormatted || displayFormatted;
    } else if (dto.displayFormatted !== undefined) {
      data.displayFormatted = dto.displayFormatted;
    }

    if (dto.status !== undefined) data.status = dto.status;
    if (dto.effectiveTo !== undefined) data.effectiveTo = dto.effectiveTo ? new Date(dto.effectiveTo) : null;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;
    if (dto.metadata !== undefined) data.metadata = dto.metadata;
    data.updatedAt = new Date();

    const updated = await this.prisma.commercialPrice.update({
      where: { id },
      data,
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPrice',
      resourceId: updated.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRICE_UPDATED,
        changes: dto,
      },
    });

    return this.serializePrice(updated);
  }

  /**
   * Retires a price safely, marking status as RETIRED and setting effectiveTo timestamp.
   * Preserves historical subscription references without destructive deletion.
   */
  async retirePrice(id: string, userId?: string) {
    const price = await this.prisma.commercialPrice.findUnique({ where: { id } });
    if (!price) {
      throw new NotFoundException(`Commercial price "${id}" not found.`);
    }

    const retired = await this.prisma.commercialPrice.update({
      where: { id },
      data: {
        status: COMMERCIAL_STATUS.RETIRED,
        effectiveTo: new Date(),
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId: 'global',
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialPrice',
      resourceId: retired.id,
      details: {
        event: COMMERCIAL_DOMAIN_EVENTS.COMMERCIAL_PRICE_RETIRED,
        planId: retired.planId,
        addonId: retired.addonId,
      },
    });

    return this.serializePrice(retired);
  }

  /**
   * Retrieves active prices for a plan or addon filtered by currency and market.
   */
  async getActivePrices(target: { planId?: string; addonId?: string; currency?: string; market?: string }) {
    const where: any = {
      status: COMMERCIAL_STATUS.ACTIVE,
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gt: new Date() } },
      ],
    };

    if (target.planId) where.planId = target.planId;
    if (target.addonId) where.addonId = target.addonId;
    if (target.currency) where.currency = target.currency.toUpperCase();
    if (target.market) where.market = target.market.toUpperCase();

    const prices = await this.prisma.commercialPrice.findMany({
      where,
      orderBy: [{ currency: 'asc' }, { billingInterval: 'asc' }],
    });

    return prices.map((p) => this.serializePrice(p));
  }

  /**
   * Serializes BigInt and Prisma Decimal values to JSON-friendly representation.
   */
  public serializePrice(price: any) {
    return {
      ...price,
      amountMinorUnits: price.amountMinorUnits?.toString(),
      amountDecimal: Number(price.amountDecimal),
    };
  }
}
