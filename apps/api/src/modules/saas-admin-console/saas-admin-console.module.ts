// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { SaasAdminConsoleController } from './controllers/saas-admin-console.controller';
import { SaasAdminConsoleService } from './services/saas-admin-console.service';
import { MakerCheckerApprovalService } from './services/maker-checker-approval.service';
import { AdminImpersonationService } from './services/admin-impersonation.service';
import { SaasAdminAuditService } from './services/saas-admin-audit.service';

@Module({
  imports: [PrismaModule],
  controllers: [SaasAdminConsoleController],
  providers: [
    SaasAdminAuditService,
    MakerCheckerApprovalService,
    AdminImpersonationService,
    SaasAdminConsoleService,
  ],
  exports: [
    SaasAdminAuditService,
    MakerCheckerApprovalService,
    AdminImpersonationService,
    SaasAdminConsoleService,
  ],
})
export class SaasAdminConsoleModule {}
