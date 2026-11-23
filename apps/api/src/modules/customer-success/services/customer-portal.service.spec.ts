import { Test, TestingModule } from '@nestjs/testing';
import { CustomerPortalService } from './customer-portal.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';

describe('CustomerPortalService', () => {
  let service: CustomerPortalService;

  const mockPrisma = {
    customerAccount: {
      findUnique: jest.fn(),
    },
    customerPortalSession: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    customerOnboardingRecord: {
      findFirst: jest.fn(),
    },
    customerSupportTicket: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    customerSupportComment: {
      create: jest.fn(),
    },
    customerKnowledgeArticle: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerPortalService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CustomerPortalService>(CustomerPortalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('requestPortalSession', () => {
    it('should generate a 64-char hex token and return session details when credentials match', async () => {
      mockPrisma.customerAccount.findUnique.mockResolvedValue({
        id: 'cust-1',
        customerNumber: 'CUST-A1B2C3D4',
        companyName: 'Cloud Current Client',
        contacts: [
          {
            id: 'cont-1',
            firstName: 'Sarah',
            lastName: 'Connor',
            email: 'sarah@client.com',
          },
        ],
      });

      mockPrisma.customerPortalSession.create.mockImplementation(({ data }) => ({
        id: 'sess-1',
        token: data.token,
        expiresAt: data.expiresAt,
      }));

      const result = await service.requestPortalSession({
        customerNumber: 'CUST-A1B2C3D4',
        email: 'sarah@client.com',
      });

      expect(result.sessionToken).toBeDefined();
      expect(result.sessionToken.length).toBe(64); // 32 bytes hex = 64 chars
      expect(result.companyName).toBe('Cloud Current Client');
      expect(result.contactName).toBe('Sarah Connor');
    });

    it('should throw UnauthorizedException if customer number or email is invalid', async () => {
      mockPrisma.customerAccount.findUnique.mockResolvedValue(null);

      await expect(
        service.requestPortalSession({
          customerNumber: 'INVALID',
          email: 'unknown@test.com',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('validateSession', () => {
    it('should validate active session and return customer and contact context', async () => {
      const futureDate = new Date(Date.now() + 86400000);
      mockPrisma.customerPortalSession.findUnique.mockResolvedValue({
        id: 'sess-1',
        token: 'valid-token',
        contactEmail: 'sarah@client.com',
        expiresAt: futureDate,
        customer: {
          id: 'cust-1',
          contacts: [{ email: 'sarah@client.com', firstName: 'Sarah' }],
        },
      });

      const result = await service.validateSession('valid-token');

      expect(result.customer.id).toBe('cust-1');
      expect(result.contact?.firstName).toBe('Sarah');
    });

    it('should throw UnauthorizedException when token is expired', async () => {
      const pastDate = new Date(Date.now() - 86400000);
      mockPrisma.customerPortalSession.findUnique.mockResolvedValue({
        id: 'sess-1',
        token: 'expired-token',
        expiresAt: pastDate,
      });

      await expect(service.validateSession('expired-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getPortalDashboard (Privacy & Isolation)', () => {
    it('should strictly query customerSupportTicket comments with isInternal: false', async () => {
      const futureDate = new Date(Date.now() + 86400000);
      mockPrisma.customerPortalSession.findUnique.mockResolvedValue({
        id: 'sess-1',
        token: 'valid-token',
        contactEmail: 'sarah@client.com',
        expiresAt: futureDate,
        customer: {
          id: 'cust-1',
          companyName: 'Client Co',
          customerNumber: 'CUST-1234',
          contacts: [{ email: 'sarah@client.com', firstName: 'Sarah' }],
        },
      });

      mockPrisma.customerOnboardingRecord.findFirst.mockResolvedValue(null);
      mockPrisma.customerSupportTicket.findMany.mockResolvedValue([]);
      mockPrisma.customerKnowledgeArticle.findMany.mockResolvedValue([]);

      await service.getPortalDashboard('valid-token');

      // Verify that query to customerSupportTicket restricts comments to isInternal: false
      expect(mockPrisma.customerSupportTicket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { customerId: 'cust-1' },
          include: expect.objectContaining({
            comments: {
              where: { isInternal: false },
              orderBy: { createdAt: 'asc' },
            },
          }),
        }),
      );
    });
  });
});
