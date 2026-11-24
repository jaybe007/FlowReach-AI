import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { SupportDepartmentService } from '../services/support-department.service';
import { TicketManagementService } from '../services/ticket-management.service';
import { TicketAssignmentService } from '../services/ticket-assignment.service';
import { AiSupportHelpdeskService } from '../services/ai-support-helpdesk.service';
import { KnowledgeBaseService } from '../services/knowledge-base.service';
import { CustomerPortalSupportService } from '../services/customer-portal-support.service';
import { OmnichannelConversationService } from '../services/omnichannel-conversation.service';
import { LivechatWidgetService } from '../services/livechat-widget.service';
import { SupportSlaService } from '../services/support-sla.service';
import { CustomerSatisfactionService } from '../services/customer-satisfaction.service';

// DTOs
import {
  CreateDepartmentDto,
  UpdateDepartmentDto,
  AddDepartmentMemberDto,
  SetAgentAvailabilityDto,
  CreateBusinessHoursDto,
  CreateHolidayCalendarDto,
  CreateEnterpriseTicketDto,
  UpdateEnterpriseTicketDto,
  AssignTicketDto,
  AddTicketAttachmentDto,
  MergeTicketsDto,
  UpdateSupportAiConfigDto,
  GenerateAiClassificationDto,
  GenerateAiResponseDraftDto,
  CreateKnowledgeCategoryDto,
  CreateKnowledgeArticleDto,
  UpdateKnowledgeArticleDto,
  RecordKnowledgeFeedbackDto,
  SearchKnowledgeBaseDto,
  CreateOmnichannelConversationDto,
  SendConversationMessageDto,
  LinkChannelIdentityDto,
  StartLivechatSessionDto,
  CreateSlaPolicyDto,
  UpdateSlaPolicyDto,
  SubmitCsatFeedbackDto,
  InvestigateComplaintDto,
} from '../dto/support.dto';

@ApiTags('Enterprise Customer Support & AI Helpdesk')
@Controller('support')
export class SupportController {
  constructor(
    private readonly departmentService: SupportDepartmentService,
    private readonly ticketManagementService: TicketManagementService,
    private readonly ticketAssignmentService: TicketAssignmentService,
    private readonly aiHelpdeskService: AiSupportHelpdeskService,
    private readonly knowledgeBaseService: KnowledgeBaseService,
    private readonly portalSupportService: CustomerPortalSupportService,
    private readonly omnichannelService: OmnichannelConversationService,
    private readonly livechatWidgetService: LivechatWidgetService,
    private readonly slaService: SupportSlaService,
    private readonly csatService: CustomerSatisfactionService,
  ) {}

  // ==========================================
  // Overview & Metrics
  // ==========================================

  @Get('metrics/overview')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get enterprise support metrics overview' })
  async getOverviewMetrics(@CurrentTenant() tenantId: string) {
    const [ticketsSummary, csat, deflection] = await Promise.all([
      this.ticketManagementService.listTickets(tenantId, { limit: 1 }),
      this.csatService.getCsatMetrics(tenantId),
      this.knowledgeBaseService.getDeflectionAnalytics(tenantId),
    ]);

    return {
      totalTickets: ticketsSummary.pagination.total,
      csatAverageScore: csat.averageScore,
      totalFeedbackResponses: csat.totalResponses,
      satisfactionRatePercent: csat.satisfactionRatePercent,
      complaintRatePercent: csat.complaintRatePercent,
      deflectionRatePercent: deflection.deflectionRatePercent,
      totalArticles: deflection.totalArticles,
      totalArticleViews: deflection.totalViews,
    };
  }

  // ==========================================
  // Department Management
  // ==========================================

