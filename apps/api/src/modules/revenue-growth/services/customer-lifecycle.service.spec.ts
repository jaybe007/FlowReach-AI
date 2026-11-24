import { Test, TestingModule } from '@nestjs/testing';
import { CustomerLifecycleService } from './customer-lifecycle.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('CustomerLifecycleService', () => {
  let service: CustomerLifecycleService;

  const mockPrisma = {
    customerLifecycleEvent: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    lead: {
      count: jest.fn(),
    },
    salesOpportunity: {
      count: jest.fn(),
    },
    customerAccount: {
      count: jest.fn(),
    },
    saasSubscription: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerLifecycleService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerLifecycleService>(CustomerLifecycleService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('recordTransition', () => {
    it('should create an auditable lifecycle transition event linking fromStage and toStage', async () => {
      mockPrisma.customerLifecycleEvent.findFirst.mockResolvedValue({
        id: 'evt-prev',
        toStage: 'sales_opportunity',
      });

      mockPrisma.customerLifecycleEvent.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'evt-new-1',
          ...data,
          createdAt: new Date(),
        }),
      );

      const result = await service.recordTransition('org-1', {
        customerId: 'cust-1',
        toStage: 'negotiation',
        triggerReason: 'Customer requested discount terms and pricing review',
      });

      expect(result).toBeDefined();
      expect(result.fromStage).toBe('sales_opportunity');
      expect(result.toStage).toBe('negotiation');
      expect(result.triggerReason).toContain('Customer requested discount');
      expect(mockPrisma.customerLifecycleEvent.create).toHaveBeenCalled();
    });
  });

  describe('getLifecycleDistribution', () => {
    it('should calculate counts across all 13 stages', async () => {
      mockPrisma.lead.count.mockResolvedValue(50);
      mockPrisma.salesOpportunity.count.mockResolvedValue(10);
      mockPrisma.customerAccount.count.mockResolvedValue(30);
      mockPrisma.saasSubscription.count.mockResolvedValue(25);

      const distribution = await service.getLifecycleDistribution('org-1');

      expect(distribution).toBeDefined();
      expect(distribution.length).toBe(13);
      expect(distribution[0].stageId).toBe('anonymous_prospect');
      expect(distribution[12].stageId).toBe('reactivated_customer');
    });
  });
});
