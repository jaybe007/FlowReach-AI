import { Test, TestingModule } from '@nestjs/testing';
import { CustomerSatisfactionService } from './customer-satisfaction.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('CustomerSatisfactionService', () => {
  let service: CustomerSatisfactionService;

  const mockPrisma = {
    customerSupportTicket: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    supportCustomerFeedback: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    supportTicketEvent: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerSatisfactionService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerSatisfactionService>(CustomerSatisfactionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('submitFeedback', () => {
    it('should throw NotFoundException if ticket is not found', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue(null);

      await expect(
        service.submitFeedback('org-1', {
          ticketId: 't-missing',
          satisfactionScore: 5,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if feedback was already submitted', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({ id: 't-1', customerId: 'c-1' });
      mockPrisma.supportCustomerFeedback.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.submitFeedback('org-1', {
          ticketId: 't-1',
          satisfactionScore: 5,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should submit feedback successfully and identify complaint on <= 2 score', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 't-1',
        ticketNumber: 'TICK-101',
        customerId: 'c-1',
      });
      mockPrisma.supportCustomerFeedback.findUnique.mockResolvedValue(null);
      mockPrisma.supportCustomerFeedback.create.mockResolvedValue({
        id: 'fb-1',
        satisfactionScore: 1,
        feedbackComment: 'Terrible delay',
      });
      mockPrisma.supportTicketEvent.create.mockResolvedValue({});

      const res = await service.submitFeedback('org-1', {
        ticketId: 't-1',
        satisfactionScore: 1,
        feedbackComment: 'Terrible delay',
      });

      expect(res.satisfactionScore).toBe(1);
      expect(mockPrisma.supportTicketEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'FEEDBACK_RECEIVED',
            eventDetails: expect.objectContaining({
              isComplaint: true,
            }),
          }),
        }),
      );
    });
  });

  describe('getCsatMetrics', () => {
    it('should calculate CSAT average and complaint percentage accurately', async () => {
      mockPrisma.customerSupportTicket.findMany.mockResolvedValue([{ id: 't-1' }, { id: 't-2' }]);
      mockPrisma.supportCustomerFeedback.findMany.mockResolvedValue([
        { satisfactionScore: 5 },
        { satisfactionScore: 4 },
        { satisfactionScore: 1 }, // complaint
      ]);

      const metrics = await service.getCsatMetrics('org-1');

      expect(metrics.totalResponses).toBe(3);
      expect(metrics.averageScore).toBe(3.33); // (5+4+1)/3 = 3.33
      expect(metrics.complaintCount).toBe(1);
      expect(metrics.complaintRatePercent).toBe(33); // 1/3 * 100 = 33%
    });
  });
});
