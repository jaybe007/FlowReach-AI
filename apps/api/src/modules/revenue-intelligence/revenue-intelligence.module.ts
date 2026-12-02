// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 11: REVENUE INTELLIGENCE & FINANCIAL REPORTING MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { RevenueIntelligenceController } from './controllers/revenue-intelligence.controller';
import { FinancialLedgerService } from './services/financial-ledger.service';
import { FinancialReportExportService } from './services/financial-report-export.service';
import { RevenueIntelligenceService } from './services/revenue-intelligence.service';

@Module({
  imports: [PrismaModule],
  controllers: [RevenueIntelligenceController],
  providers: [
    RevenueIntelligenceService,
    FinancialLedgerService,
    FinancialReportExportService,
  ],
  exports: [
    RevenueIntelligenceService,
    FinancialLedgerService,
    FinancialReportExportService,
  ],
})
export class RevenueIntelligenceModule {}
