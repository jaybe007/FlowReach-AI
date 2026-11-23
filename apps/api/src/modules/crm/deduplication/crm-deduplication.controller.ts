import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CrmDeduplicationService } from './crm-deduplication.service';
import { MergeLeadsDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Deduplication')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/deduplication')
export class CrmDeduplicationController {
  constructor(private readonly deduplicationService: CrmDeduplicationService) {}

  @Post('scan')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run CRM-wide duplicate detection scan' })
  async scanForDuplicates(@CurrentTenant() organisationId: string) {
    return this.deduplicationService.scanForDuplicates(organisationId);
  }

  @Get('matches')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'List detected duplicate lead pairs' })
  @ApiQuery({ name: 'status', required: false })
  async getDuplicateMatches(
    @CurrentTenant() organisationId: string,
    @Query('status') status?: string,
  ) {
    return this.deduplicationService.getDuplicateMatches(organisationId, status);
  }

  @Post('merge')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Merge duplicate lead into primary lead non-destructively' })
  async mergeLeads(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: MergeLeadsDto,
  ) {
    return this.deduplicationService.mergeLeads(organisationId, userId, dto);
  }

  @Patch('dismiss/:matchId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @ApiOperation({ summary: 'Dismiss detected duplicate match' })
  async dismissMatch(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('matchId') matchId: string,
  ) {
    return this.deduplicationService.dismissMatch(organisationId, userId, matchId);
  }
}
