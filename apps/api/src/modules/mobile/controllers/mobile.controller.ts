import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Ip,
  Headers,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { MobileDeviceService } from '../services/mobile-device.service';
import { MobilePushService } from '../services/mobile-push.service';
import { MobileNotificationService } from '../services/mobile-notification.service';
import { MobileSyncService } from '../services/mobile-sync.service';
import { MobileDashboardService } from '../services/mobile-dashboard.service';
import {
  RegisterMobileDeviceDto,
  RegisterPushTokenDto,
  UpdateNotificationPreferenceDto,
  SyncDraftBatchDto,
  ResolveConflictDto,
  SendPushTestDto,
} from '../dto/mobile.dto';
import { MobilePlatform } from '@flowreach/shared';

@ApiTags('Mobile API & Cross-Platform')
@Controller('mobile')
export class MobileController {
  constructor(
    private readonly deviceService: MobileDeviceService,
    private readonly pushService: MobilePushService,
    private readonly notificationService: MobileNotificationService,
    private readonly syncService: MobileSyncService,
    private readonly dashboardService: MobileDashboardService,
  ) {}

  // --------------------------------------------------------------------------
  // PUBLIC VERSION CHECK
  // --------------------------------------------------------------------------
  @ApiOperation({ summary: 'Check mobile client version and update requirement' })
  @Get('version-check')
  async checkVersion(
    @Query('platform') platform: MobilePlatform = 'ios',
    @Query('version') version: string = '1.14.0',
  ) {
    return this.dashboardService.checkAppVersion(platform, version);
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATED MOBILE ENDPOINTS
  // --------------------------------------------------------------------------

  // --- Devices & Sessions ---
  @ApiOperation({ summary: 'Register or refresh mobile device registration' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('devices/register')
  async registerDevice(
    @Req() req: any,
    @Body() dto: RegisterMobileDeviceDto,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.deviceService.registerDevice(userId, orgId, dto, ipAddress, userAgent);
  }

  @ApiOperation({ summary: 'List registered devices for the current user' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('devices')
  async listDevices(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.deviceService.listUserDevices(userId, orgId);
  }

  @ApiOperation({ summary: 'Remotely revoke a mobile device session' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('devices/:deviceId')
  async revokeDevice(
    @Req() req: any,
    @Param('deviceId') deviceId: string,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent: string,
  ) {
    const userId = req.user.id;
    return this.deviceService.revokeDevice(userId, deviceId, ipAddress, userAgent);
  }

  @ApiOperation({ summary: 'Record device heartbeat' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('devices/heartbeat/:deviceId')
  async recordHeartbeat(@Param('deviceId') deviceId: string) {
    await this.deviceService.recordHeartbeat(deviceId);
    return { success: true };
  }

  // --- Push Notifications ---
  @ApiOperation({ summary: 'Register or update push token for device' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('push/token')
  async registerPushToken(@Body() dto: RegisterPushTokenDto) {
    return this.pushService.registerToken(dto);
  }

  @ApiOperation({ summary: 'Send test push notification to user' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('push/test')
  async sendTestPush(@Req() req: any, @Body() dto: SendPushTestDto) {
    const targetUserId = dto.userId || req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';

    const notification = await this.notificationService.createNotification({
      userId: targetUserId,
      organisationId: orgId,
      category: dto.category || 'general',
      title: dto.title,
      body: dto.body,
      deepLink: dto.deepLink,
    });

    return {
      success: true,
      notificationId: notification.id,
      message: 'Push notification queued for delivery.',
    };
  }

  // --- Notification Center ---
  @ApiOperation({ summary: 'List notifications for current user' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('notifications')
  async listNotifications(
    @Req() req: any,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('isRead') isRead?: string,
    @Query('category') category?: string,
  ) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    const isReadBool = isRead !== undefined ? isRead === 'true' : undefined;

    return this.notificationService.listNotifications(userId, orgId, {
      limit: limit ? Number(limit) : 20,
      offset: offset ? Number(offset) : 0,
      isRead: isReadBool,
      category,
    });
  }

  @ApiOperation({ summary: 'Get unread notification count badge' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('notifications/unread-count')
  async getUnreadCount(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    const count = await this.notificationService.getUnreadCount(userId, orgId);
    return { unreadCount: count };
  }

  @ApiOperation({ summary: 'Mark single notification as read' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('notifications/:id/read')
  async markAsRead(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.id;
    return this.notificationService.markAsRead(userId, id);
  }

  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('notifications/read-all')
  async markAllAsRead(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.notificationService.markAllAsRead(userId, orgId);
  }

  @ApiOperation({ summary: 'Get mobile notification preferences' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('preferences')
  async getPreferences(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.notificationService.getPreferences(userId, orgId);
  }

  @ApiOperation({ summary: 'Update mobile notification preference' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put('preferences')
  async updatePreference(@Req() req: any, @Body() dto: UpdateNotificationPreferenceDto) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.notificationService.updatePreference(userId, orgId, dto);
  }

  // --- Offline Synchronization ---
  @ApiOperation({ summary: 'Process batch of offline drafts with conflict detection' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('sync/batch')
  async syncBatch(@Req() req: any, @Body() dto: SyncDraftBatchDto) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.syncService.processBatch(userId, orgId, dto);
  }

  @ApiOperation({ summary: 'List pending or conflicted drafts' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sync/drafts')
  async listDrafts(@Req() req: any, @Query('status') status?: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    return this.syncService.listDrafts(userId, orgId, status);
  }

  @ApiOperation({ summary: 'Resolve offline draft conflict' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('sync/resolve-conflict/:draftId')
  async resolveConflict(
    @Req() req: any,
    @Param('draftId') draftId: string,
    @Body() dto: ResolveConflictDto,
  ) {
    const userId = req.user.id;
    return this.syncService.resolveConflict(userId, draftId, dto.strategy);
  }

  // --- Mobile Dashboard Summary ---
  @ApiOperation({ summary: 'Get single-round-trip mobile dashboard summary' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('dashboard/summary')
  async getDashboardSummary(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.activeOrganisationId || 'default-org';
    const userRole = (req.user.roles && req.user.roles[0]) || 'member';
    return this.dashboardService.getSummary(userId, orgId, userRole);
  }
}
