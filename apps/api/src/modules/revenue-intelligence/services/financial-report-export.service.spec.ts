import { ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
import { RevenueIntelligenceController } from '../controllers/revenue-intelligence.controller';
import { FinancialReportExportService, escapeCsvCell } from './financial-report-export.service';

describe('FinancialReportExportService & RevenueIntelligenceController Security', () => {
  it('neutralizes CSV spreadsheet formula injection payloads and persists SHA-256 checksum', async () => {
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell('+cmd|/C calc')).toBe("'+cmd|/C calc");
    expect(escapeCsvCell('-1+1')).toBe("'-1+1");
    expect(escapeCsvCell('@HYPERLINK("bad")')).toBe('"\'@HYPERLINK(""bad"")"');

    const mockPrisma = {
      financialReportExport: {
        create: jest.fn(({ data }) =>
          Promise.resolve({
            id: 'exp-1',
            ...data,
            createdAt: new Date('2026-12-02T04:00:00Z'),
          }),
        ),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const mockLedgerService = {
      getTrialBalance: jest.fn().mockResolvedValue({
        fiscalPeriod: 'ALL',
        currency: 'USD',
        totalDebitsMinorUnits: '10000',
        totalCreditsMinorUnits: '10000',
        isBalanced: true,
        accounts: [
          {
            accountCode: '4000',
            accountName: '=CMD|calc',
            accountCategory: 'REVENUE',
            debitTotalMinorUnits: '0',
            creditTotalMinorUnits: '10000',
            netBalanceMinorUnits: '10000',
            entryCount: 1,
          },
        ],
      }),
    };

    const service = new FinancialReportExportService(
      mockPrisma as any,
      {} as any,
      mockLedgerService as any,
    );

    const exportRes = await service.generateExport(
      {
        reportType: 'TRIAL_BALANCE',
        format: 'CSV',
        currency: 'USD',
      },
      'super-admin-1',
    );

    expect(exportRes.content).toContain("4000,'=CMD|calc,REVENUE");
    const expectedHash = crypto
      .createHash('sha256')
      .update(exportRes.content, 'utf8')
      .digest('hex')
      .toUpperCase();
    expect(exportRes.checksumSha256).toBe(expectedHash);
    expect(mockPrisma.financialReportExport.create).toHaveBeenCalledTimes(1);
  });

  it('blocks non-super-admin actors across RevenueIntelligenceController endpoints with ForbiddenException', async () => {
    const controller = new RevenueIntelligenceController({} as any, {} as any, {} as any);

    await expect(
      controller.getOverview({ id: 'tenant-owner-1', isSuperAdmin: false }, 'USD'),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      controller.getTrialBalance({ id: 'finance-admin-1', isSuperAdmin: false }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      controller.generateExport(
        { id: 'org-admin-1', isSuperAdmin: false },
        { reportType: 'EXECUTIVE_BOARD_PACK', format: 'CSV' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
