// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: BILLING PROFILE SERVICE UNIT TESTS
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { BillingProfileService } from './billing-profile.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('BillingProfileService', () => {
  let service: BillingProfileService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      billingProfile: {
        findUnique: jest.fn(),
        create: jest.fn(),
        upsert: jest.fn(),
      },
      billingContact: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      organisation: {
        findUnique: jest.fn(),
      },
      billingAuditEvent: {
        create: jest.fn().mockResolvedValue({ id: 'audit-01' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingProfileService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BillingProfileService>(BillingProfileService);
  });

  describe('getProfile', () => {
    it('should return existing profile if present', async () => {
      const mockProfile = {
        id: 'prof-01',
        organisationId: 'org-1',
        legalName: 'Apex Holdings',
        billingEmail: 'ap@apex.com',
      };
      prisma.billingProfile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.getProfile('org-1');
      expect(result).toEqual(mockProfile);
    });

    it('should initialize and seed default profile if not existing', async () => {
      prisma.billingProfile.findUnique.mockResolvedValue(null);
      prisma.organisation.findUnique.mockResolvedValue({
        id: 'org-2',
        name: 'Apex Global',
        members: [{ user: { email: 'owner@apex.com' } }],
      });
      prisma.billingProfile.create.mockImplementation(({ data }: any) => ({
        id: 'prof-seeded',
        ...data,
      }));

      const seeded = await service.getProfile('org-2');
      expect(seeded.legalName).toBe('Apex Global');
      expect(seeded.billingEmail).toBe('owner@apex.com');
      expect(prisma.billingProfile.create).toHaveBeenCalled();
    });
  });

  describe('createContact', () => {
    it('should unset previous primary contact when creating new primary contact', async () => {
      prisma.billingContact.updateMany.mockResolvedValue({ count: 1 });
      prisma.billingContact.create.mockImplementation(({ data }: any) => ({
        id: 'cont-01',
        ...data,
      }));

      const contact = await service.createContact(
        'org-1',
        {
          name: 'Jane Doe',
          email: 'jane@apex.com',
          isPrimary: true,
          roleOrTitle: 'VP Finance',
        },
        'user-1',
      );

      expect(prisma.billingContact.updateMany).toHaveBeenCalledWith({
        where: { organisationId: 'org-1', isPrimary: true },
        data: { isPrimary: false },
      });
      expect(contact.isPrimary).toBe(true);
      expect(prisma.billingAuditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'billing.contact_created',
          }),
        }),
      );
    });
  });
});
