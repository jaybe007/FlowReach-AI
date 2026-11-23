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
import { AiAssistantService } from './ai-assistant.service';
import { DraftSalesMessageDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM AI Assistant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm/ai')
export class AiAssistantController {
  constructor(private readonly aiAssistantService: AiAssistantService) {}

  @Get('summarize/:leadId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Generate AI executive summary for a lead' })
  async summarizeLead(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
  ) {
    return this.aiAssistantService.summarizeLead(organisationId, leadId);
  }

  @Post('draft-message')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate personalized AI sales message draft' })
  async draftSalesMessage(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: DraftSalesMessageDto,
  ) {
    return this.aiAssistantService.draftSalesMessage(organisationId, userId, dto);
  }

  @Get('recommendations/:leadId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Get AI recommended next sales actions' })
  async recommendNextActions(
    @CurrentTenant() organisationId: string,
    @Param('leadId') leadId: string,
  ) {
    return this.aiAssistantService.recommendNextActions(organisationId, leadId);
  }
}
