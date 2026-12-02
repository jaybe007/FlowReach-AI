// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT GATEWAY WEBHOOK CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Post,
  Req,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { PaymentWebhookService } from '../services/payment-webhook.service';
import { PAYMENT_PROVIDER } from '@flowreach/shared';

@ApiTags('Payment Engine — Webhooks')
@Controller('api/v1/payments/webhooks')
export class PaymentWebhookController {
  private readonly logger = new Logger(PaymentWebhookController.name);

  constructor(private readonly webhookService: PaymentWebhookService) {}

  @Post('paystack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive and process HMAC SHA-512 webhook events from Paystack' })
  async handlePaystackWebhook(
    @Req() req: Request,
    @Body() body: any,
  ) {
    this.logger.log('Incoming Paystack webhook event received');
    const rawBody = (req as any).rawBody || JSON.stringify(body);
    return this.webhookService.handleWebhook(
      PAYMENT_PROVIDER.PAYSTACK,
      req.headers,
      rawBody,
      body,
    );
  }

  @Post('flutterwave')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive and process verif-hash webhook events from Flutterwave' })
  async handleFlutterwaveWebhook(
    @Req() req: Request,
    @Body() body: any,
  ) {
    this.logger.log('Incoming Flutterwave webhook event received');
    const rawBody = (req as any).rawBody || JSON.stringify(body);
    return this.webhookService.handleWebhook(
      PAYMENT_PROVIDER.FLUTTERWAVE,
      req.headers,
      rawBody,
      body,
    );
  }

  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive and process timestamped HMAC SHA-256 webhook events from Stripe' })
  async handleStripeWebhook(
    @Req() req: Request,
    @Body() body: any,
  ) {
    this.logger.log('Incoming Stripe webhook event received');
    const rawBody = (req as any).rawBody || JSON.stringify(body);
    return this.webhookService.handleWebhook(
      PAYMENT_PROVIDER.STRIPE,
      req.headers,
      rawBody,
      body,
    );
  }
}
