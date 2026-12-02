// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY & COMPLIANCE AUDIT MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ComplianceAuditController } from './controllers/compliance-audit.controller';
import { FinancialComplianceAuditService } from './services/financial-compliance-audit.service';

@Module({
  imports: [PrismaModule],
  controllers: [ComplianceAuditController],
  providers: [FinancialComplianceAuditService],
  exports: [FinancialComplianceAuditService],
})
export class ComplianceAuditModule {}
