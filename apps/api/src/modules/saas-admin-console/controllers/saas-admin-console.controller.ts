// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE CONTROLLER
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { PermissionCode } from '@flowreach/shared';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

import { SaasAdminConsoleService } from '../services/saas-admin-console.service';
import { MakerCheckerApprovalService } from '../services/maker-checker-approval.service';
import { AdminImpersonationService } from '../services/admin-impersonation.service';
import { SaasAdminAuditService } from '../services/saas-admin-audit.service';
import {
  RequestMakerCheckerApprovalDto,
  ResolveCommercialTicketDto,
  ReviewMakerCheckerApprovalDto,
  StartImpersonationSessionDto,
} from '../dto/saas-admin-console.dto';

export interface SuperAdminActor {
  id: string;
  isSuperAdmin?: boolean;
}

@ApiTags('Cloud Current SaaS Administration Console')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('api/v1/admin/console')
export class SaasAdminConsoleController {
  constructor(
    private readonly consoleService: SaasAdminConsoleService,
    private readonly approvalService: MakerCheckerApprovalService,
    private readonly impersonationService: AdminImpersonationService,
    private readonly auditService: SaasAdminAuditService,
  ) {}

  private assertSuperAdmin(user?: SuperAdminActor): void {
    if (!user || !user.isSuperAdmin) {
      throw new ForbiddenException(
        'Cloud Current platform super-administrator privileges are strictly required for SaaS Administration Console operations.',
      );
    }
  }

  private extractIp(req: Request): string | undefined {
    return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip;
  }

  // --- Executive Overview & Customer 360 ---
  @Get('overview')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'Get real-time global SaaS executive metrics' })
  async getOverview(@CurrentUser() user: SuperAdminActor) {
    this.assertSuperAdmin(user);
    return this.consoleService.getExecutiveOverview();
  }

  @Get('customers')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'Search cross-tenant customer directory' })
  async listCustomers(
    @CurrentUser() user: SuperAdminActor,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.consoleService.listCustomerDirectory({
      search,
      status,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('customers/:organisationId/360')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'Get consolidated Customer 360 commercial record' })
  async getCustomer360(
    @CurrentUser() user: SuperAdminActor,
    @Param('organisationId') organisationId: string,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.consoleService.getCustomer360(organisationId, user.id, this.extractIp(req));
  }

  // --- Usage Observability & Support SLA Queue ---
  @Get('usage-observability')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'Monitor tenant quota consumption and overage risk alerts' })
  async getUsageObservability(
    @CurrentUser() user: SuperAdminActor,
    @Query('minUsagePct') minUsagePct?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.consoleService.getUsageObservability(minUsagePct ? Number(minUsagePct) : 0);
  }

  @Get('support-queue')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'List cross-tenant commercial support tickets ordered by SLA urgency' })
  async listSupportQueue(
    @CurrentUser() user: SuperAdminActor,
    @Query('status') status?: string,
    @Query('slaTier') slaTier?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.consoleService.listSupportQueue(status, slaTier);
  }

  @Post('support-queue/:ticketId/resolve')
  @Permissions(PermissionCode.SAAS_ADMIN_SUPPORT_MANAGE)
  @ApiOperation({ summary: 'Resolve or update a customer commercial support ticket' })
  async resolveTicket(
    @CurrentUser() user: SuperAdminActor,
    @Param('ticketId') ticketId: string,
    @Body() dto: ResolveCommercialTicketDto,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.consoleService.resolveSupportTicket(ticketId, dto, user.id, this.extractIp(req));
  }

  // --- Maker-Checker Dual Authorization ---
  @Get('approvals')
  @Permissions(PermissionCode.SAAS_ADMIN_READ)
  @ApiOperation({ summary: 'List dual-authorization maker-checker approval queue' })
  async listApprovals(
    @CurrentUser() user: SuperAdminActor,
    @Query('status') status?: string,
    @Query('actionType') actionType?: string,
    @Query('organisationId') organisationId?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.approvalService.listApprovals({ status, actionType, organisationId });
  }

  @Post('approvals')
  @Permissions(PermissionCode.SAAS_ADMIN_APPROVALS_REQUEST)
  @ApiOperation({ summary: 'Create a maker-checker approval request for high-risk commercial action' })
  async requestApproval(
    @CurrentUser() user: SuperAdminActor,
    @Body() dto: RequestMakerCheckerApprovalDto,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.approvalService.requestApproval(dto, user.id, this.extractIp(req));
  }

  @Post('approvals/:id/review')
  @Permissions(PermissionCode.SAAS_ADMIN_APPROVALS_REVIEW)
  @ApiOperation({ summary: 'Approve or reject a maker-checker request (enforces four-eyes)' })
  async reviewApproval(
    @CurrentUser() user: SuperAdminActor,
    @Param('id') id: string,
    @Body() dto: ReviewMakerCheckerApprovalDto,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.approvalService.reviewApproval(id, dto, user.id, this.extractIp(req));
  }

  @Post('approvals/:id/execute')
  @Permissions(PermissionCode.SAAS_ADMIN_APPROVALS_REVIEW)
  @ApiOperation({ summary: 'Mark an approved maker-checker request as executed' })
  async executeApproval(
    @CurrentUser() user: SuperAdminActor,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.approvalService.markExecuted(id, user.id, this.extractIp(req));
  }

  @Post('approvals/:id/cancel')
  @Permissions(PermissionCode.SAAS_ADMIN_APPROVALS_REQUEST)
  @ApiOperation({ summary: 'Cancel own pending maker-checker request' })
  async cancelApproval(
    @CurrentUser() user: SuperAdminActor,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.approvalService.cancelApproval(id, user.id, this.extractIp(req));
  }

  // --- Audited Admin Impersonation ---
  @Get('impersonations')
  @Permissions(PermissionCode.SAAS_ADMIN_IMPERSONATE)
  @ApiOperation({ summary: 'List audited support impersonation sessions' })
  async listImpersonations(
    @CurrentUser() user: SuperAdminActor,
    @Query('status') status?: string,
    @Query('targetOrganisationId') targetOrganisationId?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.impersonationService.listSessions({ status, targetOrganisationId });
  }

  @Post('impersonations')
  @Permissions(PermissionCode.SAAS_ADMIN_IMPERSONATE)
  @ApiOperation({ summary: 'Start a time-bounded audited admin support impersonation session' })
  async startImpersonation(
    @CurrentUser() user: SuperAdminActor,
    @Body() dto: StartImpersonationSessionDto,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.impersonationService.startSession(dto, user.id, this.extractIp(req));
  }

  @Post('impersonations/:id/end')
  @Permissions(PermissionCode.SAAS_ADMIN_IMPERSONATE)
  @ApiOperation({ summary: 'Terminate an active impersonation session' })
  async endImpersonation(
    @CurrentUser() user: SuperAdminActor,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    this.assertSuperAdmin(user);
    return this.impersonationService.endSession(id, user.id, this.extractIp(req));
  }

  // --- Immutable Governance Audit Trail ---
  @Get('audit')
  @Permissions(PermissionCode.SAAS_ADMIN_AUDIT_READ)
  @ApiOperation({ summary: 'Query cross-tenant SaaS admin governance audit ledger' })
  async listAuditEvents(
    @CurrentUser() user: SuperAdminActor,
    @Query('organisationId') organisationId?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertSuperAdmin(user);
    return this.auditService.listEvents({
      organisationId,
      category,
      limit: limit ? Number(limit) : 100,
    });
  }
}
