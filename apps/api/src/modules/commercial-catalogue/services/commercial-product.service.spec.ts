// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL PRODUCT SERVICE SPEC
// Owner: Cloud Current International Limited
// ==============================================================================

import { Test, TestingModule } from '@nestjs/testing';
import { CommercialProductService } from './commercial-product.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { COMMERCIAL_STATUS } from '@flowreach/shared';

describe('CommercialProductService', () => {
  let service: CommercialProductService;
  let prisma: any;
  let auditService: any;

  beforeEach(async () => {
    prisma = {
      commercialProduct: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    auditService = {
      log: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommercialProductService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = module.get<CommercialProductService>(CommercialProductService);
  });

  describe('createProduct', () => {
    it('should create a new commercial product and log audit event', async () => {
      prisma.commercialProduct.findUnique.mockResolvedValue(null);
      prisma.commercialProduct.create.mockImplementation((args: any) => ({
        id: 'prod-uuid-1',
        ...args.data,
      }));

      const res = await service.createProduct(
        {
          code: 'flowreach-core',
          name: 'FlowReach AI Platform',
          category: 'platform',
          description: 'Core lead discovery and workflow automation',
        },
        'user-admin-1',
      );

      expect(res.id).toBe('prod-uuid-1');
      expect(res.code).toBe('flowreach-core');
      expect(prisma.commercialProduct.create).toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          resource: 'CommercialProduct',
          resourceId: 'prod-uuid-1',
        }),
      );
    });

    it('should throw ConflictException if product code already exists', async () => {
      prisma.commercialProduct.findUnique.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.createProduct({
          code: 'flowreach-core',
          name: 'Duplicate Product',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateProduct', () => {
    it('should update commercial product details without changing stable code', async () => {
      prisma.commercialProduct.findUnique.mockResolvedValue({
        id: 'prod-1',
        code: 'flowreach-core',
        name: 'Old Name',
        category: 'platform',
        status: COMMERCIAL_STATUS.ACTIVE,
        isPublic: true,
      });

      prisma.commercialProduct.update.mockImplementation((args: any) => ({
        id: 'prod-1',
        code: 'flowreach-core',
        ...args.data,
      }));

      const res = await service.updateProduct(
        'prod-1',
        { name: 'FlowReach AI Global Suite' },
        'user-admin-1',
      );

      expect(res.name).toBe('FlowReach AI Global Suite');
      expect(auditService.log).toHaveBeenCalled();
    });

    it('should throw NotFoundException if product is not found', async () => {
      prisma.commercialProduct.findUnique.mockResolvedValue(null);

      await expect(
        service.updateProduct('invalid-id', { name: 'Nonexistent' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('archiveProduct', () => {
    it('should mark product status ARCHIVED and hide it from public listing', async () => {
      prisma.commercialProduct.findUnique.mockResolvedValue({
        id: 'prod-1',
        code: 'flowreach-legacy',
        status: COMMERCIAL_STATUS.ACTIVE,
      });

      prisma.commercialProduct.update.mockResolvedValue({
        id: 'prod-1',
        code: 'flowreach-legacy',
        status: COMMERCIAL_STATUS.ARCHIVED,
        isPublic: false,
      });

      const res = await service.archiveProduct('prod-1', 'user-admin-1');

      expect(res.status).toBe(COMMERCIAL_STATUS.ARCHIVED);
      expect(res.isPublic).toBe(false);
      expect(auditService.log).toHaveBeenCalled();
    });
  });
});
