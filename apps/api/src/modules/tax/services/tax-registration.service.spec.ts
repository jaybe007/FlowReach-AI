// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX REGISTRATION SERVICE SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { TaxRegistrationService } from './tax-registration.service';
import { TaxAuditService } from './tax-audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { TAX_REGISTRATION_STATUS } from '@flowreach/shared';

describe('TaxRegistrationService', () => {
  let service: TaxRegistrationService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      taxRegistration: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      organisation: {
        findUnique: jest.fn(),
      },
      billingProfile: {
        update: jest.fn(),
      },
    };

    auditService = {
      recordEvent: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaxRegistrationService,
        { provide: PrismaService, useValue: prisma },
        { provide: TaxAuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<TaxRegistrationService>(TaxRegistrationService);
  });

  describe('validateTaxIdFormat', () => {
    it('should validate Nigerian TIN correctly', () => {
      expect(service.validateTaxIdFormat('NG', '10029384001').isValid).toBe(true);
      expect(service.validateTaxIdFormat('NG', '123').isValid).toBe(false);
    });

    it('should validate UK VAT numbers with or without GB prefix', () => {
      expect(service.validateTaxIdFormat('GB', 'GB123456789').isValid).toBe(true);
      expect(service.validateTaxIdFormat('GB', '123456789').isValid).toBe(true);
      expect(service.validateTaxIdFormat('GB', '123').isValid).toBe(false);
    });

    it('should validate US EIN format', () => {
      expect(service.validateTaxIdFormat('US', '12-3456789').isValid).toBe(true);
      expect(service.validateTaxIdFormat('US', '123456789').isValid).toBe(true);
      expect(service.validateTaxIdFormat('US', '123').isValid).toBe(false);
    });
  });

  describe('createRegistration & verifyRegistration', () => {
    it('should create registration in PENDING status and verify to VERIFIED status', async () => {
      prisma.organisation.findUnique.mockResolvedValue({ id: 'org-123', name: 'Acme Global' });

      prisma.taxRegistration.create.mockImplementation((args: any) =>
        Promise.resolve({ id: 'reg-001', ...args.data }),
      );

      const reg = await service.createRegistration(
        {
          organisationId: 'org-123',
          countryCode: 'NG',
          taxIdNumber: '10029384001',
          taxType: 'TIN',
          legalEntityName: 'Acme Global Ltd',
        },
        'user-01',
      );

      expect(reg.status).toBe(TAX_REGISTRATION_STATUS.PENDING);
      expect(prisma.taxRegistration.create).toHaveBeenCalled();

      // Verify
      prisma.taxRegistration.findUnique.mockResolvedValue(reg);
      prisma.taxRegistration.update.mockResolvedValue({
        ...reg,
        status: TAX_REGISTRATION_STATUS.VERIFIED,
        verificationProvider: 'FIRS_NG',
        verifiedAt: new Date(),
      });

      const verified = await service.verifyRegistration(
        'reg-001',
        {
          status: TAX_REGISTRATION_STATUS.VERIFIED,
          verificationProvider: 'FIRS_NG',
        },
        'admin-01',
      );

      expect(verified.status).toBe(TAX_REGISTRATION_STATUS.VERIFIED);
      expect(auditService.recordEvent).toHaveBeenCalled();
    });
  });
});
