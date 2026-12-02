// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW MARKETPLACE CONTROLLER
// Phase 21, Stage 13: REST Endpoints for Template Discovery, Publishing, Import,
// Versioning, Granular Sharing, Community Reviews & Administrative Moderation.
// ==============================================================================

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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

// Services
import { EnterpriseWorkflowMarketplaceDiscoveryService } from '../services/enterprise-workflow-marketplace-discovery.service';
import { EnterpriseWorkflowMarketplacePublishingService } from '../services/enterprise-workflow-marketplace-publishing.service';
import { EnterpriseWorkflowMarketplaceImportService } from '../services/enterprise-workflow-marketplace-import.service';
import { EnterpriseWorkflowMarketplaceSharingService } from '../services/enterprise-workflow-marketplace-sharing.service';
import { EnterpriseWorkflowMarketplaceReviewService } from '../services/enterprise-workflow-marketplace-review.service';
import { EnterpriseWorkflowMarketplaceModerationService } from '../services/enterprise-workflow-marketplace-moderation.service';

// DTOs
import {
  PublishMarketplaceTemplateDto,
  PublishNewVersionDto,
  SearchMarketplaceDto,
  ImportMarketplaceTemplateDto,
  ShareMarketplaceTemplateDto,
  SubmitMarketplaceReviewDto,
  VoteReviewHelpfulDto,
  ReportMarketplaceTemplateDto,
  ModerationDecisionDto,
} from '../dto/enterprise-workflow-marketplace.dto';

