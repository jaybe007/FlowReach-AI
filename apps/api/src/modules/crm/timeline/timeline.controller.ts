import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TimelineService } from './timeline.service';
import { LogInteractionDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Interaction Timeline')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/timeline')
export class TimelineController {
  constructor(private readonly timelineService: TimelineService) {}

  @Get('leads/:leadId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Get interaction history timeline for a lead' })
  async findAllForLead(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
  ) {
    return this.timelineService.findAllForLead(organisationId, leadId);
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Log a call, meeting, note, or custom activity' })
  async logInteraction(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: LogInteractionDto,
  ) {
    return this.timelineService.logInteraction(organisationId, userId, dto);
  }
}
