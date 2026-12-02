// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW AI CONTROLLER
// REST API endpoints for AI workflow generation, requirements analysis,
// clarifications, synthesis, optimizations, simulations, explanations & repairs.
// ==============================================================================

import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';

import { EnterpriseWorkflowAiProviderService } from '../services/enterprise-workflow-ai-provider.service';
import { EnterpriseWorkflowAiInterpreterService } from '../services/enterprise-workflow-ai-interpreter.service';
import { EnterpriseWorkflowAiRequirementsService } from '../services/enterprise-workflow-ai-requirements.service';
import { EnterpriseWorkflowAiSynthesisService } from '../services/enterprise-workflow-ai-synthesis.service';
import { EnterpriseWorkflowAiOptimizationService } from '../services/enterprise-workflow-ai-optimization.service';
import { EnterpriseWorkflowAiSimulationService } from '../services/enterprise-workflow-ai-simulation.service';
import { EnterpriseWorkflowAiExplanationService } from '../services/enterprise-workflow-ai-explanation.service';
import { EnterpriseWorkflowAiRepairService } from '../services/enterprise-workflow-ai-repair.service';

import {
  CreateAiSessionDto,
  InterpretPromptDto,
  SubmitClarificationAnswerDto,
  SynthesizeWorkflowDto,
  RequestOptimizationDto,
  RunAiSimulationDto,
  AskWorkflowQuestionDto,
  DiagnoseExecutionDto,
  ApplyRepairPatchDto,
} from '../dto/enterprise-workflow-ai.dto';
import { AI_SESSION_STATUS } from '@flowreach/shared';

