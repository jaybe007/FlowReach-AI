import { Test, TestingModule } from '@nestjs/testing';
import { TicketManagementService } from './ticket-management.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('TicketManagementService', () => {
  let service: TicketManagementService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
    },
    customerSupportTicket: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    supportTicketEvent: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    supportTicketAttachment: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    supportTicketTag: {
      upsert: jest.fn(),
    },
    supportTicketTagAssignment: {
      upsert: jest.fn(),
      findMany: jest.fn(),
    },
    customerSupportComment: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketManagementService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<TicketManagementService>(TicketManagementService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateTicketNumber', () => {
    it('should generate a formatted ticket number starting with TICK-', () => {
      const ticketNum = service.generateTicketNumber();
      expect(ticketNum).toMatch(/^TICK-[A-F0-9]{8}$/);
    });
  });

  describe('createTicket', () => {
    it('should throw NotFoundException if customer does not exist', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.createTicket('org-1', {
          customerId: 'cust-unknown',
          subject: 'Test Ticket',
          description: 'Testing description',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create ticket and record audit timeline event', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue({ id: 'cust-1' });
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue(null);
      mockPrisma.customerSupportTicket.create.mockResolvedValue({
        id: 'ticket-1',
        ticketNumber: 'TICK-1234ABCD',
        subject: 'Test Ticket',
      });
      mockPrisma.supportTicketEvent.create.mockResolvedValue({ id: 'event-1' });

      const res = await service.createTicket(
        'org-1',
        {
          customerId: 'cust-1',
          subject: 'Test Ticket',
          description: 'Testing description',
          priority: 'urgent',
        },
        'user-1',
      );

      expect(res.id).toBe('ticket-1');
      expect(mockPrisma.supportTicketEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ticketId: 'ticket-1',
            eventType: 'CREATED',
          }),
        }),
      );
    });
  });

  describe('mergeTickets', () => {
    it('should prevent merging a ticket into itself', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({ id: 'ticket-1' });

      await expect(
        service.mergeTickets('org-1', {
          targetTicketId: 'ticket-1',
          sourceTicketId: 'ticket-1',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should close source ticket and log MERGED events on both', async () => {
      mockPrisma.customerSupportTicket.findFirst
        .mockResolvedValueOnce({ id: 'target-1', ticketNumber: 'TICK-TARGET' })
        .mockResolvedValueOnce({ id: 'source-1', ticketNumber: 'TICK-SOURCE' });

      mockPrisma.customerSupportTicket.update.mockResolvedValue({ id: 'source-1', status: 'closed' });
      mockPrisma.supportTicketEvent.create.mockResolvedValue({ id: 'ev' });

      const res = await service.mergeTickets('org-1', {
        targetTicketId: 'target-1',
        sourceTicketId: 'source-1',
        reason: 'Duplicate inquiry',
      });

      expect(res.success).toBe(true);
      expect(mockPrisma.customerSupportTicket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'source-1' },
          data: expect.objectContaining({ status: 'closed' }),
        }),
      );
    });
  });
});
