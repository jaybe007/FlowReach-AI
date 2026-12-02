// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CREDIT NOTE SERVICE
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
import { TaxReportingService } from '../../tax/services/tax-reporting.service';
import { CreateCreditNoteDto } from '../dto/customer-billing.dto';
import { canonicalizeJson } from './invoice.service';
import {
  CREDIT_NOTE_STATUS,
  INVOICE_STATUS,
  BILLING_AUDIT_ACTION,
  toMinorUnits,
  toDecimalUnits,
  multiplyMinorUnitsByQuantity,
  computeCumulativeProportionalMinorUnits,
  divideBigIntHalfUp,
} from '@flowreach/shared';

@Injectable()
export class CreditNoteService {
  private readonly logger = new Logger(CreditNoteService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly taxReportingService?: TaxReportingService,
  ) {}

  /**
   * Generates a concurrency-safe unique credit note number for the organisation.
   * Format: CN-YEAR-SEQUENCE (e.g. CN-2026-000001)
   */
  async generateCreditNoteNumber(organisationId: string, prefix = 'CN'): Promise<string> {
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
   * Creates and issues a formal Credit Note referencing an original invoice.
   */
  async createCreditNote(
    dto: CreateCreditNoteDto,
    organisationId: string,
    actorId?: string,
  ) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: dto.invoiceId },
      include: {
        creditNotes: true,
        items: true,
        organisation: { include: { billingProfile: true } },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Original invoice ${dto.invoiceId} not found`);
    }

    if (invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    if (invoice.status === INVOICE_STATUS.DRAFT || invoice.status === INVOICE_STATUS.VOID) {
      throw new BadRequestException(
        `Cannot issue a credit note against an invoice in status ${invoice.status}.`,
      );
    }

    const currency = invoice.currency;

    // Calculate credit amount
    let creditTotalMinor = BigInt(0);
    const lineItemCreates: Array<{
      description: string;
      quantity: Prisma.Decimal;
      unitPriceMinorUnits: bigint;
      amountMinorUnits: bigint;
      amountDecimal: Prisma.Decimal;
      originalInvoiceItemId?: string;
    }> = [];

    if (dto.items && dto.items.length > 0) {
      for (const item of dto.items) {
        const itemUnitPriceMinor = toMinorUnits(item.unitPriceDecimal, currency);
        const itemAmountMinor = multiplyMinorUnitsByQuantity(itemUnitPriceMinor, item.quantity);
        const itemAmountDecimal = toDecimalUnits(itemAmountMinor, currency);

        creditTotalMinor += itemAmountMinor;
        lineItemCreates.push({
          description: item.description,
          quantity: new Prisma.Decimal(item.quantity),
          unitPriceMinorUnits: itemUnitPriceMinor,
          amountMinorUnits: itemAmountMinor,
          amountDecimal: new Prisma.Decimal(itemAmountDecimal),
          originalInvoiceItemId: item.originalInvoiceItemId,
        });
      }
    } else if (dto.amountDecimal !== undefined) {
      creditTotalMinor = toMinorUnits(dto.amountDecimal, currency);
      const dec = toDecimalUnits(creditTotalMinor, currency);
      lineItemCreates.push({
        description: `Credit Adjustment: ${dto.reason}`,
        quantity: new Prisma.Decimal(1),
        unitPriceMinorUnits: creditTotalMinor,
        amountMinorUnits: creditTotalMinor,
        amountDecimal: new Prisma.Decimal(dec),
      });
    } else {
      // Default to full remaining creditable invoice amount
      const activeExistingTotal = (invoice.creditNotes || [])
        .filter((cn) => cn.status === CREDIT_NOTE_STATUS.ISSUED || cn.status === CREDIT_NOTE_STATUS.APPLIED)
        .reduce((sum, cn) => sum + BigInt(cn.totalMinorUnits), BigInt(0));
      creditTotalMinor =
        invoice.totalMinorUnits > activeExistingTotal
          ? invoice.totalMinorUnits - activeExistingTotal
          : BigInt(0);
      const dec = toDecimalUnits(creditTotalMinor, currency);
      lineItemCreates.push({
        description: `Full Credit Adjustment for Invoice ${invoice.invoiceNumber}`,
        quantity: new Prisma.Decimal(1),
        unitPriceMinorUnits: creditTotalMinor,
        amountMinorUnits: creditTotalMinor,
        amountDecimal: new Prisma.Decimal(dec),
      });
    }

    if (creditTotalMinor <= BigInt(0)) {
      throw new BadRequestException('Credit Note total amount must be strictly positive');
    }

    // Check maximum creditable amount AND maximum creditable tax on original invoice
    const activeCreditNotes = (invoice.creditNotes || []).filter(
      (cn) => cn.status === CREDIT_NOTE_STATUS.ISSUED || cn.status === CREDIT_NOTE_STATUS.APPLIED,
    );
    const existingCreditedMinor = activeCreditNotes.reduce(
      (sum, cn) => sum + BigInt(cn.totalMinorUnits),
      BigInt(0),
    );
    const existingCreditedTaxMinor = activeCreditNotes.reduce(
      (sum, cn) => sum + BigInt((cn as any).taxMinorUnits ?? 0),
      BigInt(0),
    );

    const maxCreditableMinor = invoice.totalMinorUnits - existingCreditedMinor;
    if (creditTotalMinor > maxCreditableMinor) {
      throw new BadRequestException(
        `Requested credit amount of ${toDecimalUnits(creditTotalMinor, currency)} exceeds maximum creditable amount of ${toDecimalUnits(maxCreditableMinor, currency)} on invoice ${invoice.invoiceNumber}.`,
      );
    }

    const creditNoteNumber = await this.generateCreditNoteNumber(organisationId, 'CN');
    const creditTotalDecimal = toDecimalUnits(creditTotalMinor, currency);

    // Exact tax reversal preserving historical invoice tax snapshot:
    //  - If credit references specific originalInvoiceItemId(s) on a mixed-tax invoice, sum proportional item taxes
    //  - Otherwise compute exact cumulative proportional tax so multiple partial credits leave ZERO rounding residual
    const remainingCreditableTaxMinor =
      invoice.taxMinorUnits > existingCreditedTaxMinor
        ? invoice.taxMinorUnits - existingCreditedTaxMinor
        : BigInt(0);

    let creditTaxMinor = BigInt(0);
    if (remainingCreditableTaxMinor > BigInt(0) && invoice.totalMinorUnits > BigInt(0)) {
      const hasLinkedOriginalItems =
        lineItemCreates.length > 0 &&
        lineItemCreates.every((li) => Boolean(li.originalInvoiceItemId)) &&
        (invoice.items || []).some((orig: any) => BigInt(orig.taxMinorUnits ?? 0) > BigInt(0));

      const newCumulativeCreditedMinor = existingCreditedMinor + creditTotalMinor;

      if (newCumulativeCreditedMinor === invoice.totalMinorUnits) {
        // Final / 100% credit: strictly reverse exact remaining tax (ZERO rounding residual!)
        creditTaxMinor = remainingCreditableTaxMinor;
      } else if (hasLinkedOriginalItems) {
        let itemTaxSum = BigInt(0);
        for (const li of lineItemCreates) {
          const origItem: any = (invoice.items || []).find((i: any) => i.id === li.originalInvoiceItemId);
          if (origItem && BigInt(origItem.taxMinorUnits ?? 0) > BigInt(0)) {
            const origTax = BigInt(origItem.taxMinorUnits);
            const origNet = BigInt(origItem.amountMinorUnits ?? 0) - BigInt(origItem.discountMinorUnits ?? 0);
            const origGross = invoice.isTaxInclusive ? origNet : origNet + origTax;
            if (origGross > BigInt(0)) {
              itemTaxSum += divideBigIntHalfUp(li.amountMinorUnits * origTax, origGross);
            }
          }
        }
        creditTaxMinor =
          itemTaxSum > remainingCreditableTaxMinor ? remainingCreditableTaxMinor : itemTaxSum;
      } else {
        creditTaxMinor = computeCumulativeProportionalMinorUnits({
          newCumulativeAppliedMinor: newCumulativeCreditedMinor,
          totalInvoiceMinor: invoice.totalMinorUnits,
          totalInvoiceTaxMinor: invoice.taxMinorUnits,
          previouslyRecognizedTaxMinor: existingCreditedTaxMinor,
        });
      }
    }

    if (creditTaxMinor > remainingCreditableTaxMinor) {
      throw new BadRequestException(
        `Calculated tax reversal exceeds remaining creditable tax on invoice ${invoice.invoiceNumber}.`,
      );
    }

    const creditSubtotalMinor =
      creditTotalMinor > creditTaxMinor ? creditTotalMinor - creditTaxMinor : BigInt(0);

    const sellerTaxId =
      (invoice.billingAddress as any)?.sellerTaxId ||
      process.env.SELLER_TAX_REGISTRATION_NUMBER?.trim() ||
      null;

    // Build immutable snapshot for audit verification
    const snapshot = {
      creditNoteNumber,
      organisationId,
      originalInvoiceId: invoice.id,
      originalInvoiceNumber: invoice.invoiceNumber,
      originalTaxCalculationId: invoice.taxCalculationId || null,
      currency,
      reason: dto.reason,
      totalDecimal: creditTotalDecimal,
      totalMinorUnits: creditTotalMinor.toString(),
      subtotalMinorUnits: creditSubtotalMinor.toString(),
      taxMinorUnits: creditTaxMinor.toString(),
      issuedAt: new Date().toISOString(),
      items: lineItemCreates.map((l) => ({
        description: l.description,
        quantity: Number(l.quantity),
        amountDecimal: Number(l.amountDecimal),
        originalInvoiceItemId: l.originalInvoiceItemId || null,
      })),
      issuer: {
        name: 'Cloud Current International Limited',
        platform: 'FlowReach AI',
        supportEmail: 'billing@flowreach.ai',
        ...(sellerTaxId ? { sellerTaxId } : {}),
      },
    };

    const canonicalStr = canonicalizeJson(snapshot);
    const snapshotHash = crypto.createHash('sha256').update(canonicalStr).digest('hex');

    const creditNote = await this.prisma.creditNote.create({
      data: {
        creditNoteNumber,
        organisationId,
        invoiceId: invoice.id,
        refundId: dto.refundId || null,
        status: CREDIT_NOTE_STATUS.ISSUED,
        reason: dto.reason,
        currency,
        subtotalMinorUnits: creditSubtotalMinor,
        taxMinorUnits: creditTaxMinor,
        totalMinorUnits: creditTotalMinor,
        taxCalculationId: invoice.taxCalculationId || null,
        totalAmountDecimal: new Prisma.Decimal(creditTotalDecimal),
        issuedByUserId: actorId || null,
        issuedAt: new Date(),
        immutableSnapshot: snapshot,
        snapshotHash,
        metadata: {
          ...((dto.metadata as any) || {}),
          customerTaxId: (invoice.billingAddress as any)?.taxId || null,
          ...(sellerTaxId ? { sellerTaxId } : {}),
        },
        lineItems: {
          create: lineItemCreates,
        },
      },
      include: {
        lineItems: true,
      },
    });

    if (this.taxReportingService && invoice.taxCalculationId && creditTaxMinor > BigInt(0)) {
      try {
        const country = (invoice.billingAddress as any)?.country || 'US';
        await this.taxReportingService.recordTaxTransaction({
          organisationId,
          taxCalculationId: invoice.taxCalculationId,
          creditNoteId: creditNote.id,
          invoiceId: invoice.id,
          transactionType: 'CREDIT_NOTE_REVERSAL',
          currency,
          taxableAmountMinor: creditSubtotalMinor,
          taxAmountMinor: creditTaxMinor,
          status: 'REVERSED',
          jurisdictionCode: country,
          idempotencyRef: `cn-reversal:${creditNote.id}`,
          notes: `Proportional tax reversal for credit note ${creditNoteNumber} against invoice ${invoice.invoiceNumber}`,
        });
      } catch (txErr: any) {
        this.logger.warn(`Could not record tax reversal for credit note ${creditNote.id}: ${txErr.message}`);
      }
    }

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        invoiceId: invoice.id,
        creditNoteId: creditNote.id,
        action: BILLING_AUDIT_ACTION.CREDIT_NOTE_ISSUED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        newState: {
          creditNoteNumber,
          totalMinorUnits: creditTotalMinor.toString(),
          snapshotHash,
        },
        notes: `Credit Note ${creditNoteNumber} issued against invoice ${invoice.invoiceNumber}. Reason: ${dto.reason}`,
      },
    });

    this.logger.log(`Issued Credit Note ${creditNoteNumber} for invoice ${invoice.invoiceNumber}`);
    return creditNote;
  }

  /**
   * Retrieves single Credit Note by ID.
   */
  async getCreditNoteById(creditNoteId: string, organisationId?: string) {
    const creditNote = await this.prisma.creditNote.findUnique({
      where: { id: creditNoteId },
      include: {
        lineItems: true,
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            totalAmount: true,
            currency: true,
          },
        },
        documents: true,
      },
    });

    if (!creditNote) {
      throw new NotFoundException(`Credit Note ${creditNoteId} not found`);
    }

    if (organisationId && creditNote.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant credit note');
    }

    return creditNote;
  }

  /**
   * Lists all Credit Notes for an organisation.
   */
  async listCreditNotes(organisationId: string, page = 1, limit = 20) {
    const skip = (Math.max(1, page) - 1) * Math.min(100, Math.max(1, limit));

    const [creditNotes, total] = await Promise.all([
      this.prisma.creditNote.findMany({
        where: { organisationId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          lineItems: true,
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
              status: true,
            },
          },
        },
      }),
      this.prisma.creditNote.count({ where: { organisationId } }),
    ]);

    return {
      creditNotes,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
