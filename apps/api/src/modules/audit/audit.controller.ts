import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuditSecurityCategory, IAuthUser, PermissionCode } from '@flowreach/shared';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Permissions(PermissionCode.AUDIT_READ)
  @ApiOperation({ summary: 'List security and mutation audit logs for current organisation' })
  async getAuditLogs(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: IAuthUser,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('category') category?: AuditSecurityCategory,
    @Query('search') search?: string,
  ) {
    return this.auditService.findAll({
      organisationId,
      page,
      limit,
      action,
      category,
      search,
      includePlatformEvents: Boolean(user?.isSuperAdmin),
    });
  }
}
