import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LeadsService } from './leads.service';
import {
  CreateLeadDto,
  ConvertDiscoveryLeadDto,
  BulkConvertDiscoveryDto,
  ChangeLeadStageDto,
  AssignLeadDto,
} from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new lead manually' })
  async create(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateLeadDto,
  ) {
    return this.leadsService.create(organisationId, userId, dto);
  }

  @Post('convert-discovery')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Convert Phase 2 discovered business into CRM lead' })
  async convertDiscovery(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ConvertDiscoveryLeadDto,
  ) {
    return this.leadsService.convertFromDiscovery(organisationId, userId, dto);
  }

  @Post('bulk-convert-discovery')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk convert multiple discovered businesses into CRM leads' })
  async bulkConvertDiscovery(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: BulkConvertDiscoveryDto,
  ) {
    return this.leadsService.bulkConvertFromDiscovery(organisationId, userId, dto);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List and search CRM leads with filters and pagination' })
  @ApiQuery({ name: 'pipelineId', required: false })
  @ApiQuery({ name: 'stageId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'assignedUserId', required: false })
  @ApiQuery({ name: 'minScore', required: false, type: Number })
  @ApiQuery({ name: 'countryCode', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @CurrentTenant() organisationId: string,
    @Query('pipelineId') pipelineId?: string,
    @Query('stageId') stageId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('assignedUserId') assignedUserId?: string,
    @Query('minScore') minScore?: string,
    @Query('countryCode') countryCode?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.leadsService.findAll(organisationId, {
      pipelineId,
      stageId,
      status,
      priority,
      assignedUserId,
      minScore: minScore ? parseInt(minScore, 10) : undefined,
      countryCode,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 25,
    });
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Get full 360-degree lead profile' })
  async findById(
    @CurrentTenant() organisationId: string,
    @Param('id') leadId: string,
  ) {
    return this.leadsService.findById(organisationId, leadId);
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Update lead details' })
  async update(
    @CurrentTenant() organisationId: string,
    @Param('id') leadId: string,
    @Body() dto: Partial<CreateLeadDto>,
  ) {
    return this.leadsService.update(organisationId, leadId, dto);
  }

  @Patch(':id/stage')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Move lead to another pipeline stage' })
  async changeStage(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') leadId: string,
    @Body() dto: ChangeLeadStageDto,
  ) {
    return this.leadsService.changeStage(organisationId, userId, leadId, dto);
  }

  @Patch(':id/assign')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_ASSIGN)
  @ApiOperation({ summary: 'Assign or reassign lead to sales rep' })
  async assignLead(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') leadId: string,
    @Body() dto: AssignLeadDto,
  ) {
    return this.leadsService.assignLead(organisationId, userId, leadId, dto);
  }

  @Post(':id/suppress')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suppress lead for privacy/compliance opt-out' })
  async suppressLead(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') leadId: string,
    @Body('reason') reason: string,
  ) {
    return this.leadsService.suppressLead(organisationId, userId, leadId, reason);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_DELETE)
  @ApiOperation({ summary: 'Soft delete lead' })
  async delete(
    @CurrentTenant() organisationId: string,
    @Param('id') leadId: string,
  ) {
    return this.leadsService.delete(organisationId, leadId);
  }
}
