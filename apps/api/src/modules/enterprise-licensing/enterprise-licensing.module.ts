// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENSING MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CustomerLicensingController } from './controllers/customer-licensing.controller';
import { AdminLicensingController } from './controllers/admin-licensing.controller';
import { LicenceAuditService } from './services/licence-audit.service';
import { LicenceCryptoService } from './services/licence-crypto.service';
import { EnterpriseLicenceService } from './services/enterprise-licence.service';
import { LicenceActivationService } from './services/licence-activation.service';

@Module({
  imports: [PrismaModule],
  controllers: [CustomerLicensingController, AdminLicensingController],
  providers: [
    LicenceAuditService,
    LicenceCryptoService,
    EnterpriseLicenceService,
    LicenceActivationService,
  ],
  exports: [
    LicenceAuditService,
    LicenceCryptoService,
    EnterpriseLicenceService,
    LicenceActivationService,
  ],
})
export class EnterpriseLicensingModule {}
