import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { EnterpriseHierarchyService } from '../services/enterprise-hierarchy.service';
import { WhiteLabelManagementService } from '../services/white-label-management.service';
import { CustomDomainEngineService } from '../services/custom-domain-engine.service';
import { ResellerEcosystemService } from '../services/reseller-ecosystem.service';
import { GlobalCurrencyPricingService } from '../services/global-currency-pricing.service';
import { GlobalTaxComplianceService } from '../services/global-tax-compliance.service';
import { TenantProvisioningService } from '../services/tenant-provisioning.service';
import { EnterpriseEntitlementService } from '../services/enterprise-entitlement.service';
import { GlobalAuditGovernanceService } from '../services/global-audit-governance.service';

@Controller('global-saas')
export class GlobalSaasController {
  constructor(
    private readonly hierarchyService: EnterpriseHierarchyService,
    private readonly whiteLabelService: WhiteLabelManagementService,
    private readonly domainService: CustomDomainEngineService,
    private readonly resellerService: ResellerEcosystemService,
    private readonly pricingService: GlobalCurrencyPricingService,
    private readonly taxService: GlobalTaxComplianceService,
    private readonly provisioningService: TenantProvisioningService,
    private readonly entitlementService: EnterpriseEntitlementService,
    private readonly auditService: GlobalAuditGovernanceService,
  ) {}

  // ----------------------------------------------------
  // 1. ENTERPRISE GROUPS & HIERARCHY
  // ----------------------------------------------------

  @Post('enterprise-groups')
  @UseGuards(JwtAuthGuard)
  async createEnterpriseGroup(@Body() body: any) {
    const group = await this.hierarchyService.createEnterpriseGroup(
      body.ownerUserId,
      body.name,
      body.slug,
      body.parentOrgId,
      body.planTier,
      body.metadata,
    );
    await this.auditService.logAuditEvent({
      userId: body.ownerUserId,
      enterpriseGroupId: group.id,
      actionCategory: 'ORGANISATION',
      actionType: 'ENTERPRISE_GROUP_CREATED',
      resourceId: group.id,
      payloadAfter: group,
    });
    return { success: true, data: group };
  }

  @Get('enterprise-groups/:id')
  @UseGuards(JwtAuthGuard)
  async getEnterpriseGroup(@Param('id') id: string) {
    const data = await this.hierarchyService.getEnterpriseGroupHierarchy(id);
    return { success: true, data };
  }

  @Post('enterprise-groups/:id/subsidiaries')
  @UseGuards(JwtAuthGuard)
  async addSubsidiary(@Param('id') id: string, @Body() body: any) {
    const data = await this.hierarchyService.addSubsidiary(
      id,
      body.parentOrgId,
      body.childOrgId,
      body.relationshipType,
      body.ownershipPercentage,
      body.dataSharingLevel,
    );
    return { success: true, data };
  }

  @Post('organisations/:orgId/units')
  @UseGuards(JwtAuthGuard)
  async createOrganisationUnit(@Param('orgId') orgId: string, @Body() body: any) {
    const data = await this.hierarchyService.createOrganisationUnit(
      orgId,
      body.unitType,
      body.name,
      body.code,
      body.countryCode,
      body.city,
      body.address,
      body.managerUserId,
      body.parentUnitId,
    );
    return { success: true, data };
  }

