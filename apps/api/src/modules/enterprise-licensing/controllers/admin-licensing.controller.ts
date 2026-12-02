// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ADMIN ENTERPRISE LICENSING CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PermissionCode } from '@flowreach/shared';

import { LicenceCryptoService } from '../services/licence-crypto.service';
import { EnterpriseLicenceService } from '../services/enterprise-licence.service';
import { LicenceActivationService } from '../services/licence-activation.service';
import { LicenceAuditService } from '../services/licence-audit.service';
import {
  CreateSigningKeyDto,
  IssueEnterpriseLicenceDto,
  RenewEnterpriseLicenceDto,
  RevokeLicenceDto,
  RevokeSigningKeyDto,
  RotateSigningKeyDto,
  SuspendLicenceDto,
  UpdateLicenceEntitlementsDto,
} from '../dto/enterprise-licensing.dto';

export interface PlatformLicensingActor {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Admin Enterprise Licensing Governance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/licensing')
export class AdminLicensingController {
  constructor(
    private readonly cryptoService: LicenceCryptoService,
    private readonly licenceService: EnterpriseLicenceService,
    private readonly activationService: LicenceActivationService,
    private readonly auditService: LicenceAuditService,
  ) {}

  private assertPlatformLicensingAdmin(user?: PlatformLicensingActor): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Platform super-administrator privileges are required for cross-tenant enterprise licensing and signing key operations.',
      );
    }
  }

  @Get('overview')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Get global enterprise licensing governance metrics' })
  async getOverview(@CurrentUser() user: PlatformLicensingActor) {
    this.assertPlatformLicensingAdmin(user);
    const [overview, keyHealth] = await Promise.all([
      this.licenceService.getAdminOverview(),
      Promise.resolve(this.cryptoService.validateMasterKeyConfiguration()),
    ]);
    return { ...overview, masterKeyConfigured: keyHealth.isValid, masterKeyReason: keyHealth.reason };
  }

  // --- Asymmetric Ed25519 Signing Key Management ---
  @Get('signing-keys')
  @Permissions(PermissionCode.LICENSING_SIGNING_KEYS_MANAGE)
  @ApiOperation({ summary: 'List Ed25519 signing keys (public keys & metadata only)' })
  async listSigningKeys(@CurrentUser() user: PlatformLicensingActor) {
    this.assertPlatformLicensingAdmin(user);
    return this.cryptoService.listSigningKeys();
  }

  @Post('signing-keys')
  @Permissions(PermissionCode.LICENSING_SIGNING_KEYS_MANAGE)
  @ApiOperation({ summary: 'Generate new Ed25519 signing key pair' })
  async createSigningKey(
    @CurrentUser() user: PlatformLicensingActor,
    @Body() dto: CreateSigningKeyDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.cryptoService.generateSigningKeyPair(dto, user.id);
  }

  @Post('signing-keys/rotate')
  @Permissions(PermissionCode.LICENSING_SIGNING_KEYS_MANAGE)
  @ApiOperation({ summary: 'Rotate primary active Ed25519 signing key' })
  async rotateSigningKey(
    @CurrentUser() user: PlatformLicensingActor,
    @Body() dto: RotateSigningKeyDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.cryptoService.rotateSigningKey(dto.newKeyId, user.id);
  }

  @Post('signing-keys/:keyId/revoke')
  @Permissions(PermissionCode.LICENSING_SIGNING_KEYS_MANAGE)
  @ApiOperation({ summary: 'Revoke a compromised or retired Ed25519 signing key' })
  async revokeSigningKey(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('keyId') keyId: string,
    @Body() dto: RevokeSigningKeyDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.cryptoService.revokeSigningKey(keyId, dto.reason, user.id);
  }

  // --- Cross-Tenant Enterprise Licences ---
  @Get('licences')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'List all enterprise licences across tenants' })
  async listAllLicences(
    @CurrentUser() user: PlatformLicensingActor,
    @Query('organisationId') organisationId?: string,
    @Query('status') status?: string,
    @Query('licenceType') licenceType?: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.listLicences({ organisationId, status, licenceType });
  }

  @Get('licences/:id')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Get full enterprise licence record by ID' })
  async getLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.getLicenceById(id);
  }

  @Post('licences')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Issue a new cryptographically signed enterprise licence' })
  async issueLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Body() dto: IssueEnterpriseLicenceDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.issueLicence(dto, user.id);
  }

  @Post('licences/:id/renew')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Renew and re-sign an enterprise licence' })
  async renewLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
    @Body() dto: RenewEnterpriseLicenceDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.renewLicence(id, dto, user.id);
  }

  @Put('licences/:id/entitlements')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Update licence entitlements and re-sign payload' })
  async updateEntitlements(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
    @Body() dto: UpdateLicenceEntitlementsDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.updateEntitlements(id, dto.entitlements, user.id);
  }

  @Post('licences/:id/suspend')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Suspend an enterprise licence' })
  async suspendLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
    @Body() dto: SuspendLicenceDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.suspendLicence(id, dto.reason, user.id);
  }

  @Post('licences/:id/reactivate')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Reactivate a suspended enterprise licence' })
  async reactivateLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.reactivateLicence(id, user.id);
  }

  @Post('licences/:id/revoke')
  @Permissions(PermissionCode.LICENSING_REVOKE)
  @ApiOperation({ summary: 'Permanently revoke an enterprise licence and block its deployments' })
  async revokeLicence(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
    @Body() dto: RevokeLicenceDto,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.revokeLicence(id, dto.reason, user.id);
  }

  @Get('licences/:id/bundle')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Export signed offline licence JSON bundle (Admin)' })
  async exportBundleAdmin(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.licenceService.exportOfflineBundle(id, undefined, user.id);
  }

  // --- Cross-Tenant Deployments & Audit Trail ---
  @Get('deployments')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'List all enterprise licence deployments across tenants' })
  async listDeployments(
    @CurrentUser() user: PlatformLicensingActor,
    @Query('organisationId') organisationId?: string,
    @Query('licenceId') licenceId?: string,
    @Query('status') status?: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.activationService.listDeployments({ organisationId, licenceId, status });
  }

  @Delete('deployments/:id')
  @Permissions(PermissionCode.LICENSING_MANAGE)
  @ApiOperation({ summary: 'Administratively deactivate a deployment node' })
  async adminDeactivateDeployment(
    @CurrentUser() user: PlatformLicensingActor,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    this.assertPlatformLicensingAdmin(user);
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
    return this.activationService.deactivateDeployment(id, null, user.id, ipAddress);
  }

  @Get('audit')
  @Permissions(PermissionCode.LICENSING_AUDIT_READ)
  @ApiOperation({ summary: 'Query global enterprise licensing audit logs' })
  async listAuditLogs(
    @CurrentUser() user: PlatformLicensingActor,
    @Query('licenceId') licenceId?: string,
    @Query('organisationId') organisationId?: string,
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertPlatformLicensingAdmin(user);
    return this.auditService.listLogs({
      licenceId,
      organisationId,
      action,
      limit: limit ? Number(limit) : 100,
    });
  }
}
