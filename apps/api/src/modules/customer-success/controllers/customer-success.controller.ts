import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { Customer360Service } from '../services/customer-360.service';
import { CustomerOnboardingService } from '../services/customer-onboarding.service';
import { CustomerHealthService } from '../services/customer-health.service';
import { CustomerSupportService } from '../services/customer-support.service';
import { CustomerKnowledgeService } from '../services/customer-knowledge.service';
import { CustomerFeedbackService } from '../services/customer-feedback.service';
import { CustomerRetentionService } from '../services/customer-retention.service';
import { CustomerRenewalService } from '../services/customer-renewal.service';
import { CustomerExpansionService } from '../services/customer-expansion.service';
import { CustomerSuccessAnalyticsService } from '../services/customer-success-analytics.service';
import { AiCustomerSuccessAgentService } from '../services/ai-customer-success-agent.service';
import { AiCustomerSupportAgentService } from '../services/ai-customer-support-agent.service';

// DTOs
import {
  CreateCustomerAccountDto,
  UpdateCustomerAccountDto,
  CreateCustomerContactDto,
  UpdateCustomerContactDto,
  StartOnboardingDto,
  CreateOnboardingTaskDto,
  UpdateOnboardingTaskDto,
  CreateSupportTicketDto,
  UpdateSupportTicketDto,
  AddTicketCommentDto,
  CreateKnowledgeArticleDto,
  UpdateKnowledgeArticleDto,
  CreateSurveyDto,
  CreateRenewalDto,
  UpdateRenewalDto,
} from '../dto/customer-success.dto';

@ApiTags('Customer Success')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('customer-success')
export class CustomerSuccessController {
  constructor(
    private readonly customer360Service: Customer360Service,
    private readonly onboardingService: CustomerOnboardingService,
    private readonly healthService: CustomerHealthService,
    private readonly supportService: CustomerSupportService,
    private readonly knowledgeService: CustomerKnowledgeService,
    private readonly feedbackService: CustomerFeedbackService,
    private readonly retentionService: CustomerRetentionService,
    private readonly renewalService: CustomerRenewalService,
    private readonly expansionService: CustomerExpansionService,
    private readonly analyticsService: CustomerSuccessAnalyticsService,
    private readonly aiCsAgent: AiCustomerSuccessAgentService,
    private readonly aiSupportAgent: AiCustomerSupportAgentService,
  ) {}

  // ============================================================================
  // EXECUTIVE SCORECARD
  // ============================================================================

  @Get('analytics/scorecard')
  @ApiOperation({ summary: 'Get Customer Success executive scorecard' })
  async getScorecard(@CurrentTenant() orgId: string) {
    return this.analyticsService.getExecutiveScorecard(orgId);
  }

  // ============================================================================
  // CUSTOMER ACCOUNTS (CUSTOMER 360)
  // ============================================================================

  @Post('customers')
  @ApiOperation({ summary: 'Create a new customer account' })
  async createCustomer(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateCustomerAccountDto,
  ) {
    return this.customer360Service.createCustomerAccount(orgId, dto);
  }

