import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('Roles & Permissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Permissions(PermissionCode.ROLES_READ)
  @ApiOperation({ summary: 'List available roles (system and tenant custom)' })
  async listRoles(@CurrentTenant() organisationId?: string) {
    return this.rolesService.listRoles(organisationId);
  }

  @Get('permissions')
  @Permissions(PermissionCode.ROLES_READ)
  @ApiOperation({ summary: 'List all system permissions' })
  async listPermissions() {
    return this.rolesService.listPermissions();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Permissions(PermissionCode.ROLES_MANAGE)
  @ApiOperation({ summary: 'Create a custom role for the organisation' })
  async createRole(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateRoleDto,
  ) {
    return this.rolesService.createRole(organisationId, dto, userId);
  }
}