  @Get('organisations/:orgId/units')
  @UseGuards(JwtAuthGuard)
  async getOrganisationUnits(@Param('orgId') orgId: string) {
    const data = await this.hierarchyService.getOrganisationUnits(orgId);
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 2. WHITE-LABEL MANAGEMENT
  // ----------------------------------------------------

  @Post('white-label')
  @UseGuards(JwtAuthGuard)
  async createWhiteLabelAccount(@Body() body: any) {
    const data = await this.whiteLabelService.createWhiteLabelAccount(
      body.organisationId,
      body.primaryDomain,
      body.maxSubTenants,
      body.contractAgreementRef,
    );
    return { success: true, data };
  }

  @Put('white-label/:id/branding')
  @UseGuards(JwtAuthGuard)
  async configureBranding(@Param('id') id: string, @Body() body: any) {
    const data = await this.whiteLabelService.configureBranding(id, body);
    return { success: true, data };
  }

  @Get('white-label/branding/:orgId')
  async getBrandingByOrg(@Param('orgId') orgId: string) {
    const data = await this.whiteLabelService.getBrandingByOrganisation(orgId);
    return { success: true, data };
  }

  @Get('white-label/lookup-domain')
  async getBrandingByDomain(@Query('domain') domain: string) {
    const data = await this.whiteLabelService.getBrandingByDomain(domain);
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 3. CUSTOM DOMAINS
  // ----------------------------------------------------

  @Post('domains')
  @UseGuards(JwtAuthGuard)
  async registerDomain(@Body() body: any) {
    const data = await this.domainService.registerDomain(
      body.organisationId,
      body.domainName,
      body.isApex,
    );
    return { success: true, data };
  }

  @Post('domains/:id/verify')
  @UseGuards(JwtAuthGuard)
  async verifyDomain(@Param('id') id: string) {
    const data = await this.domainService.verifyDomain(id);
    return { success: true, data };
  }

  @Get('organisations/:orgId/domains')
  @UseGuards(JwtAuthGuard)
  async getOrganisationDomains(@Param('orgId') orgId: string) {
    const data = await this.domainService.getOrganisationDomains(orgId);
    return { success: true, data };
  }

  @Delete('domains/:id')
  @UseGuards(JwtAuthGuard)
  async removeDomain(@Param('id') id: string, @Query('orgId') orgId: string) {
    const data = await this.domainService.removeDomain(id, orgId);
    return data;
  }

  // ----------------------------------------------------
  // 4. RESELLER ECOSYSTEM & COMMISSIONS
  // ----------------------------------------------------

  @Post('resellers/applications')
  async submitApplication(@Body() body: any) {
    const data = await this.resellerService.submitApplication(body);
    return { success: true, data };
  }

  @Post('resellers/applications/:id/review')
  @UseGuards(JwtAuthGuard)
  async reviewApplication(@Param('id') id: string, @Body() body: any) {
    const data = await this.resellerService.reviewApplication(
      id,
      body.reviewedByUserId,
      body.status,
      body.reviewNotes,
    );
    return { success: true, data };
  }

  @Post('resellers/accounts')
  @UseGuards(JwtAuthGuard)
  async registerResellerAccount(@Body() body: any) {
    const data = await this.resellerService.registerResellerAccount(
      body.organisationId,
      body.partnerCategory,
      body.partnerTier,
      body.commissionRate,
      body.referralCode,
    );
    return { success: true, data };
  }

  @Post('resellers/:id/assign-customer')
  @UseGuards(JwtAuthGuard)
  async assignCustomerToReseller(@Param('id') id: string, @Body() body: any) {
    const data = await this.resellerService.assignCustomerToReseller(
      id,
      body.customerOrgId,
      body.attributionType,
      body.customRate,
    );
    return { success: true, data };
  }

  @Post('resellers/:id/payout')
  @UseGuards(JwtAuthGuard)
  async createPayout(@Param('id') id: string, @Body() body: any) {
    const data = await this.resellerService.createPayoutBatch(
      id,
      body.payoutMethod,
      body.paymentReference,
    );
    return { success: true, data };
  }

  @Get('resellers/:id/performance')
  @UseGuards(JwtAuthGuard)
  async getResellerPerformance(@Param('id') id: string) {
    const data = await this.resellerService.getResellerPerformance(id);
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 5. GLOBAL CURRENCY & PRICING
  // ----------------------------------------------------

  @Get('currencies')
  async listCurrencies() {
    const data = await this.pricingService.listSupportedCurrencies();
    return { success: true, data };
  }

  @Post('exchange-rates')
  @UseGuards(JwtAuthGuard)
  async recordExchangeRate(@Body() body: any) {
    const data = await this.pricingService.recordExchangeRate(
      body.baseCurrency,
      body.quoteCurrency,
      body.rate,
      body.source,
    );
    return { success: true, data };
  }

  @Post('currency-convert')
  async convertCurrency(@Body() body: any) {
    const data = await this.pricingService.convertCurrency(
      body.amount,
      body.fromCurrency,
      body.toCurrency,
    );
    return { success: true, data };
  }

  @Post('pricing/regional')
  @UseGuards(JwtAuthGuard)
  async configureRegionalPrice(@Body() body: any) {
    const data = await this.pricingService.configureRegionalPriceList(
      body.planId,
      body.currencyCode,
      body.monthlyPrice,
      body.annualPrice,
      body.countryCode,
      body.setupFee,
    );
    return { success: true, data };
  }

  @Get('pricing/plan/:planId')
  async getPlanPrice(
    @Param('planId') planId: string,
    @Query('currency') currency?: string,
    @Query('country') country?: string,
  ) {
    const data = await this.pricingService.getPlanPrice(planId, currency, country);
    return { success: true, data };
  }

  @Get('payments/optimal-provider')
  async getOptimalProvider(
    @Query('country') country: string,
    @Query('currency') currency: string,
    @Query('method') method?: string,
  ) {
    const data = await this.pricingService.getOptimalPaymentProvider(country, currency, method);
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 6. GLOBAL TAX COMPLIANCE
  // ----------------------------------------------------

  @Post('tax/rules')
  @UseGuards(JwtAuthGuard)
  async createTaxRule(@Body() body: any) {
    const data = await this.taxService.createTaxRule(
      body.jurisdictionCode,
      body.taxName,
      body.taxRate,
      body.isInclusive,
      body.taxIdType,
      body.requiresTaxId,
    );
    return { success: true, data };
  }

  @Get('tax/rules')
  async listTaxRules() {
    const data = await this.taxService.listTaxRules();
    return { success: true, data };
  }

  @Post('tax/calculate')
  async calculateTax(@Body() body: any) {
    const data = await this.taxService.calculateTax(
      body.jurisdictionCode,
      body.subtotal,
      body.customerTaxId,
    );
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 7. TENANT PROVISIONING
  // ----------------------------------------------------

  @Post('provisioning/start')
  @UseGuards(JwtAuthGuard)
  async startProvisioning(@Body() body: any) {
    const job = await this.provisioningService.startProvisioning(body);
    return { success: true, data: job };
  }

  @Post('provisioning/:id/execute')
  @UseGuards(JwtAuthGuard)
  async executeProvisioning(@Param('id') id: string) {
    const job = await this.provisioningService.runFullProvisioningPipeline(id);
    return { success: true, data: job };
  }

  @Get('provisioning/:id/status')
  @UseGuards(JwtAuthGuard)
  async getProvisioningStatus(@Param('id') id: string) {
    const data = await this.provisioningService.getProvisioningStatus(id);
    return { success: true, data };
  }

  @Get('provisioning/jobs')
  @UseGuards(JwtAuthGuard)
  async listProvisioningJobs() {
    const data = await this.provisioningService.listProvisioningJobs();
    return { success: true, data };
  }

  // ----------------------------------------------------
  // 8. ENTITLEMENTS & AUDIT LOGS
  // ----------------------------------------------------

  @Get('entitlements/:orgId/check/:featureKey')
  @UseGuards(JwtAuthGuard)
  async checkFeature(
    @Param('orgId') orgId: string,
    @Param('featureKey') featureKey: string,
  ) {
    const isEntitled = await this.entitlementService.checkFeatureEntitlement(orgId, featureKey);
    return { success: true, entitled: isEntitled, featureKey, orgId };
  }

  @Get('entitlements/:orgId/seats')
  @UseGuards(JwtAuthGuard)
  async checkSeats(@Param('orgId') orgId: string) {
    const data = await this.entitlementService.verifyUserSeatQuota(orgId);
    return { success: true, data };
  }

  @Get('audit/logs')
  @UseGuards(JwtAuthGuard)
  async queryAuditLogs(
    @Query('tenantId') tenantId?: string,
    @Query('groupId') groupId?: string,
    @Query('category') category?: string,
  ) {
    const data = await this.auditService.queryAuditLogs({
      tenantId,
      enterpriseGroupId: groupId,
      actionCategory: category,
    });
    return { success: true, data };
  }
}
