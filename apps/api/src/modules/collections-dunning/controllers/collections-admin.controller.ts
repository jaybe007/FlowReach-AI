// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COLLECTIONS, RENEWALS & DUNNING ADMIN CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import {
  DispatchRenewalRemindersDto,
  ExecuteDunningRetryDto,
  InitiateDunningDto,
  PauseDunningDto,
  SendCommercialNotificationDto,
  UpsertDunningPolicyDto,
} from '../dto/collections-dunning.dto';
import { CommercialNotificationService } from '../services/commercial-notification.service';
import { DunningEngineService } from '../services/dunning-engine.service';
import { RenewalCollectionsService } from '../services/renewal-collections.service';

export interface PlatformCollectionsActor {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Collections, Renewals & Dunning Administration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/collections')
export class CollectionsAdminController {
  constructor(
    private readonly renewalCollectionsService: RenewalCollectionsService,
    private readonly dunningService: DunningEngineService,
    private readonly notificationService: CommercialNotificationService,
  ) {}

  private assertSuperAdmin(user?: PlatformCollectionsActor): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Cloud Current platform super-administrator privileges are strictly required for Collections & Dunning governance.',
      );
    }
  }

  @Get('overview')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'Get live collections, dunning, overdue & renewal overview KPIs' })
  async getOverview(@CurrentUser() user: PlatformCollectionsActor) {
    this.assertSuperAdmin(user);
    return this.renewalCollectionsService.getCollectionsOverview();
  }

  @Get('aging')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'Get Accounts Receivable aging buckets & overdue invoice queue' })
  async getAging(
    @CurrentUser() user: PlatformCollectionsActor,
    @Query('currency') currency?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.renewalCollectionsService.getOverdueAgingQueue(currency);
  }

  @Get('renewals/upcoming')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'List scheduled upcoming subscription renewals' })
  async listUpcomingRenewals(
    @CurrentUser() user: PlatformCollectionsActor,
    @Query('days') days?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.renewalCollectionsService.listUpcomingRenewals(days ? Number(days) : undefined);
  }

  @Post('renewals/dispatch-reminders')
  @Permissions(PermissionCode.COLLECTIONS_MANAGE)
  @ApiOperation({ summary: 'Dispatch idempotent renewal reminders (supports dryRun)' })
  async dispatchReminders(
    @CurrentUser() user: PlatformCollectionsActor,
    @Body() dto: DispatchRenewalRemindersDto,
  ) {
    this.assertSuperAdmin(user);
    return this.renewalCollectionsService.dispatchUpcomingRenewalReminders(
      dto.windowDays,
      Boolean(dto.dryRun),
    );
  }

  @Post('renewals/:scheduleId/process')
  @Permissions(PermissionCode.COLLECTIONS_MANAGE)
  @ApiOperation({ summary: 'Execute due subscription renewal and dispatch confirmation' })
  async processRenewal(
    @CurrentUser() user: PlatformCollectionsActor,
    @Param('scheduleId') scheduleId: string,
  ) {
    this.assertSuperAdmin(user);
    return this.renewalCollectionsService.processDueRenewal(scheduleId, user.id);
  }

  @Get('policies')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'List configured dunning retry and grace-period policies' })
  async listPolicies(@CurrentUser() user: PlatformCollectionsActor) {
    this.assertSuperAdmin(user);
    return this.dunningService.listPolicies();
  }

  @Post('policies')
  @Permissions(PermissionCode.DUNNING_POLICY_MANAGE)
  @ApiOperation({ summary: 'Create or update a dunning policy with strictly ascending schedule' })
  async upsertPolicy(
    @CurrentUser() user: PlatformCollectionsActor,
    @Body() dto: UpsertDunningPolicyDto,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.upsertPolicy(dto);
  }

  @Get('dunning')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'List active, paused, recovered & exhausted dunning executions' })
  async listDunning(
    @CurrentUser() user: PlatformCollectionsActor,
    @Query('status') status?: string,
    @Query('organisationId') organisationId?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.listRecords({
      status,
      organisationId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('dunning/initiate')
  @Permissions(PermissionCode.DUNNING_EXECUTE)
  @ApiOperation({ summary: 'Enroll a subscription into automated dunning workflow (idempotent)' })
  async initiateDunning(
    @CurrentUser() user: PlatformCollectionsActor,
    @Body() dto: InitiateDunningDto,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.initiateDunning(dto, user.id);
  }

  @Post('dunning/:id/retry')
  @Permissions(PermissionCode.DUNNING_EXECUTE)
  @ApiOperation({ summary: 'Execute dunning step outcome (recover, advance retry, or auto-suspend)' })
  async executeRetry(
    @CurrentUser() user: PlatformCollectionsActor,
    @Param('id') id: string,
    @Body() dto: ExecuteDunningRetryDto,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.executeRetryStep(id, dto, user.id);
  }

  @Post('dunning/:id/pause')
  @Permissions(PermissionCode.COLLECTIONS_MANAGE)
  @ApiOperation({ summary: 'Temporarily pause an active dunning workflow' })
  async pauseDunning(
    @CurrentUser() user: PlatformCollectionsActor,
    @Param('id') id: string,
    @Body() dto: PauseDunningDto,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.pauseDunning(id, dto);
  }

  @Post('dunning/:id/resume')
  @Permissions(PermissionCode.COLLECTIONS_MANAGE)
  @ApiOperation({ summary: 'Resume a paused dunning workflow' })
  async resumeDunning(
    @CurrentUser() user: PlatformCollectionsActor,
    @Param('id') id: string,
  ) {
    this.assertSuperAdmin(user);
    return this.dunningService.resumeDunning(id);
  }

  @Get('notifications')
  @Permissions(PermissionCode.COLLECTIONS_READ)
  @ApiOperation({ summary: 'List cross-tenant commercial renewal & dunning notification log' })
  async listNotifications(
    @CurrentUser() user: PlatformCollectionsActor,
    @Query('eventType') eventType?: string,
    @Query('status') status?: string,
    @Query('channel') channel?: string,
    @Query('organisationId') organisationId?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.notificationService.listAll({
      eventType,
      status,
      channel,
      organisationId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('notifications/dispatch')
  @Permissions(PermissionCode.COLLECTIONS_MANAGE)
  @ApiOperation({ summary: 'Dispatch an idempotent commercial notification' })
  async dispatchNotification(
    @CurrentUser() user: PlatformCollectionsActor,
    @Body() dto: SendCommercialNotificationDto,
  ) {
    this.assertSuperAdmin(user);
    return this.notificationService.dispatch(dto);
  }
}
