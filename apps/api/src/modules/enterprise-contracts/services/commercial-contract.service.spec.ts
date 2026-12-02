import { BadRequestException } from '@nestjs/common';
import { CommercialContractService } from './commercial-contract.service';

describe('CommercialContractService', () => {
  const createMockPrisma = () => {
    const prisma: any = {
      organisation: {
        findUnique: jest.fn().mockResolvedValue({ id: 'org-1', name: 'Global Corp' }),
      },
      commercialContract: {
        create: jest.fn(({ data }) => Promise.resolve({ id: 'ctr-1', ...data })),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn(({ data }) =>
          Promise.resolve({
            id: 'ctr-1',
            contractNumber: 'CTR-202612-AAA111',
            totalContractValueMinorUnits: BigInt(1200000),
            totalContractValueDecimal: 12000,
            monthlyExecutionQuota: BigInt(500000),
            ...data,
          }),
        ),
      },
      contractMilestoneSchedule: {
        create: jest.fn(({ data }) => Promise.resolve({ id: 'ms-1', ...data })),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      enterpriseProvisioningOrder: {
        count: jest.fn().mockResolvedValue(2),
      },
      $transaction: jest.fn(async (cb: (tx: any) => Promise<any>) => cb(prisma)),
    };
    return prisma;
  };

  it('rejects invalid dates and milestone totals exceeding TCV', async () => {
    const mockPrisma = createMockPrisma();
    const service = new CommercialContractService(mockPrisma);

    await expect(
      service.createContract({
        organisationId: 'org-1',
        contractType: 'MSA',
        title: 'Bad Dates Contract',
        effectiveDate: '2026-12-10',
        terminationDate: '2026-12-01',
        totalContractValueMinorUnits: 500000,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createContract({
        organisationId: 'org-1',
        contractType: 'SOW',
        title: 'Over-Allocated Milestones',
        effectiveDate: '2026-12-01',
        terminationDate: '2027-12-01',
        totalContractValueMinorUnits: 500000,
        milestones: [
          {
            milestoneNumber: 1,
            title: 'Upfront',
            dueDate: '2026-12-05',
            amountMinorUnits: 600000,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates draft contract with milestones, activates via countersignature & computes BigInt-safe overview', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.commercialContract.findUnique.mockResolvedValueOnce({
      id: 'ctr-1',
      contractNumber: 'CTR-202612-AAA111',
      status: 'DRAFT',
      totalContractValueMinorUnits: BigInt(1200000),
      totalContractValueDecimal: 12000,
      monthlyExecutionQuota: BigInt(500000),
      milestones: [
        {
          id: 'ms-1',
          milestoneNumber: 1,
          amountMinorUnits: BigInt(600000),
          amountDecimal: 6000,
        },
      ],
    });

    const service = new CommercialContractService(mockPrisma);
    const drafted = await service.createContract(
      {
        organisationId: 'org-1',
        contractType: 'ENTERPRISE_BUNDLE',
        title: 'Enterprise Global MSA',
        effectiveDate: '2026-12-01',
        terminationDate: '2027-12-01',
        totalContractValueMinorUnits: 1200000,
        currency: 'usd',
        milestones: [
          {
            milestoneNumber: 1,
            title: 'Initial Annual Installment',
            dueDate: '2026-12-15',
            amountMinorUnits: 600000,
          },
        ],
      },
      'admin-1',
    );
    expect(() => JSON.stringify(drafted)).not.toThrow();
    expect(drafted.totalContractValueMinorUnits).toBe('1200000');

    mockPrisma.commercialContract.findUnique.mockResolvedValueOnce({
      id: 'ctr-1',
      contractNumber: 'CTR-202612-AAA111',
      status: 'DRAFT',
    });
    const activated = await service.countersignAndActivate(
      'ctr-1',
      { signedByCustomerName: 'Jane Doe, CFO' },
      'admin-1',
    );
    expect(activated.status).toBe('ACTIVE');

    mockPrisma.commercialContract.findMany.mockResolvedValueOnce([
      {
        status: 'ACTIVE',
        terminationDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        totalContractValueMinorUnits: BigInt(1200000),
      },
    ]);
    mockPrisma.contractMilestoneSchedule.findMany.mockResolvedValueOnce([
      { amountMinorUnits: BigInt(600000) },
    ]);

    const overview = await service.getOverview('USD');
    expect(() => JSON.stringify(overview)).not.toThrow();
    expect(overview.activeContractsCount).toBe(1);
    expect(overview.expiringWithin60DaysCount).toBe(1);
    expect(overview.totalActiveTcvMinorUnits).toBe('1200000');
    expect(overview.scheduledMilestonesMinorUnits).toBe('600000');
  });

  it('scopes tenant contract listing strictly by organisationId', async () => {
    const mockPrisma = createMockPrisma();
    const service = new CommercialContractService(mockPrisma);

    await service.listForOrganisation('org-tenant-42');
    expect(mockPrisma.commercialContract.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organisationId: 'org-tenant-42' },
      }),
    );
  });
});
