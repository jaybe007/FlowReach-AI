// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: ADMIN TAX GOVERNANCE CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  Res,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

import { TaxJurisdictionService } from '../services/tax-jurisdiction.service';
import { TaxRateService } from '../services/tax-rate.service';
import { TaxRuleService } from '../services/tax-rule.service';
import { TaxRegistrationService } from '../services/tax-registration.service';
import { TaxExemptionService } from '../services/tax-exemption.service';
import { TaxReportingService } from '../services/tax-reporting.service';
import { TaxCalculationService } from '../services/tax-calculation.service';
import { TaxAuditService } from '../services/tax-audit.service';
import { TaxProviderService, ConfigureExternalProviderDto } from '../services/tax-provider.service';
import { TaxVerificationService } from '../services/tax-verification.service';
import {
  CreateTaxJurisdictionDto,
  UpdateTaxJurisdictionDto,
  CreateTaxCategoryDto,
  CreateTaxRateDto,
  UpdateTaxRateDto,
  CreateTaxRuleDto,
  UpdateTaxRuleDto,
  VerifyTaxRegistrationDto,
  ReviewTaxExemptionDto,
} from '../dto/tax.dto';

export interface PlatformAdminActor {
  id: string;
  isSuperAdmin?: boolean;
  isPlatformFinanceAdmin?: boolean;
}

@ApiTags('Admin Tax Governance & Compliance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/tax')
export class AdminTaxController {
  constructor(
    private readonly jurisdictionService: TaxJurisdictionService,
    private readonly rateService: TaxRateService,
    private readonly ruleService: TaxRuleService,
    private readonly registrationService: TaxRegistrationService,
    private readonly exemptionService: TaxExemptionService,
    private readonly reportingService: TaxReportingService,
    private readonly calculationService: TaxCalculationService,
    private readonly auditService: TaxAuditService,
    private readonly providerService: TaxProviderService,
    private readonly verificationService: TaxVerificationService,
  ) {}

  /**
   * Enforces strict platform-level authorization so ordinary tenant administrators
   * can never modify global tax jurisdictions, rates, rules, or cross-tenant records.
   */
  private assertGlobalTaxAdmin(user?: PlatformAdminActor): void {
    if (!user || (!user.isSuperAdmin && !user.isPlatformFinanceAdmin)) {
      throw new ForbiddenException(
        'Platform-level tax administration privileges are required to manage global tax rules and cross-tenant compliance records.',
      );
    }
  }

  // --- Jurisdictions ---
  @Get('jurisdictions')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List tax jurisdictions' })
  async listJurisdictions(
    @Query('countryCode') countryCode?: string,
    @Query('type') type?: string,
  ) {
    return this.jurisdictionService.listJurisdictions({ countryCode, type });
  }

  @Post('jurisdictions')
  @Permissions(PermissionCode.TAX_JURISDICTIONS_MANAGE)
  @ApiOperation({ summary: 'Create global tax jurisdiction (Platform Admin only)' })
  async createJurisdiction(
    @CurrentUser() user: PlatformAdminActor,
    @Body() dto: CreateTaxJurisdictionDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.jurisdictionService.createJurisdiction(dto, user.id);
  }

  @Put('jurisdictions/:id')
  @Permissions(PermissionCode.TAX_JURISDICTIONS_MANAGE)
  @ApiOperation({ summary: 'Update global tax jurisdiction (Platform Admin only)' })
  async updateJurisdiction(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Body() dto: UpdateTaxJurisdictionDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.jurisdictionService.updateJurisdiction(id, dto, user.id);
  }

  // --- Rates & Categories ---
  @Get('rates')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List configured tax rates' })
  async listRates(@Query('jurisdictionId') jurisdictionId?: string) {
    return this.rateService.listRates({ jurisdictionId });
  }

  @Post('rates')
  @Permissions(PermissionCode.TAX_RATES_MANAGE)
  @ApiOperation({ summary: 'Create global tax rate (Platform Admin only)' })
  async createRate(
    @CurrentUser() user: PlatformAdminActor,
    @Body() dto: CreateTaxRateDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.rateService.createRate(dto, user.id);
  }

  @Put('rates/:id')
  @Permissions(PermissionCode.TAX_RATES_MANAGE)
  @ApiOperation({ summary: 'Update global tax rate with immutable historical versioning (Platform Admin only)' })
  async updateRate(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Body() dto: UpdateTaxRateDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.rateService.updateRate(id, dto, user.id);
  }

  @Get('categories')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List tax product categories' })
  async listCategories() {
    return this.rateService.listCategories();
  }

  @Post('categories')
  @Permissions(PermissionCode.TAX_RATES_MANAGE)
  @ApiOperation({ summary: 'Create global tax category (Platform Admin only)' })
  async createCategory(
    @CurrentUser() user: PlatformAdminActor,
    @Body() dto: CreateTaxCategoryDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.rateService.createCategory(dto);
  }

  // --- Rules ---
  @Get('rules')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List tax rules' })
  async listRules(@Query('jurisdictionId') jurisdictionId?: string) {
    return this.ruleService.listRules({ jurisdictionId });
  }

  @Post('rules')
  @Permissions(PermissionCode.TAX_MANAGE)
  @ApiOperation({ summary: 'Create global tax determination rule (Platform Admin only)' })
  async createRule(
    @CurrentUser() user: PlatformAdminActor,
    @Body() dto: CreateTaxRuleDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.ruleService.createRule(dto, user.id);
  }

  @Put('rules/:id')
  @Permissions(PermissionCode.TAX_MANAGE)
  @ApiOperation({ summary: 'Update global tax determination rule (Platform Admin only)' })
  async updateRule(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Body() dto: UpdateTaxRuleDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.ruleService.updateRule(id, dto, user.id);
  }

