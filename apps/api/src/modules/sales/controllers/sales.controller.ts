import {
  Controller,
  Get,
  Post,
  Patch,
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
import { SalesOpportunityService } from '../services/sales-opportunity.service';
import { SalesProductServiceCatalog } from '../services/sales-product.service';
import { SalesProposalService } from '../services/sales-proposal.service';
import { SalesQuotationService } from '../services/sales-quotation.service';
import { SalesGovernanceService } from '../services/sales-governance.service';
import { SalesNegotiationService } from '../services/sales-negotiation.service';
import { SalesContractService } from '../services/sales-contract.service';
import { SalesClosingService } from '../services/sales-closing.service';
import { SalesOnboardingService } from '../services/sales-onboarding.service';
import { SalesForecastingService } from '../services/sales-forecasting.service';
import { SalesAnalyticsService } from '../services/sales-analytics.service';
import { DealStrategyAgentService } from '../services/deal-strategy-agent.service';
import { SalesAssistantService } from '../services/sales-assistant.service';

// DTOs
import {
  CreateOpportunityDto,
  UpdateOpportunityDto,
  TransitionOpportunityStageDto,
  QueryOpportunitiesDto,
  CloseDealDto,
  CreateProductDto,
  UpdateProductDto,
  CreateProposalDto,
  UpdateProposalDto,
  QueryProposalsDto,
  CreateProposalTemplateDto,
  CreateQuotationDto,
  QueryQuotationsDto,
  RequestDiscountApprovalDto,
  LogNegotiationActivityDto,
  CreateContractDto,
  UpdateContractDto,
  QueryContractsDto,
  UpdateOnboardingDto,
  QueryOnboardingsDto,
  CreateSalesTargetDto,
  SalesAssistantQueryDto,
} from '../dto/sales.dto';

@ApiTags('sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('sales')
export class SalesController {
  constructor(
    private readonly opportunityService: SalesOpportunityService,
    private readonly productService: SalesProductServiceCatalog,
    private readonly proposalService: SalesProposalService,
    private readonly quotationService: SalesQuotationService,
    private readonly governanceService: SalesGovernanceService,
    private readonly negotiationService: SalesNegotiationService,
    private readonly contractService: SalesContractService,
    private readonly closingService: SalesClosingService,
    private readonly onboardingService: SalesOnboardingService,
    private readonly forecastingService: SalesForecastingService,
    private readonly analyticsService: SalesAnalyticsService,
    private readonly dealStrategyAgent: DealStrategyAgentService,
    private readonly salesAssistant: SalesAssistantService,
  ) {}

  // ====================================================
  // 1. OPPORTUNITIES
  // ====================================================
  @Post('opportunities')
  @ApiOperation({ summary: 'Create a new sales opportunity' })
  async createOpportunity(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateOpportunityDto,
  ) {
    return this.opportunityService.createOpportunity(orgId, user.id, dto);
  }

  @Get('opportunities')
  @ApiOperation({ summary: 'List sales opportunities with filters' })
  async getOpportunities(
    @CurrentTenant() orgId: string,
    @Query() query: QueryOpportunitiesDto,
  ) {
    return this.opportunityService.getOpportunities(orgId, query);
  }

  @Get('opportunities/:id')
  @ApiOperation({ summary: 'Get sales opportunity by ID' })
  async getOpportunityById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.opportunityService.getOpportunityById(orgId, id);
  }

  @Patch('opportunities/:id')
  @ApiOperation({ summary: 'Update sales opportunity' })
  async updateOpportunity(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.opportunityService.updateOpportunity(orgId, id, dto);
  }

  @Post('opportunities/:id/stage')
  @ApiOperation({ summary: 'Transition opportunity to a new pipeline stage' })
  async transitionStage(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: TransitionOpportunityStageDto,
  ) {
    return this.opportunityService.transitionStage(orgId, user.id, id, dto);
  }

  @Post('opportunities/:id/close')
  @ApiOperation({ summary: 'Close deal as WON or LOST' })
  async closeDeal(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: CloseDealDto,
  ) {
    return this.closingService.closeDeal(orgId, user.id, id, dto);
  }

  // ====================================================
  // 2. PRODUCT CATALOGUE
  // ====================================================
  @Post('products')
  @ApiOperation({ summary: 'Create product in catalog' })
  async createProduct(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.productService.createProduct(orgId, dto);
  }

  @Get('products')
  @ApiOperation({ summary: 'List products' })
  async getProducts(
    @CurrentTenant() orgId: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.productService.getProducts(orgId, category, search);
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get product by ID' })
  async getProductById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.productService.getProductById(orgId, id);
  }

  @Patch('products/:id')
  @ApiOperation({ summary: 'Update product' })
  async updateProduct(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.updateProduct(orgId, id, dto);
  }

  // ====================================================
  // 3. PROPOSALS & TEMPLATES
  // ====================================================
  @Post('proposals')
  @ApiOperation({ summary: 'Create 14-section proposal' })
  async createProposal(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateProposalDto,
  ) {
    return this.proposalService.createProposal(orgId, user.id, dto);
  }

  @Get('proposals')
  @ApiOperation({ summary: 'List proposals' })
  async getProposals(
    @CurrentTenant() orgId: string,
    @Query() query: QueryProposalsDto,
  ) {
    return this.proposalService.getProposals(orgId, query);
  }

  @Get('proposals/:id')
  @ApiOperation({ summary: 'Get proposal by ID' })
  async getProposalById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.proposalService.getProposalById(orgId, id);
  }

  @Patch('proposals/:id')
  @ApiOperation({ summary: 'Update proposal draft' })
  async updateProposal(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateProposalDto,
  ) {
    return this.proposalService.updateProposal(orgId, user.id, id, dto);
  }

  @Post('proposals/:id/submit-approval')
  @ApiOperation({ summary: 'Submit proposal for approval' })
  async submitProposalForApproval(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.proposalService.submitForApproval(orgId, id);
  }

  @Post('proposals/:id/approve')
  @ApiOperation({ summary: 'Approve proposal' })
  async approveProposal(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
  ) {
    return this.proposalService.approveProposal(orgId, user.id, id);
  }

  @Post('proposals/:id/send')
  @ApiOperation({ summary: 'Mark proposal as sent to client' })
  async sendProposal(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.proposalService.sendProposal(orgId, id);
  }

  @Post('proposals/:id/accept')
  @ApiOperation({ summary: 'Mark proposal as accepted by client' })
  async acceptProposal(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.proposalService.acceptProposal(orgId, id);
  }

  @Get('proposals/:id/export-pdf')
  @ApiOperation({ summary: 'Generate printable / export PDF payload' })
  async exportProposalPdf(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.proposalService.generatePdfExportPayload(orgId, id);
  }

  @Post('proposal-templates')
  @ApiOperation({ summary: 'Create proposal template' })
  async createProposalTemplate(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateProposalTemplateDto,
  ) {
    return this.proposalService.createTemplate(orgId, dto);
  }

  @Get('proposal-templates')
  @ApiOperation({ summary: 'Get proposal templates' })
  async getProposalTemplates(@CurrentTenant() orgId: string) {
    return this.proposalService.getTemplates(orgId);
  }

  // ====================================================
  // 4. QUOTATIONS
  // ====================================================
  @Post('quotations')
  @ApiOperation({ summary: 'Create quotation with exact decimal arithmetic' })
  async createQuotation(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateQuotationDto,
  ) {
    return this.quotationService.createQuotation(orgId, user.id, dto);
  }

  @Get('quotations')
  @ApiOperation({ summary: 'List quotations' })
  async getQuotations(
    @CurrentTenant() orgId: string,
    @Query() query: QueryQuotationsDto,
  ) {
    return this.quotationService.getQuotations(orgId, query);
  }

  @Get('quotations/:id')
  @ApiOperation({ summary: 'Get quotation by ID' })
  async getQuotationById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.quotationService.getQuotationById(orgId, id);
  }

  @Post('quotations/:id/revise')
  @ApiOperation({ summary: 'Revise quotation (creates new version, archives old)' })
  async reviseQuotation(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: CreateQuotationDto,
  ) {
    return this.quotationService.reviseQuotation(orgId, user.id, id, dto);
  }

  @Post('quotations/:id/approve')
  @ApiOperation({ summary: 'Approve quotation under pricing governance' })
  async approveQuotation(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
  ) {
    return this.quotationService.approveQuotation(orgId, user.id, id);
  }

  @Post('quotations/:id/accept')
  @ApiOperation({ summary: 'Mark quotation as accepted by client' })
  async acceptQuotation(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.quotationService.acceptQuotation(orgId, id);
  }

  // ====================================================
  // 5. GOVERNANCE & DISCOUNT APPROVALS
  // ====================================================
  @Post('discount-requests')
  @ApiOperation({ summary: 'Submit discount approval request' })
  async requestDiscount(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: RequestDiscountApprovalDto,
  ) {
    return this.governanceService.requestDiscount(orgId, user.id, dto);
  }

  @Get('discount-requests/pending')
  @ApiOperation({ summary: 'Get pending discount approval requests' })
  async getPendingDiscounts(@CurrentTenant() orgId: string) {
    return this.governanceService.getPendingDiscountRequests(orgId);
  }

  @Post('discount-requests/:id/review')
  @ApiOperation({ summary: 'Review and decide on discount request' })
  async reviewDiscount(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { approved: boolean; decisionNotes?: string },
  ) {
    return this.governanceService.reviewDiscountRequest(
      orgId,
      user.id,
      id,
      body.approved,
      body.decisionNotes,
    );
  }

  // ====================================================
  // 6. NEGOTIATIONS & TALKING POINTS
  // ====================================================
  @Post('negotiations')
  @ApiOperation({ summary: 'Log negotiation activity, objection, or concession' })
  async logNegotiationActivity(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: LogNegotiationActivityDto,
  ) {
    return this.negotiationService.logActivity(orgId, user.id, dto);
  }

  @Get('opportunities/:id/negotiations')
  @ApiOperation({ summary: 'Get negotiation history for opportunity' })
  async getOpportunityNegotiations(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.negotiationService.getOpportunityNegotiations(orgId, id);
  }

  // ====================================================
  // 7. CONTRACTS
  // ====================================================
  @Post('contracts')
  @ApiOperation({ summary: 'Create sales contract' })
  async createContract(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateContractDto,
  ) {
    return this.contractService.createContract(orgId, user.id, dto);
  }

  @Get('contracts')
  @ApiOperation({ summary: 'List contracts' })
  async getContracts(
    @CurrentTenant() orgId: string,
    @Query() query: QueryContractsDto,
  ) {
    return this.contractService.getContracts(orgId, query);
  }

  @Get('contracts/:id')
  @ApiOperation({ summary: 'Get contract by ID' })
  async getContractById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.contractService.getContractById(orgId, id);
  }

  @Patch('contracts/:id')
  @ApiOperation({ summary: 'Update contract' })
  async updateContract(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateContractDto,
  ) {
    return this.contractService.updateContract(orgId, user.id, id, dto);
  }

  @Post('contracts/:id/sign')
  @ApiOperation({ summary: 'Sign contract and mark active' })
  async signContract(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.contractService.signContract(orgId, id);
  }

  // ====================================================
  // 8. CUSTOMER ONBOARDING
  // ====================================================
  @Get('onboarding')
  @ApiOperation({ summary: 'List customer onboarding handover records' })
  async getOnboardings(
    @CurrentTenant() orgId: string,
    @Query() query: QueryOnboardingsDto,
  ) {
    return this.onboardingService.getOnboardings(orgId, query);
  }

  @Get('onboarding/:id')
  @ApiOperation({ summary: 'Get onboarding record by ID' })
  async getOnboardingById(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.onboardingService.getOnboardingById(orgId, id);
  }

  @Patch('onboarding/:id')
  @ApiOperation({ summary: 'Update onboarding deliverables, milestones, or status' })
  async updateOnboarding(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateOnboardingDto,
  ) {
    return this.onboardingService.updateOnboarding(orgId, user.id, id, dto);
  }

  @Post('onboarding/:id/complete')
  @ApiOperation({ summary: 'Mark customer onboarding as complete' })
  async completeOnboarding(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.onboardingService.completeOnboarding(orgId, id);
  }

  // ====================================================
  // 9. FORECASTING & TARGETS
  // ====================================================
  @Get('forecasting')
  @ApiOperation({ summary: 'Get probability-weighted multi-currency pipeline forecast' })
  async getForecast(
    @CurrentTenant() orgId: string,
    @Query('pipelineId') pipelineId?: string,
  ) {
    return this.forecastingService.getForecast(orgId, pipelineId);
  }

  @Post('forecasting/snapshots')
  @ApiOperation({ summary: 'Capture forecast snapshot for historical reporting' })
  async captureSnapshot(
    @CurrentTenant() orgId: string,
    @Body('pipelineId') pipelineId: string,
  ) {
    return this.forecastingService.captureSnapshot(orgId, pipelineId);
  }

  @Post('targets')
  @ApiOperation({ summary: 'Set sales target / quota' })
  async setSalesTarget(
    @CurrentTenant() orgId: string,
    @Body() dto: CreateSalesTargetDto,
  ) {
    return this.forecastingService.setSalesTarget(orgId, dto);
  }

  @Get('targets')
  @ApiOperation({ summary: 'List sales targets' })
  async getSalesTargets(
    @CurrentTenant() orgId: string,
    @Query('periodDate') periodDate?: string,
  ) {
    return this.forecastingService.getSalesTargets(orgId, periodDate);
  }

  // ====================================================
  // 10. AI SALES INTELLIGENCE & ASSISTANT
  // ====================================================
  @Post('opportunities/:id/ai-strategy')
  @ApiOperation({ summary: 'AI Deal Strategy Agent assessment of opportunity' })
  async assessOpportunity(
    @CurrentTenant() orgId: string,
    @Param('id') id: string,
  ) {
    return this.dealStrategyAgent.assessOpportunity(orgId, id);
  }

  @Post('ai-assistant/advise')
  @ApiOperation({ summary: 'Interactive Conversational AI Sales Assistant' })
  async adviseSales(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: SalesAssistantQueryDto,
  ) {
    return this.salesAssistant.advise(orgId, user.id, dto.query);
  }

  // ====================================================
  // 11. SALES PERFORMANCE SCORECARD
  // ====================================================
  @Get('analytics/scorecard')
  @ApiOperation({ summary: 'Get executive sales performance scorecard' })
  async getScorecard(@CurrentTenant() orgId: string) {
    return this.analyticsService.getScorecard(orgId);
  }
}
