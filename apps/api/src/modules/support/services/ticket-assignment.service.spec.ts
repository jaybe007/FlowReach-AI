import { Test, TestingModule } from '@nestjs/testing';
import { TicketAssignmentService } from './ticket-assignment.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('TicketAssignmentService', () => {
  let service: TicketAssignmentService;

  const mockPrisma = {
    customerSupportTicket: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    supportDepartment: {
      findFirst: jest.fn(),
    },
    supportAgentAvailability: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
    },
    supportTicketEvent: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketAssignmentService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<TicketAssignmentService>(TicketAssignmentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('autoAssignTicket', () => {
    it('should throw NotFoundException if ticket does not exist', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue(null);

      await expect(service.autoAssignTicket('org-1', 'ticket-missing')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should route technical support ticket to eligible department agent with lowest workload', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 'ticket-1',
        ticketNumber: 'TICK-100',
        category: 'technical_support',
        priority: 'high',
        assignedAgentId: null,
      });

      mockPrisma.supportDepartment.findFirst.mockResolvedValue({
        id: 'dept-tech',
        name: 'Technical Support',
        members: [
          { userId: 'agent-1', maxConcurrentTickets: 10 },
          { userId: 'agent-2', maxConcurrentTickets: 10 },
        ],
      });

      mockPrisma.supportAgentAvailability.findMany.mockResolvedValue([
        { userId: 'agent-1', activeTicketsCount: 4, status: 'online' },
        { userId: 'agent-2', activeTicketsCount: 1, status: 'online' }, // lowest workload
      ]);

      mockPrisma.customerSupportTicket.update.mockResolvedValue({
        id: 'ticket-1',
        assignedAgentId: 'agent-2',
        status: 'assigned',
        assignedAgent: { firstName: 'Jane', lastName: 'Doe', email: 'jane@flowreach.ai' },
      });

      mockPrisma.supportAgentAvailability.upsert.mockResolvedValue({});
      mockPrisma.supportTicketEvent.create.mockResolvedValue({});

      const res = await service.autoAssignTicket('org-1', 'ticket-1');
      expect(res.success).toBe(true);
      expect(mockPrisma.customerSupportTicket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            assignedAgentId: 'agent-2',
          }),
        }),
      );
    });
  });

  describe('escalateTicket', () => {
    it('should escalate ticket priority to urgent and record event', async () => {
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 'ticket-1',
        priority: 'medium',
        category: 'technical_support',
      });
      mockPrisma.supportDepartment.findFirst.mockResolvedValue({ id: 'eng', name: 'Engineering' });
      mockPrisma.customerSupportTicket.update.mockResolvedValue({
        id: 'ticket-1',
        status: 'escalated',
        priority: 'urgent',
      });
      mockPrisma.supportTicketEvent.create.mockResolvedValue({});

      const res = await service.escalateTicket('org-1', 'ticket-1', 'Critical customer outage', 'agent-1');

      expect(res.status).toBe('escalated');
      expect(mockPrisma.supportTicketEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'ESCALATED',
          }),
        }),
      );
    });
  });
});
