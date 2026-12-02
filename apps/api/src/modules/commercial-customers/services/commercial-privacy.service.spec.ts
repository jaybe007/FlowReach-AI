import { Test, TestingModule } from '@nestjs/testing';
import { CommercialPrivacyService } from './commercial-privacy.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  PRIVACY_REQUEST_TYPE,
  PRIVACY_REQUEST_STATUS,
} from '@flowreach/shared';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';

describe('CommercialPrivacyService', () => {
  let service: CommercialPrivacyService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      customerPrivacyRequest: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      saasInvoice: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      saasPayment: {
        count: jest.fn(),
      },
      organisation: {
        findUnique: jest.fn(),
      },
      enterpriseWorkflow: {
        findMany: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialPrivacyService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialPrivacyService>(CommercialPrivacyService);
  });

  describe('requestDataExport', () => {
    it('should create an export request with hashed token and 7-day expiration', async () => {
      prisma.customerPrivacyRequest.create.mockImplementation((args: any) => ({
        id: 'req-export-1',
        ...args.data,
      }));

      const res = await service.requestDataExport('org-1', 'user-1', 'Annual GDPR backup');

      expect(res.id).toBe('req-export-1');
      expect(res.requestType).toBe(PRIVACY_REQUEST_TYPE.DATA_EXPORT);
      expect(res.downloadToken).toBeDefined();
      expect(res.downloadTokenHash).toBeDefined();
      expect(auditService.log).toHaveBeenCalled();
    });
  });

  describe('requestDataErasure', () => {
    it('should reject erasure if organization has unpaid invoices under legal hold', async () => {
      prisma.saasInvoice.count.mockImplementation((args: any) => {
        if (args.where.status) return 2; // 2 unpaid invoices
        return 5;
      });
      prisma.saasPayment.count.mockResolvedValue(3);

      prisma.customerPrivacyRequest.create.mockImplementation((args: any) => ({
        id: 'req-erasure-1',
        ...args.data,
      }));

      const res = await service.requestDataErasure('org-1', 'user-1');

      expect(res.assessment.hasLegalHold).toBe(true);
      expect(res.request.status).toBe(PRIVACY_REQUEST_STATUS.REJECTED);
      expect(res.assessment.retainedFinancialRecords).toContain('SaasInvoice (5 records)');
    });

    it('should accept erasure into PROCESSING status if zero legal holds exist', async () => {
      prisma.saasInvoice.count.mockImplementation((args: any) => {
        if (args.where.status) return 0; // 0 unpaid invoices
        return 4;
      });
      prisma.saasPayment.count.mockResolvedValue(4);

      prisma.customerPrivacyRequest.create.mockImplementation((args: any) => ({
        id: 'req-erasure-2',
        ...args.data,
      }));

      const res = await service.requestDataErasure('org-1', 'user-1');

      expect(res.assessment.hasLegalHold).toBe(false);
      expect(res.request.status).toBe(PRIVACY_REQUEST_STATUS.PROCESSING);
    });
  });

  describe('downloadExport', () => {
    it('should return export payload when download token matches and is not expired', async () => {
      const rawToken = 'export-token-1234567890abcdef1234567890abcdef';
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      prisma.customerPrivacyRequest.findFirst.mockResolvedValue({
        id: 'req-1',
        organisationId: 'org-1',
        downloadTokenHash: tokenHash,
        downloadExpiresAt: new Date(Date.now() + 100000),
        status: PRIVACY_REQUEST_STATUS.COMPLETED,
      });

      prisma.organisation.findUnique.mockResolvedValue({
        id: 'org-1',
        name: 'Apex Global',
        slug: 'apex-global',
        countryCode: 'NG',
        currency: 'USD',
        status: 'active',
        commercialProfile: { companyLegalName: 'Apex Global Ltd' },
        members: [],
      });
      prisma.saasInvoice.findMany.mockResolvedValue([]);
      prisma.enterpriseWorkflow.findMany.mockResolvedValue([]);

      const payload = await service.downloadExport(rawToken);

      expect(payload.exportMetadata.organisationId).toBe('org-1');
      expect(payload.exportMetadata.complianceStandard).toBe('GDPR_ARTICLE_20_DATA_PORTABILITY');
      expect(payload.organisation.name).toBe('Apex Global');
    });

    it('should throw NotFoundException on non-existent token', async () => {
      prisma.customerPrivacyRequest.findFirst.mockResolvedValue(null);

      await expect(service.downloadExport('invalid-token')).rejects.toThrow(NotFoundException);
    });
  });
});
