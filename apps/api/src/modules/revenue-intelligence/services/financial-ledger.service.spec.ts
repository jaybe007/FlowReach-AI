import { BadRequestException } from '@nestjs/common';
import { FinancialLedgerService } from './financial-ledger.service';

describe('FinancialLedgerService', () => {
  const createMockPrisma = () => {
    const entriesCreated: any[] = [];
    const prisma: any = {
      financialLedgerEntry: {
        create: jest.fn(({ data }) => {
          const rec = { id: `gle-${entriesCreated.length + 1}`, ...data };
          entriesCreated.push(rec);
          return Promise.resolve(rec);
        }),
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      saasInvoice: {
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(prisma)),
      _entriesCreated: entriesCreated,
    };
    return prisma;
  };

  it('rejects unbalanced journal entries (Debits !== Credits) without writing to DB', async () => {
    const mockPrisma = createMockPrisma();
    const service = new FinancialLedgerService(mockPrisma);

    await expect(
      service.postBalancedJournal(
        {
          currency: 'USD',
          referenceType: 'ADJUSTMENT',
          referenceId: 'ADJ-001',
          description: 'Unbalanced adjustment attempt',
          lines: [
            { entryType: 'DEBIT', accountCode: '1000', amountMinorUnits: 10000 },
            { entryType: 'CREDIT', accountCode: '4000', amountMinorUnits: 9900 },
          ],
        },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockPrisma.financialLedgerEntry.create).not.toHaveBeenCalled();
  });

  it('rejects unknown account codes and non-positive minor-unit amounts', async () => {
    const mockPrisma = createMockPrisma();
    const service = new FinancialLedgerService(mockPrisma);

    await expect(
      service.postBalancedJournal(
        {
          currency: 'USD',
          referenceType: 'ADJUSTMENT',
          referenceId: 'ADJ-002',
          description: 'Invalid account code',
          lines: [
            { entryType: 'DEBIT', accountCode: '9999', amountMinorUnits: 5000 },
            { entryType: 'CREDIT', accountCode: '4000', amountMinorUnits: 5000 },
          ],
        },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.postBalancedJournal(
        {
          currency: 'USD',
          referenceType: 'ADJUSTMENT',
          referenceId: 'ADJ-003',
          description: 'Zero minor unit amount',
          lines: [
            { entryType: 'DEBIT', accountCode: '1000', amountMinorUnits: 0 },
            { entryType: 'CREDIT', accountCode: '4000', amountMinorUnits: 0 },
          ],
        },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('posts balanced journal atomically in $transaction with BigInt-safe JSON output', async () => {
    const mockPrisma = createMockPrisma();
    const service = new FinancialLedgerService(mockPrisma);

    const res = await service.postBalancedJournal(
      {
        organisationId: 'org-1',
        currency: 'usd',
        referenceType: 'PAYMENT',
        referenceId: 'PAY-100',
        description: 'Enterprise annual prepayment',
        fiscalPeriod: '2026-12',
        lines: [
          { entryType: 'DEBIT', accountCode: '1000', amountMinorUnits: 120000 },
          { entryType: 'CREDIT', accountCode: '4000', amountMinorUnits: 100000 },
          { entryType: 'CREDIT', accountCode: '2100', amountMinorUnits: 20000 },
        ],
      },
      'admin-1',
    );

    expect(() => JSON.stringify(res)).not.toThrow();
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(res.isBalanced).toBe(true);
    expect(res.currency).toBe('USD');
    expect(res.totalDebitsMinorUnits).toBe('120000');
    expect(res.totalCreditsMinorUnits).toBe('120000');
    expect(res.entries).toHaveLength(3);
    expect(res.entries[0].amountMinorUnits).toBe('120000');
  });

  it('posts PAID invoice into balanced 1000/4000/2100 entries and enforces idempotency on repeat invocation', async () => {
    const mockPrisma = createMockPrisma();
    const invoice = {
      id: 'inv-1',
      invoiceNumber: 'INV-2026-0009',
      organisationId: 'org-1',
      status: 'PAID',
      currency: 'USD',
      totalMinorUnits: BigInt(10750),
      taxMinorUnits: BigInt(750),
      issuedAt: new Date('2026-12-01T00:00:00Z'),
    };
    mockPrisma.saasInvoice.findUnique.mockResolvedValue(invoice);
    mockPrisma.financialLedgerEntry.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'gle-1',
          journalBatchId: 'JRN-202612-AAAABBBB',
          currency: 'USD',
          fiscalPeriod: '2026-12',
          entryType: 'DEBIT',
          accountCode: '1000',
          amountMinorUnits: BigInt(10750),
          amountDecimal: 107.5,
        },
      ]);

    const service = new FinancialLedgerService(mockPrisma);
    const first = await service.postInvoiceToLedger('inv-1', 'admin-1');
    expect(first.alreadyPosted).toBe(false);
    expect(first.entries).toHaveLength(3);
    expect(first.entries.map((e: any) => [e.entryType, e.accountCode, e.amountMinorUnits])).toEqual([
      ['DEBIT', '1000', '10750'],
      ['CREDIT', '4000', '10000'],
      ['CREDIT', '2100', '750'],
    ]);

    const second = await service.postInvoiceToLedger('inv-1', 'admin-1');
    expect(second.alreadyPosted).toBe(true);
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('computes balanced Chart-of-Accounts Trial Balance accurately', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.financialLedgerEntry.findMany.mockResolvedValue([
      {
        accountCode: '1000',
        accountName: 'Cash & Payment Gateway Clearing',
        entryType: 'DEBIT',
        amountMinorUnits: BigInt(50000),
      },
      {
        accountCode: '4000',
        accountName: 'Subscription Revenue',
        entryType: 'CREDIT',
        amountMinorUnits: BigInt(45000),
      },
      {
        accountCode: '2100',
        accountName: 'Sales Tax & VAT Payable',
        entryType: 'CREDIT',
        amountMinorUnits: BigInt(5000),
      },
    ]);

    const service = new FinancialLedgerService(mockPrisma);
    const tb = await service.getTrialBalance({ currency: 'USD', fiscalPeriod: '2026-12' });

    expect(tb.isBalanced).toBe(true);
    expect(tb.totalDebitsMinorUnits).toBe('50000');
    expect(tb.totalCreditsMinorUnits).toBe('50000');
    expect(tb.accounts.find((a) => a.accountCode === '4000')?.netBalanceMinorUnits).toBe('45000');
  });
});
