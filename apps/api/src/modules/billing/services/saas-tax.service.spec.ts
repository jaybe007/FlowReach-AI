import { Test, TestingModule } from '@nestjs/testing';
import { SaasTaxService } from './saas-tax.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('SaasTaxService', () => {
  let service: SaasTaxService;

  const mockPrisma = {
    saasTaxConfiguration: {
      count: jest.fn().mockResolvedValue(1),
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SaasTaxService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SaasTaxService>(SaasTaxService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Tax Calculation Precision', () => {
    it('should calculate Nigerian VAT (7.5%) correctly on $100.00 subtotal', () => {
      const result = service.calculateTax(100.0, 7.5);
      expect(result.taxRate).toBe(7.5);
      expect(result.taxAmount).toBe(7.5);
      expect(result.totalAmount).toBe(107.5);
    });

    it('should calculate UK VAT (20.0%) correctly on $149.00 subtotal', () => {
      const result = service.calculateTax(149.0, 20.0);
      expect(result.taxRate).toBe(20.0);
      expect(result.taxAmount).toBe(29.8);
      expect(result.totalAmount).toBe(178.8);
    });

    it('should calculate zero tax when rate is 0%', () => {
      const result = service.calculateTax(399.0, 0);
      expect(result.taxAmount).toBe(0);
      expect(result.totalAmount).toBe(399.0);
    });
  });
});
