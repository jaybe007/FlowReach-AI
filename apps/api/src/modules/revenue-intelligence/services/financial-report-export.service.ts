// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: FINANCIAL REPORT EXPORT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { BadRequestException, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  FINANCIAL_REPORT_FORMATS,
  FINANCIAL_REPORT_TYPES,
  FinancialReportExportResult,
  FinancialReportFormat,
  FinancialReportType,
  REVENUE_INTELLIGENCE_DEFAULTS,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { GenerateFinancialExportDto } from '../dto/revenue-intelligence.dto';
import { FinancialLedgerService } from './financial-ledger.service';
import { RevenueIntelligenceService } from './revenue-intelligence.service';

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function rowsToCsv(headers: string[], rows: Record<string, any>[]): string {
  const lines = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const row of rows.slice(0, REVENUE_INTELLIGENCE_DEFAULTS.MAX_EXPORT_ROWS)) {
    lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
  }
  return lines.join('\n');
}

@Injectable()
export class FinancialReportExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revenueService: RevenueIntelligenceService,
    private readonly ledgerService: FinancialLedgerService,
  ) {}

  async generateExport(
    dto: GenerateFinancialExportDto,
    actorUserId: string,
  ): Promise<FinancialReportExportResult> {
    if (!FINANCIAL_REPORT_TYPES.includes(dto.reportType)) {
      throw new BadRequestException(`Unsupported financial reportType '${dto.reportType}'.`);
    }

    const format: FinancialReportFormat = dto.format || 'CSV';
    if (!FINANCIAL_REPORT_FORMATS.includes(format)) {
      throw new BadRequestException(`Unsupported export format '${format}'.`);
    }

    const currency = (dto.currency || REVENUE_INTELLIGENCE_DEFAULTS.DEFAULT_CURRENCY)
      .trim()
      .toUpperCase();
    const periodEnd = dto.periodEnd ? new Date(dto.periodEnd) : new Date();
    const periodStart = dto.periodStart
      ? new Date(dto.periodStart)
      : new Date(periodEnd.getTime() - 30 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) {
      throw new BadRequestException('Invalid periodStart or periodEnd date range.');
    }

    let payloadData: any;
    let headers: string[] = [];
    let csvRows: Record<string, any>[] = [];

    if (dto.reportType === 'MRR_MOVEMENT') {
      const series = await this.revenueService.listDailySnapshots(currency, 90);
      payloadData = series;
      headers = [
        'snapshotDate',
        'currency',
        'totalMrrMinorUnits',
        'totalArrMinorUnits',
        'newMrrMinorUnits',
        'expansionMrrMinorUnits',
        'contractionMrrMinorUnits',
        'churnedMrrMinorUnits',
        'netNewMrrMinorUnits',
        'collectedRevenueMinorUnits',
        'activeSubscriptionsCount',
        'nrrPercent',
        'grrPercent',
      ];
      csvRows = series;
    } else if (dto.reportType === 'TRIAL_BALANCE') {
      const tb = await this.ledgerService.getTrialBalance({ currency });
      payloadData = tb;
      headers = [
        'accountCode',
        'accountName',
        'accountCategory',
        'debitTotalMinorUnits',
        'creditTotalMinorUnits',
        'netBalanceMinorUnits',
        'entryCount',
      ];
      csvRows = tb.accounts;
    } else if (dto.reportType === 'REVENUE_RECOGNITION') {
      const rows = await this.revenueService.getRevenueRecognitionSchedule(currency, 12);
      payloadData = rows;
      headers = [
        'fiscalPeriod',
        'currency',
        'invoicedSubtotalMinorUnits',
        'taxLiabilityMinorUnits',
        'recognizedRevenueMinorUnits',
        'deferredRevenueMinorUnits',
        'refundsAndCreditsMinorUnits',
        'netRecognizedRevenueMinorUnits',
        'invoiceCount',
      ];
      csvRows = rows;
    } else if (dto.reportType === 'COHORT_RETENTION') {
      const cohorts = await this.revenueService.getCohortRetention(currency, 12);
      payloadData = cohorts;
      headers = [
        'cohortMonth',
        'startingOrganisations',
        'startingMrrMinorUnits',
        'retainedOrganisations',
        'currentMrrMinorUnits',
        'logoRetentionPercent',
        'netDollarRetentionPercent',
        'grossDollarRetentionPercent',
      ];
      csvRows = cohorts;
    } else {
      const [overview, trialBalance, cohorts] = await Promise.all([
        this.revenueService.getOverview(currency),
        this.ledgerService.getTrialBalance({ currency }),
        this.revenueService.getCohortRetention(currency, 6),
      ]);
      payloadData = { overview, trialBalance, cohorts };
      headers = [
        'currency',
        'totalMrrMinorUnits',
        'totalArrMinorUnits',
        'netNewMrrMinorUnits',
        'collectedRevenueMinorUnits',
        'grossProfitMinorUnits',
        'nrrPercent',
        'grrPercent',
        'arpaMinorUnits',
        'estimatedLtvMinorUnits',
        'activeSubscriptionsCount',
      ];
      csvRows = [overview];
    }

    const content =
      format === 'CSV'
        ? rowsToCsv(headers, csvRows)
        : JSON.stringify(payloadData, null, 2);

    const rowCount = csvRows.length;
    const checksumSha256 = crypto
      .createHash('sha256')
      .update(content, 'utf8')
      .digest('hex')
      .toUpperCase();

    const dateCompact = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const reportCode = `EXP-${dateCompact}-${suffix}`;

    const record = await this.prisma.financialReportExport.create({
      data: {
        reportCode,
        reportType: dto.reportType,
        format,
        currency,
        periodStart,
        periodEnd,
        rowCount,
        checksumSha256,
        generatedByUserId: actorUserId,
        summaryJson: {
          reportType: dto.reportType,
          format,
          currency,
          rowCount,
        },
      },
    });

    return {
      id: record.id,
      reportCode: record.reportCode,
      reportType: record.reportType as FinancialReportType,
      format: record.format as FinancialReportFormat,
      currency: record.currency,
      periodStart: record.periodStart.toISOString(),
      periodEnd: record.periodEnd.toISOString(),
      rowCount: record.rowCount,
      checksumSha256: record.checksumSha256,
      content,
      createdAt: record.createdAt.toISOString(),
    };
  }

  async listExports(limit = 50) {
    const take = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return this.prisma.financialReportExport.findMany({
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
