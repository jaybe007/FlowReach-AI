import { Test, TestingModule } from '@nestjs/testing';
import { CustomerHealthService } from './customer-health.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CustomerHealthService', () => {
  let service: CustomerHealthService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    customerHealthHistory: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerHealthService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerHealthService>(CustomerHealthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('classifyScore', () => {
    it('should classify scores into correct thresholds', () => {
      expect(service.classifyScore(90)).toBe('excellent');
      expect(service.classifyScore(85)).toBe('excellent');
      expect(service.classifyScore(75)).toBe('healthy');
      expect(service.classifyScore(70)).toBe('healthy');
      expect(service.classifyScore(60)).toBe('needs_attention');
      expect(service.classifyScore(50)).toBe('needs_attention');
      expect(service.classifyScore(40)).toBe('at_risk');
      expect(service.classifyScore(30)).toBe('at_risk');
      expect(service.classifyScore(20)).toBe('critical');
      expect(service.classifyScore(0)).toBe('critical');
    });
  });

  describe('calculateCustomerHealth', () => {
    it('should calculate health score correctly for a healthy active customer', async () => {
      const mockCustomer = {
        id: 'cust-1',
        customerNumber: 'CUST-1001',
        companyName: 'Acme Global',
        customerStatus: 'active',
        contractRenewalDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        supportTickets: [],
        feedbackResponses: [{ score: 5 }],
        onboardingRecords: [{ status: 'completed', progressPercent: 100 }],
        renewals: [],
      };

      mockPrisma.customerAccount.findFirst.mockResolvedValue(mockCustomer);
      mockPrisma.customerHealthHistory.findFirst.mockResolvedValue(null);
      mockPrisma.customerHealthHistory.create.mockResolvedValue({ id: 'hist-1' });
      mockPrisma.customerAccount.update.mockResolvedValue({ ...mockCustomer, healthScore: 92 });

      const result = await service.calculateCustomerHealth('org-1', 'cust-1');

      expect(result.customerId).toBe('cust-1');
      expect(result.healthScore).toBeGreaterThanOrEqual(85);
      expect(result.healthClassification).toBe('excellent');
      expect(mockPrisma.customerHealthHistory.create).toHaveBeenCalled();
    });

    it('should penalize health score when urgent tickets and negative feedback exist', async () => {
      const mockCustomer = {
        id: 'cust-2',
        customerNumber: 'CUST-1002',
        companyName: 'Struggling Corp',
        customerStatus: 'needs_attention',
        contractRenewalDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // renewal soon
        supportTickets: [
          { priority: 'urgent', status: 'open', isSlaBreached: true },
          { priority: 'urgent', status: 'open', isSlaBreached: false },
        ],
        feedbackResponses: [{ score: 1 }],
        onboardingRecords: [{ status: 'blocked', progressPercent: 40 }],
        renewals: [],
      };

      mockPrisma.customerAccount.findFirst.mockResolvedValue(mockCustomer);
      mockPrisma.customerHealthHistory.findFirst.mockResolvedValue(null);
      mockPrisma.customerHealthHistory.create.mockResolvedValue({ id: 'hist-2' });
      mockPrisma.customerAccount.update.mockResolvedValue({ ...mockCustomer, healthScore: 45 });

      const result = await service.calculateCustomerHealth('org-1', 'cust-2');

      expect(result.healthScore).toBeLessThan(60);
      expect(result.reasons.length).toBeGreaterThan(0);
      expect(result.healthClassification).toMatch(/needs_attention|at_risk|critical/);
    });

    it('should throw NotFoundException if customer does not exist in org', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.calculateCustomerHealth('org-1', 'nonexistent-cust'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
