// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: DOUBLE-ENTRY FINANCIAL LEDGER SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  CHART_OF_ACCOUNTS,
  ChartOfAccountCode,
  TrialBalanceAccountRow,
  TrialBalanceSummary,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { PostBalancedJournalDto } from '../dto/revenue-intelligence.dto';

function toCurrencyUpper(currency?: string): string {
  return (currency || 'USD').trim().toUpperCase();
}

function toFiscalPeriod(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function serializeEntry(entry: any) {
  return {
    ...entry,
    amountMinorUnits: entry.amountMinorUnits?.toString?.() ?? String(entry.amountMinorUnits || '0'),
    amountDecimal:
      entry.amountDecimal !== undefined && entry.amountDecimal !== null
        ? Number(entry.amountDecimal)
        : 0,
  };
}

@Injectable()
export class FinancialLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async postBalancedJournal(dto: PostBalancedJournalDto, actorUserId?: string) {
    if (!dto.lines || dto.lines.length < 2) {
      throw new BadRequestException(
        'Double-entry journal batch must contain at least 2 lines (one debit and one credit).',
      );
    }

    const currency = toCurrencyUpper(dto.currency);
    const fiscalPeriod = dto.fiscalPeriod?.trim() || toFiscalPeriod();

    let totalDebits = BigInt(0);
    let totalCredits = BigInt(0);

    const validatedLines = dto.lines.map((line, idx) => {
      if (line.entryType !== 'DEBIT' && line.entryType !== 'CREDIT') {
        throw new BadRequestException(
          `Line ${idx + 1}: invalid entryType '${line.entryType}'. Must be DEBIT or CREDIT.`,
        );
      }
      const acct = CHART_OF_ACCOUNTS[line.accountCode as ChartOfAccountCode];
      if (!acct) {
        throw new BadRequestException(
          `Line ${idx + 1}: unknown Chart of Accounts code '${line.accountCode}'.`,
        );
      }
      const amtNum = Number(line.amountMinorUnits);
      if (!Number.isSafeInteger(amtNum) || amtNum <= 0) {
        throw new BadRequestException(
          `Line ${idx + 1}: amountMinorUnits must be a positive safe integer (> 0).`,
        );
      }

      const amtBig = BigInt(amtNum);
      if (line.entryType === 'DEBIT') {
        totalDebits += amtBig;
      } else {
        totalCredits += amtBig;
      }

      return {
        entryType: line.entryType,
        accountCode: acct.code,
        accountName: acct.name,
        amountMinorUnits: amtBig,
        amountDecimal: Number((amtNum / 100).toFixed(2)),
        description: line.description?.trim() || dto.description.trim(),
      };
    });

    if (totalDebits <= BigInt(0) || totalDebits !== totalCredits) {
      throw new BadRequestException(
        `Double-entry invariant violated: total debits (${totalDebits.toString()}) must equal total credits (${totalCredits.toString()}) and be greater than zero.`,
      );
    }

    const batchHex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const compactPeriod = fiscalPeriod.replace('-', '');
    const journalBatchId = `JRN-${compactPeriod}-${batchHex}`;

    const createdEntries = await this.prisma.$transaction(async (tx) => {
      const created = [];
      for (let i = 0; i < validatedLines.length; i++) {
        const line = validatedLines[i];
        const entryNumber = `GLE-${compactPeriod}-${batchHex}-${String(i + 1).padStart(2, '0')}`;
        const row = await tx.financialLedgerEntry.create({
          data: {
            journalBatchId,
            entryNumber,
            organisationId: dto.organisationId || null,
            invoiceId: dto.invoiceId || null,
            entryType: line.entryType,
            accountCode: line.accountCode,
            accountName: line.accountName,
            amountMinorUnits: line.amountMinorUnits,
            amountDecimal: line.amountDecimal,
            currency,
            referenceType: dto.referenceType,
            referenceId: dto.referenceId.trim(),
            description: line.description,
            fiscalPeriod,
            postedByUserId: actorUserId || null,
            isReconciled: false,
            metadata: { lineIndex: i + 1 },
          },
        });
        created.push(row);
      }
      return created;
    });

    return {
      journalBatchId,
      currency,
      fiscalPeriod,
      totalDebitsMinorUnits: totalDebits.toString(),
      totalCreditsMinorUnits: totalCredits.toString(),
      isBalanced: true,
      entries: createdEntries.map(serializeEntry),
    };
  }

  async postInvoiceToLedger(invoiceId: string, actorUserId?: string) {
    const invoice = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException(`Invoice '${invoiceId}' not found.`);
    }

    const statusLower = String(invoice.status || '').toLowerCase();
    if (statusLower === 'draft' || statusLower === 'voided') {
      throw new BadRequestException(
        `Cannot post invoice '${invoice.invoiceNumber}' in status '${invoice.status}' to general ledger.`,
      );
    }

    const existing = await this.prisma.financialLedgerEntry.findMany({
      where: {
        referenceType: 'INVOICE',
        referenceId: invoice.id,
      },
      orderBy: { createdAt: 'asc' },
    });

    if (existing.length > 0) {
      return {
        alreadyPosted: true,
        journalBatchId: existing[0].journalBatchId,
        currency: existing[0].currency,
        fiscalPeriod: existing[0].fiscalPeriod,
        entries: existing.map(serializeEntry),
      };
    }

    const totalMinor =
      BigInt(invoice.totalMinorUnits || 0) > BigInt(0)
        ? BigInt(invoice.totalMinorUnits)
        : BigInt(Math.round(Number(invoice.totalAmount || 0) * 100));

    if (totalMinor <= BigInt(0)) {
      throw new BadRequestException(
        `Invoice '${invoice.invoiceNumber}' has zero total amount and does not generate ledger entries.`,
      );
    }

    const taxMinor =
      BigInt(invoice.taxMinorUnits || 0) > BigInt(0)
        ? BigInt(invoice.taxMinorUnits)
        : BigInt(Math.round(Number(invoice.taxAmount || 0) * 100));

    if (taxMinor > totalMinor) {
      throw new BadRequestException(
        `Invoice '${invoice.invoiceNumber}' tax exceeds total amount.`,
      );
    }

    const netRevenueMinor = totalMinor - taxMinor;
    const isPaid = statusLower === 'paid';
    const fiscalPeriod = toFiscalPeriod(invoice.issuedAt || invoice.createdAt || new Date());

    const lines: PostBalancedJournalDto['lines'] = [
      {
        entryType: 'DEBIT',
        accountCode: isPaid ? '1000' : '1100',
        amountMinorUnits: Number(totalMinor),
        description: `Invoice ${invoice.invoiceNumber} — ${isPaid ? 'Cash Clearing' : 'Receivable'}`,
      },
    ];

    if (netRevenueMinor > BigInt(0)) {
      lines.push({
        entryType: 'CREDIT',
        accountCode: isPaid ? '4000' : '2200',
        amountMinorUnits: Number(netRevenueMinor),
        description: `Invoice ${invoice.invoiceNumber} — ${
          isPaid ? 'Recognized Subscription Revenue' : 'Deferred Subscription Revenue'
        }`,
      });
    }

    if (taxMinor > BigInt(0)) {
      lines.push({
        entryType: 'CREDIT',
        accountCode: '2100',
        amountMinorUnits: Number(taxMinor),
        description: `Invoice ${invoice.invoiceNumber} — Sales Tax / VAT Liability`,
      });
    }

    const result = await this.postBalancedJournal(
      {
        organisationId: invoice.organisationId,
        invoiceId: invoice.id,
        currency: invoice.currency,
        referenceType: 'INVOICE',
        referenceId: invoice.id,
        description: `Automated posting for invoice ${invoice.invoiceNumber}`,
        fiscalPeriod,
        lines,
      },
      actorUserId,
    );

    return {
      alreadyPosted: false,
      ...result,
    };
  }

  async listEntries(filters?: {
    fiscalPeriod?: string;
    accountCode?: string;
    currency?: string;
    referenceType?: string;
    organisationId?: string;
    limit?: number;
  }) {
    const where: any = {};
    if (filters?.fiscalPeriod && filters.fiscalPeriod !== 'ALL') {
      where.fiscalPeriod = filters.fiscalPeriod;
    }
    if (filters?.accountCode && filters.accountCode !== 'ALL') {
      where.accountCode = filters.accountCode;
    }
    if (filters?.currency && filters.currency !== 'ALL') {
      where.currency = toCurrencyUpper(filters.currency);
    }
    if (filters?.referenceType && filters.referenceType !== 'ALL') {
      where.referenceType = filters.referenceType;
    }
    if (filters?.organisationId) {
      where.organisationId = filters.organisationId;
    }

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    const rows = await this.prisma.financialLedgerEntry.findMany({
      where,
      orderBy: [{ recordedAt: 'desc' }, { createdAt: 'desc' }],
      take,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    return rows.map(serializeEntry);
  }

  async getTrialBalance(filters?: {
    fiscalPeriod?: string;
    currency?: string;
  }): Promise<TrialBalanceSummary> {
    const currency = toCurrencyUpper(filters?.currency);
    const fiscalPeriod = filters?.fiscalPeriod?.trim() || 'ALL';

    const where: any = { currency };
    if (fiscalPeriod !== 'ALL') {
      where.fiscalPeriod = fiscalPeriod;
    }

    const entries = await this.prisma.financialLedgerEntry.findMany({
      where,
      orderBy: [{ accountCode: 'asc' }, { recordedAt: 'asc' }],
    });

    const buckets = new Map<
      string,
      { debit: bigint; credit: bigint; count: number; name: string }
    >();

    for (const entry of entries) {
      const code = entry.accountCode;
      const def = CHART_OF_ACCOUNTS[code as ChartOfAccountCode];
      const bucket = buckets.get(code) || {
        debit: BigInt(0),
        credit: BigInt(0),
        count: 0,
        name: entry.accountName || def?.name || code,
      };
      const amt = BigInt(entry.amountMinorUnits || 0);
      if (entry.entryType === 'DEBIT') {
        bucket.debit += amt;
      } else if (entry.entryType === 'CREDIT') {
        bucket.credit += amt;
      }
      bucket.count += 1;
      buckets.set(code, bucket);
    }

    let totalDebits = BigInt(0);
    let totalCredits = BigInt(0);

    const accounts: TrialBalanceAccountRow[] = Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, bucket]) => {
        const def = CHART_OF_ACCOUNTS[code as ChartOfAccountCode];
        const category = def?.category || 'ASSET';
        const normalBalance = def?.normalBalance || 'DEBIT';
        const net =
          normalBalance === 'DEBIT'
            ? bucket.debit - bucket.credit
            : bucket.credit - bucket.debit;

        totalDebits += bucket.debit;
        totalCredits += bucket.credit;

        return {
          accountCode: code,
          accountName: bucket.name,
          accountCategory: category,
          debitTotalMinorUnits: bucket.debit.toString(),
          creditTotalMinorUnits: bucket.credit.toString(),
          netBalanceMinorUnits: net.toString(),
          entryCount: bucket.count,
        };
      });

    return {
      fiscalPeriod,
      currency,
      totalDebitsMinorUnits: totalDebits.toString(),
      totalCreditsMinorUnits: totalCredits.toString(),
      isBalanced: totalDebits === totalCredits,
      accounts,
    };
  }

  async reconcileBatch(journalBatchId: string) {
    const entries = await this.prisma.financialLedgerEntry.findMany({
      where: { journalBatchId },
    });

    if (!entries.length) {
      throw new NotFoundException(`Journal batch '${journalBatchId}' not found.`);
    }

    let debits = BigInt(0);
    let credits = BigInt(0);
    for (const e of entries) {
      const amt = BigInt(e.amountMinorUnits || 0);
      if (e.entryType === 'DEBIT') debits += amt;
      else if (e.entryType === 'CREDIT') credits += amt;
    }

    if (debits !== credits) {
      throw new BadRequestException(
        `Cannot reconcile unbalanced batch '${journalBatchId}': debits=${debits.toString()}, credits=${credits.toString()}.`,
      );
    }

    const reconciledAt = new Date();
    const res = await this.prisma.financialLedgerEntry.updateMany({
      where: { journalBatchId },
      data: { isReconciled: true, reconciledAt },
    });

    return {
      journalBatchId,
      reconciledCount: res.count ?? entries.length,
      reconciledAt: reconciledAt.toISOString(),
      totalMinorUnits: debits.toString(),
    };
  }
}
