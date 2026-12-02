// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7 (HARDENED IN 7.10): TAX REPORTING & LEDGER SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  TAX_TRANSACTION_STATUS,
  TAX_FILING_PERIOD_STATUS,
  toDecimalUnits,
} from '@flowreach/shared';

export type TaxLedgerTransactionType =
  | 'INVOICED_TAX'
  | 'PAYMENT_COLLECTED'
  | 'PAYMENT_REVERSED'
  | 'PAYMENT_REFUNDED'
  | 'CREDIT_NOTE_REVERSAL';

export interface RecordTaxTransactionParams {
  organisationId: string;
  taxCalculationId: string;
  invoiceId?: string;
  creditNoteId?: string;
  filingPeriodId?: string;
  transactionType: TaxLedgerTransactionType;
  currency: string;
  taxableAmountMinor: bigint;
  taxAmountMinor: bigint;
  status?: string;
  jurisdictionCode: string;
  idempotencyRef?: string;
  notes?: string;
}

export interface GenerateTaxReportParams {
  organisationId?: string;
  jurisdictionId: string;
  periodLabel: string;
  startDate: Date;
  endDate: Date;
  currency?: string;
}

@Injectable()
export class TaxReportingService {
  private readonly logger = new Logger(TaxReportingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Locks a tax filing period to prevent unauthorized historical tax ledger mutations.
   */
  async lockFilingPeriod(countryCode: string, periodKey: string, actorId?: string) {
    const upperCountry = countryCode.toUpperCase();
    const existing = await this.prisma.taxFilingPeriod.findUnique({
      where: {
        countryCode_periodKey: {
          countryCode: upperCountry,
          periodKey,
        },
      },
    });
    if (!existing) {
      throw new NotFoundException(`Filing period ${upperCountry}/${periodKey} not found`);
    }
    if (existing.status === TAX_FILING_PERIOD_STATUS.FILED) {
      throw new ForbiddenException(`Filing period ${upperCountry}/${periodKey} is already FILED and immutable`);
    }

    return this.prisma.taxFilingPeriod.update({
      where: { id: existing.id },
      data: {
        status: TAX_FILING_PERIOD_STATUS.LOCKED,
        filedByUserId: actorId || existing.filedByUserId,
        notes: existing.notes
          ? `${existing.notes}\nLocked by ${actorId || 'SYSTEM'} at ${new Date().toISOString()}`
          : `Locked by ${actorId || 'SYSTEM'} at ${new Date().toISOString()}`,
      },
    });
  }

  /**
   * Computes exact net collected tax already recognized for an invoice (collected minus reversed).
   */
  async getNetCollectedTaxForInvoice(invoiceId: string): Promise<bigint> {
    if (!this.prisma.taxTransaction?.findMany) return BigInt(0);
    const txs = await this.prisma.taxTransaction.findMany({
      where: {
        invoiceId,
        transactionType: { in: ['PAYMENT_COLLECTED', 'PAYMENT_REVERSED'] },
      },
    });

    let netCollected = BigInt(0);
    for (const tx of txs || []) {
      if (tx.transactionType === 'PAYMENT_COLLECTED') {
        netCollected += BigInt(tx.taxAmountMinor);
      } else if (tx.transactionType === 'PAYMENT_REVERSED') {
        netCollected -= BigInt(tx.taxAmountMinor);
      }
    }
    return netCollected > BigInt(0) ? netCollected : BigInt(0);
  }

  /**
   * Records a tax transaction in the financial audit ledger.
   * Enforces:
   *  - Filing-period lock protection (blocks writes into LOCKED/FILED periods)
   *  - Idempotent deduplication via idempotencyRef (prevents duplicate PAYMENT_COLLECTED entries)
   */
  async recordTaxTransaction(params: RecordTaxTransactionParams) {
    const upperJurisdiction = params.jurisdictionCode.toUpperCase();
    const countryCode = upperJurisdiction.split('-')[0];

    // 1. Filing-period lock check (prevents unauthorized historical modification)
    if (this.prisma.taxFilingPeriod?.findFirst) {
      const now = new Date();
      const lockedPeriod = params.filingPeriodId
        ? await this.prisma.taxFilingPeriod.findUnique({ where: { id: params.filingPeriodId } })
        : await this.prisma.taxFilingPeriod.findFirst({
            where: {
              countryCode,
              status: { in: [TAX_FILING_PERIOD_STATUS.LOCKED, TAX_FILING_PERIOD_STATUS.FILED] },
              startDate: { lte: now },
              endDate: { gte: now },
            },
          });

      if (
        lockedPeriod &&
        (lockedPeriod.status === TAX_FILING_PERIOD_STATUS.LOCKED ||
          lockedPeriod.status === TAX_FILING_PERIOD_STATUS.FILED)
      ) {
        throw new ForbiddenException(
          `Cannot record tax transaction into ${lockedPeriod.status} filing period ${lockedPeriod.countryCode}/${lockedPeriod.periodKey}.`,
        );
      }
    }

    // 2. Idempotency deduplication guard (prevents duplicate webhook/allocation ledger records)
    const noteWithRef = params.idempotencyRef
      ? `${params.notes || ''} [ref:${params.idempotencyRef}]`.trim()
      : params.notes || null;

    if (params.idempotencyRef && this.prisma.taxTransaction?.findFirst) {
      const existing = await this.prisma.taxTransaction.findFirst({
        where: {
          organisationId: params.organisationId,
          transactionType: params.transactionType,
          notes: { contains: `[ref:${params.idempotencyRef}]` },
        },
      });
      if (existing) {
        this.logger.debug(
          `Idempotent tax transaction hit for ref ${params.idempotencyRef}; returning existing record ${existing.id}`,
        );
        return existing;
      }
    }

    const transaction = await this.prisma.taxTransaction.create({
      data: {
        organisationId: params.organisationId,
        taxCalculationId: params.taxCalculationId,
        invoiceId: params.invoiceId || null,
        creditNoteId: params.creditNoteId || null,
        filingPeriodId: params.filingPeriodId || null,
        transactionType: params.transactionType,
        currency: params.currency.toUpperCase(),
        taxableAmountMinor: params.taxableAmountMinor,
        taxAmountMinor: params.taxAmountMinor,
        status: params.status || TAX_TRANSACTION_STATUS.INVOICED,
        jurisdictionCode: upperJurisdiction,
        notes: noteWithRef,
      },
    });

    this.logger.debug(
      `Recorded tax transaction ${transaction.id}: ${params.transactionType} for ${upperJurisdiction}`,
    );

    return transaction;
  }

  /**
   * Generates an aggregated tax report for a jurisdiction, currency, and period.
   * Explicitly separates:
   *  - Calculated Tax
   *  - Invoiced Tax (Accrual)
   *  - Net Collected Tax (Cash: PAYMENT_COLLECTED - PAYMENT_REVERSED)
   *  - Credit-Note Tax Reversals (CREDIT_NOTE_REVERSAL)
   *  - Payment Tax Refunds (PAYMENT_REFUNDED — tracked separately to prevent double counting!)
   *  - Outstanding Unpaid Tax
   *  - Exempt Totals
   * Never combines multiple currencies without conversion.
   */
  async generateTaxReport(params: GenerateTaxReportParams) {
    const jurisdiction = await this.prisma.taxJurisdiction.findUnique({
      where: { id: params.jurisdictionId },
    });
    if (!jurisdiction) {
      throw new NotFoundException(`Tax jurisdiction '${params.jurisdictionId}' not found`);
    }

    const currency = (params.currency || jurisdiction.currency || 'USD').toUpperCase();

    // 1. Query ledger tax transactions strictly filtered by jurisdiction AND currency
    const transactions = await this.prisma.taxTransaction.findMany({
      where: {
        jurisdictionCode: jurisdiction.code,
        currency,
        createdAt: {
          gte: params.startDate,
          lte: params.endDate,
        },
        ...(params.organisationId ? { organisationId: params.organisationId } : {}),
      },
      include: {
        calculation: true,
      },
    });

    // 2. Query calculations strictly filtered by jurisdiction AND currency
    const calculations = this.prisma.taxCalculation?.findMany
      ? await this.prisma.taxCalculation.findMany({
          where: {
            jurisdictionId: jurisdiction.id,
            currency,
            createdAt: {
              gte: params.startDate,
              lte: params.endDate,
            },
            ...(params.organisationId ? { organisationId: params.organisationId } : {}),
          },
        })
      : [];

    let totalGrossMinorUnits = BigInt(0);
    let totalExemptMinorUnits = BigInt(0);
    let taxableNetMinorUnits = BigInt(0);
    let taxCalculatedMinorUnits = BigInt(0);
    let taxInvoicedMinorUnits = BigInt(0);
    let taxGrossCollectedMinorUnits = BigInt(0);
    let taxPaymentReversedMinorUnits = BigInt(0);
    let taxCreditNoteReversedMinorUnits = BigInt(0);
    let taxPaymentRefundedMinorUnits = BigInt(0);

    for (const calc of calculations || []) {
      taxCalculatedMinorUnits += BigInt(calc.taxMinorUnits);
      if (calc.isExempt || calc.isReverseCharge) {
        totalExemptMinorUnits += BigInt(calc.taxableBaseMinorUnits);
      }
    }

    for (const tx of transactions || []) {
      // Defensive currency guard: never mix currencies even with mocked repositories
      if (tx.currency && tx.currency.toUpperCase() !== currency) {
        continue;
      }
      const amt = BigInt(tx.taxAmountMinor);
      const base = BigInt(tx.taxableAmountMinor);

      if (tx.transactionType === 'INVOICED_TAX') {
        taxInvoicedMinorUnits += amt;
        taxableNetMinorUnits += base;
        totalGrossMinorUnits += base + amt;
      } else if (tx.transactionType === 'PAYMENT_COLLECTED') {
        taxGrossCollectedMinorUnits += amt;
      } else if (tx.transactionType === 'PAYMENT_REVERSED') {
        taxPaymentReversedMinorUnits += amt;
      } else if (tx.transactionType === 'CREDIT_NOTE_REVERSAL') {
        taxCreditNoteReversedMinorUnits += amt;
      } else if (tx.transactionType === 'PAYMENT_REFUNDED') {
        taxPaymentRefundedMinorUnits += amt;
      }
    }

    // Cash-basis net collected tax = gross collected - payment allocation reversals - actual payment refunds
    const totalCashReductions = taxPaymentReversedMinorUnits + taxPaymentRefundedMinorUnits;
    const taxCollectedMinorUnits =
      taxGrossCollectedMinorUnits > totalCashReductions
        ? taxGrossCollectedMinorUnits - totalCashReductions
        : BigInt(0);

    // Accrual-basis net tax liability = invoiced tax - credit-note reversals
    // (Payment refunds are tracked separately in breakdownJson to prevent double-counting!)
    const netLiabilityMinorUnits =
      taxInvoicedMinorUnits > taxCreditNoteReversedMinorUnits
        ? taxInvoicedMinorUnits - taxCreditNoteReversedMinorUnits
        : BigInt(0);

    // Outstanding unpaid tax = max(0, netLiability - taxCollected)
    const taxOutstandingMinorUnits =
      netLiabilityMinorUnits > taxCollectedMinorUnits
        ? netLiabilityMinorUnits - taxCollectedMinorUnits
        : BigInt(0);

    const breakdownJson = {
      jurisdictionCode: jurisdiction.code,
      jurisdictionName: jurisdiction.name,
      taxAuthorityName: jurisdiction.taxAuthorityName,
      periodLabel: params.periodLabel,
      currency,
      calculationBasis: 'ACCRUAL_AND_CASH_SEPARATED',
      startDate: params.startDate.toISOString(),
      endDate: params.endDate.toISOString(),
      transactionCount: transactions.length,
      calculationCount: calculations.length,
      invoicedTransactions: transactions.filter((t) => t.transactionType === 'INVOICED_TAX').length,
      collectedTransactions: transactions.filter((t) => t.transactionType === 'PAYMENT_COLLECTED').length,
      paymentReversedTransactions: transactions.filter((t) => t.transactionType === 'PAYMENT_REVERSED').length,
      creditNoteReversalTransactions: transactions.filter((t) => t.transactionType === 'CREDIT_NOTE_REVERSAL').length,
      paymentRefundTransactions: transactions.filter((t) => t.transactionType === 'PAYMENT_REFUNDED').length,
      taxCalculatedMinorUnits: taxCalculatedMinorUnits.toString(),
      taxInvoicedMinorUnits: taxInvoicedMinorUnits.toString(),
      taxGrossCollectedMinorUnits: taxGrossCollectedMinorUnits.toString(),
      taxPaymentReversedMinorUnits: taxPaymentReversedMinorUnits.toString(),
      taxCollectedMinorUnits: taxCollectedMinorUnits.toString(),
      taxCreditNoteReversedMinorUnits: taxCreditNoteReversedMinorUnits.toString(),
      taxPaymentRefundedMinorUnits: taxPaymentRefundedMinorUnits.toString(),
      taxOutstandingMinorUnits: taxOutstandingMinorUnits.toString(),
      totalExemptMinorUnits: totalExemptMinorUnits.toString(),
      netLiabilityMinorUnits: netLiabilityMinorUnits.toString(),
    };

    const report = await this.prisma.taxReport.create({
      data: {
        organisationId: params.organisationId || null,
        jurisdictionId: params.jurisdictionId,
        periodLabel: params.periodLabel,
        currency,
        totalGrossMinorUnits,
        totalExemptMinorUnits,
        taxableNetMinorUnits,
        taxInvoicedMinorUnits,
        taxCollectedMinorUnits,
        taxRefundedMinorUnits: taxCreditNoteReversedMinorUnits,
        netLiabilityMinorUnits,
        breakdownJson,
      },
    });

    return {
      ...report,
      taxCalculatedMinorUnits,
      taxPaymentReversedMinorUnits,
      taxPaymentRefundedMinorUnits,
      taxCreditNoteReversedMinorUnits,
      taxOutstandingMinorUnits,
    };
  }

  /**
   * Exports a generated tax report as a standardized RFC-4180 CSV document.
   */
  async exportTaxReportCsv(reportId: string): Promise<{ filename: string; content: string }> {
    const report = await this.prisma.taxReport.findUnique({
      where: { id: reportId },
      include: { jurisdiction: true },
    });

    if (!report) {
      throw new NotFoundException(`Tax report '${reportId}' not found`);
    }

    const breakdown = (report.breakdownJson as any) || {};
    const currency = report.currency;
    const outstandingMinor = breakdown.taxOutstandingMinorUnits
      ? BigInt(breakdown.taxOutstandingMinorUnits)
      : report.netLiabilityMinorUnits > report.taxCollectedMinorUnits
        ? report.netLiabilityMinorUnits - report.taxCollectedMinorUnits
        : BigInt(0);

    const calculatedMinor = breakdown.taxCalculatedMinorUnits
      ? BigInt(breakdown.taxCalculatedMinorUnits)
      : report.taxInvoicedMinorUnits;

    const paymentRefundedMinor = breakdown.taxPaymentRefundedMinorUnits
      ? BigInt(breakdown.taxPaymentRefundedMinorUnits)
      : BigInt(0);

    const paymentReversedMinor = breakdown.taxPaymentReversedMinorUnits
      ? BigInt(breakdown.taxPaymentReversedMinorUnits)
      : BigInt(0);

    const headers = [
      'Report ID',
      'Jurisdiction Code',
      'Jurisdiction Name',
      'Period Label',
      'Calculation Basis',
      'Currency',
      'Gross Amount',
      'Exempt Amount',
      'Taxable Net',
      'Calculated Tax',
      'Invoiced Tax',
      'Net Collected Tax',
      'Payment Reversed Tax',
      'Credit Note Reversed Tax',
      'Payment Refunded Tax',
      'Outstanding Unpaid Tax',
      'Net Tax Liability',
      'Generated At',
    ];

    const row = [
      report.id,
      report.jurisdiction?.code || 'N/A',
      `"${(report.jurisdiction?.name || 'N/A').replace(/"/g, '""')}"`,
      `"${report.periodLabel.replace(/"/g, '""')}"`,
      breakdown.calculationBasis || 'ACCRUAL_AND_CASH_SEPARATED',
      currency,
      toDecimalUnits(report.totalGrossMinorUnits, currency).toFixed(2),
      toDecimalUnits(report.totalExemptMinorUnits, currency).toFixed(2),
      toDecimalUnits(report.taxableNetMinorUnits, currency).toFixed(2),
      toDecimalUnits(calculatedMinor, currency).toFixed(2),
      toDecimalUnits(report.taxInvoicedMinorUnits, currency).toFixed(2),
      toDecimalUnits(report.taxCollectedMinorUnits, currency).toFixed(2),
      toDecimalUnits(paymentReversedMinor, currency).toFixed(2),
      toDecimalUnits(report.taxRefundedMinorUnits, currency).toFixed(2),
      toDecimalUnits(paymentRefundedMinor, currency).toFixed(2),
      toDecimalUnits(outstandingMinor, currency).toFixed(2),
      toDecimalUnits(report.netLiabilityMinorUnits, currency).toFixed(2),
      report.generatedAt.toISOString(),
    ];

    const content = `${headers.join(',')}\n${row.join(',')}\n`;
    const safePeriod = report.periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `flowreach_tax_report_${report.jurisdiction?.code || 'ALL'}_${safePeriod}.csv`;

    return { filename, content };
  }

  /**
   * Retrieves summary metrics grouped strictly by (jurisdictionCode, currency).
   * NEVER combines different currencies without conversion!
   */
  async getGlobalTaxSummary(startDate?: Date, endDate?: Date, organisationId?: string) {
    const where: any = {};
    if (organisationId) where.organisationId = organisationId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const transactions = await this.prisma.taxTransaction.findMany({
      where,
    });

    const summaryByJurisdictionCurrency: Record<
      string,
      {
        jurisdictionCode: string;
        currency: string;
        invoicedMinor: bigint;
        grossCollectedMinor: bigint;
        paymentReversedMinor: bigint;
        creditNoteReversedMinor: bigint;
        paymentRefundedMinor: bigint;
      }
    > = {};

    for (const tx of transactions || []) {
      const currency = (tx.currency || 'USD').toUpperCase();
      const key = `${tx.jurisdictionCode.toUpperCase()}::${currency}`;
      if (!summaryByJurisdictionCurrency[key]) {
        summaryByJurisdictionCurrency[key] = {
          jurisdictionCode: tx.jurisdictionCode.toUpperCase(),
          currency,
          invoicedMinor: BigInt(0),
          grossCollectedMinor: BigInt(0),
          paymentReversedMinor: BigInt(0),
          creditNoteReversedMinor: BigInt(0),
          paymentRefundedMinor: BigInt(0),
        };
      }

      const rec = summaryByJurisdictionCurrency[key];
      const amt = BigInt(tx.taxAmountMinor);
      if (tx.transactionType === 'INVOICED_TAX') rec.invoicedMinor += amt;
      if (tx.transactionType === 'PAYMENT_COLLECTED') rec.grossCollectedMinor += amt;
      if (tx.transactionType === 'PAYMENT_REVERSED') rec.paymentReversedMinor += amt;
      if (tx.transactionType === 'CREDIT_NOTE_REVERSAL') rec.creditNoteReversedMinor += amt;
      if (tx.transactionType === 'PAYMENT_REFUNDED') rec.paymentRefundedMinor += amt;
    }

    const formattedSummary = Object.values(summaryByJurisdictionCurrency).map((vals) => {
      const cashReductions = vals.paymentReversedMinor + vals.paymentRefundedMinor;
      const netCollected =
        vals.grossCollectedMinor > cashReductions ? vals.grossCollectedMinor - cashReductions : BigInt(0);
      const netLiability =
        vals.invoicedMinor > vals.creditNoteReversedMinor
          ? vals.invoicedMinor - vals.creditNoteReversedMinor
          : BigInt(0);
      const outstanding = netLiability > netCollected ? netLiability - netCollected : BigInt(0);

      return {
        jurisdictionCode: vals.jurisdictionCode,
        currency: vals.currency,
        invoicedMinorUnits: vals.invoicedMinor.toString(),
        collectedMinorUnits: netCollected.toString(),
        paymentReversedMinorUnits: vals.paymentReversedMinor.toString(),
        refundedMinorUnits: vals.creditNoteReversedMinor.toString(),
        paymentRefundedMinorUnits: vals.paymentRefundedMinor.toString(),
        outstandingMinorUnits: outstanding.toString(),
        netLiabilityMinorUnits: netLiability.toString(),
      };
    });

    return {
      totalTransactions: transactions.length,
      calculationBasis: 'ACCRUAL_AND_CASH_SEPARATED',
      currencyIsolationEnforced: true,
      jurisdictions: formattedSummary,
    };
  }

  async listTaxReports(filter?: { jurisdictionId?: string; organisationId?: string }) {
    const where: any = {};
    if (filter?.jurisdictionId) where.jurisdictionId = filter.jurisdictionId;
    if (filter?.organisationId) where.organisationId = filter.organisationId;

    return this.prisma.taxReport.findMany({
      where,
      include: {
        jurisdiction: true,
      },
      orderBy: { generatedAt: 'desc' },
    });
  }

  async listTaxTransactions(filter?: {
    organisationId?: string;
    jurisdictionCode?: string;
    currency?: string;
    limit?: number;
    offset?: number;
  }) {
    const where: any = {};
    if (filter?.organisationId) where.organisationId = filter.organisationId;
    if (filter?.jurisdictionCode) where.jurisdictionCode = filter.jurisdictionCode.toUpperCase();
    if (filter?.currency) where.currency = filter.currency.toUpperCase();

    const [items, total] = await Promise.all([
      this.prisma.taxTransaction.findMany({
        where,
        include: {
          calculation: true,
          invoice: { select: { id: true, invoiceNumber: true } },
          creditNote: { select: { id: true, creditNoteNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: filter?.limit || 50,
        skip: filter?.offset || 0,
      }),
      this.prisma.taxTransaction.count({ where }),
    ]);

    return {
      items,
      total,
      limit: filter?.limit || 50,
      offset: filter?.offset || 0,
    };
  }
}
