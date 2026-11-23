import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../guards/super-admin.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { IAuthUser } from '@flowreach/shared';

// Services
import { SaasPlanService } from '../services/saas-plan.service';
import { SaasSubscriptionService } from '../services/saas-subscription.service';
import { SaasEntitlementService } from '../services/saas-entitlement.service';
import { SaasCouponService } from '../services/saas-coupon.service';
import { SaasTaxService } from '../services/saas-tax.service';
import { SaasAnalyticsService } from '../services/saas-analytics.service';
import { SaasPaymentService } from '../services/saas-payment.service';
import { SaasInvoiceService } from '../services/saas-invoice.service';

// DTOs
import {
  CreatePlanDto,
  UpdatePlanDto,
  QueryPlansDto,
  AdminOverrideEntitlementDto,
  CreateCouponDto,
  CreateTaxConfigDto,
  RecordOperatingCostDto,
  QueryInvoicesDto,
} from '../dto/billing.dto';

@ApiTags('Platform Administration (Super Admin)')
@Controller('platform-admin')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@ApiBearerAuth()
export class PlatformAdminController {
  constructor(
    private readonly planService: SaasPlanService,
    private readonly subscriptionService: SaasSubscriptionService,
    private readonly entitlementService: SaasEntitlementService,
    private readonly couponService: SaasCouponService,
    private readonly taxService: SaasTaxService,
    private readonly analyticsService: SaasAnalyticsService,
    private readonly paymentService: SaasPaymentService,
    private readonly invoiceService: SaasInvoiceService,
  ) {}

  // ==================== PLAN MANAGEMENT ====================

  @Get('plans')
  @ApiOperation({ summary: 'List all subscription plans (public & internal)' })
  async listPlans(@Query() query: QueryPlansDto) {
    return this.planService.listPlans(query);
  }

  @Post('plans')
  @ApiOperation({ summary: 'Create new commercial SaaS plan' })
  async createPlan(@Body() dto: CreatePlanDto) {
    return this.planService.createPlan(dto);
  }

  @Patch('plans/:id')
  @ApiOperation({ summary: 'Update plan configuration, pricing or limits' })
  async updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.planService.updatePlan(id, dto);
  }

  @Post('plans/seed')
  @ApiOperation({ summary: 'Reseed default platform subscription plans' })
  async seedPlans() {
    await this.planService.seedDefaultPlans();
    return { success: true, message: 'Default SaaS plans verified and seeded.' };
  }

  // ==================== ENTITLEMENT OVERRIDES ====================

  @Post('entitlements/override')
  @ApiOperation({ summary: 'Set manual custom feature or limit override for an organization' })
  async overrideEntitlement(@Body() dto: AdminOverrideEntitlementDto) {
    return this.entitlementService.setAdminOverride(dto);
  }

  // ==================== COUPONS & PROMOTIONS ====================

  @Get('coupons')
  @ApiOperation({ summary: 'List all promotional coupons' })
  async listCoupons() {
    return this.couponService.listCoupons();
  }

  @Post('coupons')
  @ApiOperation({ summary: 'Create promotional coupon code' })
  async createCoupon(@Body() dto: CreateCouponDto) {
    return this.couponService.createCoupon(dto);
  }

  // ==================== TAX CONFIGURATIONS ====================

  @Get('taxes')
  @ApiOperation({ summary: 'List international tax configurations' })
  async listTaxes() {
    return this.taxService.listTaxConfigs();
  }

  @Post('taxes')
  @ApiOperation({ summary: 'Create tax rule for a jurisdiction' })
  async createTaxConfig(@Body() dto: CreateTaxConfigDto) {
    return this.taxService.createTaxConfig(dto);
  }

  // ==================== OPERATING COSTS ====================

  @Get('operating-costs')
  @ApiOperation({ summary: 'List infrastructure & AI operating costs' })
  async listOperatingCosts(
    @Query('period') period?: string,
    @Query('category') category?: string,
  ) {
    return this.analyticsService.listOperatingCosts(period, category);
  }

  @Post('operating-costs')
  @ApiOperation({ summary: 'Record cloud/AI vendor operating cost (OpenAI, AWS, Resend, Twilio)' })
  async recordOperatingCost(@Body() dto: RecordOperatingCostDto) {
    return this.analyticsService.recordOperatingCost(dto);
  }

  // ==================== REVENUE & BUSINESS INTELLIGENCE ====================

  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Executive SaaS BI: MRR, ARR, ARPU, gross margins, churn, and revenue breakdown' })
  async getRevenueMetrics() {
    return this.analyticsService.getSaaSKpiMetrics();
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Platform-wide invoice audit ledger' })
  async listAllInvoices(@Query() query: QueryInvoicesDto) {
    return this.invoiceService.listInvoices(undefined, query);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Platform-wide payment transactions ledger' })
  async listAllPayments() {
    return this.paymentService.listPayments();
  }
}
