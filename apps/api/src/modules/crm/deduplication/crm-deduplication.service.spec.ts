import { Test, TestingModule } from '@nestjs/testing';
import { CrmDeduplicationService } from './crm-deduplication.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('CrmDeduplicationService', () => {
  let service: CrmDeduplicationService;
  let prisma: any;

  const mockOrgId = 'org-current-cloud-1';
  const mockUserId = 'user-rep-1';

  const mockLeadA = {
    id: 'lead-a',
    organisationId: mockOrgId,
    businessName: 'Horizon Real Estate Ltd',
    website: 'https://horizonrealestate.com',
    businessPhone: '+2348033445566',
    businessEmail: 'info@horizonrealestate.com',
    estimatedValue: 50000,
  };

  const mockLeadB = {
    id: 'lead-b',
    organisationId: mockOrgId,
    businessName: 'Horizon Real Estate',
    website: 'http://www.horizonrealestate.com',
    businessPhone: '08033445566',
    businessEmail: 'info@horizonrealestate.com',
    estimatedValue: 0,
  };

  beforeEach(async () => {
    prisma = {
      lead: {
        findMany: jest.fn().mockResolvedValue([mockLeadA, mockLeadB]),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'lead-a') return Promise.resolve(mockLeadA);
          if (where.id === 'lead-b') return Promise.resolve(mockLeadB);
          return Promise.resolve(null);
        }),
        update: jest.fn().mockResolvedValue(mockLeadA),
        delete: jest.fn().mockResolvedValue(mockLeadB),
      },
      crmDuplicateMatch: {
        upsert: jest.fn().mockResolvedValue({ id: 'match-1' }),
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      leadContact: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      salesTask: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      customerInteraction: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({ id: 'inter-1' }),
      },
      salesDocument: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(prisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CrmDeduplicationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CrmDeduplicationService>(CrmDeduplicationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('scanForDuplicates', () => {
    it('should identify matching website domains and phone numbers as duplicates', async () => {
      const res = await service.scanForDuplicates(mockOrgId);

      expect(res).toBeDefined();
      expect(res.scannedLeads).toBe(2);
      expect(res.detectedMatches).toBeGreaterThan(0);
      expect(prisma.crmDuplicateMatch.upsert).toHaveBeenCalled();
    });
  });

  describe('mergeLeads', () => {
    it('should non-destructively merge duplicate lead records into primary lead', async () => {
      const res = await service.mergeLeads(mockOrgId, mockUserId, {
        primaryLeadId: 'lead-a',
        duplicateLeadId: 'lead-b',
      });

      expect(res.success).toBe(true);
      expect(prisma.leadContact.updateMany).toHaveBeenCalledWith({
        where: { leadId: 'lead-b' },
        data: { leadId: 'lead-a' },
      });
      expect(prisma.salesTask.updateMany).toHaveBeenCalledWith({
        where: { leadId: 'lead-b' },
        data: { leadId: 'lead-a' },
      });
      expect(prisma.lead.delete).toHaveBeenCalledWith({
        where: { id: 'lead-b' },
      });
    });

    it('should throw BadRequestException if primary and duplicate IDs are identical', async () => {
      await expect(
        service.mergeLeads(mockOrgId, mockUserId, {
          primaryLeadId: 'lead-a',
          duplicateLeadId: 'lead-a',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
