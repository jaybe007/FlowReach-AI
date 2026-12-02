// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION LIFECYCLE ADMIN CONTROLLER
// Owner: Cloud Current International Limited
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
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';

import { SubscriptionTransitionService } from '../services/subscription-transition.service';
import { SubscriptionSuspensionService } from '../services/subscription-suspension.service';
import { SubscriptionRenewalService } from '../services/subscription-renewal.service';
import { SubscriptionProvisioningService } from '../services/subscription-provisioning.service';
import { SubscriptionTrialService } from '../services/subscription-trial.service';
import { SubscriptionPlanChangeService } from '../services/subscription-plan-change.service';

import {
  SuspendSubscriptionRequestDto,
  ReactivateSubscriptionRequestDto,
} from '../dto/subscription-lifecycle.dto';
import { SubscriptionStatusType } from '@flowreach/shared';

@ApiTags('Admin Subscription Lifecycle')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/subscriptions')
export class SubscriptionAdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transitionService: SubscriptionTransitionService,
    private readonly suspensionService: SubscriptionSuspensionService,
    private readonly renewalService: SubscriptionRenewalService,
    private readonly provisioningService: SubscriptionProvisioningService,
    private readonly trialService: SubscriptionTrialService,
    private readonly planChangeService: SubscriptionPlanChangeService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all SaaS subscriptions with filters and pagination' })
  async listSubscriptions(
    @Query('status') status?: string,
    @Query('planId') planId?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status) where.status = status;
    if (planId) where.planId = planId;
    if (search) {
      where.organisation = {
        name: { contains: search, mode: 'insensitive' },
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.saasSubscription.findMany({
        where,
        include: {
          organisation: { select: { id: true, name: true, slug: true } },
          plan: { select: { id: true, name: true, code: true, category: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      this.prisma.saasSubscription.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get complete details and history of a subscription' })
  async getSubscriptionDetails(@Param('id') id: string) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id },
      include: {
        organisation: true,
        plan: true,
        contractSnapshots: { orderBy: { effectiveFrom: 'desc' } },
        addonAssignments: { include: { addon: true } },
        changeRequests: { orderBy: { createdAt: 'desc' } },
        cancellationRequests: { orderBy: { createdAt: 'desc' } },
        renewalSchedules: { orderBy: { scheduledRenewalDate: 'desc' } },
        provisioningRecords: { orderBy: { createdAt: 'desc' } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!sub) {
      throw new NotFoundException(`Subscription "${id}" not found.`);
    }

    const quota = await this.prisma.enterpriseWorkflowQuota.findUnique({
      where: { organisationId: sub.organisationId },
    });

    return {
      subscription: sub,
      quota,
    };
  }

  @Post(':id/transition')
  @ApiOperation({ summary: 'Manually execute a validated subscription state transition' })
  async transitionStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('targetStatus') targetStatus: SubscriptionStatusType,
    @Body('reason') reason?: string,
  ) {
    return this.transitionService.transitionStatus(id, targetStatus, {
      userId,
      reason: reason || 'Administrative status transition override',
    });
  }

  @Post(':id/suspend')
  @ApiOperation({ summary: 'Administratively suspend a subscription' })
  async suspendSubscription(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SuspendSubscriptionRequestDto,
  ) {
    return this.suspensionService.suspendSubscription(id, dto, { userId });
  }

  @Post(':id/reactivate')
  @ApiOperation({ summary: 'Reactivate a suspended subscription' })
  async reactivateSubscription(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ReactivateSubscriptionRequestDto,
  ) {
    return this.suspensionService.reactivateSubscription(id, dto, { userId });
  }

  @Post(':id/terminate')
  @ApiOperation({ summary: 'Permanently terminate a subscription contract' })
  async terminateSubscription(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body('reason') reason: string,
  ) {
    return this.suspensionService.terminateSubscription(id, reason, { userId });
  }

  @Post(':id/renew')
  @ApiOperation({ summary: 'Trigger immediate manual renewal of a subscription' })
  async triggerRenewal(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.renewalService.renewSubscription(id, { userId, isManual: true });
  }

  @Post(':id/reprovision')
  @ApiOperation({ summary: 'Force re-provisioning of quotas and feature entitlements' })
  async reprovision(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.provisioningService.provisionSubscription(id, {
      userId,
      force: true,
    });
  }

  @Post('expire-overdue-trials')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Expire all overdue trials (cron trigger)' })
  async expireOverdueTrials() {
    return this.trialService.expireOverdueTrials();
  }
}
