// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX MODULE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CustomerTaxController } from './controllers/customer-tax.controller';
import { AdminTaxController } from './controllers/admin-tax.controller';

import { TaxAuditService } from './services/tax-audit.service';
import { TaxJurisdictionService } from './services/tax-jurisdiction.service';
import { TaxRateService } from './services/tax-rate.service';
import { TaxRuleService } from './services/tax-rule.service';
import { TaxRegistrationService } from './services/tax-registration.service';
import { TaxExemptionService } from './services/tax-exemption.service';
import { TaxCalculationService } from './services/tax-calculation.service';
import { TaxReportingService } from './services/tax-reporting.service';
import { TaxProviderService } from './services/tax-provider.service';
import { TaxVerificationService } from './services/tax-verification.service';

@Module({
  imports: [PrismaModule],
  controllers: [CustomerTaxController, AdminTaxController],
  providers: [
    TaxAuditService,
    TaxJurisdictionService,
    TaxRateService,
    TaxRuleService,
    TaxRegistrationService,
    TaxExemptionService,
    TaxCalculationService,
    TaxReportingService,
    TaxProviderService,
    TaxVerificationService,
  ],
  exports: [
    TaxAuditService,
    TaxJurisdictionService,
    TaxRateService,
    TaxRuleService,
    TaxRegistrationService,
    TaxExemptionService,
    TaxCalculationService,
    TaxReportingService,
    TaxProviderService,
    TaxVerificationService,
  ],
})
export class TaxModule {}
