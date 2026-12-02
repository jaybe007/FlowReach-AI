// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 5: PAYMENT ENGINE MODULE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { SubscriptionLifecycleModule } from '../subscription-lifecycle/subscription-lifecycle.module';
import { CommercialCatalogueModule } from '../commercial-catalogue/commercial-catalogue.module';

// Adapters
import { PaystackPaymentProvider } from './adapters/paystack-payment.provider';
import { FlutterwavePaymentProvider } from './adapters/flutterwave-payment.provider';
import { StripePaymentProvider } from './adapters/stripe-payment.provider';

// Services
import { PaymentSecurityService } from './services/payment-security.service';
import {
  PaymentGatewayConfigurationService,
  PaymentGatewayConfigService,
} from './services/payment-gateway-config.service';
import { PaymentProviderRegistryService } from './services/payment-provider-registry.service';
import { PaymentTransactionService } from './services/payment-transaction.service';
import { PaymentVerificationService } from './services/payment-verification.service';
import { PaymentWebhookService } from './services/payment-webhook.service';
import { PaymentFulfillmentService } from './services/payment-fulfillment.service';
import { PaymentRefundService } from './services/payment-refund.service';
import { PaymentReconciliationService } from './services/payment-reconciliation.service';
import { PaymentOrchestrationService } from './services/payment-orchestration.service';
import { PaymentResponseSanitizerInterceptor } from './interceptors/payment-response-sanitizer.interceptor';

// Controllers
import { PaymentCustomerController } from './controllers/payment-customer.controller';
import { PaymentAdminController } from './controllers/payment-admin.controller';
import { PaymentWebhookController } from './controllers/payment-webhook.controller';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    SubscriptionLifecycleModule,
    CommercialCatalogueModule,
  ],
  controllers: [
    PaymentCustomerController,
    PaymentAdminController,
    PaymentWebhookController,
  ],
  providers: [
    // Adapters
    PaystackPaymentProvider,
    FlutterwavePaymentProvider,
    StripePaymentProvider,

    // Core Services
    PaymentSecurityService,
    PaymentGatewayConfigurationService,
    {
      provide: PaymentGatewayConfigService,
      useExisting: PaymentGatewayConfigurationService,
    },
    PaymentProviderRegistryService,
    PaymentTransactionService,
    PaymentVerificationService,
    PaymentWebhookService,
    PaymentFulfillmentService,
    PaymentRefundService,
    PaymentReconciliationService,
    PaymentOrchestrationService,
    PaymentResponseSanitizerInterceptor,
  ],
  exports: [
    PaymentSecurityService,
    PaymentGatewayConfigurationService,
    PaymentGatewayConfigService,
    PaymentProviderRegistryService,
    PaymentTransactionService,
    PaymentVerificationService,
    PaymentWebhookService,
    PaymentFulfillmentService,
    PaymentRefundService,
    PaymentReconciliationService,
    PaymentOrchestrationService,
    PaymentResponseSanitizerInterceptor,
  ],
})
export class PaymentEngineModule {}
