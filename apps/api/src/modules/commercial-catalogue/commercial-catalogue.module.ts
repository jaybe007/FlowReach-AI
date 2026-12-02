// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 3: COMMERCIAL CATALOGUE MODULE
// Owner: Cloud Current International Limited
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { CommercialProductService } from './services/commercial-product.service';
import { CommercialPriceBookService } from './services/commercial-price-book.service';
import { CommercialAddonService } from './services/commercial-addon.service';
import { CommercialPlanService } from './services/commercial-plan.service';
import { CommercialEntitlementService } from './services/commercial-entitlement.service';
import { CommercialCatalogueAdminController } from './controllers/commercial-catalogue-admin.controller';
import { CommercialCataloguePublicController } from './controllers/commercial-catalogue-public.controller';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [
    CommercialCatalogueAdminController,
    CommercialCataloguePublicController,
  ],
  providers: [
    CommercialProductService,
    CommercialPriceBookService,
    CommercialAddonService,
    CommercialPlanService,
    CommercialEntitlementService,
  ],
  exports: [
    CommercialProductService,
    CommercialPriceBookService,
    CommercialAddonService,
    CommercialPlanService,
    CommercialEntitlementService,
  ],
})
export class CommercialCatalogueModule {}
