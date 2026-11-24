import { Test, TestingModule } from '@nestjs/testing';
import { RevenueLeakageService } from './revenue-leakage.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('RevenueLeakageService', () => {
  let service: RevenueLeakageService;

  const mockPrisma = {
    saasInvoice: {
      findMany: jest.fn(),
    },
    saasSubscription: {
      findMany: jest.fn(),
    },
    revenueLeakageAlert: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RevenueLeakageService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<RevenueLeakageService>(RevenueLeakageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('scanRevenueLeakage', () => {
    it('should detect overdue invoices and create leakage alert records', async () => {
      mockPrisma.saasInvoice.findMany.mockResolvedValue([
        {
          id: 'inv-overdue-1',
          invoiceNumber: 'INV-2026-999',
          totalAmount: 4500,
          currency: 'USD',
          dueDate: new Date(Date.now() - 10 * 86400000),
          status: 'past_due',
        },
      ]);

      mockPrisma.saasSubscription.findMany.mockResolvedValue([]);
      mockPrisma.revenueLeakageAlert.findFirst.mockResolvedValue(null);

      mockPrisma.revenueLeakageAlert.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'alert-1',
          ...data,
          createdAt: new Date(),
        }),
      );

      mockPrisma.revenueLeakageAlert.findMany.mockResolvedValue([
        {
          id: 'alert-1',
          organisationId: 'org-1',
          leakageType: 'failed_payment',
          severity: 'critical',
          estimatedAmountLost: 4500,
          currency: 'USD',
          description: 'Past-due invoice',
          evidenceDetails: { invoiceNumber: 'INV-2026-999' },
          status: 'open',
          createdAt: new Date(),
        },
      ]);

      const alerts = await service.scanRevenueLeakage('org-1');

      expect(alerts).toBeDefined();
      expect(alerts.length).toBe(1);
      expect(alerts[0].leakageType).toBe('failed_payment');
      expect(alerts[0].severity).toBe('critical');
      expect(alerts[0].estimatedAmountLost).toBe(4500);
      expect(mockPrisma.revenueLeakageAlert.create).toHaveBeenCalled();
    });
  });

  describe('remediateAlert', () => {
    it('should remediate leakage alert successfully', async () => {
      mockPrisma.revenueLeakageAlert.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.remediateAlert('org-1', 'alert-1', 'user-1', 'remediated');

      expect(result.success).toBe(true);
      expect(mockPrisma.revenueLeakageAlert.updateMany).toHaveBeenCalledWith({
        where: { id: 'alert-1', organisationId: 'org-1' },
        data: expect.objectContaining({
          status: 'remediated',
          remediatedByUserId: 'user-1',
        }),
      });
    });
  });
});
