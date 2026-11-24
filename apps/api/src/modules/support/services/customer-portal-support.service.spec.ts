import { Test, TestingModule } from '@nestjs/testing';
import { CustomerPortalSupportService } from './customer-portal-support.service';
import { TicketManagementService } from './ticket-management.service';
import { AiSupportHelpdeskService } from './ai-support-helpdesk.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CustomerPortalSupportService', () => {
  let service: CustomerPortalSupportService;

  const mockPrisma = {
    customerAccount: {
      findFirst: jest.fn(),
    },
    customerSupportTicket: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    customerSupportComment: {
      create: jest.fn(),
    },
    supportTicketAttachment: {
      findMany: jest.fn(),
    },
    supportTicketEvent: {
      create: jest.fn(),
    },
    organisation: {
      findUnique: jest.fn(),
    },
    whiteLabelAccount: {
      findFirst: jest.fn(),
    },
  };

  const mockTicketManagementService = {
    createTicket: jest.fn(),
  };

  const mockAiHelpdeskService = {
    processIncomingTicketAiWorkflow: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerPortalSupportService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: TicketManagementService, useValue: mockTicketManagementService },
        { provide: AiSupportHelpdeskService, useValue: mockAiHelpdeskService },
      ],
    }).compile();

    service = module.get<CustomerPortalSupportService>(CustomerPortalSupportService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('submitPortalTicket', () => {
    it('should throw NotFoundException if customer account is not found', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue(null);

      await expect(
        service.submitPortalTicket('org-1', 'cust-missing', null, {
          subject: 'Issue',
          description: 'Details',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should submit ticket and trigger AI triage pipeline', async () => {
      mockPrisma.customerAccount.findFirst.mockResolvedValue({ id: 'cust-1' });
      mockTicketManagementService.createTicket.mockResolvedValue({ id: 't-1' });

      const res = await service.submitPortalTicket('org-1', 'cust-1', 'contact-1', {
        subject: 'Portal Issue',
        description: 'Details',
      });

      expect(res.id).toBe('t-1');
      expect(mockTicketManagementService.createTicket).toHaveBeenCalledWith(
        'org-1',
        expect.objectContaining({
          channel: 'portal',
          customerId: 'cust-1',
        }),
        undefined,
      );
    });
  });

  describe('getPortalBranding', () => {
    it('should return white-label branding when available', async () => {
      mockPrisma.organisation.findUnique.mockResolvedValue({
        id: 'org-1',
        name: 'Default Org',
        settings: {},
      });

      mockPrisma.whiteLabelAccount.findFirst.mockResolvedValue({
        id: 'wl-1',
        status: 'active',
        branding: {
          brandName: 'Custom Enterprise Portal',
          primaryColor: '#059669',
          accentColor: '#10B981',
          supportEmail: 'custom@enterprise.com',
        },
      });

      const branding = await service.getPortalBranding('org-1');

      expect(branding.brandName).toBe('Custom Enterprise Portal');
      expect(branding.primaryColor).toBe('#059669');
      expect(branding.supportEmail).toBe('custom@enterprise.com');
    });
  });
});
