// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: CUSTOMER ENTERPRISE LICENSING CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

import { EnterpriseLicenceService } from '../services/enterprise-licence.service';
import { LicenceActivationService } from '../services/licence-activation.service';
import { LicenceAuditService } from '../services/licence-audit.service';
import {
  ActivateDeploymentDto,
  SubmitHeartbeatDto,
  VerifyLicenceDto,
  VerifyOfflineBundleDto,
} from '../dto/enterprise-licensing.dto';

@ApiTags('Customer Enterprise Licensing & Activation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, PermissionsGuard)
@Controller('api/v1/licensing')
export class CustomerLicensingController {
  constructor(
    private readonly licenceService: EnterpriseLicenceService,
    private readonly activationService: LicenceActivationService,
    private readonly auditService: LicenceAuditService,
  ) {}

  @Get('licences')
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'List enterprise licences for current organisation' })
  async listMyLicences(@CurrentTenant() organisationId: string) {
    return this.licenceService.listLicences({ organisationId });
  }

  @Get('licences/:id')
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'Get details of a single organisation enterprise licence' })
  async getMyLicence(
    @CurrentTenant() organisationId: string,
    @Param('id') id: string,
  ) {
    return this.licenceService.getLicenceById(id, organisationId);
  }

  @Get('licences/:id/bundle')
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'Export cryptographically signed offline licence bundle' })
  async exportOfflineBundle(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.licenceService.exportOfflineBundle(id, organisationId, user?.id);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'Cryptographically verify an enterprise licence key for current organisation' })
  async verifyLicenceKey(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: VerifyLicenceDto,
  ) {
    return this.activationService.verifyLicenceKey(dto.licenceKey, organisationId, user?.id);
  }

  @Post('verify-offline-bundle')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'Statelessly verify an Ed25519 signed offline licence JSON bundle' })
  async verifyOfflineBundle(@Body() dto: VerifyOfflineBundleDto) {
    return this.activationService.verifyOfflineBundle(dto.bundle, dto.trustedPublicKeyPem);
  }

  @Get('deployments')
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'List activated node deployments for current organisation' })
  async listDeployments(@CurrentTenant() organisationId: string) {
    return this.activationService.listDeployments({ organisationId });
  }

  @Post('deployments/activate')
  @Permissions(PermissionCode.LICENSING_ACTIVATE)
  @ApiOperation({ summary: 'Bind and activate a node deployment against an enterprise licence' })
  async activateDeployment(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: ActivateDeploymentDto,
    @Req() req: Request,
  ) {
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.activationService.activateDeployment(dto, organisationId, user?.id, ipAddress);
  }

  @Post('deployments/heartbeat')
  @HttpCode(HttpStatus.OK)
  @Permissions(PermissionCode.LICENSING_ACTIVATE)
  @ApiOperation({ summary: 'Submit cluster telemetry heartbeat and evaluate seat/execution compliance' })
  async submitHeartbeat(
    @CurrentTenant() organisationId: string,
    @Body() dto: SubmitHeartbeatDto,
    @Req() req: Request,
  ) {
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.activationService.recordHeartbeat(dto, ipAddress, organisationId);
  }

  @Delete('deployments/:id')
  @Permissions(PermissionCode.LICENSING_ACTIVATE)
  @ApiOperation({ summary: 'Deactivate an activated deployment node' })
  async deactivateDeployment(
    @CurrentTenant() organisationId: string,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.activationService.deactivateDeployment(id, organisationId, user?.id, ipAddress);
  }

  @Get('audit')
  @Permissions(PermissionCode.LICENSING_READ)
  @ApiOperation({ summary: 'List licensing audit trail for current organisation' })
  async listAuditLogs(@CurrentTenant() organisationId: string) {
    return this.auditService.listLogs({ organisationId, limit: 100 });
  }
}
