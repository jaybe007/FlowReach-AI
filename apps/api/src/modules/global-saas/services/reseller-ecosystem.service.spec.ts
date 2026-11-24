import { Test, TestingModule } from '@nestjs/testing';
import { ResellerEcosystemService } from './reseller-ecosystem.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('ResellerEcosystemService', () => {
  let service: ResellerEcosystemService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      resellerApplication: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      resellerAccount: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      resellerCustomerAssignment: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      resellerCommission: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        findMany: jest.fn(),
      },
      resellerPayout: {
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResellerEcosystemService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ResellerEcosystemService>(ResellerEcosystemService);
  });

  it('should submit a reseller application and set status to submitted', async () => {
    prisma.resellerApplication.create.mockResolvedValue({
      id: 'app-01',
      companyName: 'West Africa Reseller Partners',
      applicantEmail: 'partner@reseller.ng',
      status: 'submitted',
    });

    const app = await service.submitApplication({
      companyName: 'West Africa Reseller Partners',
      applicantName: 'Tunde Adebayo',
      applicantEmail: 'partner@reseller.ng',
      countryCode: 'NG',
      category: 'sales_reseller',
      businessProposal: 'Enterprise distribution in Lagos and Abuja',
    });

    expect(app.id).toBe('app-01');
    expect(app.status).toBe('submitted');
  });

  it('should calculate and record commission from verified transaction amount', async () => {
    prisma.resellerCustomerAssignment.findUnique.mockResolvedValue({
      resellerAccountId: 'res-01',
      customerOrgId: 'org-customer-01',
      isActive: true,
      customCommissionRate: null,
      resellerAccount: {
        defaultCommissionRate: new Prisma.Decimal(25.0),
      },
    });

    prisma.resellerCommission.create.mockResolvedValue({
      id: 'comm-01',
      resellerAccountId: 'res-01',
      customerOrgId: 'org-customer-01',
      sourceAmount: new Prisma.Decimal(1000.0),
      commissionRate: new Prisma.Decimal(25.0),
      commissionAmount: new Prisma.Decimal(250.0),
      status: 'approved',
    });

    const commission = await service.calculateCommission(
      'org-customer-01',
      1000.0,
      'USD',
      'inv-01',
      'pay-01',
    );

    expect(commission).not.toBeNull();
    expect(Number(commission?.commissionAmount)).toBe(250.0);
    expect(prisma.resellerAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'res-01' },
      }),
    );
  });

  it('should reverse commission on refund or chargeback and decrement totalEarned', async () => {
    prisma.resellerCommission.findUnique.mockResolvedValue({
      id: 'comm-01',
      resellerAccountId: 'res-01',
      commissionAmount: new Prisma.Decimal(250.0),
      status: 'approved',
    });
    prisma.resellerCommission.update.mockResolvedValue({
      id: 'comm-01',
      status: 'reversed',
      reversalReason: 'Customer requested full refund',
    });

    const reversed = await service.reverseCommission('comm-01', 'Customer requested full refund');
    expect(reversed.status).toBe('reversed');
    expect(prisma.resellerAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'res-01' },
      }),
    );
  });

  it('should create a payout batch for approved unpaid commissions', async () => {
    prisma.resellerCommission.findMany.mockResolvedValue([
      { id: 'comm-01', commissionAmount: new Prisma.Decimal(250.0) },
      { id: 'comm-02', commissionAmount: new Prisma.Decimal(150.0) },
    ]);
    prisma.resellerPayout.create.mockResolvedValue({
      id: 'payout-01',
      payoutRef: 'PAYOUT-ABC1',
      totalAmount: new Prisma.Decimal(400.0),
      status: 'completed',
    });

    const payout = await service.createPayoutBatch('res-01', 'bank_transfer', 'WIRE-TX-99');
    expect(Number(payout.totalAmount)).toBe(400.0);
    expect(prisma.resellerCommission.updateMany).toHaveBeenCalled();
  });
});
