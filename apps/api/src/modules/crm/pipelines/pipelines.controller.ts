import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PipelinesService } from './pipelines.service';
import { CreatePipelineDto, CreateStageDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Pipelines')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/pipelines')
export class PipelinesController {
  constructor(private readonly pipelinesService: PipelinesService) {}

  @Get()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List all organization sales pipelines with ordered stages' })
  async findAll(@CurrentTenant() organisationId: string) {
    return this.pipelinesService.findAll(organisationId);
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.PIPELINES_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create custom sales pipeline' })
  async create(
    @CurrentTenant() organisationId: string,
    @Body() dto: CreatePipelineDto,
  ) {
    return this.pipelinesService.create(organisationId, dto);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Get pipeline details and stages' })
  async findById(
    @CurrentTenant() organisationId: string,
    @Param('id') pipelineId: string,
  ) {
    return this.pipelinesService.findById(organisationId, pipelineId);
  }

  @Post(':id/stages')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.PIPELINES_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new stage to pipeline' })
  async createStage(
    @CurrentTenant() organisationId: string,
    @Param('id') pipelineId: string,
    @Body() dto: CreateStageDto,
  ) {
    return this.pipelinesService.createStage(organisationId, pipelineId, dto);
  }

  @Patch('stages/:stageId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.PIPELINES_MANAGE)
  @ApiOperation({ summary: 'Update pipeline stage attributes and win probability' })
  async updateStage(
    @CurrentTenant() organisationId: string,
    @Param('stageId') stageId: string,
    @Body() dto: Partial<CreateStageDto>,
  ) {
    return this.pipelinesService.updateStage(organisationId, stageId, dto);
  }
}
