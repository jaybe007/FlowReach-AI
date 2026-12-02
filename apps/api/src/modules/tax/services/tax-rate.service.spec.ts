// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX RATE SERVICE SPEC
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { TaxRateService } from './tax-rate.service';
import { TaxAuditService } from './tax-audit.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { TAX_TREATMENT } from '@flowreach/shared';

describe('TaxRateService', () => {
  let service: TaxRateService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      taxRate: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn().mockResolvedValue(1),
      },
      taxRateVersion: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
      taxCategory: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        count: jest.fn().mockResolvedValue(1),
      },
      taxJurisdiction: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };

    auditService = {
      recordEvent: jest.fn().mockResolvedValue({ id: 'audit-01' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaxRateService,
        { provide: PrismaService, useValue: prisma },
        { provide: TaxAuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<TaxRateService>(TaxRateService);
  });

  describe('updateRate - Historical Rate Immutability & Versioning', () => {
    it('should archive old rate into TaxRateVersion when rate percentage changes', async () => {
      const existingRate = {
        id: 'rate-uk-vat',
        code: 'UK_VAT_20',
        name: 'UK Standard VAT',
        jurisdictionId: 'jur-gb',
        categoryId: null,
        ratePercentage: new Prisma.Decimal(20.0),
        treatment: TAX_TREATMENT.EXCLUSIVE,
        isCompound: false,
        compoundPriority: 1,
        effectiveFrom: new Date('2020-01-01'),
        effectiveTo: null,
        isActive: true,
        versionNumber: 1,
        metadata: {},
      };

      prisma.taxRate.findUnique.mockResolvedValue(existingRate);
      prisma.taxRateVersion.create.mockResolvedValue({ id: 'ver-01' });
      prisma.taxRate.update.mockResolvedValue({
        ...existingRate,
        ratePercentage: new Prisma.Decimal(21.0),
        versionNumber: 2,
      });

      const updated = await service.updateRate(
        'rate-uk-vat',
        {
          ratePercentage: 21.0,
          changeReason: 'Statutory VAT rate adjustment from 20% to 21%',
        },
        'admin-user-01',
      );

      // Verify that the old version was archived in TaxRateVersion
      expect(prisma.taxRateVersion.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taxRateId: 'rate-uk-vat',
            versionNumber: 1,
            ratePercentage: existingRate.ratePercentage,
            changeReason: 'Statutory VAT rate adjustment from 20% to 21%',
          }),
        }),
      );

      // Verify that version number was incremented to 2
      expect(prisma.taxRate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            versionNumber: 2,
          }),
        }),
      );

      // Verify audit trail logged
      expect(auditService.recordEvent).toHaveBeenCalled();
    });
  });

  describe('getEffectiveRates', () => {
    it('should query active rates effective for the specified date', async () => {
      prisma.taxRate.findMany.mockResolvedValue([
        {
          id: 'rate-ng-1',
          code: 'NG_VAT_7_5',
          ratePercentage: new Prisma.Decimal(7.5),
          isActive: true,
        },
      ]);

      const testDate = new Date('2026-11-30');
      const rates = await service.getEffectiveRates('jur-ng', testDate);

      expect(rates).toHaveLength(1);
      expect(prisma.taxRate.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            jurisdictionId: 'jur-ng',
            isActive: true,
          }),
        }),
      );
    });
  });
});
