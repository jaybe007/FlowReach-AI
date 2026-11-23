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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DiscoveryService } from './discovery.service';
import {
  ExecuteSearchDto,
  InterpretQueryDto,
  SaveBusinessDto,
  ConvertToProspectDto,
} from './dto/discovery.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Business Discovery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Post('interpret')
  @ApiOperation({
    summary: 'Interpret natural language query into structured parameters',
  })
  async interpret(@Body() dto: InterpretQueryDto) {
    return this.discoveryService.interpretQuery(dto.query);
  }

  @Post('search')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_SEARCH)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Execute intelligent business discovery search',
  })
  async executeSearch(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ExecuteSearchDto,
  ) {
    return this.discoveryService.executeSearch(organisationId, userId, dto);
  }

  @Get('searches')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'List past discovery searches for organisation' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listSearches(
    @CurrentTenant() organisationId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listSearches(
      organisationId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('searches/:id')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'Get details and results of a specific search' })
  async getSearchById(
    @CurrentTenant() organisationId: string,
    @Param('id') searchId: string,
  ) {
    return this.discoveryService.getSearchById(organisationId, searchId);
  }

  @Get('businesses')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'List businesses discovered for organisation' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryCode', required: false, type: String })
  @ApiQuery({ name: 'countryCode', required: false, type: String })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'hasWebsite', required: false, type: Boolean })
  @ApiQuery({ name: 'hasPhone', required: false, type: Boolean })
  @ApiQuery({ name: 'isEnriched', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listBusinesses(
    @CurrentTenant() organisationId: string,
    @Query('search') search?: string,
    @Query('categoryCode') categoryCode?: string,
    @Query('countryCode') countryCode?: string,
    @Query('city') city?: string,
    @Query('hasWebsite') hasWebsite?: string,
    @Query('hasPhone') hasPhone?: string,
    @Query('isEnriched') isEnriched?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listBusinesses(organisationId, {
      search,
      categoryCode,
      countryCode,
      city,
      hasWebsite: hasWebsite === 'true',
      hasPhone: hasPhone === 'true',
      isEnriched: isEnriched === 'true',
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('businesses/:id')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'Get 360-degree business profile details' })
  async getBusinessById(
    @CurrentTenant() organisationId: string,
    @Param('id') businessId: string,
  ) {
    return this.discoveryService.getBusinessById(organisationId, businessId);
  }

  @Post('businesses/:id/save')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_SEARCH)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Save business to organisation lead roster' })
  async saveBusiness(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') businessId: string,
    @Body() dto: SaveBusinessDto,
  ) {
    return this.discoveryService.saveBusiness(
      organisationId,
      userId,
      businessId,
      dto,
    );
  }

  @Delete('businesses/:id/save')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_SEARCH)
  @ApiOperation({ summary: 'Remove business from saved roster' })
  async unsaveBusiness(
    @CurrentTenant() organisationId: string,
    @Param('id') businessId: string,
  ) {
    return this.discoveryService.unsaveBusiness(organisationId, businessId);
  }

  @Get('saved')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'List saved businesses in organisation' })
  async listSavedBusinesses(@CurrentTenant() organisationId: string) {
    return this.discoveryService.listSavedBusinesses(organisationId);
  }

  @Post('businesses/:id/convert-prospect')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Convert business to Phase 3 CRM prospect foundation',
  })
  async convertToProspect(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') businessId: string,
    @Body() dto: ConvertToProspectDto,
  ) {
    return this.discoveryService.convertToProspect(
      organisationId,
      userId,
      businessId,
      dto,
    );
  }

  @Get('analytics/dashboard')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.DISCOVERY_READ)
  @ApiOperation({ summary: 'Get discovery analytics metrics and quotas' })
  async getDashboardMetrics(@CurrentTenant() organisationId: string) {
    return this.discoveryService.getDashboardMetrics(organisationId);
  }
}
