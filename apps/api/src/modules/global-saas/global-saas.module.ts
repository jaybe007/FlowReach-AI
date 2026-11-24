import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { GlobalSaasController } from './controllers/global-saas.controller';
import { EnterpriseHierarchyService } from './services/enterprise-hierarchy.service';
import { WhiteLabelManagementService } from './services/white-label-management.service';
import { CustomDomainEngineService } from './services/custom-domain-engine.service';
import { ResellerEcosystemService } from './services/reseller-ecosystem.service';
import { GlobalCurrencyPricingService } from './services/global-currency-pricing.service';
import { GlobalTaxComplianceService } from './services/global-tax-compliance.service';
import { TenantProvisioningService } from './services/tenant-provisioning.service';
import { EnterpriseEntitlementService } from './services/enterprise-entitlement.service';
import { GlobalAuditGovernanceService } from './services/global-audit-governance.service';

@Module({
  imports: [PrismaModule],
  controllers: [GlobalSaasController],
  providers: [
    EnterpriseHierarchyService,
    WhiteLabelManagementService,
    CustomDomainEngineService,
    ResellerEcosystemService,
    GlobalCurrencyPricingService,
    GlobalTaxComplianceService,
    TenantProvisioningService,
    EnterpriseEntitlementService,
    GlobalAuditGovernanceService,
  ],
  exports: [
    EnterpriseHierarchyService,
    WhiteLabelManagementService,
    CustomDomainEngineService,
    ResellerEcosystemService,
    GlobalCurrencyPricingService,
    GlobalTaxComplianceService,
    TenantProvisioningService,
    EnterpriseEntitlementService,
    GlobalAuditGovernanceService,
  ],
})
export class GlobalSaasModule {}