  @Get('customers')
  @ApiOperation({ summary: 'List customer accounts' })
  async listCustomers(
    @CurrentTenant() orgId: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('healthClassification') healthClassification?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.customer360Service.listCustomerAccounts(orgId, {
      search,
      status,
      healthClassification,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Get('customers/:id')
  @ApiOperation({ summary: 'Get customer account by ID' })
  async getCustomer(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.customer360Service.getCustomerAccountById(orgId, id);
  }

  @Patch('customers/:id')
  @ApiOperation({ summary: 'Update customer account' })
  async updateCustomer(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerAccountDto,
  ) {
    return this.customer360Service.updateCustomerAccount(orgId, id, dto);
  }

  @Get('customers/:id/360')
  @ApiOperation({ summary: 'Get complete Customer 360 unified overview' })
  async getCustomer360(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.customer360Service.getCustomer360Overview(orgId, id);
  }

  // Contacts
  @Post('customers/:id/contacts')
  @ApiOperation({ summary: 'Add contact to customer account' })
  async addContact(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: CreateCustomerContactDto,
  ) {
    return this.customer360Service.addContact(orgId, id, dto);
  }

  @Patch('customers/:id/contacts/:contactId')
  @ApiOperation({ summary: 'Update customer contact' })
  async updateContact(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Param('contactId') contactId: string,
    @Body() dto: UpdateCustomerContactDto,
  ) {
    return this.customer360Service.updateContact(orgId, id, contactId, dto);
  }

  @Delete('customers/:id/contacts/:contactId')
  @ApiOperation({ summary: 'Delete customer contact' })
  async deleteContact(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Param('contactId') contactId: string,
  ) {
    return this.customer360Service.deleteContact(orgId, id, contactId);
  }

  // ============================================================================
  // ONBOARDING
  // ============================================================================

  @Post('onboarding/start')
  @ApiOperation({ summary: 'Start 10-stage customer onboarding' })
  async startOnboarding(
    @CurrentTenant() orgId: string,
    @Body() dto: StartOnboardingDto,
  ) {
    return this.onboardingService.startOnboarding(orgId, dto);
  }

  @Get('onboarding/customer/:customerId')
  @ApiOperation({ summary: 'Get onboarding status by customer ID' })
  async getOnboardingByCustomer(
    @CurrentTenant() orgId: string,
    @Param('customerId') customerId: string,
  ) {
    return this.onboardingService.getOnboardingByCustomerId(orgId, customerId);
  }

  @Patch('onboarding/tasks/:taskId')
  @ApiOperation({ summary: 'Update onboarding task status' })
  async updateOnboardingTask(
    @CurrentTenant() orgId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: any,
    @Body() dto: UpdateOnboardingTaskDto,
  ) {
    return this.onboardingService.updateTask(orgId, taskId, user.id, dto);
  }

  @Post('onboarding/tasks')
  @ApiOperation({ summary: 'Add task to onboarding record' })
  async addOnboardingTask(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateOnboardingTaskDto,
  ) {
    return this.onboardingService.addTask(orgId, dto);
  }

  // ============================================================================
  // HEALTH SCORING
  // ============================================================================

  @Post('customers/:id/health/calculate')
  @ApiOperation({ summary: 'Calculate customer health score' })
  async calculateHealth(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.healthService.calculateCustomerHealth(orgId, id);
  }

  @Post('health/recalculate-all')
  @ApiOperation({ summary: 'Recalculate health scores for all customers' })
  async recalculateAllHealth(@CurrentTenant() orgId: string) {
    return this.healthService.recalculateAllHealth(orgId);
  }

  // ============================================================================
  // SUPPORT TICKETS
  // ============================================================================

  @Post('tickets')
  @ApiOperation({ summary: 'Create support ticket' })
  async createTicket(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateSupportTicketDto,
  ) {
    return this.supportService.createTicket(orgId, dto);
  }

  @Get('tickets')
  @ApiOperation({ summary: 'List support tickets' })
  async listTickets(
    @CurrentTenant() orgId: string,
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('category') category?: string,
    @Query('assignedAgentId') assignedAgentId?: string,
    @Query('search') search?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.supportService.listTickets(orgId, {
      customerId,
      status,
      priority,
      category,
      assignedAgentId,
      search,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Get('tickets/:id')
  @ApiOperation({ summary: 'Get support ticket by ID' })
  async getTicket(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.supportService.getTicketById(orgId, id);
  }

  @Patch('tickets/:id')
  @ApiOperation({ summary: 'Update support ticket' })
  async updateTicket(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
  ) {
    return this.supportService.updateTicket(orgId, id, dto);
  }

  @Post('tickets/:id/comments')
  @ApiOperation({ summary: 'Add internal note or public comment to ticket' })
  async addComment(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: AddTicketCommentDto,
  ) {
    return this.supportService.addComment(orgId, id, user.id, dto);
  }

  @Post('tickets/scan-sla')
  @ApiOperation({ summary: 'Scan tickets for SLA breaches' })
  async scanSla(@CurrentTenant() orgId: string) {
    return this.supportService.scanSlaBreaches(orgId);
  }

  // ============================================================================
  // KNOWLEDGE BASE
  // ============================================================================

  @Post('knowledge/articles')
  @ApiOperation({ summary: 'Create knowledge article' })
  async createArticle(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateKnowledgeArticleDto,
  ) {
    return this.knowledgeService.createArticle(orgId, user.id, dto);
  }

  @Get('knowledge/articles')
  @ApiOperation({ summary: 'List knowledge articles' })
  async listArticles(
    @CurrentTenant() orgId: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.knowledgeService.listArticles(orgId, {
      category,
      search,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Get('knowledge/articles/:id')
  @ApiOperation({ summary: 'Get knowledge article by ID' })
  async getArticle(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.knowledgeService.getArticleById(orgId, id, false);
  }

  @Patch('knowledge/articles/:id')
  @ApiOperation({ summary: 'Update knowledge article' })
  async updateArticle(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateKnowledgeArticleDto,
  ) {
    return this.knowledgeService.updateArticle(orgId, id, dto);
  }

  @Delete('knowledge/articles/:id')
  @ApiOperation({ summary: 'Delete knowledge article' })
  async deleteArticle(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.knowledgeService.deleteArticle(orgId, id);
  }

  // ============================================================================
  // FEEDBACK & SURVEYS
  // ============================================================================

  @Post('surveys')
  @ApiOperation({ summary: 'Create survey request' })
  async createSurvey(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateSurveyDto,
  ) {
    return this.feedbackService.createSurvey(orgId, dto);
  }

  @Get('surveys')
  @ApiOperation({ summary: 'List surveys' })
  async listSurveys(@CurrentTenant() orgId: string) {
    return this.feedbackService.listSurveys(orgId);
  }

  @Get('feedback/responses')
  @ApiOperation({ summary: 'List customer feedback responses' })
  async listFeedback(
    @CurrentTenant() orgId: string,
    @Query('customerId') customerId?: string,
    @Query('surveyId') surveyId?: string,
  ) {
    return this.feedbackService.listFeedbackResponses(orgId, { customerId, surveyId });
  }

  // ============================================================================
  // RETENTION & CHURN
  // ============================================================================

  @Post('customers/:id/retention/assess')
  @ApiOperation({ summary: 'Assess churn risk and formulate retention plan' })
  async assessRetention(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.retentionService.assessChurnRisk(orgId, id);
  }

  @Get('retention/assessments')
  @ApiOperation({ summary: 'List churn retention assessments' })
  async listRetentionAssessments(
    @CurrentTenant() orgId: string,
    @Query('customerId') customerId?: string,
    @Query('churnRiskLevel') churnRiskLevel?: string,
    @Query('status') status?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.retentionService.listAssessments(orgId, {
      customerId,
      churnRiskLevel,
      status,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Patch('retention/assessments/:id/status')
  @ApiOperation({ summary: 'Update retention intervention status' })
  async updateRetentionStatus(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.retentionService.updateAssessmentStatus(orgId, id, status);
  }

  // ============================================================================
  // RENEWALS & EXPANSION
  // ============================================================================

  @Post('renewals')
  @ApiOperation({ summary: 'Register contract renewal tracking' })
  async createRenewal(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateRenewalDto,
  ) {
    return this.renewalService.createRenewal(orgId, dto);
  }

  @Get('renewals')
  @ApiOperation({ summary: 'List contract renewals' })
  async listRenewals(
    @CurrentTenant() orgId: string,
    @Query('customerId') customerId?: string,
    @Query('renewalStatus') renewalStatus?: string,
    @Query('daysWithin') daysWithin?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.renewalService.listRenewals(orgId, {
      customerId,
      renewalStatus,
      daysWithin: daysWithin ? parseInt(daysWithin, 10) : undefined,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Patch('renewals/:id')
  @ApiOperation({ summary: 'Update contract renewal' })
  async updateRenewal(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateRenewalDto,
  ) {
    return this.renewalService.updateRenewal(orgId, id, dto);
  }

  @Post('renewals/:id/convert-opportunity')
  @ApiOperation({ summary: 'Convert renewal to Phase 7 Sales Opportunity' })
  async convertRenewalToOpp(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.renewalService.convertToSalesOpportunity(orgId, id, user.id);
  }

  @Post('renewals/check-expiring')
  @ApiOperation({ summary: 'Scan expiring contracts and flag reminders' })
  async checkExpiringRenewals(@CurrentTenant() orgId: string) {
    return this.renewalService.checkExpiringRenewals(orgId);
  }

  // Expansion
  @Post('customers/:id/expansion/generate')
  @ApiOperation({ summary: 'Generate expansion recommendations' })
  async generateExpansion(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.expansionService.generateExpansionRecommendations(orgId, id);
  }

  @Get('expansion/opportunities')
  @ApiOperation({ summary: 'List expansion opportunities' })
  async listExpansion(
    @CurrentTenant() orgId: string,
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
  ) {
    return this.expansionService.listExpansionOpportunities(orgId, { customerId, status });
  }

  @Post('expansion/opportunities/:id/convert')
  @ApiOperation({ summary: 'Convert expansion to Phase 7 Sales Opportunity' })
  async convertExpansionToOpp(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.expansionService.convertToOpportunity(orgId, id, user.id);
  }

  // ============================================================================
  // AI AGENT ACTIONS
  // ============================================================================

  @Post('customers/:id/ai/review')
  @ApiOperation({ summary: 'Conduct AI Customer Success account review' })
  async aiAccountReview(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.aiCsAgent.conductAccountReview(orgId, id);
  }

  @Post('tickets/:id/ai/triage')
  @ApiOperation({ summary: 'AI Customer Support ticket classification and triage' })
  async aiTicketTriage(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.aiSupportAgent.classifyAndTriageTicket(orgId, id);
  }
}
