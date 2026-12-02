// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: TENANT COMMERCIAL NOTIFICATIONS CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CommercialNotificationService } from '../services/commercial-notification.service';

@ApiTags('Tenant Commercial Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/collections/notifications')
export class CustomerNotificationsController {
  constructor(private readonly notificationService: CommercialNotificationService) {}

  @Get()
  @Permissions(PermissionCode.COMMERCIAL_NOTIFICATIONS_READ)
  @ApiOperation({ summary: 'List commercial renewal, billing & dunning alerts for current tenant' })
  async listMyNotifications(
    @CurrentTenant() organisationId: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationService.listForOrganisation(
      organisationId,
      limit ? Number(limit) : undefined,
    );
  }

  @Post(':id/read')
  @Permissions(PermissionCode.COMMERCIAL_NOTIFICATIONS_READ)
  @ApiOperation({ summary: 'Mark a tenant commercial notification as read' })
  async markRead(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.notificationService.markAsRead(organisationId, id);
  }
}