@Controller('api/v1/enterprise-workflows/ai')
@UseGuards(JwtAuthGuard, TenantGuard)
export class EnterpriseWorkflowAiController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providerService: EnterpriseWorkflowAiProviderService,
    private readonly interpreterService: EnterpriseWorkflowAiInterpreterService,
    private readonly requirementsService: EnterpriseWorkflowAiRequirementsService,
    private readonly synthesisService: EnterpriseWorkflowAiSynthesisService,
    private readonly optimizationService: EnterpriseWorkflowAiOptimizationService,
    private readonly simulationService: EnterpriseWorkflowAiSimulationService,
    private readonly explanationService: EnterpriseWorkflowAiExplanationService,
    private readonly repairService: EnterpriseWorkflowAiRepairService,
  ) {}

  /**
   * Initializes a new AI workflow generation session and interprets the initial prompt.
   */
  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  async createSession(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateAiSessionDto,
  ) {
    const session = await this.prisma.enterpriseWorkflowAiSession.create({
      data: {
        organisationId: orgId,
        userId: user.id,
        workflowId: dto.workflowId || null,
        title: dto.title || 'New AI Workflow Session',
        initialPrompt: dto.initialPrompt,
        provider: dto.provider || 'openai',
        model: dto.model || 'gpt-4o-mini',
        contextMetadata: dto.contextMetadata || {},
        status: AI_SESSION_STATUS.IN_PROGRESS,
      },
    });

    // 1. Interpret prompt
    const ir = await this.interpreterService.interpretPrompt(
      orgId,
      dto.initialPrompt,
      user.id,
      session.id,
      dto.provider,
    );

    // 2. Analyze requirements
    const analysis = this.requirementsService.analyzeRequirements(ir);

    // 3. Persist requirements & clarifications
    const req = await this.requirementsService.persistRequirementsAndClarifications(
      orgId,
      session.id,
      ir,
      analysis,
    );

    // If requirements are fully complete, synthesize DAG immediately
    let synthesis = null;
    if (analysis.isComplete) {
      synthesis = await this.synthesisService.synthesizeAndPersistForSession(
        orgId,
        session.id,
      );
    }

    return {
      session,
      requirements: req,
      analysis,
      synthesis,
    };
  }

  /**
   * Retrieves an AI session with all its requirements, clarifications, and syntheses.
   */
  @Get('sessions/:id')
  async getSession(@CurrentTenant() orgId: string, @Param('id') sessionId: string) {
    const session = await this.prisma.enterpriseWorkflowAiSession.findFirst({
      where: { id: sessionId, organisationId: orgId },
      include: {
        requirements: { orderBy: { createdAt: 'desc' } },
        clarifications: { orderBy: { createdAt: 'asc' } },
        syntheses: { orderBy: { createdAt: 'desc' } },
        simulationReports: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!session) {
      throw new NotFoundException(`AI session '${sessionId}' not found.`);
    }

    return session;
  }

  /**
   * Re-interprets a refined prompt for an active session.
   */
  @Post('sessions/:id/interpret')
  @HttpCode(HttpStatus.OK)
  async interpretSessionPrompt(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') sessionId: string,
    @Body() dto: InterpretPromptDto,
  ) {
    const session = await this.prisma.enterpriseWorkflowAiSession.findFirst({
      where: { id: sessionId, organisationId: orgId },
    });

    if (!session) {
      throw new NotFoundException(`AI session '${sessionId}' not found.`);
    }

    await this.prisma.enterpriseWorkflowAiSession.update({
      where: { id: sessionId },
      data: { refinedPrompt: dto.prompt },
    });

    const ir = await this.interpreterService.interpretPrompt(
      orgId,
      dto.prompt,
      user.id,
      sessionId,
      session.provider,
    );

    const analysis = this.requirementsService.analyzeRequirements(ir);
    const req = await this.requirementsService.persistRequirementsAndClarifications(
      orgId,
      sessionId,
      ir,
      analysis,
    );

    return { requirements: req, analysis };
  }

  /**
   * Retrieves pending clarification questions for an active session.
   */
  @Get('sessions/:id/clarifications')
  async getPendingClarifications(
    @CurrentTenant() orgId: string,
    @Param('id') sessionId: string,
  ) {
    return this.requirementsService.getPendingClarifications(orgId, sessionId);
  }

  /**
   * Submits an answer to a clarification question.
   */
  @Post('sessions/:id/clarifications/:questionId/answer')
  @HttpCode(HttpStatus.OK)
  async answerClarification(
    @CurrentTenant() orgId: string,
    @Param('id') sessionId: string,
    @Param('questionId') questionId: string,
    @Body() dto: SubmitClarificationAnswerDto,
  ) {
    return this.requirementsService.answerClarification(
      orgId,
      sessionId,
      questionId,
      dto.answer,
    );
  }

  /**
   * Synthesizes a structured DAG for an active session.
   */
  @Post('sessions/:id/synthesize')
  @HttpCode(HttpStatus.OK)
  async synthesizeWorkflow(
    @CurrentTenant() orgId: string,
    @Param('id') sessionId: string,
    @Body() dto: SynthesizeWorkflowDto,
  ) {
    return this.synthesisService.synthesizeAndPersistForSession(orgId, sessionId, dto);
  }

  /**
   * Applies a validated synthesis into the editable workflow draft in PostgreSQL.
   */
  @Post('sessions/:id/syntheses/:synthesisId/apply')
  @HttpCode(HttpStatus.OK)
  async applySynthesis(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') sessionId: string,
    @Param('synthesisId') synthesisId: string,
  ) {
    return this.synthesisService.applySynthesisToDraft(
      orgId,
      user.id,
      sessionId,
      synthesisId,
    );
  }

  /**
   * Generates non-destructive optimization recommendations for a workflow.
   */
  @Post('workflows/:workflowId/optimize')
  @HttpCode(HttpStatus.OK)
  async optimizeWorkflow(
    @CurrentTenant() orgId: string,
    @Param('workflowId') workflowId: string,
    @Body() dto: RequestOptimizationDto,
  ) {
    return this.optimizationService.generateOptimizations(
      orgId,
      workflowId,
      dto.versionNumber,
    );
  }

  /**
   * Lists optimization recommendations for a workflow.
   */
  @Get('workflows/:workflowId/optimizations')
  async listOptimizations(
    @CurrentTenant() orgId: string,
    @Param('workflowId') workflowId: string,
  ) {
    return this.optimizationService.listOptimizations(orgId, workflowId);
  }

  /**
   * Applies an approved optimization recommendation.
   */
  @Post('workflows/:workflowId/optimizations/:id/apply')
  @HttpCode(HttpStatus.OK)
  async applyOptimization(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('workflowId') workflowId: string,
    @Param('id') optimizationId: string,
  ) {
    return this.optimizationService.applyOptimization(
      orgId,
      workflowId,
      optimizationId,
      user.id,
    );
  }

  /**
   * Executes a sandboxed dry-run simulation of a workflow DAG.
   */
  @Post('workflows/:workflowId/simulate')
  @HttpCode(HttpStatus.OK)
  async simulateWorkflow(
    @CurrentTenant() orgId: string,
    @Param('workflowId') workflowId: string,
    @Body() dto: RunAiSimulationDto,
  ) {
    return this.simulationService.simulateWorkflow(
      orgId,
      workflowId,
      dto.inputPayload || {},
      dto.scenarioName || 'Dry-Run Test Scenario',
      dto.versionNumber,
    );
  }

  /**
   * Explains a workflow or answers contextual questions.
   */
  @Post('workflows/:workflowId/explain')
  @HttpCode(HttpStatus.OK)
  async explainWorkflow(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('workflowId') workflowId: string,
    @Body() dto: AskWorkflowQuestionDto,
  ) {
    return this.explanationService.explainWorkflow(
      orgId,
      workflowId,
      user.id,
      dto.question,
      dto.executionId,
      dto.versionNumber,
    );
  }

  /**
   * Diagnoses a failed workflow execution and generates a repair proposal.
   */
  @Post('executions/:executionId/diagnose')
  @HttpCode(HttpStatus.OK)
  async diagnoseExecution(
    @CurrentTenant() orgId: string,
    @Param('executionId') executionId: string,
    @Body() dto: DiagnoseExecutionDto,
  ) {
    return this.repairService.diagnoseExecution(
      orgId,
      executionId,
      dto.additionalContext,
    );
  }

  /**
   * Applies an authorized repair proposal patch to draft workflow.
   */
  @Post('repair-proposals/:id/apply')
  @HttpCode(HttpStatus.OK)
  async applyRepairProposal(
    @CurrentTenant() orgId: string,
    @CurrentUser() user: any,
    @Param('id') proposalId: string,
    @Body() dto: ApplyRepairPatchDto,
  ) {
    return this.repairService.applyRepairPatch(
      orgId,
      proposalId,
      user.id,
      dto.approved,
      dto.reviewNotes,
    );
  }

  /**
   * Lists repair proposals for the organization or workflow.
   */
  @Get('repair-proposals')
  async listRepairProposals(
    @CurrentTenant() orgId: string,
    @Query('workflowId') workflowId?: string,
  ) {
    return this.repairService.listRepairProposals(orgId, workflowId);
  }

  /**
   * Retrieves AI token usage ledger and cost metrics.
   */
  @Get('usage')
  async getAiUsageMetrics(
    @CurrentTenant() orgId: string,
    @Query('feature') feature?: string,
  ) {
    const where: any = { organisationId: orgId };
    if (feature) {
      where.feature = feature;
    }

    const records = await this.prisma.enterpriseWorkflowAiUsageRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const totalTokens = records.reduce((acc, r) => acc + r.totalTokens, 0);
    const totalCostUsd = records.reduce((acc, r) => acc + r.estimatedCostUsd, 0);

    return {
      records,
      summary: {
        totalCalls: records.length,
        totalTokens,
        totalCostUsd: parseFloat(totalCostUsd.toFixed(6)),
      },
    };
  }
}
