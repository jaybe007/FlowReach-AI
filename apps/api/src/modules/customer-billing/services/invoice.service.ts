// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: INVOICE LIFECYCLE & NUMBERING ENGINE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxCalculationService } from '../../tax/services/tax-calculation.service';
import { TaxReportingService } from '../../tax/services/tax-reporting.service';
import {
  CreateInvoiceDto,
  QueryInvoicesDto,
  VoidInvoiceDto,
} from '../dto/customer-billing.dto';
import {
  INVOICE_STATUS,
  InvoiceStatusType,
  VALID_INVOICE_TRANSITIONS,
  INVOICE_LINE_ITEM_TYPE,
  BILLING_AUDIT_ACTION,
  TAX_CUSTOMER_TYPE,
  TAX_CALCULATION_SOURCE,
  toMinorUnits,
  toDecimalUnits,
  formatMonetaryAmount,
  multiplyMinorUnitsByQuantity,
} from '@flowreach/shared';

export function canonicalizeJson(obj: any): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return '[' + obj.map(canonicalizeJson).join(',') + ']';
  }
  const keys = Object.keys(obj).sort();
  const pairs = keys.map((key) => `${JSON.stringify(key)}:${canonicalizeJson(obj[key])}`);
  return '{' + pairs.join(',') + '}';
}

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly taxCalculationService?: TaxCalculationService,
    @Optional() private readonly taxReportingService?: TaxReportingService,
  ) {}

  /**
   * Generates a concurrency-safe unique invoice number for the organisation.
   * Format: PREFIX-YEAR-SEQUENCE (e.g. INV-2026-000001)
   */
  async generateInvoiceNumber(organisationId: string, prefix = 'INV'): Promise<string> {
    const year = new Date().getFullYear();

    const sequence = await this.prisma.invoiceSequence.upsert({
      where: {
        organisationId_prefix_year: {
          organisationId,
          prefix,
          year,
        },
      },
      update: {
        currentNumber: { increment: 1 },
      },
      create: {
        organisationId,
        prefix,
        year,
        currentNumber: 1,
        padding: 6,
      },
    });

    const paddedNum = String(sequence.currentNumber).padStart(sequence.padding, '0');
    return `${prefix}-${year}-${paddedNum}`;
  }

  /**
   * Creates a draft or issued invoice with exact minor-unit financial calculations.
   */
  async createInvoice(
    dto: CreateInvoiceDto,
    organisationId: string,
    actorId?: string,
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: { billingProfile: true },
    });
    if (!org) {
      throw new NotFoundException(`Organisation ${organisationId} not found`);
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('At least one invoice line item is required');
    }

    const currency = (dto.currency || org.billingProfile?.currency || 'USD').toUpperCase();
    const invoiceNumber = await this.generateInvoiceNumber(organisationId, 'INV');

    // Calculate line items in exact minor units (zero floating-point arithmetic)
    let subtotalMinor = BigInt(0);
    let totalDiscountMinor = BigInt(0);

    const processedItems = dto.items.map((item) => {
      const quantityDecimal = item.quantity;
      const unitPriceMinor = toMinorUnits(item.unitPriceDecimal, currency);

      // Pure string-parsed BigInt quantity multiplication (zero IEEE-754 float drift)
      const amountMinor = multiplyMinorUnitsByQuantity(unitPriceMinor, quantityDecimal);
      const amountDecimal = toDecimalUnits(amountMinor, currency);

      const itemDiscountMinor = item.discountDecimal
        ? toMinorUnits(item.discountDecimal, currency)
        : BigInt(0);

      subtotalMinor += amountMinor;
      totalDiscountMinor += itemDiscountMinor;

      return {
        description: item.description,
        quantity: new Prisma.Decimal(quantityDecimal),
        unitPrice: new Prisma.Decimal(item.unitPriceDecimal),
        amount: new Prisma.Decimal(amountDecimal),
        itemType: item.itemType || INVOICE_LINE_ITEM_TYPE.SUBSCRIPTION_PLAN,
        unitPriceMinorUnits: unitPriceMinor,
        amountMinorUnits: amountMinor,
        discountMinorUnits: itemDiscountMinor,
        taxCategoryId: item.taxCategoryId || item.metadata?.taxCategoryId || null,
        taxRateDecimal: new Prisma.Decimal(0),
        taxMinorUnits: BigInt(0),
        metadata: {
          ...(item.metadata || {}),
          ...(item.isTaxInclusive !== undefined ? { isTaxInclusive: item.isTaxInclusive } : {}),
        },
      };
    });

    // Dynamic automated tax calculation via TaxCalculationService (Phase 22, Stage 7/7.10)
    let taxMinor = BigInt(0);
    let taxCalculationId: string | null = null;
    let isTaxInclusive = dto.isTaxInclusive ?? false;
    let totalMinor: bigint | null = null;
    const customerCountry = org.billingProfile?.country || 'US';
    const taxRegistrationNumber = org.billingProfile?.taxId || null;
    // Seller tax registration MUST come from verified configuration — never a fabricated placeholder
    const sellerTaxRegistrationNumber = process.env.SELLER_TAX_REGISTRATION_NUMBER?.trim() || null;

    if (this.taxCalculationService) {
      try {
        const calcResult = await this.taxCalculationService.calculateTax(
          {
            organisationId,
            currency,
            customerCountryCode: customerCountry,
            customerStateOrProvince: org.billingProfile?.stateOrRegion || undefined,
            customerPostalCode: org.billingProfile?.postalCode || undefined,
            customerTaxId: taxRegistrationNumber || undefined,
            customerType: TAX_CUSTOMER_TYPE.BUSINESS_B2B,
            isTaxInclusive,
            discountAfterTax: dto.discountAfterTax ?? false,
            sourceType: TAX_CALCULATION_SOURCE.INVOICE_INITIAL,
            sourceId: invoiceNumber,
            lines: dto.items.map((item, idx) => ({
              itemId: `line-${idx + 1}`,
              description: item.description,
              itemType: item.itemType,
              taxCategoryId: item.taxCategoryId || item.metadata?.taxCategoryId,
              isTaxInclusive: item.isTaxInclusive,
              quantity: item.quantity,
              unitPriceDecimal: item.unitPriceDecimal,
              unitPriceMinorUnits: processedItems[idx].unitPriceMinorUnits,
              amountMinorUnits: processedItems[idx].amountMinorUnits,
              discountMinorUnits: processedItems[idx].discountMinorUnits,
            })),
          },
          { persist: true, actorId },
        );

        taxMinor = calcResult.taxMinorUnits;
        taxCalculationId = calcResult.calculationId || null;
        isTaxInclusive = calcResult.isTaxInclusive;
        totalMinor = calcResult.totalMinorUnits;

        // Reconcile per-item tax fields directly onto SaasInvoiceItem records
        if (calcResult.lines && calcResult.lines.length === processedItems.length) {
          for (let i = 0; i < processedItems.length; i++) {
            processedItems[i].taxRateDecimal = new Prisma.Decimal(
              calcResult.lines[i].taxRatePercentage ?? 0,
            );
            processedItems[i].taxMinorUnits = calcResult.lines[i].taxMinorUnits ?? BigInt(0);
          }
        }
      } catch (taxErr: any) {
        this.logger.warn(`Tax calculation fallback: ${taxErr.message}`);
      }
    }

    const subtotalAfterDiscountMinor = subtotalMinor > totalDiscountMinor
      ? subtotalMinor - totalDiscountMinor
      : BigInt(0);
    // Use reconciled totalMinor from TaxCalculationService when available (handles inclusive, exclusive & mixed)
    const reconciledTotalMinor =
      totalMinor !== null
        ? totalMinor
        : isTaxInclusive
          ? subtotalAfterDiscountMinor
          : subtotalAfterDiscountMinor + taxMinor;

    const subtotalDecimal = toDecimalUnits(subtotalMinor, currency);
    const discountDecimal = toDecimalUnits(totalDiscountMinor, currency);
    const taxDecimal = toDecimalUnits(taxMinor, currency);
    const totalDecimal = toDecimalUnits(reconciledTotalMinor, currency);

    const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const periodStart = dto.billingPeriodStart ? new Date(dto.billingPeriodStart) : null;
    const periodEnd = dto.billingPeriodEnd ? new Date(dto.billingPeriodEnd) : null;

    const invoice = await this.prisma.saasInvoice.create({
      data: {
        invoiceNumber,
        organisationId,
        subscriptionId: dto.subscriptionId || null,
        status: INVOICE_STATUS.DRAFT,
        type: 'subscription',
        currency,
        subtotal: new Prisma.Decimal(subtotalDecimal),
        discountAmount: new Prisma.Decimal(discountDecimal),
        taxAmount: new Prisma.Decimal(taxDecimal),
        totalAmount: new Prisma.Decimal(totalDecimal),
        paidAmount: new Prisma.Decimal(0),
        subtotalMinorUnits: subtotalMinor,
        discountMinorUnits: totalDiscountMinor,
        taxMinorUnits: taxMinor,
        totalMinorUnits: reconciledTotalMinor,
        amountPaidMinorUnits: BigInt(0),
        balanceDueMinorUnits: reconciledTotalMinor,
        dueDate,
        billingPeriodStart: periodStart,
        billingPeriodEnd: periodEnd,
        notes: dto.notes,
        sourceEventType: dto.sourceEventType || 'MANUAL',
        sourceEventId: dto.sourceEventId || null,
        taxCalculationId,
        isTaxInclusive,
        billingAddress: {
          legalName: org.billingProfile?.legalName || org.name,
          email: org.billingProfile?.billingEmail || '',
          addressLine1: org.billingProfile?.addressLine1 || '',
          addressLine2: org.billingProfile?.addressLine2 || '',
          city: org.billingProfile?.city || '',
          stateOrRegion: org.billingProfile?.stateOrRegion || '',
          postalCode: org.billingProfile?.postalCode || '',
          country: customerCountry,
          taxId: taxRegistrationNumber || '',
          ...(sellerTaxRegistrationNumber ? { sellerTaxId: sellerTaxRegistrationNumber } : {}),
          purchaseOrderRef: dto.purchaseOrderRef || org.billingProfile?.purchaseOrderRef || '',
        },
        items: {
          create: processedItems,
        },
      },
      include: {
        items: true,
      },
    });

    if (this.taxReportingService && taxCalculationId && taxMinor > BigInt(0)) {
      try {
        await this.taxReportingService.recordTaxTransaction({
          organisationId,
          taxCalculationId,
          invoiceId: invoice.id,
          transactionType: 'INVOICED_TAX',
          currency,
          taxableAmountMinor: subtotalAfterDiscountMinor,
          taxAmountMinor: taxMinor,
          jurisdictionCode: customerCountry,
          notes: `Invoiced tax for ${invoice.invoiceNumber}`,
        });
      } catch (txErr: any) {
        this.logger.warn(`Could not record tax transaction for invoice ${invoice.id}: ${txErr.message}`);
      }
    }

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        invoiceId: invoice.id,
        action: BILLING_AUDIT_ACTION.INVOICE_CREATED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        newState: {
          invoiceNumber: invoice.invoiceNumber,
          totalMinorUnits: invoice.totalMinorUnits.toString(),
          currency: invoice.currency,
          itemCount: processedItems.length,
        },
        notes: `Invoice ${invoiceNumber} created in DRAFT status`,
      },
    });

    // If autoIssue requested, transition to ISSUED immediately
    if (dto.autoIssue) {
      return this.issueInvoice(invoice.id, organisationId, actorId);
    }

    return invoice;
  }

  /**
   * Issues a draft invoice, locks it, and generates an immutable snapshot with SHA-256 hash.
   */
  async issueInvoice(invoiceId: string, organisationId?: string, actorId?: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: true,
        organisation: {
          include: { billingProfile: true },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    if (organisationId && invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    if (invoice.status !== INVOICE_STATUS.DRAFT) {
      throw new BadRequestException(
        `Invoice ${invoice.invoiceNumber} is in status ${invoice.status}; only DRAFT invoices can be issued.`,
      );
    }

    const org = invoice.organisation;
    const profile = org.billingProfile;

    const snapshot = {
      invoiceNumber: invoice.invoiceNumber,
      organisationId: invoice.organisationId,
      organisationName: org.name,
      legalName: profile?.legalName || org.name,
      billingEmail: profile?.billingEmail || '',
      billingAddress: {
        addressLine1: profile?.addressLine1 || '',
        addressLine2: profile?.addressLine2 || '',
        city: profile?.city || '',
        stateOrRegion: profile?.stateOrRegion || '',
        postalCode: profile?.postalCode || '',
        country: profile?.country || 'US',
      },
      taxId: profile?.taxId || '',
      currency: invoice.currency,
      subtotalDecimal: Number(invoice.subtotal),
      subtotalMinorUnits: invoice.subtotalMinorUnits.toString(),
      discountDecimal: Number(invoice.discountAmount),
      discountMinorUnits: invoice.discountMinorUnits.toString(),
      taxDecimal: Number(invoice.taxAmount),
      taxMinorUnits: invoice.taxMinorUnits.toString(),
      totalDecimal: Number(invoice.totalAmount),
      totalMinorUnits: invoice.totalMinorUnits.toString(),
      dueDate: invoice.dueDate.toISOString(),
      issuedAt: new Date().toISOString(),
      items: invoice.items.map((it) => ({
        id: it.id,
        description: it.description,
        quantity: Number(it.quantity),
        unitPriceDecimal: Number(it.unitPrice),
        unitPriceMinorUnits: it.unitPriceMinorUnits.toString(),
        amountDecimal: Number(it.amount),
        amountMinorUnits: it.amountMinorUnits.toString(),
        itemType: it.itemType,
      })),
      issuer: {
        name: 'Cloud Current International Limited',
        platform: 'FlowReach AI',
        tagline: 'Discover. Connect. Automate. Grow.',
        supportEmail: 'billing@flowreach.ai',
      },
    };

    const canonicalString = canonicalizeJson(snapshot);
    const snapshotHash = crypto.createHash('sha256').update(canonicalString).digest('hex');

    const updated = await this.prisma.saasInvoice.update({
      where: { id: invoiceId },
      data: {
        status: INVOICE_STATUS.ISSUED,
        issuedAt: new Date(),
        immutableSnapshot: snapshot,
        snapshotHash,
      },
      include: {
        items: true,
        allocations: true,
        creditNotes: true,
      },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId: invoice.organisationId,
        invoiceId: invoice.id,
        action: BILLING_AUDIT_ACTION.INVOICE_ISSUED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: { status: INVOICE_STATUS.DRAFT },
        newState: {
          status: INVOICE_STATUS.ISSUED,
          snapshotHash,
          issuedAt: updated.issuedAt,
        },
        notes: `Invoice ${invoice.invoiceNumber} issued with cryptographic snapshot`,
      },
    });

    this.logger.log(`Invoice ${invoice.invoiceNumber} successfully issued with hash ${snapshotHash}`);
    return updated;
  }

  /**
   * Voids an unpaid or partially paid invoice. Fully paid invoices require a Credit Note.
   */
  async voidInvoice(
    invoiceId: string,
    reason: string,
    organisationId?: string,
    actorId?: string,
  ) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    if (organisationId && invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    const currentStatus = invoice.status as InvoiceStatusType;
    const allowedTransitions = VALID_INVOICE_TRANSITIONS[currentStatus] || [];

    if (!allowedTransitions.includes(INVOICE_STATUS.VOID)) {
      throw new BadRequestException(
        `Cannot void invoice in status ${invoice.status}. Valid target states: ${allowedTransitions.join(', ') || 'None'}`,
      );
    }

    if (invoice.status === INVOICE_STATUS.PAID) {
      throw new BadRequestException(
        'Cannot void a fully paid invoice. Adjustments must be issued through a Credit Note.',
      );
    }

    const updated = await this.prisma.saasInvoice.update({
      where: { id: invoiceId },
      data: {
        status: INVOICE_STATUS.VOID,
        voidedAt: new Date(),
        notes: invoice.notes ? `${invoice.notes}\nVoid Reason: ${reason}` : `Void Reason: ${reason}`,
      },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId: invoice.organisationId,
        invoiceId: invoice.id,
        action: BILLING_AUDIT_ACTION.INVOICE_VOIDED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: { status: invoice.status },
        newState: { status: INVOICE_STATUS.VOID, voidedAt: updated.voidedAt },
        notes: `Invoice ${invoice.invoiceNumber} voided. Reason: ${reason}`,
      },
    });

    return updated;
  }

  /**
   * Transitions an issued invoice to SENT after sending it to billing contacts.
   */
  async markInvoiceSent(invoiceId: string, actorId?: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) throw new NotFoundException(`Invoice ${invoiceId} not found`);

    if (invoice.status === INVOICE_STATUS.ISSUED) {
      return this.prisma.saasInvoice.update({
        where: { id: invoiceId },
        data: { status: INVOICE_STATUS.SENT },
      });
    }
    return invoice;
  }

  /**
   * Retrieves single invoice with full items, allocations, and credit notes.
   */
  async getInvoiceById(invoiceId: string, organisationId?: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: true,
        allocations: {
          include: {
            transaction: true,
          },
        },
        creditNotes: {
          include: {
            lineItems: true,
          },
        },
        documents: true,
        organisation: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    if (organisationId && invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    return invoice;
  }

  /**
   * Lists invoices for a specific organisation with filtering, searching, and pagination.
   */
  async listInvoices(organisationId: string, query: QueryInvoicesDto) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.SaasInvoiceWhereInput = {
      organisationId,
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.subscriptionId) {
      where.subscriptionId = query.subscriptionId;
    }

    if (query.search) {
      where.invoiceNumber = {
        contains: query.search,
        mode: 'insensitive',
      };
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.createdAt.lte = new Date(query.endDate);
      }
    }

    const [invoices, total] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          allocations: true,
          creditNotes: true,
        },
      }),
      this.prisma.saasInvoice.count({ where }),
    ]);

    return {
      invoices,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves high-level billing overview for the customer portal.
   */
  async getOverview(organisationId: string) {
    const [profile, activeSubscription, invoices, recentAllocations, contacts] = await Promise.all([
      this.prisma.billingProfile.findUnique({ where: { organisationId } }),
      this.prisma.saasSubscription.findFirst({
        where: { organisationId, status: { in: ['active', 'trialing', 'past_due'] } },
        include: { plan: true },
      }),
      this.prisma.saasInvoice.findMany({
        where: {
          organisationId,
          status: { notIn: [INVOICE_STATUS.DRAFT, INVOICE_STATUS.VOID, INVOICE_STATUS.CANCELLED] },
        },
        select: {
          totalMinorUnits: true,
          amountPaidMinorUnits: true,
          balanceDueMinorUnits: true,
          currency: true,
        },
      }),
      this.prisma.invoicePaymentAllocation.findMany({
        where: { organisationId, status: 'ALLOCATED' },
        take: 5,
        orderBy: { allocationDate: 'desc' },
        include: {
          invoice: { select: { invoiceNumber: true } },
          transaction: { select: { provider: true, transactionReference: true, currency: true } },
        },
      }),
      this.prisma.billingContact.findMany({
        where: { organisationId },
        orderBy: [{ isPrimary: 'desc' }],
      }),
    ]);

    // Aggregate balances per currency
    const balances: Record<string, { totalInvoiced: bigint; totalPaid: bigint; balanceDue: bigint }> = {};
    for (const inv of invoices) {
      const cur = inv.currency || 'USD';
      if (!balances[cur]) {
        balances[cur] = { totalInvoiced: BigInt(0), totalPaid: BigInt(0), balanceDue: BigInt(0) };
      }
      balances[cur].totalInvoiced += inv.totalMinorUnits;
      balances[cur].totalPaid += inv.amountPaidMinorUnits;
      balances[cur].balanceDue += inv.balanceDueMinorUnits;
    }

    const primaryCurrency = profile?.currency || activeSubscription?.currency || 'USD';
    const primaryBalance = balances[primaryCurrency] || {
      totalInvoiced: BigInt(0),
      totalPaid: BigInt(0),
      balanceDue: BigInt(0),
    };

    return {
      organisationId,
      profile,
      activeSubscription: activeSubscription
        ? {
            id: activeSubscription.id,
            planName: activeSubscription.plan.name,
            tier: activeSubscription.plan.category || activeSubscription.plan.code,
            status: activeSubscription.status,
            billingCycle: activeSubscription.billingCycle,
            currentPeriodEnd: activeSubscription.currentPeriodEnd,
            cancelAtPeriodEnd: activeSubscription.cancelAtPeriodEnd,
          }
        : null,
      primaryCurrency,
      totalInvoicedDecimal: toDecimalUnits(primaryBalance.totalInvoiced, primaryCurrency),
      totalPaidDecimal: toDecimalUnits(primaryBalance.totalPaid, primaryCurrency),
      balanceDueDecimal: toDecimalUnits(primaryBalance.balanceDue, primaryCurrency),
      balanceDueFormatted: formatMonetaryAmount(primaryBalance.balanceDue, primaryCurrency),
      recentAllocations,
      contacts,
    };
  }
}
