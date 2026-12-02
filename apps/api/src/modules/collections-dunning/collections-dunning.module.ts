// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COLLECTIONS, RENEWALS & DUNNING MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { SubscriptionLifecycleModule } from '../subscription-lifecycle/subscription-lifecycle.module';
import { CollectionsAdminController } from './controllers/collections-admin.controller';
import { CustomerNotificationsController } from './controllers/customer-notifications.controller';
import { CommercialNotificationService } from './services/commercial-notification.service';
import { DunningEngineService } from './services/dunning-engine.service';
import { RenewalCollectionsService } from './services/renewal-collections.service';

@Module({
  imports: [PrismaModule, SubscriptionLifecycleModule],
  controllers: [CollectionsAdminController, CustomerNotificationsController],
  providers: [
    CommercialNotificationService,
    DunningEngineService,
    RenewalCollectionsService,
  ],
  exports: [
    CommercialNotificationService,
    DunningEngineService,
    RenewalCollectionsService,
  ],
})
export class CollectionsDunningModule {}
