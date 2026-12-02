// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: CUSTOMER SUBSCRIPTION CONTROLLER
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';

import { SubscriptionCreationService } from '../services/subscription-creation.service';
import { SubscriptionPlanChangeService } from '../services/subscription-plan-change.service';
import { SubscriptionTrialService } from '../services/subscription-trial.service';
import { SubscriptionRenewalService } from '../services/subscription-renewal.service';
import { SubscriptionCancellationService } from '../services/subscription-cancellation.service';
import { SubscriptionAddonLifecycleService } from '../services/subscription-addon-lifecycle.service';

import {
  CreateSubscriptionRequestDto,
  PlanUpgradeRequestDto,
  PlanDowngradeRequestDto,
  CancelSubscriptionRequestDto,
  AddonPurchaseRequestDto,
} from '../dto/subscription-lifecycle.dto';
import { CommercialBillingInterval } from '@flowreach/shared';

@ApiTags('Customer Subscriptions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('subscriptions')
export class SubscriptionCustomerController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly creationService: SubscriptionCreationService,
    private readonly planChangeService: SubscriptionPlanChangeService,
    private readonly trialService: SubscriptionTrialService,
    private readonly renewalService: SubscriptionRenewalService,
    private readonly cancellationService: SubscriptionCancellationService,
    private readonly addonService: SubscriptionAddonLifecycleService,
  ) {}

  @Get('active')
  @ApiOperation({ summary: 'Get current active subscription for tenant organisation' })
  async getActiveSubscription(@CurrentTenant() organisationId: string) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { notIn: ['CANCELLED', 'EXPIRED', 'TERMINATED'] },
      },
      include: {
        plan: true,
        contractSnapshots: { orderBy: { createdAt: 'desc' }, take: 1 },
        addonAssignments: { where: { status: 'ACTIVE' }, include: { addon: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!sub) {
      throw new NotFoundException(`No active subscription found for organisation ${organisationId}.`);
    }

    // Include quota summary
    const quota = await this.prisma.enterpriseWorkflowQuota.findUnique({
      where: { organisationId },
    });

    return {
      subscription: sub,
      quota,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create and activate a new SaaS subscription' })
  async createSubscription(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSubscriptionRequestDto,
  ) {
    return this.creationService.createSubscription(organisationId, dto, { userId });
  }

  @Post('trial')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Start a free trial for tenant organisation' })
  async startTrial(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body('planId') planId: string,
    @Body('trialDays') trialDays?: number,
  ) {
    return this.trialService.startTrial(organisationId, planId, trialDays || 14, { userId });
  }

  @Get('trial/status')
  @ApiOperation({ summary: 'Get trial status and days remaining' })
  async getTrialStatus(@CurrentTenant() organisationId: string) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: 'TRIALING' },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) {
      return { isTrialing: false };
    }
    return this.trialService.getTrialStatus(sub.id);
  }

  @Post('trial/convert')
  @ApiOperation({ summary: 'Convert trialing subscription to paid active plan' })
  async convertTrial(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body('billingInterval') billingInterval?: string,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: 'TRIALING' },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) {
      throw new NotFoundException(`No trialing subscription found for organisation.`);
    }
    return this.trialService.convertTrialToPaid(sub.id, billingInterval, { userId });
  }

  @Post('plan-change/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview proration and usage impact before upgrading/downgrading' })
  async previewPlanChange(
    @CurrentTenant() organisationId: string,
    @Body('targetPlanId') targetPlanId: string,
    @Body('targetBillingInterval') targetBillingInterval?: CommercialBillingInterval,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING', 'CANCEL_PENDING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) {
      throw new NotFoundException(`No active subscription found to modify.`);
    }
    return this.planChangeService.previewPlanChange(sub.id, targetPlanId, targetBillingInterval);
  }

  @Post('upgrade')
  @ApiOperation({ summary: 'Upgrade subscription to a higher tier plan' })
  async upgradePlan(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: PlanUpgradeRequestDto,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) throw new NotFoundException(`No active subscription found to upgrade.`);
    return this.planChangeService.upgradePlan(sub.id, dto, { userId });
  }

  @Post('downgrade')
  @ApiOperation({ summary: 'Schedule or request a plan downgrade' })
  async downgradePlan(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: PlanDowngradeRequestDto,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) throw new NotFoundException(`No active subscription found to downgrade.`);
    return this.planChangeService.downgradePlan(sub.id, dto, { userId });
  }

  @Post('cancel')
  @ApiOperation({ summary: 'Request cancellation (end of period or immediate)' })
  async cancelSubscription(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CancelSubscriptionRequestDto,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING', 'PAST_DUE'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) throw new NotFoundException(`No active subscription found to cancel.`);
    return this.cancellationService.cancelSubscription(sub.id, dto, { userId });
  }

  @Post('cancel/reverse')
  @ApiOperation({ summary: 'Reverse a pending end-of-period cancellation' })
  async reverseCancellation(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: 'CANCEL_PENDING' },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) throw new NotFoundException(`No cancellation-pending subscription found to reverse.`);
    return this.cancellationService.reverseCancellation(sub.id, { userId });
  }

  @Get('addons')
  @ApiOperation({ summary: 'List all add-ons assigned to the active subscription' })
  async listAddons(@CurrentTenant() organisationId: string) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) return [];
    return this.addonService.listSubscriptionAddons(sub.id);
  }

  @Post('addons')
  @ApiOperation({ summary: 'Purchase commercial add-on for active subscription' })
  async purchaseAddon(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: AddonPurchaseRequestDto,
  ) {
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['ACTIVE', 'TRIALING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) throw new NotFoundException(`No active subscription found to add features.`);
    return this.addonService.purchaseAddon(sub.id, dto, { userId });
  }

  @Delete('addons/:assignmentId')
  @ApiOperation({ summary: 'Cancel an assigned add-on' })
  async cancelAddon(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.addonService.cancelAddon(assignmentId, { userId });
  }

  @Get('snapshots')
  @ApiOperation({ summary: 'List contract snapshots for tenant subscriptions' })
  async listSnapshots(@CurrentTenant() organisationId: string) {
    return this.prisma.subscriptionContractSnapshot.findMany({
      where: { organisationId },
      orderBy: { effectiveFrom: 'desc' },
    });
  }
}
