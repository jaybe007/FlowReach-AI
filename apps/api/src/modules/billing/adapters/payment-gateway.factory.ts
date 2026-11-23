import { Injectable, BadRequestException } from '@nestjs/common';
import { PaymentGateway } from '@flowreach/shared';
import { IPaymentGatewayAdapter } from './payment-gateway.interface';
import { PaystackAdapter } from './paystack.adapter';
import { StripeAdapter } from './stripe.adapter';

@Injectable()
export class PaymentGatewayFactory {
  constructor(
    private readonly paystackAdapter: PaystackAdapter,
    private readonly stripeAdapter: StripeAdapter,
  ) {}

  getAdapter(gateway: PaymentGateway): IPaymentGatewayAdapter {
    switch (gateway) {
      case 'paystack':
        return this.paystackAdapter;
      case 'stripe':
        return this.stripeAdapter;
      default:
        throw new BadRequestException(`Unsupported payment gateway: ${gateway}`);
    }
  }

  resolveGatewayForCurrency(currency: string): PaymentGateway {
    const curr = currency.toUpperCase();
    if (curr === 'NGN' || curr === 'GHS' || curr === 'KES' || curr === 'ZAR') {
      return 'paystack';
    }
    return 'stripe';
  }
}
