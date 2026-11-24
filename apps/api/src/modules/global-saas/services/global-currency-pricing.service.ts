import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { SUPPORTED_GLOBAL_CURRENCIES } from '@flowreach/shared';

@Injectable()
export class GlobalCurrencyPricingService {
  private readonly logger = new Logger(GlobalCurrencyPricingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List all officially supported currencies
   */
  async listSupportedCurrencies() {
    return SUPPORTED_GLOBAL_CURRENCIES;
  }

  /**
   * Record a timestamped currency exchange rate
   */
  async recordExchangeRate(
    baseCurrency: string = 'USD',
    quoteCurrency: string,
    rate: number,
    source: string = 'ecb',
    effectiveTimestamp: Date = new Date(),
  ) {
    const exchangeRecord = await this.prisma.exchangeRateRecord.create({
      data: {
        baseCurrency: baseCurrency.toUpperCase(),
        quoteCurrency: quoteCurrency.toUpperCase(),
        exchangeRate: new Prisma.Decimal(rate),
        rateSource: source,
        effectiveTimestamp,
      },
    });

    this.logger.log(`Recorded FX Rate: 1 ${baseCurrency} = ${rate} ${quoteCurrency} [Source: ${source}]`);
    return exchangeRecord;
  }

  /**
   * Convert currency preserving original values and providing rate evidence
   */
  async convertCurrency(amount: number, fromCurrency: string, toCurrency: string) {
    const from = fromCurrency.toUpperCase();
    const to = toCurrency.toUpperCase();

    if (from === to) {
      return {
        originalAmount: amount,
        originalCurrency: from,
        convertedAmount: amount,
        targetCurrency: to,
        exchangeRate: 1.0,
        rateTimestamp: new Date(),
      };
    }

    // Lookup latest exchange rate
    const latestRate = await this.prisma.exchangeRateRecord.findFirst({
      where: {
        baseCurrency: from,
        quoteCurrency: to,
      },
      orderBy: { effectiveTimestamp: 'desc' },
    });

    if (latestRate) {
      const rate = Number(latestRate.exchangeRate);
      const converted = amount * rate;
      return {
        originalAmount: amount,
        originalCurrency: from,
        convertedAmount: Math.round(converted * 100) / 100,
        targetCurrency: to,
        exchangeRate: rate,
        rateTimestamp: latestRate.effectiveTimestamp,
      };
    }

    // Invert rate check
    const inverseRate = await this.prisma.exchangeRateRecord.findFirst({
      where: {
        baseCurrency: to,
        quoteCurrency: from,
      },
      orderBy: { effectiveTimestamp: 'desc' },
    });

    if (inverseRate) {
      const inv = Number(inverseRate.exchangeRate);
      const rate = 1.0 / inv;
      const converted = amount * rate;
      return {
        originalAmount: amount,
        originalCurrency: from,
        convertedAmount: Math.round(converted * 100) / 100,
        targetCurrency: to,
        exchangeRate: rate,
        rateTimestamp: inverseRate.effectiveTimestamp,
      };
    }

    // Default static fallback for standard currencies if DB empty
    const fallbackRates: Record<string, number> = {
      NGN: 1550.0,
      EUR: 0.92,
      GBP: 0.79,
      CAD: 1.36,
      AUD: 1.52,
      ZAR: 18.2,
      KES: 130.0,
      GHS: 15.5,
      AED: 3.67,
    };

    const rate = fallbackRates[to] || 1.0;
    const converted = amount * rate;
    return {
      originalAmount: amount,
      originalCurrency: from,
      convertedAmount: Math.round(converted * 100) / 100,
      targetCurrency: to,
      exchangeRate: rate,
      rateTimestamp: new Date(),
    };
  }

  /**
   * Configure regional or currency-specific pricing for a subscription plan
   */
  async configureRegionalPriceList(
    planId: string,
    currencyCode: string,
    monthlyPrice: number,
    annualPrice: number,
    countryCode?: string,
    setupFee: number = 0.0,
  ) {
    const priceList = await this.prisma.regionalPriceList.upsert({
      where: {
        planId_currencyCode_countryCode: {
          planId,
          currencyCode: currencyCode.toUpperCase(),
          countryCode: countryCode ? countryCode.toUpperCase() : null as any,
        },
      },
      create: {
        planId,
        currencyCode: currencyCode.toUpperCase(),
        countryCode: countryCode ? countryCode.toUpperCase() : null,
        monthlyPrice: new Prisma.Decimal(monthlyPrice),
        annualPrice: new Prisma.Decimal(annualPrice),
        setupFee: new Prisma.Decimal(setupFee),
        isActive: true,
      },
      update: {
        monthlyPrice: new Prisma.Decimal(monthlyPrice),
        annualPrice: new Prisma.Decimal(annualPrice),
        setupFee: new Prisma.Decimal(setupFee),
        isActive: true,
      },
    });

    this.logger.log(`Configured Price for Plan '${planId}': ${currencyCode} ${monthlyPrice}/mo, ${annualPrice}/yr`);
    return priceList;
  }

  /**
   * Resolve plan price for a customer by currency and country
   */
  async getPlanPrice(planId: string, currencyCode: string = 'USD', countryCode?: string) {
    // 1. Country specific override
    if (countryCode) {
      const countryPrice = await this.prisma.regionalPriceList.findFirst({
        where: {
          planId,
          currencyCode: currencyCode.toUpperCase(),
          countryCode: countryCode.toUpperCase(),
          isActive: true,
        },
      });
      if (countryPrice) return countryPrice;
    }

    // 2. Currency specific list
    const currencyPrice = await this.prisma.regionalPriceList.findFirst({
      where: {
        planId,
        currencyCode: currencyCode.toUpperCase(),
        countryCode: null,
        isActive: true,
      },
    });
    if (currencyPrice) return currencyPrice;

    // 3. Fallback USD standard
    return {
      planId,
      currencyCode: 'USD',
      countryCode: null,
      monthlyPrice: new Prisma.Decimal(99.0),
      annualPrice: new Prisma.Decimal(990.0),
      setupFee: new Prisma.Decimal(0.0),
    };
  }

  /**
   * Configure regional payment gateway availability
   */
  async configureRegionalPaymentProvider(
    providerKey: string,
    countryCode: string,
    supportedCurrencies: string[],
    supportedPaymentMethods: string[],
    priority: number = 1,
    config: any = {},
  ) {
    return this.prisma.regionalPaymentProvider.upsert({
      where: {
        providerKey_countryCode: {
          providerKey,
          countryCode: countryCode.toUpperCase(),
        },
      },
      create: {
        providerKey,
        countryCode: countryCode.toUpperCase(),
        supportedCurrencies,
        supportedPaymentMethods,
        priority,
        isEnabled: true,
        config,
      },
      update: {
        supportedCurrencies,
        supportedPaymentMethods,
        priority,
        isEnabled: true,
        config,
      },
    });
  }

  /**
   * Smart gateway selection based on jurisdiction, currency and payment method
   */
  async getOptimalPaymentProvider(countryCode: string, currency: string, paymentMethod: string = 'card') {
    const providers = await this.prisma.regionalPaymentProvider.findMany({
      where: {
        countryCode: { in: [countryCode.toUpperCase(), 'GLOBAL'] },
        isEnabled: true,
      },
      orderBy: { priority: 'asc' },
    });

    for (const provider of providers) {
      const currencies = provider.supportedCurrencies as string[];
      const methods = provider.supportedPaymentMethods as string[];

      if (currencies.includes(currency.toUpperCase()) && methods.includes(paymentMethod)) {
        return provider;
      }
    }

    // Default fallback
    return {
      providerKey: countryCode.toUpperCase() === 'NG' ? 'paystack' : 'stripe',
      countryCode,
      supportedCurrencies: [currency],
      supportedPaymentMethods: [paymentMethod],
      priority: 1,
      isEnabled: true,
    };
  }
}
