import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Adapters
import { PaystackAdapter } from './adapters/paystack.adapter';
import { StripeAdapter } from './adapters/stripe.adapter';
import { PaymentGatewayFactory } from './adapters/payment-gateway.factory';

// Services
import { SaasPlanService } from './services/saas-plan.service';
import { SaasEntitlementService } from './services/saas-entitlement.service';
import { SaasTaxService } from './services/saas-tax.service';
import { SaasCouponService } from './services/saas-coupon.service';
import { SaasUsageMeteringService } from './services/saas-usage-metering.service';
import { SaasInvoiceService } from './services/saas-invoice.service';
import { SaasSubscriptionService } from './services/saas-subscription.service';
import { SaasPaymentService } from './services/saas-payment.service';
import { SaasAnalyticsService } from './services/saas-analytics.service';

// Guards
import { SuperAdminGuard } from './guards/super-admin.guard';
import { EntitlementGuard } from './guards/entitlement.guard';

// Controllers
import { BillingController } from './controllers/billing.controller';
import { PlatformAdminController } from './controllers/platform-admin.controller';
import { PaymentWebhookController } from './controllers/payment-webhook.controller';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [
    BillingController,
    PlatformAdminController,
    PaymentWebhookController,
  ],
  providers: [
    // Adapters & Factory
    PaystackAdapter,
    StripeAdapter,
    PaymentGatewayFactory,

    // Services
    SaasPlanService,
    SaasEntitlementService,
    SaasTaxService,
    SaasCouponService,
    SaasUsageMeteringService,
    SaasInvoiceService,
    SaasSubscriptionService,
    SaasPaymentService,
    SaasAnalyticsService,

    // Guards
    SuperAdminGuard,
    EntitlementGuard,
  ],
  exports: [
    SaasPlanService,
    SaasEntitlementService,
    SaasUsageMeteringService,
    SaasSubscriptionService,
    SaasInvoiceService,
    SaasPaymentService,
    SaasAnalyticsService,
    SuperAdminGuard,
    EntitlementGuard,
  ],
})
export class BillingModule {}
