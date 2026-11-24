import { Test, TestingModule } from '@nestjs/testing';
import { SupportSlaService } from './support-sla.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('SupportSlaService', () => {
  let service: SupportSlaService;

  const mockPrisma = {
    supportSlaPolicy: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    supportHolidayCalendar: {
      findMany: jest.fn(),
    },
    customerSupportTicket: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    supportSlaEvent: {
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
        SupportSlaService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SupportSlaService>(SupportSlaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('isHoliday', () => {
    it('should return true if date matches holiday list', async () => {
      mockPrisma.supportHolidayCalendar.findMany.mockResolvedValue([
        { holidayDates: ['2026-12-25', '2026-01-01'] },
      ]);

      const isHol = await service.isHoliday('org-1', new Date('2026-12-25T10:00:00Z'));
      expect(isHol).toBe(true);
    });

    it('should return false if date does not match any holiday', async () => {
      mockPrisma.supportHolidayCalendar.findMany.mockResolvedValue([
        { holidayDates: ['2026-12-25'] },
      ]);

      const isHol = await service.isHoliday('org-1', new Date('2026-11-24T10:00:00Z'));
      expect(isHol).toBe(false);
    });
  });

  describe('evaluateTicketSla', () => {
    it('should flag SLA breach if elapsed time exceeds SLA resolution target', async () => {
      const pastCreated = new Date(Date.now() - 50 * 60 * 60 * 1000); // 50 hours ago
      mockPrisma.customerSupportTicket.findFirst.mockResolvedValue({
        id: 't-1',
        ticketNumber: 'TICK-101',
        status: 'open',
        slaHours: 24, // 24 hours target
        createdAt: pastCreated,
        isSlaBreached: false,
        comments: [],
      });
      mockPrisma.customerSupportTicket.update.mockResolvedValue({ id: 't-1', isSlaBreached: true });
      mockPrisma.supportSlaEvent.create.mockResolvedValue({});
      mockPrisma.supportTicketEvent.create.mockResolvedValue({});

      const res = await service.evaluateTicketSla('org-1', 't-1');

      expect(res.isSlaBreached).toBe(true);
      expect(mockPrisma.supportSlaEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'RESOLUTION_BREACHED',
            isBreached: true,
          }),
        }),
      );
    });
  });
});
