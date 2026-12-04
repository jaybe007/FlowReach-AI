import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Headers,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { IAuthUser } from '@flowreach/shared';

// Services
import { SaasPlanService } from '../services/saas-plan.service';
import { SaasSubscriptionService } from '../services/saas-subscription.service';
import { SaasEntitlementService } from '../services/saas-entitlement.service';
import { SaasUsageMeteringService } from '../services/saas-usage-metering.service';
import { SaasInvoiceService } from '../services/saas-invoice.service';
import { SaasPaymentService } from '../services/saas-payment.service';
import { SaasCouponService } from '../services/saas-coupon.service';

// DTOs
import {
  SubscribeDto,
  ChangePlanDto,
  CancelSubscriptionDto,
  BillingPreviewDto,
  RecordUsageDto,
  QueryUsageDto,
  QueryInvoicesDto,
  InitializePaymentDto,
  VerifyPaymentDto,
  ApplyCouponDto,
} from '../dto/billing.dto';

@ApiTags('Billing & Subscriptions')
@Controller('billing')
export class BillingController {
  constructor(
    private readonly planService: SaasPlanService,
    private readonly subscriptionService: SaasSubscriptionService,
    private readonly entitlementService: SaasEntitlementService,
    private readonly usageService: SaasUsageMeteringService,
    private readonly invoiceService: SaasInvoiceService,
    private readonly paymentService: SaasPaymentService,
    private readonly couponService: SaasCouponService,
  ) {}

  // ==================== PUBLIC PLANS ====================

  @Get('plans')
  @ApiOperation({ summary: 'List public SaaS subscription plans' })
  async getPublicPlans() {
    return this.planService.listPublicPlans();
  }

  // ==================== SUBSCRIPTION & ENTITLEMENTS ====================

  @Get('subscription')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current organization subscription details' })
  async getCurrentSubscription(@CurrentTenant() organisationId: string) {
    return this.subscriptionService.getActiveSubscription(organisationId);
  }

  @Post('subscription')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Subscribe or start a trial for a plan' })
  async subscribe(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Body() dto: SubscribeDto,
  ) {
    return this.subscriptionService.subscribe(organisationId, dto, user.id);
  }

  @Post('subscription/preview')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Preview plan pricing, proration, discounts, and taxes' })
  async previewSubscription(
    @CurrentTenant() organisationId: string,
    @Body() dto: BillingPreviewDto,
  ) {
    return this.subscriptionService.calculatePreview(organisationId, dto);
  }

  @Post('subscription/change-plan')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upgrade or downgrade subscription plan with proration' })
  async changePlan(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Body() dto: ChangePlanDto,
  ) {
    return this.subscriptionService.changePlan(organisationId, dto, user.id);
  }

  @Post('subscription/cancel')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel current subscription' })
  async cancelSubscription(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Body() dto: CancelSubscriptionDto,
  ) {
    return this.subscriptionService.cancelSubscription(organisationId, dto, user.id);
  }

  @Get('entitlements')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get organization feature entitlements & limits' })
  async getEntitlements(@CurrentTenant() organisationId: string) {
    return this.entitlementService.getEntitlements(organisationId);
  }

  // ==================== USAGE METERING ====================

  @Get('usage')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get organization consumption metrics and limits for the billing cycle' })
  async getUsage(
    @CurrentTenant() organisationId: string,
    @Query() query: QueryUsageDto,
  ) {
    return this.usageService.getMonthlyUsageSummary(organisationId, query.period);
  }

  @Post('usage/record')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record resource consumption ledger entry' })
  async recordUsage(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Body() dto: RecordUsageDto,
  ) {
    return this.usageService.recordUsage(organisationId, dto, user.id);
  }

  // ==================== INVOICES & PAYMENTS ====================

  @Get('legacy/invoices')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List organization invoices (legacy Phase 10 SaaS billing)' })
  async getInvoices(
    @CurrentTenant() organisationId: string,
    @Query() query: QueryInvoicesDto,
  ) {
    return this.invoiceService.listInvoices(organisationId, query);
  }

  @Get('legacy/invoices/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get invoice details (legacy Phase 10 SaaS billing)' })
  async getInvoice(
    @Param('id') id: string,
    @CurrentTenant() organisationId: string,
  ) {
    return this.invoiceService.getInvoiceById(id, organisationId);
  }

  @Get('invoices/:id/html')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Render HTML invoice view for print / PDF download' })
  async renderInvoiceHtml(
    @Param('id') id: string,
    @CurrentTenant() organisationId: string,
    @Res() res: Response,
  ) {
    const html = await this.invoiceService.renderInvoiceHtml(id, organisationId);
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initialize payment gateway checkout session for invoice settlement' })
  async initializeCheckout(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Body() dto: InitializePaymentDto,
  ) {
    return this.paymentService.initializePayment(organisationId, dto, user.email);
  }

  @Post('verify-payment')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify payment completion with provider' })
  async verifyPayment(
    @CurrentTenant() organisationId: string,
    @Body() dto: VerifyPaymentDto,
  ) {
    return this.paymentService.verifyPayment(dto, organisationId);
  }

  @Post('coupons/validate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validate discount coupon' })
  async validateCoupon(
    @Body() dto: ApplyCouponDto,
    @Query('amount') amount?: number,
  ) {
    return this.couponService.validateAndApplyCoupon(dto, amount ? Number(amount) : 100);
  }
}
