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
import { OrganisationsService } from './organisations.service';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Organisations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organisations')
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new multi-tenant organisation' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrganisationDto,
  ) {
    return this.organisationsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all organisations the current user belongs to' })
  async listUserOrganisations(@CurrentUser('id') userId: string) {
    return this.organisationsService.listUserOrganisations(userId);
  }

  @Get(':id')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.ORG_READ)
  @ApiOperation({ summary: 'Get organisation details by ID' })
  async findById(@Param('id') organisationId: string) {
    return this.organisationsService.findById(organisationId);
  }

  @Patch(':id')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.ORG_UPDATE)
  @ApiOperation({ summary: 'Update organisation details and settings' })
  async update(
    @Param('id') organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateOrganisationDto,
  ) {
    return this.organisationsService.update(organisationId, dto, userId);
  }

  @Post(':id/suspend')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.ORG_DELETE)
  @ApiOperation({ summary: 'Suspend organisation account' })
  async suspend(
    @Param('id') organisationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.organisationsService.suspend(organisationId, userId);
  }

  @Post(':id/reactivate')
  @UseGuards(TenantGuard, PermissionsGuard)
  @Permissions(PermissionCode.ORG_DELETE)
  @ApiOperation({ summary: 'Reactivate suspended organisation account' })
  async reactivate(
    @Param('id') organisationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.organisationsService.reactivate(organisationId, userId);
  }
}
