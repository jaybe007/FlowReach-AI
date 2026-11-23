import {
  Controller,
  Post,
  Req,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { SaasPaymentService } from '../services/saas-payment.service';

@ApiTags('Payment Webhooks')
@Controller('webhooks/payments')
export class PaymentWebhookController {
  private readonly logger = new Logger(PaymentWebhookController.name);

  constructor(private readonly paymentService: SaasPaymentService) {}

  @Post('paystack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Paystack HMAC webhook endpoint' })
  async handlePaystackWebhook(
    @Req() req: Request,
    @Headers('x-paystack-signature') signature: string,
  ) {
    this.logger.log('Received Paystack webhook notification');
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    return this.paymentService.processWebhookEvent('paystack', rawBody, signature || '');
  }

  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  async handleStripeWebhook(
    @Req() req: Request,
    @Headers('stripe-signature') signature: string,
  ) {
    this.logger.log('Received Stripe webhook notification');
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    return this.paymentService.processWebhookEvent('stripe', rawBody, signature || '');
  }
}
