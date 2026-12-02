// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT PROVIDER REGISTRY SERVICE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  PaymentProviderInterface,
  PAYMENT_PROVIDER,
  PaymentProviderType,
  SupportedCurrency,
} from '@flowreach/shared';
import { PaystackPaymentProvider } from '../adapters/paystack-payment.provider';
import { FlutterwavePaymentProvider } from '../adapters/flutterwave-payment.provider';
import { StripePaymentProvider } from '../adapters/stripe-payment.provider';
import { PaymentGatewayConfigurationService } from './payment-gateway-config.service';

@Injectable()
export class PaymentProviderRegistryService {
  private readonly logger = new Logger(PaymentProviderRegistryService.name);
  private readonly providers: Map<PaymentProviderType, PaymentProviderInterface> = new Map();

  constructor(
    private readonly paystackProvider: PaystackPaymentProvider,
    private readonly flutterwaveProvider: FlutterwavePaymentProvider,
    private readonly stripeProvider: StripePaymentProvider,
    private readonly configService: PaymentGatewayConfigurationService,
  ) {
    this.providers.set(PAYMENT_PROVIDER.PAYSTACK, this.paystackProvider);
    this.providers.set(PAYMENT_PROVIDER.FLUTTERWAVE, this.flutterwaveProvider);
    this.providers.set(PAYMENT_PROVIDER.STRIPE, this.stripeProvider);
  }

  /**
   * Resolves a provider adapter by its canonical key.
   */
  getProvider(provider: PaymentProviderType): PaymentProviderInterface {
    const adapter = this.providers.get(provider);
    if (!adapter) {
      throw new NotFoundException(`Payment provider "${provider}" is not registered.`);
    }
    return adapter;
  }

  getAdapter(provider: PaymentProviderType): PaymentProviderInterface {
    return this.getProvider(provider);
  }

  /**
   * Resolves gateway configuration for a provider.
   */
  async resolveConfigForProvider(provider: PaymentProviderType) {
    return this.configService.getConfiguration(provider);
  }

  /**
   * Dynamically resolves the best payment provider for a transaction based on
   * currency, country, enabled gateways, and configured priority.
   */
  async resolveOptimalProvider(
    currencyOrOptions: SupportedCurrency | { currency: SupportedCurrency; countryCode?: string; preferredProvider?: PaymentProviderType },
    countryCodeParam?: string,
    preferredProviderParam?: PaymentProviderType,
  ): Promise<PaymentProviderInterface> {
    let currency: SupportedCurrency;
    let countryCode: string | undefined;
    let preferredProvider: PaymentProviderType | undefined;

    if (typeof currencyOrOptions === 'object' && currencyOrOptions !== null) {
      currency = currencyOrOptions.currency;
      countryCode = currencyOrOptions.countryCode;
      preferredProvider = currencyOrOptions.preferredProvider;
    } else {
      currency = currencyOrOptions;
      countryCode = countryCodeParam;
      preferredProvider = preferredProviderParam;
    }

    const configs = await this.configService.listConfigurations();
    const enabledConfigs = configs.filter((c) => c.isEnabled);

    if (enabledConfigs.length === 0) {
      throw new BadRequestException('No payment gateways are currently enabled on the platform.');
    }

    // 1. If customer specified preferred provider and it is enabled and supports currency
    if (preferredProvider) {
      const match = enabledConfigs.find((c) => {
        if (c.provider !== preferredProvider) return false;
        const currencies = Array.isArray(c.supportedCurrencies) ? (c.supportedCurrencies as string[]) : [];
        return currencies.length === 0 || currencies.includes(currency);
      });
      if (match) {
        return this.getProvider(preferredProvider);
      }
    }

    // 2. Intelligent currency routing:
    // - NGN: Paystack -> Flutterwave
    // - GHS/KES/ZAR: Flutterwave -> Paystack
    // - USD/EUR/GBP/CAD/AUD: Stripe -> Flutterwave -> Paystack
    let candidateProviders: PaymentProviderType[] = [];

    if (currency === 'NGN') {
      candidateProviders = [PAYMENT_PROVIDER.PAYSTACK, PAYMENT_PROVIDER.FLUTTERWAVE];
    } else if (['KES', 'GHS', 'ZAR'].includes(currency)) {
      candidateProviders = [PAYMENT_PROVIDER.FLUTTERWAVE, PAYMENT_PROVIDER.PAYSTACK];
    } else {
      candidateProviders = [PAYMENT_PROVIDER.STRIPE, PAYMENT_PROVIDER.FLUTTERWAVE, PAYMENT_PROVIDER.PAYSTACK];
    }

    for (const prov of candidateProviders) {
      const isEnabled = enabledConfigs.some((c) => {
        if (c.provider !== prov) return false;
        const currencies = Array.isArray(c.supportedCurrencies) ? (c.supportedCurrencies as string[]) : [];
        return currencies.length === 0 || currencies.includes(currency);
      });
      if (isEnabled) {
        return this.getProvider(prov);
      }
    }

    // Fallback to highest priority enabled provider
    const fallback = enabledConfigs[0];
    return this.getProvider(fallback.provider as PaymentProviderType);
  }
}
