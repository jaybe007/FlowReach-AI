import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { EnterpriseWorkflowApprovalService } from '../services/enterprise-workflow-approval.service';
import { EnterpriseWorkflowFormService } from '../services/enterprise-workflow-form.service';
import { EnterpriseWorkflowSlaService } from '../services/enterprise-workflow-sla.service';
import { EnterpriseWorkflowEscalationService } from '../services/enterprise-workflow-escalation.service';
import { EnterpriseWorkflowApprovalTokenService } from '../services/enterprise-workflow-approval-token.service';
import {
  CreateApprovalRequestDto,
  SubmitApprovalDecisionDto,
  CreateApprovalPolicyDto,
  CreateApprovalDelegationDto,
  CreateApprovalFormDto,
  CreateSlaInstanceDto,
  TriggerEscalationDto,
  GenerateApprovalTokenDto,
} from '../dto/enterprise-workflow-approval.dto';

@Controller('api/v1/enterprise-workflows/approvals')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowApprovalController {
  constructor(
    private readonly approvalService: EnterpriseWorkflowApprovalService,
    private readonly formService: EnterpriseWorkflowFormService,
    private readonly slaService: EnterpriseWorkflowSlaService,
    private readonly escalationService: EnterpriseWorkflowEscalationService,
    private readonly tokenService: EnterpriseWorkflowApprovalTokenService,
  ) {}

  // 1. Create Approval Request
  @Post('requests')
  @HttpCode(HttpStatus.CREATED)
  async createRequest(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateApprovalRequestDto,
  ) {
    return this.approvalService.createApprovalRequest(orgId, dto);
  }

  // 2. Pending Inbox for Authenticated User
  @Get('inbox')
  async getInbox(@CurrentTenant() orgId: string, @Req() req: any) {
    const userId = req.user?.id || req.user?.userId;
    const roles = req.user?.roles || (req.user?.role ? [req.user.role] : []);
    return this.approvalService.listPendingInbox(orgId, userId, roles);
  }

  // 3. List Approval Requests with Filters
  @Get('requests')
  async listRequests(
    @CurrentTenant() orgId: string,
    @Query('status') status?: string,
    @Query('executionId') executionId?: string,
    @Query('priority') priority?: string,
    @Query('assignedUserId') assignedUserId?: string,
  ) {
    return this.approvalService.listApprovals(orgId, {
      status,
      executionId,
      priority,
      assignedUserId,
    });
  }

  // 4. Retrieve Approval Request Details
  @Get('requests/:id')
  async getRequestById(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
  ) {
    return this.approvalService.getApprovalById(orgId, requestId);
  }

  // 5. Submit Approval Decision
  @Post('requests/:id/decide')
  @HttpCode(HttpStatus.OK)
  async submitDecision(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Body() dto: SubmitApprovalDecisionDto,
    @Req() req: any,
  ) {
    const approverUserId = req.user?.id || req.user?.userId;
    return this.approvalService.submitDecision(orgId, requestId, approverUserId, dto);
  }

  // 6. Cancel Approval Request
  @Post('requests/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelRequest(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Body('reason') reason: string,
    @Req() req: any,
  ) {
    const actorUserId = req.user?.id || req.user?.userId;
    return this.approvalService.cancelApprovalRequest(orgId, requestId, actorUserId, reason);
  }

  // 7. Withdraw Approval Request
  @Post('requests/:id/withdraw')
  @HttpCode(HttpStatus.OK)
  async withdrawRequest(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Body('reason') reason: string,
    @Req() req: any,
  ) {
    const requestingUserId = req.user?.id || req.user?.userId;
    return this.approvalService.withdrawApprovalRequest(orgId, requestId, requestingUserId, reason);
  }

  // 8. Generate Secure Approval Token / Link
  @Post('requests/:id/tokens')
  @HttpCode(HttpStatus.CREATED)
  async generateToken(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Body() dto: GenerateApprovalTokenDto,
  ) {
    return this.tokenService.generateToken(orgId, requestId, dto);
  }

  // 9. Consume Approval Token
  @Post('tokens/consume')
  @HttpCode(HttpStatus.OK)
  async consumeToken(@Body('token') token: string) {
    return this.tokenService.consumeToken(token);
  }

  // 10. Submit Human Interaction Form Response
  @Post('requests/:id/forms/:formId/response')
  @HttpCode(HttpStatus.CREATED)
  async submitFormResponse(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Param('formId') formId: string,
    @Body('responseData') responseData: Record<string, any>,
    @Body('attachments') attachments: Array<Record<string, any>>,
    @Req() req: any,
  ) {
    const userId = req.user?.id || req.user?.userId;
    return this.formService.submitFormResponse(
      orgId,
      formId,
      requestId,
      userId,
      responseData,
      attachments || [],
    );
  }

  // 11. Trigger SLA Escalation
  @Post('requests/:id/escalate')
  @HttpCode(HttpStatus.OK)
  async triggerEscalation(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
    @Body() dto: TriggerEscalationDto,
  ) {
    return this.escalationService.triggerEscalation(orgId, requestId, dto);
  }

  // 12. List Escalations
  @Get('requests/:id/escalations')
  async listEscalations(
    @CurrentTenant() orgId: string,
    @Param('id') requestId: string,
  ) {
    return this.escalationService.listEscalations(orgId, requestId);
  }

  // 13. Create Approval Policy
  @Post('policies')
  @HttpCode(HttpStatus.CREATED)
  async createPolicy(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateApprovalPolicyDto,
  ) {
    return this.approvalService.createPolicy(orgId, dto);
  }

  // 14. Create Approval Delegation
  @Post('delegations')
  @HttpCode(HttpStatus.CREATED)
  async createDelegation(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateApprovalDelegationDto,
    @Req() req: any,
  ) {
    const delegatorUserId = req.user?.id || req.user?.userId;
    return this.approvalService.createDelegation(orgId, delegatorUserId, dto);
  }

  // 15. List Active Delegations
  @Get('delegations')
  async listDelegations(
    @CurrentTenant() orgId: string,
    @Query('userId') userId?: string,
  ) {
    return this.approvalService.listDelegations(orgId, userId);
  }

  // 16. Create Approval Form
  @Post('forms')
  @HttpCode(HttpStatus.CREATED)
  async createForm(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateApprovalFormDto,
  ) {
    return this.formService.createForm(orgId, dto);
  }

  // 17. List Approval Forms
  @Get('forms')
  async listForms(@CurrentTenant() orgId: string) {
    return this.formService.listForms(orgId);
  }

  // 18. Trigger SLA Breaches & Warnings Scan
  @Post('sla/check')
  @HttpCode(HttpStatus.OK)
  async checkSla(@CurrentTenant() orgId: string) {
    return this.slaService.checkSlaBreaches(orgId);
  }
}
