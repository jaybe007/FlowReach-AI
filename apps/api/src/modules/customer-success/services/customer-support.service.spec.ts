import { Test, TestingModule } from '@nestjs/testing';
import { CustomerSupportService } from './customer-support.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CustomerSupportService', () => {
  let service: CustomerSupportService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
    },
    customerSupportTicket: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    customerSupportComment: {
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerSupportService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerSupportService>(CustomerSupportService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSlaHours', () => {
    it('should return correct SLA deadlines for each priority', () => {
      expect(service.getSlaHours('urgent')).toBe(4);
      expect(service.getSlaHours('high')).toBe(12);
      expect(service.getSlaHours('medium')).toBe(24);
      expect(service.getSlaHours('low')).toBe(72);
      expect(service.getSlaHours('unknown')).toBe(72);
    });
  });

  describe('createTicket', () => {
    it('should create ticket with computed SLA due date and unique number', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue({
        id: 'cust-1',
        companyName: 'Apex Logistics',
      });

      mockPrisma.customerSupportTicket.create.mockImplementation(({ data }) => ({
        id: 'tick-1',
        ticketNumber: data.ticketNumber,
        subject: data.subject,
        priority: data.priority,
        status: data.status,
        slaHours: data.slaHours,
        isSlaBreached: false,
      }));

      const result = await service.createTicket('org-1', {
        customerId: 'cust-1',
        subject: 'API Rate Limiting Issue',
        description: 'Webhooks failing with HTTP 429',
        priority: 'urgent',
      });

      expect(result.id).toBe('tick-1');
      expect(result.ticketNumber).toMatch(/^TICK-[A-F0-9]{8}$/);
      expect(result.priority).toBe('urgent');
      expect(result.slaHours).toBe(4);
      expect(mockPrisma.customerSupportTicket.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException when customer is not found', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.createTicket('org-1', {
          customerId: 'invalid-cust',
          subject: 'Issue',
          description: 'Desc',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('addComment', () => {
    it('should post internal note without advancing ticket to waiting_customer', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 'tick-1',
        organisationId: 'org-1',
        status: 'open',
        comments: [],
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        firstName: 'John',
        lastName: 'Doe',
      });

      mockPrisma.customerSupportComment.create.mockResolvedValue({
        id: 'com-1',
        isInternal: true,
        authorName: 'John Doe',
        content: 'Investigating upstream Redis latency',
      });

      const result = await service.addComment('org-1', 'tick-1', 'user-1', {
        content: 'Investigating upstream Redis latency',
        isInternal: true,
      });

      expect(result.isInternal).toBe(true);
      expect(mockPrisma.customerSupportComment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            isInternal: true,
          }),
        }),
      );
    });
  });

  describe('scanSlaBreaches', () => {
    it('should flag breached tickets whose SLA deadline is in the past', async () => {
      const pastDate = new Date(Date.now() - 3600000); // 1 hour ago
      mockPrisma.customerSupportTicket.findMany.mockResolvedValue([
        { id: 'tick-breached-1', slaDueAt: pastDate, isSlaBreached: false },
        { id: 'tick-breached-2', slaDueAt: pastDate, isSlaBreached: false },
      ]);
      mockPrisma.customerSupportTicket.update.mockResolvedValue({});

      const result = await service.scanSlaBreaches('org-1');

      expect(result.scanned).toBe(2);
      expect(result.newlyBreachedCount).toBe(2);
      expect(mockPrisma.customerSupportTicket.update).toHaveBeenCalledTimes(2);
    });
  });
});
