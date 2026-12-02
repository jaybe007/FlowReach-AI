// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION LIFECYCLE MODULE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { CommercialCatalogueModule } from '../commercial-catalogue/commercial-catalogue.module';

import { SubscriptionTransitionService } from './services/subscription-transition.service';
import { SubscriptionProvisioningService } from './services/subscription-provisioning.service';
import { SubscriptionCreationService } from './services/subscription-creation.service';
import { SubscriptionPlanChangeService } from './services/subscription-plan-change.service';
import { SubscriptionTrialService } from './services/subscription-trial.service';
import { SubscriptionRenewalService } from './services/subscription-renewal.service';
import { SubscriptionCancellationService } from './services/subscription-cancellation.service';
import { SubscriptionSuspensionService } from './services/subscription-suspension.service';
import { SubscriptionAddonLifecycleService } from './services/subscription-addon-lifecycle.service';

import { SubscriptionCustomerController } from './controllers/subscription-customer.controller';
import { SubscriptionAdminController } from './controllers/subscription-admin.controller';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    CommercialCatalogueModule,
  ],
  controllers: [
    SubscriptionCustomerController,
    SubscriptionAdminController,
  ],
  providers: [
    SubscriptionTransitionService,
    SubscriptionProvisioningService,
    SubscriptionCreationService,
    SubscriptionPlanChangeService,
    SubscriptionTrialService,
    SubscriptionRenewalService,
    SubscriptionCancellationService,
    SubscriptionSuspensionService,
    SubscriptionAddonLifecycleService,
  ],
  exports: [
    SubscriptionTransitionService,
    SubscriptionProvisioningService,
    SubscriptionCreationService,
    SubscriptionPlanChangeService,
    SubscriptionTrialService,
    SubscriptionRenewalService,
    SubscriptionCancellationService,
    SubscriptionSuspensionService,
    SubscriptionAddonLifecycleService,
  ],
})
export class SubscriptionLifecycleModule {}