  @Post('departments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create support department' })
  async createDepartment(@CurrentTenant() tenantId: string, @Body() dto: CreateDepartmentDto) {
    return this.departmentService.createDepartment(tenantId, dto);
  }

  @Get('departments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List support departments' })
  async listDepartments(
    @CurrentTenant() tenantId: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.departmentService.listDepartments(tenantId, activeOnly === 'true');
  }

  @Get('departments/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get support department details' })
  async getDepartment(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.departmentService.getDepartmentById(tenantId, id);
  }

  @Patch('departments/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update support department' })
  async updateDepartment(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.departmentService.updateDepartment(tenantId, id, dto);
  }

  @Delete('departments/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete support department' })
  async deleteDepartment(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.departmentService.deleteDepartment(tenantId, id);
  }

  @Post('departments/:id/members')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add member to support department' })
  async addDepartmentMember(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: AddDepartmentMemberDto,
  ) {
    return this.departmentService.addMember(tenantId, id, dto);
  }

  @Delete('departments/:id/members/:userId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove member from support department' })
  async removeDepartmentMember(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.departmentService.removeMember(tenantId, id, userId);
  }

  // ==========================================
  // Agent Availability & Shifts
  // ==========================================

  @Put('agents/availability')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set agent availability shift status' })
  async setAvailability(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SetAgentAvailabilityDto,
  ) {
    return this.departmentService.setAgentAvailability(tenantId, userId, dto);
  }

  @Get('agents/availability')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current agent availability' })
  async getAvailability(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.departmentService.getAgentAvailability(tenantId, userId);
  }

  @Get('agents/available')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all currently available online support agents' })
  async listAvailableAgents(@CurrentTenant() tenantId: string) {
    return this.departmentService.listAvailableAgents(tenantId);
  }

  // ==========================================
  // Business Hours & Holidays
  // ==========================================

  @Post('business-hours')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Configure business operating hours' })
  async createBusinessHours(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateBusinessHoursDto,
  ) {
    return this.departmentService.createBusinessHours(tenantId, dto);
  }

  @Get('business-hours')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List business operating hours schedules' })
  async listBusinessHours(@CurrentTenant() tenantId: string) {
    return this.departmentService.listBusinessHours(tenantId);
  }

  @Post('holidays')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register holiday calendar' })
  async createHolidayCalendar(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateHolidayCalendarDto,
  ) {
    return this.departmentService.createHolidayCalendar(tenantId, dto);
  }

  @Get('holidays')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List holiday calendars' })
  async listHolidayCalendars(@CurrentTenant() tenantId: string) {
    return this.departmentService.listHolidayCalendars(tenantId);
  }

  // ==========================================
  // Ticket Management
  // ==========================================

  @Post('tickets')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create enterprise support ticket' })
  async createTicket(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateEnterpriseTicketDto,
  ) {
    return this.ticketManagementService.createTicket(tenantId, dto, userId);
  }

  @Get('tickets')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List tickets with filters and pagination' })
  async listTickets(
    @CurrentTenant() tenantId: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('category') category?: string,
    @Query('assignedAgentId') assignedAgentId?: string,
    @Query('customerId') customerId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ticketManagementService.listTickets(tenantId, {
      status,
      priority,
      category,
      assignedAgentId,
      customerId,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('tickets/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get ticket details with timeline and attachments' })
  async getTicket(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.ticketManagementService.getTicketById(tenantId, id);
  }

  @Patch('tickets/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update ticket status or priority' })
  async updateTicket(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEnterpriseTicketDto,
  ) {
    return this.ticketManagementService.updateTicket(tenantId, id, dto, userId);
  }

  @Post('tickets/:id/comments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add internal note or agent reply to ticket' })
  async addComment(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { commentText: string; isInternal?: boolean },
  ) {
    return this.ticketManagementService.addComment(
      tenantId,
      id,
      body.commentText,
      body.isInternal,
      userId,
    );
  }

  @Post('tickets/:id/attachments')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add attachment to ticket' })
  async addAttachment(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: AddTicketAttachmentDto,
  ) {
    return this.ticketManagementService.addAttachment(tenantId, id, dto, userId);
  }

  @Post('tickets/merge')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merge source ticket into target ticket' })
  async mergeTickets(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: MergeTicketsDto,
  ) {
    return this.ticketManagementService.mergeTickets(tenantId, dto, userId);
  }

  @Post('tickets/:id/assign')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Assign ticket to an agent' })
  async assignTicket(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: AssignTicketDto,
  ) {
    return this.ticketAssignmentService.assignTicket(tenantId, id, dto, userId);
  }

  @Post('tickets/:id/auto-assign')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Auto-assign ticket using workload and skill routing' })
  async autoAssignTicket(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.ticketAssignmentService.autoAssignTicket(tenantId, id);
  }

  @Post('tickets/:id/escalate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Escalate ticket to higher tier' })
  async escalateTicket(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.ticketAssignmentService.escalateTicket(tenantId, id, body.reason, userId);
  }

  // ==========================================
  // AI Customer Support Engine
  // ==========================================

  @Get('ai/config')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get AI helpdesk configuration and autonomy modes' })
  async getAiConfig(@CurrentTenant() tenantId: string) {
    return this.aiHelpdeskService.getOrCreateAiConfig(tenantId);
  }

  @Patch('ai/config')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update AI helpdesk configuration' })
  async updateAiConfig(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateSupportAiConfigDto,
  ) {
    return this.aiHelpdeskService.updateAiConfig(tenantId, dto);
  }

  @Post('ai/emergency-shutoff')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle emergency shutoff switch for AI customer interactions' })
  async setEmergencyShutoff(
    @CurrentTenant() tenantId: string,
    @Body() body: { shutoff: boolean; reason?: string },
  ) {
    return this.aiHelpdeskService.setEmergencyShutoff(tenantId, body.shutoff, body.reason);
  }

  @Post('ai/classify')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Classify ticket intent, category, priority, and sentiment' })
  async classifyTicket(@Body() dto: GenerateAiClassificationDto) {
    return this.aiHelpdeskService.classifyTicket(dto);
  }

  @Post('ai/draft-response')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate AI response draft grounded in knowledge base' })
  async draftResponse(
    @CurrentTenant() tenantId: string,
    @Body() dto: GenerateAiResponseDraftDto,
  ) {
    return this.aiHelpdeskService.generateResponseDraft(tenantId, dto);
  }

  @Post('ai/triage/:ticketId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Execute full AI triage and auto-reply pipeline on ticket' })
  async triageTicket(
    @CurrentTenant() tenantId: string,
    @Param('ticketId') ticketId: string,
  ) {
    return this.aiHelpdeskService.processIncomingTicketAiWorkflow(tenantId, ticketId);
  }

  // ==========================================
  // Knowledge Base Management
  // ==========================================

  @Post('knowledge/categories')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create knowledge category' })
  async createKnowledgeCategory(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateKnowledgeCategoryDto,
  ) {
    return this.knowledgeBaseService.createCategory(tenantId, dto);
  }

  @Get('knowledge/categories')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List knowledge categories' })
  async listKnowledgeCategories(@CurrentTenant() tenantId: string) {
    return this.knowledgeBaseService.listCategories(tenantId);
  }

  @Post('knowledge/articles')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish new knowledge article with version 1' })
  async createKnowledgeArticle(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateKnowledgeArticleDto,
  ) {
    return this.knowledgeBaseService.createArticle(tenantId, userId, dto);
  }

  @Patch('knowledge/articles/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update knowledge article with incremented version' })
  async updateKnowledgeArticle(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateKnowledgeArticleDto,
  ) {
    return this.knowledgeBaseService.updateArticle(tenantId, id, userId, dto);
  }

  @Get('knowledge/articles/:slug')
  @ApiOperation({ summary: 'Get article by slug with versions and feedback metrics' })
  async getKnowledgeArticle(
    @Param('slug') slug: string,
    @Query('tenantId') tenantId: string,
  ) {
    return this.knowledgeBaseService.getArticleBySlug(tenantId, slug);
  }

  @Get('knowledge/search')
  @ApiOperation({ summary: 'Search knowledge base articles' })
  async searchKnowledgeArticles(
    @Query('tenantId') tenantId: string,
    @Query('query') query: string,
    @Query('categorySlug') categorySlug?: string,
  ) {
    return this.knowledgeBaseService.searchArticles(tenantId, { query, categorySlug });
  }

  @Post('knowledge/feedback')
  @ApiOperation({ summary: 'Record article helpfulness feedback' })
  async recordArticleFeedback(
    @Body() dto: RecordKnowledgeFeedbackDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.knowledgeBaseService.recordFeedback(dto, userId);
  }

  @Get('knowledge/deflection-analytics')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get knowledge base deflection metrics' })
  async getDeflectionAnalytics(@CurrentTenant() tenantId: string) {
    return this.knowledgeBaseService.getDeflectionAnalytics(tenantId);
  }

  // ==========================================
  // Omnichannel Unified Inbox
  // ==========================================

  @Post('omnichannel/conversations')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start or get omnichannel conversation thread' })
  async getOrCreateConversation(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateOmnichannelConversationDto,
  ) {
    return this.omnichannelService.getOrCreateConversation(tenantId, dto);
  }

  @Get('omnichannel/conversations')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List omnichannel conversation threads' })
  async listConversations(
    @CurrentTenant() tenantId: string,
    @Query('channel') channel?: string,
    @Query('status') status?: string,
    @Query('customerId') customerId?: string,
  ) {
    return this.omnichannelService.listConversations(tenantId, {
      channel,
      status,
      customerId,
    });
  }

  @Get('omnichannel/conversations/:id/messages')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get messages for conversation thread' })
  async getConversationMessages(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.omnichannelService.getConversationMessages(tenantId, id);
  }

  @Post('omnichannel/messages')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send message in conversation thread' })
  async sendMessage(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendConversationMessageDto,
  ) {
    return this.omnichannelService.sendMessage(tenantId, dto, userId);
  }

  @Post('omnichannel/identities')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Link customer channel identity for cross-channel deduplication' })
  async linkChannelIdentity(
    @CurrentTenant() tenantId: string,
    @Body() dto: LinkChannelIdentityDto,
  ) {
    return this.omnichannelService.linkChannelIdentity(tenantId, dto);
  }

  // ==========================================
  // Website Live Chat Widget Endpoints
  // ==========================================

  @Post('livechat/session')
  @ApiOperation({ summary: 'Start embeddable livechat session for website visitor' })
  async startLivechatSession(
    @Query('tenantId') tenantId: string,
    @Body() dto: StartLivechatSessionDto,
    @Req() req: any,
  ) {
    return this.livechatWidgetService.startSession(tenantId, dto, {
      ip: req.ip,
      userAgent: req.headers ? req.headers['user-agent'] : undefined,
    });
  }

  @Post('livechat/message')
  @ApiOperation({ summary: 'Send message from livechat visitor' })
  async sendLivechatMessage(
    @Body() body: { sessionToken: string; content: string },
  ) {
    return this.livechatWidgetService.sendVisitorMessage(body.sessionToken, body.content);
  }

  @Get('livechat/:sessionToken/messages')
  @ApiOperation({ summary: 'Get livechat session messages' })
  async getLivechatMessages(@Param('sessionToken') sessionToken: string) {
    return this.livechatWidgetService.getSessionMessages(sessionToken);
  }

  @Post('livechat/end')
  @ApiOperation({ summary: 'End livechat session' })
  async endLivechatSession(@Body() body: { sessionToken: string }) {
    return this.livechatWidgetService.endSession(body.sessionToken);
  }

  @Post('livechat/escalate')
  @ApiOperation({ summary: 'Escalate livechat session into support ticket' })
  async escalateLivechat(
    @Body() body: { sessionToken: string; subject: string; customerId?: string },
  ) {
    return this.livechatWidgetService.escalateSessionToTicket(
      body.sessionToken,
      body.subject,
      body.customerId,
    );
  }

  // ==========================================
  // SLA Management
  // ==========================================

  @Post('sla/policies')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create SLA policy' })
  async createSlaPolicy(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateSlaPolicyDto,
  ) {
    return this.slaService.createPolicy(tenantId, dto);
  }

  @Get('sla/policies')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List SLA policies' })
  async listSlaPolicies(@CurrentTenant() tenantId: string) {
    return this.slaService.listPolicies(tenantId);
  }

  @Patch('sla/policies/:id')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update SLA policy' })
  async updateSlaPolicy(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSlaPolicyDto,
  ) {
    return this.slaService.updatePolicy(tenantId, id, dto);
  }

  @Get('sla/evaluate/:ticketId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Evaluate SLA status of ticket' })
  async evaluateSla(
    @CurrentTenant() tenantId: string,
    @Param('ticketId') ticketId: string,
  ) {
    return this.slaService.evaluateTicketSla(tenantId, ticketId);
  }

  @Get('sla/events/:ticketId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List SLA audit events for ticket' })
  async listSlaEvents(@Param('ticketId') ticketId: string) {
    return this.slaService.listSlaEvents(ticketId);
  }

  // ==========================================
  // Customer Satisfaction (CSAT)
  // ==========================================

  @Post('csat/feedback')
  @ApiOperation({ summary: 'Submit CSAT survey feedback' })
  async submitCsatFeedback(
    @Query('tenantId') tenantId: string,
    @Body() dto: SubmitCsatFeedbackDto,
  ) {
    return this.csatService.submitFeedback(tenantId, dto);
  }

  @Post('csat/investigate')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record complaint investigation notes' })
  async investigateComplaint(
    @CurrentTenant() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: InvestigateComplaintDto,
  ) {
    return this.csatService.investigateComplaint(tenantId, dto, userId);
  }

  @Get('csat/metrics')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get customer satisfaction and complaint metrics' })
  async getCsatMetrics(@CurrentTenant() tenantId: string) {
    return this.csatService.getCsatMetrics(tenantId);
  }

  // ==========================================
  // Customer Portal Endpoints
  // ==========================================

  @Post('portal/tickets')
  @ApiOperation({ summary: 'Submit ticket via customer self-service portal' })
  async submitPortalTicket(
    @Query('tenantId') tenantId: string,
    @Query('customerId') customerId: string,
    @Query('contactId') contactId: string,
    @Body() body: { subject: string; description: string; category?: string; priority?: string },
  ) {
    return this.portalSupportService.submitPortalTicket(tenantId, customerId, contactId, body);
  }

  @Get('portal/tickets')
  @ApiOperation({ summary: 'List customer tickets in portal' })
  async listPortalTickets(
    @Query('tenantId') tenantId: string,
    @Query('customerId') customerId: string,
    @Query('status') status?: string,
  ) {
    return this.portalSupportService.listCustomerTickets(tenantId, customerId, status);
  }

  @Get('portal/tickets/:ticketId')
  @ApiOperation({ summary: 'Get customer ticket details in portal' })
  async getPortalTicket(
    @Query('tenantId') tenantId: string,
    @Query('customerId') customerId: string,
    @Param('ticketId') ticketId: string,
  ) {
    return this.portalSupportService.getCustomerTicketDetails(tenantId, customerId, ticketId);
  }

  @Post('portal/tickets/:ticketId/reply')
  @ApiOperation({ summary: 'Reply to ticket via customer portal' })
  async replyPortalTicket(
    @Query('tenantId') tenantId: string,
    @Query('customerId') customerId: string,
    @Param('ticketId') ticketId: string,
    @Body() body: { message: string },
  ) {
    return this.portalSupportService.replyToTicketAsCustomer(
      tenantId,
      customerId,
      ticketId,
      body.message,
    );
  }

  @Get('portal/branding')
  @ApiOperation({ summary: 'Get portal branding configuration' })
  async getPortalBranding(@Query('tenantId') tenantId: string) {
    return this.portalSupportService.getPortalBranding(tenantId);
  }
}
