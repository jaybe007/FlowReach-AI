// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL ADDON SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialAddonService } from './commercial-addon.service';
import { CommercialPriceBookService } from './commercial-price-book.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { COMMERCIAL_STATUS, ADDON_CATEGORY } from '@flowreach/shared';

describe('CommercialAddonService', () => {
  let service: CommercialAddonService;
  let prisma: any;
  let auditService: any;
  let priceBookService: any;

  beforeEach(async () => {
    prisma = {
      commercialAddon: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      saasPlan: {
        findUnique: jest.fn(),
      },
      commercialPlanAddon: {
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    priceBookService = {
      createPrice: jest.fn(),
      serializePrice: jest.fn((p) => p),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialAddonService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
        { provide: CommercialPriceBookService, useValue: priceBookService },
      ],
    }).compile();

    service = module.get<CommercialAddonService>(CommercialAddonService);
  });

  describe('createAddon', () => {
    it('should create a commercial add-on and return full definition', async () => {
      prisma.commercialAddon.findUnique.mockResolvedValue(null);
      prisma.commercialAddon.create.mockResolvedValue({
        id: 'addon-1',
        code: 'addon-wf-runs-10k',
        name: 'Extra 10,000 Workflow Runs',
        category: ADDON_CATEGORY.EXECUTION_CAPACITY,
        status: COMMERCIAL_STATUS.ACTIVE,
      });

      prisma.commercialAddon.findFirst.mockResolvedValue({
        id: 'addon-1',
        code: 'addon-wf-runs-10k',
        name: 'Extra 10,000 Workflow Runs',
        category: ADDON_CATEGORY.EXECUTION_CAPACITY,
        status: COMMERCIAL_STATUS.ACTIVE,
        prices: [],
        planEligibility: [],
      });

      const res = await service.createAddon(
        {
          code: 'addon-wf-runs-10k',
          name: 'Extra 10,000 Workflow Runs',
          category: ADDON_CATEGORY.EXECUTION_CAPACITY,
          minQuantity: 1,
          maxQuantity: 10,
        },
        'user-1',
      );

      expect(res.id).toBe('addon-1');
      expect(prisma.commercialAddon.create).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw BadRequestException if maxQuantity is less than minQuantity', async () => {
      prisma.commercialAddon.findUnique.mockResolvedValue(null);

      await expect(
        service.createAddon({
          code: 'invalid-addon',
          name: 'Invalid',
          minQuantity: 10,
          maxQuantity: 2,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if addon code already exists', async () => {
      prisma.commercialAddon.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.createAddon({
          code: 'addon-wf-runs-10k',
          name: 'Duplicate',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('attachAddonToPlan', () => {
    it('should attach an addon to an existing plan with eligibility settings', async () => {
      prisma.saasPlan.findUnique.mockResolvedValue({ id: 'plan-1', code: 'starter' });
      prisma.commercialAddon.findUnique.mockResolvedValue({ id: 'addon-1', code: 'addon-wf-seat' });
      prisma.commercialPlanAddon.upsert.mockResolvedValue({
        id: 'link-1',
        planId: 'plan-1',
        addonId: 'addon-1',
        isIncludedDefault: false,
        maxAllowed: 5,
      });

      const res = await service.attachAddonToPlan(
        'plan-1',
        { addonId: 'addon-1', isIncludedDefault: false, maxAllowed: 5 },
        'user-1',
      );

      expect(res.id).toBe('link-1');
      expect(prisma.commercialPlanAddon.upsert).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw NotFoundException if plan does not exist', async () => {
      prisma.saasPlan.findUnique.mockResolvedValue(null);

      await expect(
        service.attachAddonToPlan('invalid-plan', { addonId: 'addon-1' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
