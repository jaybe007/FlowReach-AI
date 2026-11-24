import { Test, TestingModule } from '@nestjs/testing';
import { GlobalCurrencyPricingService } from './global-currency-pricing.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

describe('GlobalCurrencyPricingService', () => {
  let service: GlobalCurrencyPricingService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      exchangeRateRecord: {
        create: jest.fn(),
        findFirst: jest.fn(),
      },
      regionalPriceList: {
        upsert: jest.fn(),
        findFirst: jest.fn(),
      },
      regionalPaymentProvider: {
        upsert: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GlobalCurrencyPricingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GlobalCurrencyPricingService>(GlobalCurrencyPricingService);
  });

  it('should list all 10 supported global currencies', async () => {
    const currencies = await service.listSupportedCurrencies();
    expect(currencies.length).toBe(10);
    const codes = currencies.map((c) => c.code);
    expect(codes).toContain('USD');
    expect(codes).toContain('EUR');
    expect(codes).toContain('GBP');
    expect(codes).toContain('NGN');
    expect(codes).toContain('CAD');
    expect(codes).toContain('AUD');
    expect(codes).toContain('GHS');
    expect(codes).toContain('ZAR');
    expect(codes).toContain('KES');
    expect(codes).toContain('AED');
  });

  it('should record an exchange rate record', async () => {
    prisma.exchangeRateRecord.create.mockResolvedValue({
      id: 'fx-01',
      baseCurrency: 'USD',
      quoteCurrency: 'NGN',
      exchangeRate: new Prisma.Decimal(1550.0),
      rateSource: 'cbn',
    });

    const record = await service.recordExchangeRate('USD', 'NGN', 1550.0, 'cbn');
    expect(Number(record.exchangeRate)).toBe(1550.0);
  });

  it('should convert currency preserving original amounts and returning rate evidence', async () => {
    prisma.exchangeRateRecord.findFirst.mockResolvedValue({
      baseCurrency: 'USD',
      quoteCurrency: 'GBP',
      exchangeRate: new Prisma.Decimal(0.79),
      effectiveTimestamp: new Date('2026-11-24T12:00:00Z'),
    });

    const result = await service.convertCurrency(100.0, 'USD', 'GBP');
    expect(result.originalAmount).toBe(100.0);
    expect(result.originalCurrency).toBe('USD');
    expect(result.convertedAmount).toBe(79.0);
    expect(result.targetCurrency).toBe('GBP');
    expect(result.exchangeRate).toBe(0.79);
  });

  it('should select optimal payment provider based on country and currency', async () => {
    prisma.regionalPaymentProvider.findMany.mockResolvedValue([
      {
        providerKey: 'paystack',
        countryCode: 'NG',
        supportedCurrencies: ['NGN', 'USD'],
        supportedPaymentMethods: ['card', 'bank_transfer', 'ussd'],
        priority: 1,
      },
    ]);

    const provider = await service.getOptimalPaymentProvider('NG', 'NGN', 'card');
    expect(provider.providerKey).toBe('paystack');
  });
});
