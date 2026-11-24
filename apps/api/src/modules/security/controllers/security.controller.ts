import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { IAuthUser, ComplianceFramework, PolicyCategory } from '@flowreach/shared';

// Services
import { MfaService } from '../services/mfa.service';
import { SessionSecurityService } from '../services/session-security.service';
import { SecurityEventService } from '../services/security-event.service';
import { SecurityAlertService } from '../services/security-alert.service';
import { SecurityIncidentService } from '../services/security-incident.service';
import { DataPrivacyDsrService } from '../services/data-privacy-dsr.service';
import { AiGovernanceService } from '../services/ai-governance.service';
import { ComplianceEvidenceService } from '../services/compliance-evidence.service';
import { SecurityPolicyService } from '../services/security-policy.service';
import { SecurityOverviewService } from '../services/security-overview.service';

// DTOs
import {
  VerifyMfaDto,
  DisableMfaDto,
  RevokeSessionDto,
  CreateSecurityEventDto,
  QuerySecurityEventsDto,
  CreateSecurityAlertDto,
  UpdateSecurityAlertDto,
  QuerySecurityAlertsDto,
  CreateSecurityIncidentDto,
  UpdateSecurityIncidentDto,
  CreateIncidentActionDto,
  QuerySecurityIncidentsDto,
  CreateDataSubjectRequestDto,
  UpdateDataSubjectRequestDto,
  QueryDataSubjectRequestsDto,
  RegisterAiModelDto,
  ConfigureAiToolPermissionDto,
  ValidatePromptDto,
  CreateComplianceControlDto,
  UpdateComplianceControlDto,
  CreateVendorRecordDto,
  UpdateVendorRecordDto,
  CreateSecurityPolicyDto,
  UpdateSecurityPolicyDto,
} from '../dto/security.dto';

