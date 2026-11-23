import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import {
  QuotationStatus,
  DISCOUNT_THRESHOLDS,
} from '@flowreach/shared';
import {
  CreateQuotationDto,
  UpdateQuotationDto,
  QueryQuotationsDto,
  CreateQuotationItemDto,
} from '../dto/sales.dto';

export interface CalculatedFinancialTotals {
  subtotal: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  discountPercent: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  grandTotal: Prisma.Decimal;
  items: Array<{
    productId?: string;
    description: string;
    quantity: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    discountPercent: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
  }>;
}

@Injectable()
export class SalesQuotationService {
  private readonly logger = new Logger(SalesQuotationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * EXACT DECIMAL FINANCIAL CALCULATOR
   * Strictly uses Prisma.Decimal (Decimal.js) for all monetary calculations.
   * Floating-point arithmetic is prohibited.
   */
  calculateTotals(
    items: CreateQuotationItemDto[],
    overallDiscountPercent: number = 0,
  ): CalculatedFinancialTotals {
    let subtotal = new Prisma.Decimal(0);
    let totalTax = new Prisma.Decimal(0);
    let totalLineDiscount = new Prisma.Decimal(0);

    const calculatedItems = items.map((item) => {
      const qty = new Prisma.Decimal(item.quantity || 1);
      const price = new Prisma.Decimal(item.unitPrice || 0);
      const discPct = new Prisma.Decimal(item.discountPercent || 0);
      const taxRate = new Prisma.Decimal(item.taxRate || 0);

      // Raw Line Amount = quantity * unitPrice
      const rawLine = qty.times(price);
      subtotal = subtotal.plus(rawLine);

      // Item discount = rawLine * (discPct / 100)
      const lineDisc = rawLine.times(discPct.dividedBy(100));
      totalLineDiscount = totalLineDiscount.plus(lineDisc);

      // Net Line Amount after item discount
      const netLine = rawLine.minus(lineDisc);

      // Tax for line = netLine * (taxRate / 100)
      const lineTax = netLine.times(taxRate.dividedBy(100));
      totalTax = totalTax.plus(lineTax);

      // Line Total = netLine
      const lineTotal = netLine;

      return {
        productId: item.productId,
        description: item.description,
        quantity: qty,
        unitPrice: price,
        discountPercent: discPct,
        taxRate,
        lineTotal,
      };
    });

    // Overall discount applied to remaining net subtotal
    const overallDiscPct = new Prisma.Decimal(overallDiscountPercent || 0);
    const netBeforeOverall = subtotal.minus(totalLineDiscount);
    const overallDiscAmt = netBeforeOverall.times(overallDiscPct.dividedBy(100));

    const totalDiscountAmount = totalLineDiscount.plus(overallDiscAmt);

    // Calculate effective aggregate discount percentage
    let effectiveDiscountPercent = new Prisma.Decimal(0);
    if (subtotal.greaterThan(0)) {
      effectiveDiscountPercent = totalDiscountAmount
        .dividedBy(subtotal)
        .times(100);
    }

    // Grand Total = (Subtotal - Total Discounts) + Taxes
    const grandTotal = subtotal.minus(totalDiscountAmount).plus(totalTax);

    return {
      subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
      discountAmount: new Prisma.Decimal(totalDiscountAmount.toFixed(2)),
      discountPercent: new Prisma.Decimal(effectiveDiscountPercent.toFixed(2)),
      taxAmount: new Prisma.Decimal(totalTax.toFixed(2)),
      grandTotal: new Prisma.Decimal(grandTotal.toFixed(2)),
      items: calculatedItems,
    };
  }

  /**
   * Create a new sales quotation with exact decimal arithmetic
   */
  async createQuotation(
    organisationId: string,
    createdById: string,
    dto: CreateQuotationDto,
  ) {
    // 1. Verify opportunity
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: dto.opportunityId, organisationId },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${dto.opportunityId} not found`);
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Quotation must contain at least one line item');
    }

    // 2. Perform exact decimal calculations
    const totals = this.calculateTotals(dto.items, dto.discountPercent);

    // 3. Check discount governance thresholds
    const effDiscount = totals.discountPercent.toNumber();
    let initialStatus = QuotationStatus.DRAFT;
    let requiresApproval = false;

    if (effDiscount > DISCOUNT_THRESHOLDS.MAX_SALESPERSON_DISCOUNT_PERCENT) {
      initialStatus = QuotationStatus.PENDING_APPROVAL;
      requiresApproval = true;
    }

    // 4. Generate unique quotation number
    const count = await this.prisma.salesQuotation.count({ where: { organisationId } });
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    // 5. Create Quotation in Database
    const quotation = await this.prisma.salesQuotation.create({
      data: {
        organisationId,
        opportunityId: dto.opportunityId,
        proposalId: dto.proposalId || null,
        quotationNumber: quoteNumber,
        versionNumber: 1,
        status: initialStatus,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        discountPercent: totals.discountPercent,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        currency: dto.currency || opp.currency || 'USD',
        validUntil: dto.validUntil ? new Date(dto.validUntil) : new Date(Date.now() + 30 * 24 * 3600 * 1000),
        paymentTerms: dto.paymentTerms || '30_days_net',
        deliveryTerms: dto.deliveryTerms || null,
        notes: dto.notes || null,
        createdById,
        items: {
          create: totals.items.map((it) => ({
            productId: it.productId || null,
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent,
            taxRate: it.taxRate,
            lineTotal: it.lineTotal,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    // 6. If discount threshold exceeded, create formal SalesDiscountRequest
    if (requiresApproval) {
      await this.prisma.salesDiscountRequest.create({
        data: {
          organisationId,
          quotationId: quotation.id,
          originalPrice: totals.subtotal,
          proposedPrice: totals.grandTotal,
          discountPercent: totals.discountPercent,
          reason: dto.notes || `Discount of ${effDiscount.toFixed(1)}% exceeds representative authority limit (${DISCOUNT_THRESHOLDS.MAX_SALESPERSON_DISCOUNT_PERCENT}%).`,
          status: 'pending',
          requestedById: createdById,
        },
      });
      this.logger.log(`Discount request auto-created for Quotation ${quotation.quotationNumber} (${effDiscount.toFixed(1)}%)`);
    }

    // 7. Update Opportunity estimated value to match approved/draft quote grand total
    await this.prisma.salesOpportunity.update({
      where: { id: dto.opportunityId },
      data: { estimatedValue: totals.grandTotal },
    });

    return quotation;
  }

  /**
   * List quotations with filtering
   */
  async getQuotations(organisationId: string, query: QueryQuotationsDto) {
    const where: Prisma.SalesQuotationWhereInput = { organisationId };

    if (query.opportunityId) where.opportunityId = query.opportunityId;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { quotationNumber: { contains: query.search, mode: 'insensitive' } },
        { notes: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.salesQuotation.findMany({
        where,
        include: {
          items: true,
          opportunity: { select: { id: true, name: true, lead: { select: { id: true, businessName: true } } } },
          createdByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          approvedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          discountRequests: { where: { status: 'pending' } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.salesQuotation.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get Quotation by ID
   */
  async getQuotationById(organisationId: string, quotationId: string) {
    const quote = await this.prisma.salesQuotation.findFirst({
      where: { id: quotationId, organisationId },
      include: {
        items: { include: { product: true } },
        opportunity: {
          include: {
            lead: true,
            stage: true,
          },
        },
        proposal: true,
        createdByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        approvedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        discountRequests: {
          include: {
            requestedByUser: { select: { id: true, firstName: true, lastName: true } },
            approvedByUser: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!quote) {
      throw new NotFoundException(`Quotation ${quotationId} not found`);
    }

    return quote;
  }

  /**
   * Revise an existing quotation (Immutability Pattern):
   * Marks previous version as 'revised' and creates new version (v+1)
   */
  async reviseQuotation(
    organisationId: string,
    userId: string,
    quotationId: string,
    dto: CreateQuotationDto,
  ) {
    const existing = await this.getQuotationById(organisationId, quotationId);

    // Mark existing as revised
    await this.prisma.salesQuotation.update({
      where: { id: quotationId },
      data: { status: QuotationStatus.REVISED },
    });

    // Calculate new totals
    const totals = this.calculateTotals(dto.items, dto.discountPercent);

    const effDiscount = totals.discountPercent.toNumber();
    let initialStatus = QuotationStatus.DRAFT;
    let requiresApproval = false;

    if (effDiscount > DISCOUNT_THRESHOLDS.MAX_SALESPERSON_DISCOUNT_PERCENT) {
      initialStatus = QuotationStatus.PENDING_APPROVAL;
      requiresApproval = true;
    }

    const newVersionNumber = existing.versionNumber + 1;
    const baseNumber = existing.quotationNumber.split('-v')[0];
    const newQuoteNumber = `${baseNumber}-v${newVersionNumber}`;

    const newQuotation = await this.prisma.salesQuotation.create({
      data: {
        organisationId,
        opportunityId: existing.opportunityId,
        proposalId: dto.proposalId || existing.proposalId,
        quotationNumber: newQuoteNumber,
        versionNumber: newVersionNumber,
        status: initialStatus,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        discountPercent: totals.discountPercent,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        currency: dto.currency || existing.currency,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : existing.validUntil,
        paymentTerms: dto.paymentTerms || existing.paymentTerms,
        deliveryTerms: dto.deliveryTerms || existing.deliveryTerms,
        notes: dto.notes || existing.notes,
        createdById: userId,
        items: {
          create: totals.items.map((it) => ({
            productId: it.productId || null,
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent,
            taxRate: it.taxRate,
            lineTotal: it.lineTotal,
          })),
        },
      },
      include: { items: true },
    });

    if (requiresApproval) {
      await this.prisma.salesDiscountRequest.create({
        data: {
          organisationId,
          quotationId: newQuotation.id,
          originalPrice: totals.subtotal,
          proposedPrice: totals.grandTotal,
          discountPercent: totals.discountPercent,
          reason: dto.notes || `Revision v${newVersionNumber} discount exceeds representative threshold.`,
          status: 'pending',
          requestedById: userId,
        },
      });
    }

    return newQuotation;
  }

  /**
   * Approve a quotation (Governance workflow)
   */
  async approveQuotation(organisationId: string, approvedById: string, quotationId: string) {
    const quote = await this.getQuotationById(organisationId, quotationId);

    if (quote.status !== QuotationStatus.PENDING_APPROVAL && quote.status !== QuotationStatus.DRAFT) {
      throw new BadRequestException(`Quotation in status "${quote.status}" cannot be approved.`);
    }

    const updated = await this.prisma.salesQuotation.update({
      where: { id: quotationId },
      data: {
        status: QuotationStatus.APPROVED,
        approvedById,
        approvedAt: new Date(),
      },
    });

    // Mark any pending discount requests as approved
    await this.prisma.salesDiscountRequest.updateMany({
      where: { quotationId, status: 'pending' },
      data: {
        status: 'approved',
        approvedById,
        decidedAt: new Date(),
        decisionNotes: 'Approved via quotation governance review.',
      },
    });

    return updated;
  }

  /**
   * Mark quotation as accepted by customer
   */
  async acceptQuotation(organisationId: string, quotationId: string) {
    const quote = await this.getQuotationById(organisationId, quotationId);

    if (quote.status !== QuotationStatus.APPROVED && quote.status !== QuotationStatus.SENT) {
      throw new BadRequestException(`Only approved or sent quotations can be marked as accepted.`);
    }

    const updated = await this.prisma.salesQuotation.update({
      where: { id: quotationId },
      data: {
        status: QuotationStatus.ACCEPTED,
      },
    });

    return updated;
  }
}
