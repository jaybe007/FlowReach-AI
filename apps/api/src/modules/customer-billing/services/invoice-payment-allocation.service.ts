// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: INVOICE PAYMENT ALLOCATION ENGINE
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
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxReportingService } from '../../tax/services/tax-reporting.service';
import { AllocatePaymentDto } from '../dto/customer-billing.dto';
import {
  INVOICE_STATUS,
  PAYMENT_ALLOCATION_STATUS,
  PAYMENT_ALLOCATION_SOURCE,
  BILLING_AUDIT_ACTION,
  toMinorUnits,
  toDecimalUnits,
  computeCumulativeProportionalMinorUnits,
  divideBigIntHalfUp,
} from '@flowreach/shared';

const NON_SETTLED_PAYMENT_STATES = new Set([
  'INITIATED',
  'PENDING',
  'AUTHORIZED',
  'UNSETTLED',
  'FAILED',
  'REVERSED',
  'REFUNDED',
  'CANCELLED',
]);

const CONFIRMED_SETTLED_PAYMENT_STATES = new Set([
  'SUCCESSFUL',
  'CAPTURED',
  'SETTLED',
]);

@Injectable()
export class InvoicePaymentAllocationService {
  private readonly logger = new Logger(InvoicePaymentAllocationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly taxReportingService?: TaxReportingService,
  ) {}

  /**
   * Determines whether a payment transaction represents a confirmed settled/captured
   * financial receipt eligible for cash-basis PAYMENT_COLLECTED tax recognition.
   * An allocation alone is NEVER proof of settlement.
   */
  isConfirmedSettledReceipt(transaction: any): boolean {
    if (!transaction) return false;
    const txStatus = String(transaction.status || '').toUpperCase();
    if (!CONFIRMED_SETTLED_PAYMENT_STATES.has(txStatus)) {
      return false;
    }

    const meta = (transaction.metadata as Record<string, any>) || {};
    const settlementStatus = String(
      transaction.settlementStatus || meta.settlementStatus || '',
    ).toUpperCase();
    if (settlementStatus && NON_SETTLED_PAYMENT_STATES.has(settlementStatus)) {
      return false;
    }

    if (meta.isSettled === false || meta.captureConfirmed === false) {
      return false;
    }

    return true;
  }