@ApiTags('Enterprise Security & Governance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('security')
export class SecurityController {
  constructor(
    private readonly mfaService: MfaService,
    private readonly sessionService: SessionSecurityService,
    private readonly eventService: SecurityEventService,
    private readonly alertService: SecurityAlertService,
    private readonly incidentService: SecurityIncidentService,
    private readonly privacyService: DataPrivacyDsrService,
    private readonly aiGovernanceService: AiGovernanceService,
    private readonly complianceService: ComplianceEvidenceService,
    private readonly policyService: SecurityPolicyService,
    private readonly overviewService: SecurityOverviewService,
  ) {}

  // ==================== OVERVIEW & POSTURE ====================

  @Get('overview')
  @ApiOperation({ summary: 'Get enterprise security posture score and operational summary' })
  async getPostureOverview(@CurrentUser() user: IAuthUser) {
    return this.overviewService.getPostureOverview(user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  // ==================== MFA & SESSIONS ====================

  @Post('mfa/setup')
  @ApiOperation({ summary: 'Generate TOTP secret and QR code for authenticator enrollment' })
  async setupMfa(@CurrentUser() user: IAuthUser) {
    return this.mfaService.generateMfaSetup(user.id, user.email);
  }

  @Post('mfa/verify-and-enable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify code and enable MFA permanently on account' })
  async verifyAndEnableMfa(@CurrentUser() user: IAuthUser, @Body() dto: VerifyMfaDto) {
    const success = await this.mfaService.verifyAndEnableMfa(user.id, dto.code);
    return { success, message: 'Multi-Factor Authentication enabled successfully' };
  }

  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable MFA by verifying password and TOTP code' })
  async disableMfa(@CurrentUser() user: IAuthUser, @Body() dto: DisableMfaDto) {
    const success = await this.mfaService.disableMfa(user.id, dto.password, dto.code);
    return { success, message: 'Multi-Factor Authentication disabled' };
  }

  @Post('mfa/regenerate-recovery-codes')
  @ApiOperation({ summary: 'Regenerate 8 single-use MFA backup recovery codes' })
  async regenerateRecoveryCodes(@CurrentUser() user: IAuthUser, @Body() dto: VerifyMfaDto) {
    return this.mfaService.regenerateRecoveryCodes(user.id, dto.code);
  }

  @Get('sessions')
  @ApiOperation({ summary: 'List active sessions for current user' })
  async getUserSessions(@CurrentUser() user: IAuthUser) {
    return this.sessionService.getUserSessions(user.id);
  }

  @Post('sessions/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke an active session' })
  async revokeSession(@CurrentUser() user: IAuthUser, @Body() dto: RevokeSessionDto) {
    return this.sessionService.revokeSession(user.id, dto.sessionId);
  }

  @Post('sessions/revoke-all-others')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all sessions except the current one' })
  async revokeAllOtherSessions(@CurrentUser() user: IAuthUser) {
    return this.sessionService.revokeAllUserSessions(user.id);
  }

  // ==================== SECURITY EVENTS ====================

  @Get('events')
  @ApiOperation({ summary: 'Query immutable security event audit ledger' })
  async queryEvents(
    @CurrentUser() user: IAuthUser,
    @Query() query: QuerySecurityEventsDto,
  ) {
    return this.eventService.queryEvents(query, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Get('events/:id')
  @ApiOperation({ summary: 'Get details of a single security event' })
  async getEventById(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.eventService.getEventById(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('events')
  @ApiOperation({ summary: 'Log a security event' })
  async logEvent(
    @CurrentUser() user: IAuthUser,
    @Body() dto: CreateSecurityEventDto,
    @Req() req: Request,
  ) {
    return this.eventService.logEvent(dto, {
      userId: user.id,
      organisationId: user.activeOrganisationId || undefined,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  // ==================== SECURITY ALERTS ====================

  @Get('alerts')
  @ApiOperation({ summary: 'Query active security threat alerts' })
  async queryAlerts(
    @CurrentUser() user: IAuthUser,
    @Query() query: QuerySecurityAlertsDto,
  ) {
    return this.alertService.queryAlerts(query, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Get('alerts/:id')
  @ApiOperation({ summary: 'Get details of a security alert' })
  async getAlertById(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.alertService.getAlertById(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Patch('alerts/:id/status')
  @ApiOperation({ summary: 'Update alert status (e.g. investigating, resolved)' })
  async updateAlertStatus(
    @CurrentUser() user: IAuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateSecurityAlertDto,
  ) {
    return this.alertService.updateAlertStatus(id, dto, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('alerts')
  @ApiOperation({ summary: 'Manually create security threat alert' })
  async createAlert(@CurrentUser() user: IAuthUser, @Body() dto: CreateSecurityAlertDto) {
    return this.alertService.createAlert(dto, user.activeOrganisationId || undefined);
  }

  // ==================== SECURITY INCIDENTS (7-STAGE LIFECYCLE) ====================

  @Get('incidents')
  @ApiOperation({ summary: 'Query security incidents' })
  async queryIncidents(
    @CurrentUser() user: IAuthUser,
    @Query() query: QuerySecurityIncidentsDto,
  ) {
    return this.incidentService.queryIncidents(query, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Get('incidents/:id')
  @ApiOperation({ summary: 'Get incident details with audit history and actions' })
  async getIncidentById(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.incidentService.getIncidentById(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('incidents')
  @ApiOperation({ summary: 'Create new security incident report' })
  async createIncident(@CurrentUser() user: IAuthUser, @Body() dto: CreateSecurityIncidentDto) {
    return this.incidentService.createIncident(dto, user.activeOrganisationId || undefined);
  }

  @Patch('incidents/:id')
  @ApiOperation({ summary: 'Update incident status, containment, or recovery strategy' })
  async updateIncident(
    @CurrentUser() user: IAuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateSecurityIncidentDto,
  ) {
    return this.incidentService.updateIncident(id, dto, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('incidents/:id/actions')
  @ApiOperation({ summary: 'Record action log / containment measure in incident' })
  async recordIncidentAction(
    @CurrentUser() user: IAuthUser,
    @Param('id') id: string,
    @Body() dto: CreateIncidentActionDto,
  ) {
    return this.incidentService.recordAction(id, dto, user.id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  // ==================== DATA PRIVACY & DSR (GDPR / NDPA) ====================

  @Get('privacy/dsr')
  @ApiOperation({ summary: 'List Data Subject Requests (DSR)' })
  async queryDsrRequests(
    @CurrentUser() user: IAuthUser,
    @Query() query: QueryDataSubjectRequestsDto,
  ) {
    return this.privacyService.queryRequests(query, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Get('privacy/dsr/:id')
  @ApiOperation({ summary: 'Get single DSR request details' })
  async getDsrById(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.privacyService.getRequestById(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('privacy/dsr')
  @ApiOperation({ summary: 'Submit formal Data Subject Request' })
  async createDsr(@CurrentUser() user: IAuthUser, @Body() dto: CreateDataSubjectRequestDto) {
    return this.privacyService.createRequest(dto, user.activeOrganisationId || undefined);
  }

  @Patch('privacy/dsr/:id')
  @ApiOperation({ summary: 'Update DSR request status or notes' })
  async updateDsr(
    @CurrentUser() user: IAuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateDataSubjectRequestDto,
  ) {
    return this.privacyService.updateRequestStatus(id, dto, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('privacy/dsr/:id/export')
  @ApiOperation({ summary: 'Generate subject personal data export package' })
  async exportSubjectData(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.privacyService.executeDataExport(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  @Post('privacy/dsr/:id/erase')
  @ApiOperation({ summary: 'Execute subject data erasure / right to be forgotten' })
  async eraseSubjectData(@CurrentUser() user: IAuthUser, @Param('id') id: string) {
    return this.privacyService.executeDataErasure(id, user.activeOrganisationId || undefined, user.isSuperAdmin);
  }

  // ==================== AI GOVERNANCE & MODEL REGISTRY ====================

  @Get('ai/models')
  @ApiOperation({ summary: 'List approved enterprise AI models' })
  async listAiModels() {
    return this.aiGovernanceService.listModels();
  }

  @Post('ai/models')
  @ApiOperation({ summary: 'Register or approve an AI model' })
  async registerAiModel(@Body() dto: RegisterAiModelDto) {
    return this.aiGovernanceService.registerModel(dto);
  }

  @Get('ai/tools')
  @ApiOperation({ summary: 'List AI agent tool permissions and human approval gates' })
  async listAiTools() {
    return this.aiGovernanceService.listToolPermissions();
  }

  @Post('ai/tools')
  @ApiOperation({ summary: 'Configure AI tool permission and approval gate' })
  async configureAiTool(@Body() dto: ConfigureAiToolPermissionDto) {
    return this.aiGovernanceService.configureToolPermission(dto);
  }

  @Post('ai/validate-prompt')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inspect prompt for injection attacks and system jailbreaks' })
  async validatePrompt(
    @CurrentUser() user: IAuthUser,
    @Body() dto: ValidatePromptDto,
    @Req() req: Request,
  ) {
    return this.aiGovernanceService.inspectAndSanitizePrompt(dto, {
      userId: user.id,
      organisationId: user.activeOrganisationId || undefined,
      ipAddress: req.ip,
    });
  }

  // ==================== COMPLIANCE CONTROLS & EVIDENCE ====================

  @Get('compliance/controls')
  @ApiOperation({ summary: 'List ISO 27001, SOC 2, GDPR, NDPA compliance controls' })
  async listComplianceControls(@Query('framework') framework?: ComplianceFramework) {
    return this.complianceService.listControls(framework);
  }

  @Patch('compliance/controls/:id')
  @ApiOperation({ summary: 'Update compliance control implementation status or evidence URL' })
  async updateComplianceControl(
    @Param('id') id: string,
    @Body() dto: UpdateComplianceControlDto,
  ) {
    return this.complianceService.updateControl(id, dto);
  }

  @Get('compliance/summary')
  @ApiOperation({ summary: 'Get compliance readiness and vendor risk summary statistics' })
  async getComplianceSummary() {
    return this.complianceService.getComplianceSummary();
  }

  // ==================== VENDOR RISK MANAGEMENT ====================

  @Get('vendors')
  @ApiOperation({ summary: 'List third-party sub-processors and risk ratings' })
  async listVendors() {
    return this.complianceService.listVendors();
  }

  @Post('vendors')
  @ApiOperation({ summary: 'Register new vendor risk assessment' })
  async createVendor(@Body() dto: CreateVendorRecordDto) {
    return this.complianceService.createVendor(dto);
  }

  @Patch('vendors/:id')
  @ApiOperation({ summary: 'Update vendor DPA status or risk level' })
  async updateVendor(
    @Param('id') id: string,
    @Body() dto: UpdateVendorRecordDto,
  ) {
    return this.complianceService.updateVendor(id, dto);
  }

  // ==================== POLICY REPOSITORY ====================

  @Get('policies')
  @ApiOperation({ summary: 'List published enterprise security policies' })
  async listPolicies(@Query('category') category?: PolicyCategory) {
    return this.policyService.listPolicies(category);
  }

  @Get('policies/:id')
  @ApiOperation({ summary: 'Get policy content and version details' })
  async getPolicyById(@Param('id') id: string) {
    return this.policyService.getPolicyById(id);
  }

  @Post('policies')
  @ApiOperation({ summary: 'Create new security policy draft' })
  async createPolicy(@Body() dto: CreateSecurityPolicyDto) {
    return this.policyService.createPolicy(dto);
  }

  @Patch('policies/:id')
  @ApiOperation({ summary: 'Update or publish security policy' })
  async updatePolicy(
    @Param('id') id: string,
    @Body() dto: UpdateSecurityPolicyDto,
  ) {
    return this.policyService.updatePolicy(id, dto);
  }
}
