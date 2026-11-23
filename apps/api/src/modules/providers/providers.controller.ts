import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProvidersService } from './providers.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Data Providers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Get()
  @ApiOperation({ summary: 'List available data providers and status' })
  listProviders() {
    return this.providersService.listProviders();
  }

  @Get('usage')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'Get provider usage and cost metrics for organisation' })
  getUsage(@CurrentTenant() organisationId: string) {
    return this.providersService.getUsageStats(organisationId);
  }
}