@ApiTags('enterprise-workflow-marketplace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller(['enterprise-workflows/marketplace', 'api/v1/enterprise-workflows/marketplace'])
export class EnterpriseWorkflowMarketplaceController {
  constructor(
    private readonly discoveryService: EnterpriseWorkflowMarketplaceDiscoveryService,
    private readonly publishingService: EnterpriseWorkflowMarketplacePublishingService,
    private readonly importService: EnterpriseWorkflowMarketplaceImportService,
    private readonly sharingService: EnterpriseWorkflowMarketplaceSharingService,
    private readonly reviewService: EnterpriseWorkflowMarketplaceReviewService,
    private readonly moderationService: EnterpriseWorkflowMarketplaceModerationService,
  ) {}

  // ============================================================================
  // 1. DISCOVERY & SEARCH
  // ============================================================================

  @Get('templates')
  @ApiOperation({ summary: 'Search and filter marketplace templates with visibility governance' })
  async searchTemplates(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Query() query: SearchMarketplaceDto,
  ) {
    return this.discoveryService.searchTemplates(orgId, userId, query);
  }

  @Get('templates/featured')
  @ApiOperation({ summary: 'Get featured, trending, and highest-rated curated template lists' })
  async getFeaturedTemplates(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.discoveryService.getFeaturedTemplates(orgId, userId);
  }

  @Get('templates/categories')
  @ApiOperation({ summary: 'Get all marketplace categories and active taxonomies' })
  async getCategories() {
    return this.discoveryService.getCategories();
  }

  @Get('templates/:id')
  @ApiOperation({ summary: 'Get detailed template metadata and read-only graph preview' })
  async getTemplateDetail(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.discoveryService.getTemplateDetail(orgId, userId, id);
  }

  // ============================================================================
  // 2. PUBLISHING & VERSIONING
  // ============================================================================

  @Post('templates')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Publish or submit an existing workflow as a marketplace template' })
  async publishTemplate(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: PublishMarketplaceTemplateDto,
  ) {
    return this.publishingService.publishTemplate(
      orgId,
      user.id,
      user.name || 'Enterprise Architect',
      user.email,
      dto,
    );
  }

  @Post('templates/:id/versions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Publish an immutable new version release snapshot for a template' })
  async publishNewVersion(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Body() dto: PublishNewVersionDto,
  ) {
    return this.publishingService.publishNewVersion(orgId, userId, templateId, dto);
  }

  // ============================================================================
  // 3. IMPORT & UPDATES
  // ============================================================================

  @Post('templates/:id/import')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Import marketplace template as a local editable draft workflow' })
  async importTemplate(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Body() dto: ImportMarketplaceTemplateDto,
  ) {
    return this.importService.importTemplate(orgId, userId, templateId, dto);
  }

  @Get('imports')
  @ApiOperation({ summary: 'List all workflow templates imported by current organization' })
  async listOrgImports(@CurrentTenant() orgId: string) {
    return this.importService.listOrgImports(orgId);
  }

  @Get('imports/:id/check-updates')
  @ApiOperation({ summary: 'Check if an imported workflow has updates available in marketplace' })
  async checkUpdates(
    @CurrentTenant() orgId: string,
    @Param('id') workflowId: string,
  ) {
    return this.importService.checkUpdates(orgId, workflowId);
  }

  // ============================================================================
  // 4. SHARING & PERMISSIONS
  // ============================================================================

  @Post('templates/:id/shares')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Share template with specific organization or user' })
  async shareTemplate(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Body() dto: ShareMarketplaceTemplateDto,
  ) {
    return this.sharingService.shareTemplate(orgId, userId, templateId, dto);
  }

  @Get('templates/:id/shares')
  @ApiOperation({ summary: 'List all active and historical shares for a template' })
  async listShares(
    @CurrentTenant() orgId: string,
    @Param('id') templateId: string,
  ) {
    return this.sharingService.listTemplateShares(orgId, templateId);
  }

  @Delete('templates/:id/shares/:shareId')
  @ApiOperation({ summary: 'Revoke share permission on a template' })
  async revokeShare(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Param('shareId') shareId: string,
  ) {
    return this.sharingService.revokeShare(orgId, userId, templateId, shareId);
  }

  // ============================================================================
  // 5. COMMUNITY REVIEWS & RATINGS
  // ============================================================================

  @Post('templates/:id/reviews')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit or update a rating and review for a template' })
  async submitReview(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') templateId: string,
    @Body() dto: SubmitMarketplaceReviewDto,
  ) {
    return this.reviewService.submitReview(
      orgId,
      user.id,
      user.name || 'Verified User',
      templateId,
      dto,
    );
  }

  @Get('templates/:id/reviews')
  @ApiOperation({ summary: 'List all community reviews for a template' })
  async listReviews(@Param('id') templateId: string) {
    return this.reviewService.listReviews(templateId);
  }

  @Post('reviews/:id/vote')
  @ApiOperation({ summary: 'Vote on whether a review was helpful' })
  async voteReviewHelpful(
    @CurrentUser('id') userId: string,
    @Param('id') reviewId: string,
    @Body() dto: VoteReviewHelpfulDto,
  ) {
    return this.reviewService.voteReviewHelpful(userId, reviewId, dto.isHelpful);
  }

  @Post('templates/:id/reports')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Report template for security, spam or policy violations' })
  async reportTemplate(
    @CurrentTenant() orgId: string,
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Body() dto: ReportMarketplaceTemplateDto,
  ) {
    return this.reviewService.reportTemplate(orgId, userId, templateId, dto);
  }

  // ============================================================================
  // 6. ADMINISTRATIVE MODERATION & GOVERNANCE
  // ============================================================================

  @Get('moderation/queue')
  @ApiOperation({ summary: 'Get administrative moderation queue for pending submissions' })
  async getModerationQueue(@Query('status') status?: string) {
    return this.moderationService.getModerationQueue(status);
  }

  @Post('moderation/:id/decision')
  @ApiOperation({ summary: 'Apply moderation decision (Approve, Reject, Request Changes, Suspend)' })
  async applyModerationDecision(
    @CurrentUser('id') userId: string,
    @Param('id') templateId: string,
    @Body() dto: ModerationDecisionDto,
  ) {
    return this.moderationService.applyModerationDecision(userId, templateId, dto);
  }

  @Get('moderation/reports')
  @ApiOperation({ summary: 'List content and security reports for administrator review' })
  async listReports(@Query('status') status?: string) {
    return this.moderationService.listReports(status);
  }

  @Post('moderation/reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve an abuse report by dismissing or suspending template' })
  async resolveReport(
    @CurrentUser('id') userId: string,
    @Param('id') reportId: string,
    @Body() body: { action: 'DISMISS' | 'SUSPEND_TEMPLATE'; resolutionNotes: string },
  ) {
    return this.moderationService.resolveReport(userId, reportId, body.action, body.resolutionNotes);
  }

  // ============================================================================
  // 7. MARKETPLACE PLATFORM ANALYTICS
  // ============================================================================

  @Get('analytics/overview')
  @ApiOperation({ summary: 'Get aggregate platform-wide marketplace telemetry' })
  async getMarketplaceAnalytics() {
    return this.moderationService.getMarketplaceAnalytics();
  }
}