  // --- Registrations ---
  @Get('registrations')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List customer tax registrations across organizations (Platform Admin only)' })
  async listRegistrations(
    @CurrentUser() user: PlatformAdminActor,
    @Query('status') status?: string,
    @Query('countryCode') countryCode?: string,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.registrationService.listRegistrations({ status, countryCode });
  }

  @Post('registrations/:id/verify')
  @Permissions(PermissionCode.TAX_REGISTRATIONS_MANAGE)
  @ApiOperation({ summary: 'Verify or reject customer tax registration (Platform Admin only)' })
  async verifyRegistration(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Body() dto: VerifyTaxRegistrationDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.registrationService.verifyRegistration(id, dto, user.id);
  }

  // --- Exemptions ---
  @Get('exemptions')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List customer exemption requests across organizations (Platform Admin only)' })
  async listExemptions(
    @CurrentUser() user: PlatformAdminActor,
    @Query('status') status?: string,
    @Query('jurisdictionId') jurisdictionId?: string,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.exemptionService.listExemptions({ status, jurisdictionId });
  }

  @Post('exemptions/:id/review')
  @Permissions(PermissionCode.TAX_EXEMPTIONS_MANAGE)
  @ApiOperation({ summary: 'Review and approve/reject tax exemption (Platform Admin only)' })
  async reviewExemption(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Body() dto: ReviewTaxExemptionDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.exemptionService.reviewExemption(id, dto, user.id);
  }

  // --- Reports & Transactions ---
  @Get('reports')
  @Permissions(PermissionCode.TAX_REPORTS_READ)
  @ApiOperation({ summary: 'List generated tax reports (Platform Admin only)' })
  async listReports(
    @CurrentUser() user: PlatformAdminActor,
    @Query('jurisdictionId') jurisdictionId?: string,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.reportingService.listTaxReports({ jurisdictionId });
  }

  @Post('reports/generate')
  @Permissions(PermissionCode.TAX_MANAGE)
  @ApiOperation({ summary: 'Generate tax liability report for a jurisdiction and period (Platform Admin only)' })
  async generateReport(
    @CurrentUser() user: PlatformAdminActor,
    @Body()
    body: {
      jurisdictionId: string;
      periodLabel: string;
      startDate: string;
      endDate: string;
      currency?: string;
    },
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.reportingService.generateTaxReport({
      jurisdictionId: body.jurisdictionId,
      periodLabel: body.periodLabel,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      currency: body.currency,
    });
  }

  @Get('reports/:id/export-csv')
  @Permissions(PermissionCode.TAX_REPORTS_READ)
  @ApiOperation({ summary: 'Export generated tax liability report as CSV (Platform Admin only)' })
  async exportReportCsv(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    this.assertGlobalTaxAdmin(user);
    const { filename, content } = await this.reportingService.exportTaxReportCsv(id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(content);
  }

  @Get('reports/summary')
  @Permissions(PermissionCode.TAX_REPORTS_READ)
  @ApiOperation({ summary: 'Get global aggregated tax summary across all jurisdictions (Platform Admin only)' })
  async getGlobalSummary(
    @CurrentUser() user: PlatformAdminActor,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.reportingService.getGlobalTaxSummary(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get('transactions')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List global tax ledger transactions (Platform Admin only)' })
  async listTransactions(
    @CurrentUser() user: PlatformAdminActor,
    @Query('jurisdictionCode') jurisdictionCode?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.reportingService.listTaxTransactions({
      jurisdictionCode,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  // --- Calculation History & Cryptographic Integrity ---
  @Get('calculations')
  @Permissions(PermissionCode.TAX_AUDIT_READ)
  @ApiOperation({ summary: 'List global tax calculation snapshots (Platform Admin only)' })
  async listCalculations(
    @CurrentUser() user: PlatformAdminActor,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.calculationService.listCalculations({
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  @Get('calculations/:id/verify')
  @Permissions(PermissionCode.TAX_AUDIT_READ)
  @ApiOperation({ summary: 'Re-compute and verify SHA-256 snapshot cryptographic integrity (Platform Admin only)' })
  async verifyCalculationIntegrity(
    @CurrentUser() user: PlatformAdminActor,
    @Param('id') id: string,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.calculationService.verifyCalculationIntegrity(id);
  }

  @Get('audit')
  @Permissions(PermissionCode.TAX_AUDIT_READ)
  @ApiOperation({ summary: 'Query global compliance audit trail (Platform Admin only)' })
  async getAuditTrail(
    @CurrentUser() user: PlatformAdminActor,
    @Query('action') action?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.auditService.getAuditTrail({
      action,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  @Get('providers')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List tax calculation providers and health status (Platform Admin only)' })
  async listProviders(@CurrentUser() user: PlatformAdminActor) {
    this.assertGlobalTaxAdmin(user);
    return this.providerService.listProviders();
  }

  @Post('providers/configure')
  @Permissions(PermissionCode.TAX_MANAGE)
  @ApiOperation({ summary: 'Configure external tax provider credentials and fallback settings (Platform Admin only)' })
  async configureProvider(
    @CurrentUser() user: PlatformAdminActor,
    @Body() dto: ConfigureExternalProviderDto,
  ) {
    this.assertGlobalTaxAdmin(user);
    return this.providerService.configureProvider(dto);
  }

  @Get('verification-adapters')
  @Permissions(PermissionCode.TAX_READ)
  @ApiOperation({ summary: 'List registered tax ID verification adapters (Platform Admin only)' })
  async listVerificationAdapters(@CurrentUser() user: PlatformAdminActor) {
    this.assertGlobalTaxAdmin(user);
    return this.verificationService.listAdapters();
  }
}
