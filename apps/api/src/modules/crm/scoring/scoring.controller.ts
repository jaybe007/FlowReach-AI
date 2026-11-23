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
import { ScoringService } from './scoring.service';
import { UpsertIcpDto } from '../dto/crm.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { PermissionCode } from '@flowreach/shared';

@ApiTags('CRM Scoring & ICP')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('crm')
export class ScoringController {
  constructor(private readonly scoringService: ScoringService) {}

  @Get('icp')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_READ)
  @ApiOperation({ summary: 'Get organization default Ideal Customer Profile (ICP)' })
  async getIcp(@CurrentTenant() organisationId: string) {
    return this.scoringService.getIcp(organisationId);
  }

  @Post('icp')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.ICP_MANAGE)
  @ApiOperation({ summary: 'Create or update organization Ideal Customer Profile (ICP)' })
  async upsertIcp(
    @CurrentTenant() organisationId: string,
    @Body() dto: UpsertIcpDto,
  ) {
    return this.scoringService.upsertIcp(organisationId, dto);
  }

  @Post('leads/:id/score')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Calculate rule-based & ICP lead score (0-100) with evidence' })
  async calculateScore(
    @CurrentTenant() organisationId: string,
    @Param('id') leadId: string,
  ) {
    return this.scoringService.calculateLeadScore(organisationId, leadId);
  }

  @Post('leads/:id/qualify')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionCode.LEADS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate structured AI lead qualification assessment (BANT evaluation)' })
  async qualifyLead(
    @CurrentTenant() organisationId: string,
    @Param('id') leadId: string,
    @Body('qualificationAnswers') qualificationAnswers?: string,
  ) {
    return this.scoringService.qualifyLeadWithAI(
      organisationId,
      leadId,
      qualificationAnswers,
    );
  }
}
