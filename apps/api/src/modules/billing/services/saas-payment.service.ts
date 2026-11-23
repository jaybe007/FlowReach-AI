import {
  Injectable,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaymentGatewayFactory } from '../adapters/payment-gateway.factory';
import { SaasInvoiceService } from './saas-invoice.service';
import {
  InitializePaymentDto,
  VerifyPaymentDto,
} from '../dto/billing.dto';
import { Prisma } from '@prisma/client';
import { PaymentGateway, PaymentStatus } from '@flowreach/shared';

@Injectable()
export class SaasPaymentService {
  private readonly logger = new Logger(SaasPaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gatewayFactory: PaymentGatewayFactory,
    private readonly invoiceService: SaasInvoiceService,
  ) {}

  async initializePayment(
    organisationId: string,
    dto: InitializePaymentDto,
    userEmail = 'billing@flowreach.ai',
  ) {
    let invoice = null;
    let amount = 0;
    let currency = 'USD';

    if (dto.invoiceId) {
      invoice = await this.invoiceService.getInvoiceById(dto.invoiceId, organisationId);
      if (invoice.status === 'paid') {
        throw new BadRequestException('Invoice is already fully paid');
      }
      amount = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount));
      currency = invoice.currency;
    } else {
      invoice = await this.prisma.saasInvoice.findFirst({
        where: { organisationId, status: { in: ['issued', 'unpaid', 'partially_paid'] } },
        orderBy: { createdAt: 'desc' },
      });

      if (!invoice) {
        throw new BadRequestException('No pending or unpaid invoice found for payment');
      }
      amount = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount));
      currency = invoice.currency;
    }

    const adapter = this.gatewayFactory.getAdapter(dto.gateway);
    const reference = `PAY-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payment = await this.prisma.saasPayment.create({
      data: {
        providerReference: reference,
        organisationId,
        invoiceId: invoice.id,
        subscriptionId: invoice.subscriptionId,
        provider: dto.gateway,
        amount: new Prisma.Decimal(amount),
        currency,
        status: 'pending',
        customerEmail: userEmail,
        gatewayResponse: {
          callbackUrl: dto.callbackUrl,
          initiatedAt: new Date().toISOString(),
        },
      },
    });

    const initResult = await adapter.initializePayment({
      amount,
      currency,
      email: userEmail,
      reference,
      callbackUrl: dto.callbackUrl,
      description: `FlowReach AI Invoice ${invoice.invoiceNumber}`,
      metadata: {
        paymentId: payment.id,
        organisationId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
      },
    });

    return {
      paymentId: payment.id,
      paymentReference: reference,
      authorizationUrl: initResult.authorizationUrl,
      amount,
      currency,
      gateway: dto.gateway,
    };
  }

  async verifyPayment(dto: VerifyPaymentDto, organisationId?: string) {
    const adapter = this.gatewayFactory.getAdapter(dto.gateway);
    const verification = await adapter.verifyPayment(dto.reference);

    let payment = await this.prisma.saasPayment.findFirst({
      where: {
        OR: [
          { providerReference: dto.reference },
          { providerReference: verification.reference },
        ],
      },
      include: { invoice: true },
    });

    if (!payment) {
      this.logger.warn(`Payment reference ${dto.reference} not found in database; logging verification.`);
      return verification;
    }

    const isSuccess = verification.status === 'succeeded';
    const statusStr = isSuccess ? 'successful' : verification.status === 'failed' ? 'failed' : 'pending';

    const updatedPayment = await this.prisma.saasPayment.update({
      where: { id: payment.id },
      data: {
        status: statusStr,
        paymentMethod: verification.paymentMethodType || payment.paymentMethod,
        paidAt: isSuccess ? (verification.paidAt || new Date()) : null,
        gatewayResponse: (verification.rawResponse || {}) as any,
      },
    });

    if (isSuccess && payment.invoiceId) {
      await this.invoiceService.markInvoiceAsPaid(
        payment.invoiceId,
        Number(payment.amount),
        verification.paidAt || new Date(),
        payment.provider,
        payment.providerReference,
      );

      if (payment.subscriptionId) {
        await this.prisma.saasSubscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: 'active',
            lastPaymentStatus: 'successful',
            lastPaymentDate: verification.paidAt || new Date(),
          },
        });
      }
    }

    return updatedPayment;
  }

  async processWebhookEvent(
    provider: PaymentGateway,
    rawBody: string | Buffer,
    signatureHeader: string,
  ) {
    const adapter = this.gatewayFactory.getAdapter(provider);
    const result = adapter.verifyWebhookSignature(rawBody, signatureHeader);

    if (!result.isValid) {
      this.logger.warn(`[Webhook Rejected] Invalid HMAC signature for provider: ${provider}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    const eventId = result.eventId || `evt_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const existing = await this.prisma.saasPaymentWebhookEvent.findUnique({
      where: {
        provider_eventId: {
          provider,
          eventId,
        },
      },
    });

    if (existing) {
      this.logger.log(`[Webhook Idempotent] Provider: ${provider}, Event ${eventId} already processed.`);
      return { status: 'already_processed', eventId };
    }

    await this.prisma.saasPaymentWebhookEvent.create({
      data: {
        provider,
        eventId,
        eventType: result.eventType || 'unknown',
        payload: (result.rawEvent || {}) as any,
        signatureVerified: true,
        isProcessed: false,
      },
    });

    if (result.status === 'succeeded' && result.reference) {
      try {
        await this.verifyPayment({
          reference: result.reference,
          gateway: provider,
        });

        await this.prisma.saasPaymentWebhookEvent.update({
          where: { provider_eventId: { provider, eventId } },
          data: { isProcessed: true, processedAt: new Date() },
        });
      } catch (err: any) {
        this.logger.error(`Error processing webhook event ${eventId}: ${err.message}`);
        await this.prisma.saasPaymentWebhookEvent.update({
          where: { provider_eventId: { provider, eventId } },
          data: { isProcessed: false, errorMessage: err.message },
        });
      }
    }

    return { status: 'processed', eventId };
  }

  async listPayments(organisationId?: string) {
    const where: Prisma.SaasPaymentWhereInput = {};
    if (organisationId) {
      where.organisationId = organisationId;
    }

    return this.prisma.saasPayment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
