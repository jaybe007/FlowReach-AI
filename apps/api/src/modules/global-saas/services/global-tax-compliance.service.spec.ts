import { Test, TestingModule } from '@nestjs/testing';
import { GlobalTaxComplianceService } from './global-tax-compliance.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

describe('GlobalTaxComplianceService', () => {
  let service: GlobalTaxComplianceService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      globalTaxRule: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GlobalTaxComplianceService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GlobalTaxComplianceService>(GlobalTaxComplianceService);
  });

  it('should create and configure a jurisdiction tax rule', async () => {
    prisma.globalTaxRule.upsert.mockResolvedValue({
      id: 'tax-ng',
      jurisdictionCode: 'NG',
      taxName: 'VAT',
      taxRate: new Prisma.Decimal(7.5),
      isInclusive: false,
    });

    const rule = await service.createTaxRule('NG', 'VAT', 7.5, false);
    expect(rule.jurisdictionCode).toBe('NG');
    expect(Number(rule.taxRate)).toBe(7.5);
  });

  it('should calculate tax added on top for exclusive tax jurisdictions', async () => {
    prisma.globalTaxRule.findUnique.mockResolvedValue({
      jurisdictionCode: 'NG',
      taxName: 'VAT',
      taxRate: new Prisma.Decimal(7.5),
      isInclusive: false,
      isActive: true,
    });

    const result = await service.calculateTax('NG', 1000.0);
    expect(result.subtotal).toBe(1000.0);
    expect(result.taxAmount).toBe(75.0);
    expect(result.total).toBe(1075.0);
    expect(result.isExempt).toBe(false);
  });

  it('should exempt tax when customer provides a valid business Tax ID', async () => {
    prisma.globalTaxRule.findUnique.mockResolvedValue({
      jurisdictionCode: 'NG',
      taxName: 'VAT',
      taxRate: new Prisma.Decimal(7.5),
      isInclusive: false,
      isActive: true,
    });

    const result = await service.calculateTax('NG', 1000.0, 'TIN-987654321');
    expect(result.taxAmount).toBe(0.0);
    expect(result.total).toBe(1000.0);
    expect(result.isExempt).toBe(true);
  });
});