  /**
   * Idempotently allocates funds from a verified payment transaction to a SaaS invoice.
   */
  async allocatePayment(
    dto: AllocatePaymentDto,
    organisationId: string,
    actorId?: string,
  ) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: dto.transactionId },
      include: { invoiceAllocations: true },
    });

    if (!transaction) {
      throw new NotFoundException(`Payment transaction ${dto.transactionId} not found`);
    }

    if (transaction.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant transaction');
    }

    if (transaction.status !== 'SUCCESSFUL') {
      throw new BadRequestException(
        `Cannot allocate payment from transaction in status ${transaction.status}. Only SUCCESSFUL transactions can be allocated.`,
      );
    }

    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: dto.invoiceId },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${dto.invoiceId} not found`);
    }

    if (invoice.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant invoice');
    }

    const payableStatuses = [
      INVOICE_STATUS.ISSUED,
      INVOICE_STATUS.SENT,
      INVOICE_STATUS.PARTIALLY_PAID,
      INVOICE_STATUS.OVERDUE,
    ];

    if (!payableStatuses.includes(invoice.status as any)) {
      throw new BadRequestException(
        `Cannot allocate payment to invoice ${invoice.invoiceNumber} in status ${invoice.status}.`,
      );
    }

    // Currency verification
    if (transaction.currency.toUpperCase() !== invoice.currency.toUpperCase()) {
      throw new BadRequestException(
        `Currency mismatch: Transaction is in ${transaction.currency}, but Invoice is in ${invoice.currency}.`,
      );
    }

    // Calculate available transaction funds
    const totalAllocatedOnTx = (transaction.invoiceAllocations || [])
      .filter((a: any) => a.status === PAYMENT_ALLOCATION_STATUS.ALLOCATED)
      .reduce((sum: bigint, a: any) => sum + BigInt(a.allocatedAmountMinorUnits), BigInt(0));

    const txAvailableMinor = transaction.amountMinorUnits - totalAllocatedOnTx;
    if (txAvailableMinor <= BigInt(0)) {
      throw new BadRequestException(
        `Transaction ${transaction.transactionReference} is already fully allocated across existing invoices.`,
      );
    }

    // Determine allocation amount
    let targetMinor: bigint;
    if (dto.amountDecimal !== undefined) {
      targetMinor = toMinorUnits(dto.amountDecimal, transaction.currency);
      if (targetMinor <= BigInt(0)) {
        throw new BadRequestException('Allocation amount must be strictly greater than zero');
      }
    } else {
      // Auto-allocate full remaining balance due or available tx funds, whichever is smaller
      targetMinor = txAvailableMinor < invoice.balanceDueMinorUnits
        ? txAvailableMinor
        : invoice.balanceDueMinorUnits;
    }

    if (targetMinor > txAvailableMinor) {
      throw new BadRequestException(
        `Requested allocation of ${toDecimalUnits(targetMinor, transaction.currency)} exceeds available transaction balance of ${toDecimalUnits(txAvailableMinor, transaction.currency)}.`,
      );
    }

    if (targetMinor > invoice.balanceDueMinorUnits) {
      throw new BadRequestException(
        `Requested allocation of ${toDecimalUnits(targetMinor, invoice.currency)} exceeds invoice balance due of ${toDecimalUnits(invoice.balanceDueMinorUnits, invoice.currency)}.`,
      );
    }

    const targetDecimal = toDecimalUnits(targetMinor, transaction.currency);

    // Execute atomic allocation transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const allocation = await tx.invoicePaymentAllocation.create({
        data: {
          invoiceId: invoice.id,
          transactionId: transaction.id,
          organisationId,
          allocatedAmountMinorUnits: targetMinor,
          allocatedAmountDecimal: new Prisma.Decimal(targetDecimal),
          currency: transaction.currency,
          allocationSource: dto.allocationSource || PAYMENT_ALLOCATION_SOURCE.MANUAL_ADMIN,
          status: PAYMENT_ALLOCATION_STATUS.ALLOCATED,
          notes: dto.notes,
        },
      });

      const newAmountPaidMinor = invoice.amountPaidMinorUnits + targetMinor;
      const newBalanceDueMinor = invoice.balanceDueMinorUnits - targetMinor;
      const isFullyPaid = newBalanceDueMinor === BigInt(0);
      const newStatus = isFullyPaid ? INVOICE_STATUS.PAID : INVOICE_STATUS.PARTIALLY_PAID;

      const updatedInvoice = await tx.saasInvoice.update({
        where: { id: invoice.id },
        data: {
          amountPaidMinorUnits: newAmountPaidMinor,
          balanceDueMinorUnits: newBalanceDueMinor,
          paidAmount: new Prisma.Decimal(toDecimalUnits(newAmountPaidMinor, invoice.currency)),
          status: newStatus,
          paidAt: isFullyPaid ? new Date() : invoice.paidAt,
          paymentProvider: transaction.provider,
          paymentReference: transaction.transactionReference,
        },
      });

      await tx.billingAuditEvent.create({
        data: {
          organisationId,
          invoiceId: invoice.id,
          action: BILLING_AUDIT_ACTION.PAYMENT_ALLOCATED,
          actorId,
          actorType: actorId ? 'USER' : 'SYSTEM',
          newState: {
            allocationId: allocation.id,
            allocatedAmountMinorUnits: targetMinor.toString(),
            transactionReference: transaction.transactionReference,
            invoiceNewStatus: newStatus,
            remainingBalanceDue: newBalanceDueMinor.toString(),
          },
          notes: `Allocated ${targetDecimal} ${transaction.currency} from tx ${transaction.transactionReference} to invoice ${invoice.invoiceNumber}`,
        },
      });

      return { allocation, updatedInvoice };
    });

    // Record proportional PAYMENT_COLLECTED tax transaction ONLY for confirmed settled receipts,
    // using cumulative reconciliation to eliminate multi-payment rounding residuals and
    // idempotencyRef to prevent duplicate webhook/retry ledger entries.
    if (
      this.taxReportingService &&
      this.isConfirmedSettledReceipt(transaction) &&
      invoice.taxCalculationId &&
      invoice.taxMinorUnits > BigInt(0) &&
      invoice.totalMinorUnits > BigInt(0)
    ) {
      try {
        const previouslyRecognizedTaxMinor =
          await this.taxReportingService.getNetCollectedTaxForInvoice(invoice.id);
        const newAmountPaidMinor = invoice.amountPaidMinorUnits + targetMinor;

        const proportionalTaxCollected = computeCumulativeProportionalMinorUnits({
          newCumulativeAppliedMinor: newAmountPaidMinor,
          totalInvoiceMinor: invoice.totalMinorUnits,
          totalInvoiceTaxMinor: invoice.taxMinorUnits,
          previouslyRecognizedTaxMinor,
        });

        const proportionalTaxableCollected =
          targetMinor > proportionalTaxCollected
            ? targetMinor - proportionalTaxCollected
            : BigInt(0);
        const country = (invoice.billingAddress as any)?.country || 'US';

        if (proportionalTaxCollected > BigInt(0)) {
          await this.taxReportingService.recordTaxTransaction({
            organisationId,
            taxCalculationId: invoice.taxCalculationId,
            invoiceId: invoice.id,
            transactionType: 'PAYMENT_COLLECTED',
            currency: transaction.currency,
            taxableAmountMinor: proportionalTaxableCollected,
            taxAmountMinor: proportionalTaxCollected,
            status: 'COLLECTED',
            jurisdictionCode: country,
            idempotencyRef: `alloc-collect:${result.allocation.id}`,
            notes: `Confirmed settled tax collected from payment allocation ${result.allocation.id} on invoice ${invoice.invoiceNumber}`,
          });
        }
      } catch (taxErr: any) {
        this.logger.warn(
          `Could not record PAYMENT_COLLECTED tax transaction for invoice ${invoice.id}: ${taxErr.message}`,
        );
      }
    }

    this.logger.log(
      `Allocated ${targetDecimal} ${transaction.currency} to invoice ${invoice.invoiceNumber}. New Status: ${result.updatedInvoice.status}`,
    );

    return result;
  }

  /**
   * Reverses an existing payment allocation (e.g. for refund processing or reconciliation correction).
   */
  async reverseAllocation(
    allocationId: string,
    organisationId?: string,
    actorId?: string,
    reason?: string,
  ) {
    const allocation = await this.prisma.invoicePaymentAllocation.findUnique({
      where: { id: allocationId },
      include: { invoice: true, transaction: true },
    });

    if (!allocation) {
      throw new NotFoundException(`Allocation ${allocationId} not found`);
    }

    if (organisationId && allocation.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to cross-tenant allocation');
    }

    if (allocation.status === PAYMENT_ALLOCATION_STATUS.REVERSED) {
      throw new BadRequestException(`Allocation ${allocationId} has already been reversed`);
    }

    const invoice = allocation.invoice;

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedAllocation = await tx.invoicePaymentAllocation.update({
        where: { id: allocationId },
        data: {
          status: PAYMENT_ALLOCATION_STATUS.REVERSED,
          notes: allocation.notes
            ? `${allocation.notes}\nReversal reason: ${reason || 'Administrative reversal'}`
            : `Reversal reason: ${reason || 'Administrative reversal'}`,
        },
      });

      const newAmountPaidMinor = invoice.amountPaidMinorUnits - allocation.allocatedAmountMinorUnits;
      const newBalanceDueMinor = invoice.balanceDueMinorUnits + allocation.allocatedAmountMinorUnits;

      // Determine restored status
      let restoredStatus: string;
      if (newAmountPaidMinor === BigInt(0)) {
        const isPastDue = invoice.dueDate < new Date();
        restoredStatus = isPastDue ? INVOICE_STATUS.OVERDUE : INVOICE_STATUS.ISSUED;
      } else {
        restoredStatus = INVOICE_STATUS.PARTIALLY_PAID;
      }

      const updatedInvoice = await tx.saasInvoice.update({
        where: { id: invoice.id },
        data: {
          amountPaidMinorUnits: newAmountPaidMinor,
          balanceDueMinorUnits: newBalanceDueMinor,
          paidAmount: new Prisma.Decimal(toDecimalUnits(newAmountPaidMinor, invoice.currency)),
          status: restoredStatus,
          paidAt: null,
        },
      });

      await tx.billingAuditEvent.create({
        data: {
          organisationId: invoice.organisationId,
          invoiceId: invoice.id,
          action: BILLING_AUDIT_ACTION.PAYMENT_ALLOCATION_REVERSED,
          actorId,
          actorType: actorId ? 'USER' : 'SYSTEM',
          previousState: { allocationStatus: allocation.status, invoiceStatus: invoice.status },
          newState: {
            allocationStatus: PAYMENT_ALLOCATION_STATUS.REVERSED,
            invoiceStatus: restoredStatus,
            reversedAmountMinorUnits: allocation.allocatedAmountMinorUnits.toString(),
          },
          notes: `Reversed allocation ${allocationId}. Reason: ${reason || 'Admin action'}`,
        },
      });

      return { updatedAllocation, updatedInvoice };
    });

    // Reconcile cash-basis tax ledger by recording PAYMENT_REVERSED for reversed allocation
    if (
      this.taxReportingService &&
      invoice.taxCalculationId &&
      invoice.taxMinorUnits > BigInt(0) &&
      invoice.totalMinorUnits > BigInt(0)
    ) {
      try {
        const previouslyCollectedTax =
          await this.taxReportingService.getNetCollectedTaxForInvoice(invoice.id);
        const remainingPaidMinor =
          invoice.amountPaidMinorUnits > allocation.allocatedAmountMinorUnits
            ? invoice.amountPaidMinorUnits - allocation.allocatedAmountMinorUnits
            : BigInt(0);

        const targetTaxAfterReversal =
          remainingPaidMinor === BigInt(0)
            ? BigInt(0)
            : divideBigIntHalfUp(
                remainingPaidMinor * invoice.taxMinorUnits,
                invoice.totalMinorUnits,
              );

        const taxToReverse =
          previouslyCollectedTax > targetTaxAfterReversal
            ? previouslyCollectedTax - targetTaxAfterReversal
            : BigInt(0);

        if (taxToReverse > BigInt(0)) {
          const taxableReversed =
            allocation.allocatedAmountMinorUnits > taxToReverse
              ? allocation.allocatedAmountMinorUnits - taxToReverse
              : BigInt(0);
          const country = (invoice.billingAddress as any)?.country || 'US';

          await this.taxReportingService.recordTaxTransaction({
            organisationId: invoice.organisationId,
            taxCalculationId: invoice.taxCalculationId,
            invoiceId: invoice.id,
            transactionType: 'PAYMENT_REVERSED',
            currency: invoice.currency,
            taxableAmountMinor: taxableReversed,
            taxAmountMinor: taxToReverse,
            status: 'REVERSED',
            jurisdictionCode: country,
            idempotencyRef: `alloc-reverse:${allocationId}`,
            notes: `Reversed collected tax for allocation ${allocationId} on invoice ${invoice.invoiceNumber}: ${reason || 'Reversal'}`,
          });
        }
      } catch (taxErr: any) {
        this.logger.warn(
          `Could not record PAYMENT_REVERSED tax transaction for allocation ${allocationId}: ${taxErr.message}`,
        );
      }
    }

    this.logger.log(`Reversed allocation ${allocationId} for invoice ${invoice.invoiceNumber}`);
    return result;
  }

  /**
   * Lists customer payments / transactions for the organisation, including allocation status.
   */
  async listPayments(organisationId: string, page = 1, limit = 20) {
    const skip = (Math.max(1, page) - 1) * Math.min(100, Math.max(1, limit));

    const [transactions, total] = await Promise.all([
      this.prisma.paymentTransaction.findMany({
        where: { organisationId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          invoiceAllocations: {
            include: {
              invoice: {
                select: {
                  id: true,
                  invoiceNumber: true,
                  status: true,
                  totalAmount: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.paymentTransaction.count({ where: { organisationId } }),
    ]);

    return {
      payments: transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
