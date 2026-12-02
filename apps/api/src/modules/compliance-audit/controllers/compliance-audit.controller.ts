// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 14: SECURITY & COMPLIANCE AUDIT CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionCode } from '@flowreach/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import {
  ExecuteComplianceAuditDto,
  UpdateFindingStatusDto,
} from '../dto/compliance-audit.dto';
import { FinancialComplianceAuditService } from '../services/financial-compliance-audit.service';

export interface PlatformAuditActor {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Security, Compliance & Financial Audit')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/compliance-audit')
export class ComplianceAuditController {
  constructor(private readonly auditService: FinancialComplianceAuditService) {}

  private assertSuperAdmin(user?: PlatformAuditActor): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Cloud Current platform super-administrator privileges are strictly required for Security & Compliance Audit operations.',
      );
    }
  }

  @Get('overview')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_READ)
  @ApiOperation({ summary: 'Get security, RBAC & financial compliance posture overview' })
  async getOverview(@CurrentUser() user: PlatformAuditActor) {
    this.assertSuperAdmin(user);
    return this.auditService.getOverview();
  }

  @Get('crypto-posture')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_READ)
  @ApiOperation({ summary: 'Inspect fail-closed 32-byte key posture across all 6 crypto services' })
  async getCryptoPosture(@CurrentUser() user: PlatformAuditActor) {
    this.assertSuperAdmin(user);
    return this.auditService.getCryptoKeyPosture();
  }

  @Get('runs')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_READ)
  @ApiOperation({ summary: 'List historical financial integrity & security check runs' })
  async listRuns(
    @CurrentUser() user: PlatformAuditActor,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.auditService.listRuns(limit ? Number(limit) : undefined);
  }

  @Post('runs')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_EXECUTE)
  @ApiOperation({ summary: 'Execute live financial integrity, RBAC & crypto compliance audit' })
  async executeRun(
    @CurrentUser() user: PlatformAuditActor,
    @Body() dto: ExecuteComplianceAuditDto,
  ) {
    this.assertSuperAdmin(user);
    return this.auditService.executeAuditRun(dto, user.id);
  }

  @Get('findings')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_READ)
  @ApiOperation({ summary: 'List compliance audit findings queue' })
  async listFindings(
    @CurrentUser() user: PlatformAuditActor,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('domain') domain?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.auditService.listFindings({
      status,
      severity,
      domain,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('findings/:id/status')
  @Permissions(PermissionCode.COMPLIANCE_AUDIT_EXECUTE)
  @ApiOperation({ summary: 'Acknowledge or resolve a compliance audit finding' })
  async updateFindingStatus(
    @CurrentUser() user: PlatformAuditActor,
    @Param('id') id: string,
    @Body() dto: UpdateFindingStatusDto,
  ) {
    this.assertSuperAdmin(user);
    return this.auditService.updateFindingStatus(id, dto, user.id);
  }
}
