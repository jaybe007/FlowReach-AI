// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: CUSTOMER BILLING MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { EmailModule } from '../email/email.module';
import { TaxModule } from '../tax/tax.module';

// Services
import { InvoiceService } from './services/invoice.service';
import { InvoicePaymentAllocationService } from './services/invoice-payment-allocation.service';
import { CreditNoteService } from './services/credit-note.service';
import { BillingProfileService } from './services/billing-profile.service';
import { BillingPdfService } from './services/billing-pdf.service';
import { BillingNotificationService } from './services/billing-notification.service';

// Controllers
import { CustomerBillingController } from './controllers/customer-billing.controller';
import { AdminBillingController } from './controllers/admin-billing.controller';

@Module({
  imports: [PrismaModule, EmailModule, TaxModule],
  controllers: [CustomerBillingController, AdminBillingController],
  providers: [
    InvoiceService,
    InvoicePaymentAllocationService,
    CreditNoteService,
    BillingProfileService,
    BillingPdfService,
    BillingNotificationService,
  ],
  exports: [
    InvoiceService,
    InvoicePaymentAllocationService,
    CreditNoteService,
    BillingProfileService,
    BillingPdfService,
    BillingNotificationService,
  ],
})
export class CustomerBillingModule {}
