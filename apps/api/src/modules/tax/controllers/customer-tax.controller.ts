// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: CUSTOMER TAX CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode, TAX_CALCULATION_SOURCE } from '@flowreach/shared';

import { TaxJurisdictionService } from '../services/tax-jurisdiction.service';
import { TaxRateService } from '../services/tax-rate.service';
import { TaxCalculationService } from '../services/tax-calculation.service';
import { TaxRegistrationService } from '../services/tax-registration.service';
import { TaxExemptionService } from '../services/tax-exemption.service';
import { TaxReportingService } from '../services/tax-reporting.service';
import {
  CalculateTaxDto,
  SimulateTaxCalculationDto,
  CreateTaxRegistrationDto,
  CreateTaxExemptionDto,
  UploadExemptionCertificateDto,
} from '../dto/tax.dto';

@ApiTags('Customer Tax & VAT/GST')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/tax')
export class CustomerTaxController {
  constructor(
    private readonly jurisdictionService: TaxJurisdictionService,
    private readonly rateService: TaxRateService,
    private readonly calculationService: TaxCalculationService,
    private readonly registrationService: TaxRegistrationService,
    private readonly exemptionService: TaxExemptionService,
    private readonly reportingService: TaxReportingService,
  ) {}

  // --- Reference Data (Read-Only for Tenants) ---
  @Get('jurisdictions')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List active tax jurisdictions' })
  async listJurisdictions(@Query('countryCode') countryCode?: string) {
    return this.jurisdictionService.listJurisdictions({ countryCode, isActive: true });
  }

  @Get('rates')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List active tax rates' })
  async listRates(@Query('jurisdictionId') jurisdictionId?: string) {
    return this.rateService.listRates({ jurisdictionId, isActive: true });
  }

  @Get('categories')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List product & service tax categories' })
  async listCategories() {
    return this.rateService.listCategories();
  }

  // --- Tax Calculation & Simulation ---
  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'Calculate applicable taxes for the authenticated tenant' })
  async calculateTax(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CalculateTaxDto,
  ) {
    return this.calculationService.calculateTax(
      {
        organisationId: orgId,
        currency: dto.currency || 'USD',
        customerCountryCode: dto.customerCountryCode,
        customerStateOrProvince: dto.customerStateOrProvince,
        customerPostalCode: dto.customerPostalCode,
        customerTaxId: dto.customerTaxId,
        customerType: dto.customerType,
        isTaxInclusive: dto.isTaxInclusive,
        sourceType: dto.sourceType || TAX_CALCULATION_SOURCE.API_SIMULATION,
        sourceId: dto.sourceId,
        lines: dto.lines.map((l) => ({
          itemId: l.itemId,
          description: l.description,
          itemType: l.itemType,
          taxCategoryId: l.taxCategoryId,
          quantity: l.quantity,
          unitPriceDecimal: l.unitPriceDecimal,
        })),
      },
      { persist: dto.sourceType !== TAX_CALCULATION_SOURCE.API_SIMULATION, actorId: user?.id },
    );
  }

  @Post('simulate')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'Simulate tax calculation without persisting' })
  async simulateTax(
    @CurrentTenant() orgId: string,
    @Body() dto: SimulateTaxCalculationDto,
  ) {
    return this.calculationService.calculateTax(
      {
        organisationId: orgId,
        currency: dto.currency || 'USD',
        customerCountryCode: dto.customerCountryCode,
        customerStateOrProvince: dto.customerStateOrProvince,
        customerTaxId: dto.customerTaxId,
        customerType: dto.customerType,
        isTaxInclusive: dto.isTaxInclusive,
        sourceType: TAX_CALCULATION_SOURCE.API_SIMULATION,
        lines: dto.lines.map((l) => ({
          itemId: l.itemId,
          description: l.description,
          taxCategoryId: l.taxCategoryId,
          quantity: l.quantity,
          unitPriceDecimal: l.unitPriceDecimal,
        })),
      },
      { persist: false },
    );
  }

  @Get('calculations')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List historical tax calculations for the current organisation' })
  async listCalculations(
    @CurrentTenant() orgId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.calculationService.listCalculations({
      organisationId: orgId,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  @Get('calculations/:id')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'Get tax calculation snapshot by ID' })
  async getCalculation(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.calculationService.getCalculationById(id, orgId);
  }

  @Get('invoices/:invoiceId/tax')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'Get itemized tax breakdown for a tenant invoice' })
  async getInvoiceTax(
    @CurrentTenant() orgId: string,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.calculationService.getInvoiceTaxBreakdown(invoiceId, orgId);
  }

  // --- Tenant Registrations & Exemptions ---
  @Post('registrations')
  @Permissions(PermissionCode.TAX_REGISTRATIONS_MANAGE)
  @ApiOperation({ summary: 'Submit customer tax registration (VAT/GST/TIN ID)' })
  async submitTaxRegistration(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateTaxRegistrationDto,
  ) {
    dto.organisationId = orgId;
    return this.registrationService.createRegistration(dto, user?.id);
  }

  @Get('registrations')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List customer tax registrations' })
  async listTaxRegistrations(@CurrentTenant() orgId: string) {
    return this.registrationService.getRegistrationsForOrg(orgId);
  }

  @Post('exemptions')
  @Permissions(PermissionCode.TAX_EXEMPTIONS_MANAGE)
  @ApiOperation({ summary: 'Apply for tax exemption in a jurisdiction' })
  async submitExemption(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateTaxExemptionDto,
  ) {
    dto.organisationId = orgId;
    return this.exemptionService.submitExemption(dto, user?.id);
  }

  @Get('exemptions')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List customer tax exemptions' })
  async listExemptions(@CurrentTenant() orgId: string) {
    return this.exemptionService.listExemptions({ organisationId: orgId });
  }

  @Post('exemptions/:id/certificates')
  @Permissions(PermissionCode.TAX_EXEMPTIONS_MANAGE)
  @ApiOperation({ summary: 'Attach exemption certificate document to application' })
  async attachCertificate(
    @CurrentTenant() orgId: string,
    @Param('id') exemptionId: string,
    @Body() certDto: UploadExemptionCertificateDto,
  ) {
    await this.exemptionService.getExemptionById(exemptionId, orgId);
    return this.exemptionService.attachCertificate(exemptionId, certDto);
  }

  @Get('reports')
  @Permissions(PermissionCode.TAX_REPORTS_READ)
  @ApiOperation({ summary: 'List tax reports scoped strictly to the authenticated organisation' })
  async listTenantReports(@CurrentTenant() orgId: string) {
    return this.reportingService.listTaxReports({ organisationId: orgId });
  }
}
