// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER SELF-SERVICE PORTAL MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { BillingModule } from '../billing/billing.module';
import { CustomerPortalController } from './controllers/customer-portal.controller';
import { CustomerPortalService } from './services/customer-portal.service';
import { CustomerPaymentMethodService } from './services/customer-payment-method.service';
import { CustomerCommercialSupportService } from './services/customer-commercial-support.service';

@Module({
  imports: [PrismaModule, BillingModule],
  controllers: [CustomerPortalController],
  providers: [
    CustomerPortalService,
    CustomerPaymentMethodService,
    CustomerCommercialSupportService,
  ],
  exports: [
    CustomerPortalService,
    CustomerPaymentMethodService,
    CustomerCommercialSupportService,
  ],
})
export class CustomerPortalModule {}
