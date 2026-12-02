// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW EXECUTION CONTROLLER
// REST API for managing, monitoring, pausing, resuming, and retrying executions.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowExecutionEngineService } from '../services/enterprise-workflow-execution-engine.service';
import { EnterpriseWorkflowQueueService } from '../services/enterprise-workflow-queue.service';
import { EnterpriseWorkflowRecoveryService } from '../services/enterprise-workflow-recovery.service';
import {
  QueryEnterpriseWorkflowExecutionsDto,
  ExecutionActionReasonDto,
} from '../dto/enterprise-workflow-execution.dto';

@ApiTags('enterprise-workflow-executions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller(['enterprise-workflows/executions', 'workflows/enterprise/executions'])
export class EnterpriseWorkflowExecutionController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly executionEngine: EnterpriseWorkflowExecutionEngineService,
    private readonly queueService: EnterpriseWorkflowQueueService,
    private readonly recoveryService: EnterpriseWorkflowRecoveryService,
  ) {}

  // ============================================================================
  // 1. LIST WORKFLOW EXECUTIONS (Tenant Scoped & Paginated)
  // ============================================================================

  @Get()
  @ApiOperation({ summary: 'List workflow execution instances for the current tenant' })
  async listExecutions(
    @CurrentTenant() tenant: { organisationId: string },
    @Query() query: QueryEnterpriseWorkflowExecutionsDto,
  ) {
    const { workflowId, status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      organisationId: tenant.organisationId,
    };

    if (workflowId) {
      where.workflowId = workflowId;
    }
    if (status) {
      where.status = status;
    }

    const [items, total] = await Promise.all([
      this.prisma.enterpriseWorkflowExecution.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          workflow: {
            select: { id: true, name: true, department: true, category: true },
          },
          version: {
            select: { id: true, version: true, isPublished: true },
          },
        },
      }),
      this.prisma.enterpriseWorkflowExecution.count({ where }),
    ]);

    return {
      success: true,
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ============================================================================
  // 2. QUEUE TELEMETRY & RECOVERY WATCHDOG
  // ============================================================================

  @Get('metrics/queues')
  @ApiOperation({ summary: 'Get live queue depth and processing metrics' })
  async getQueueMetrics() {
    const metrics = await this.queueService.getQueueMetrics();
    return {
      success: true,
      metrics,
    };
  }

  @Post('recovery/scan')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger watchdog scan for abandoned or interrupted executions' })
  async runRecoveryScan() {
    const result = await this.recoveryService.scanAndRecoverAbandonedExecutions();
    return {
      success: true,
      data: result,
    };
  }

  // ============================================================================
  // 3. EXECUTION DETAILS & STEP TRACES
  // ============================================================================

  @Get(':id')
  @ApiOperation({ summary: 'Get full execution record and current state' })
  async getExecution(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('id') id: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id, organisationId: tenant.organisationId },
      include: {
        workflow: true,
        version: {
          include: {
            nodes: true,
            edges: true,
          },
        },
        stepRuns: {
          orderBy: { startedAt: 'asc' },
        },
      },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${id}" not found for this organisation`);
    }

    return {
      success: true,
      data: execution,
    };
  }

  @Get(':id/steps')
  @ApiOperation({ summary: 'Get granular step runs and logs for an execution' })
  async getStepHistory(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('id') id: string,
  ) {
    const execution = await this.prisma.enterpriseWorkflowExecution.findFirst({
      where: { id, organisationId: tenant.organisationId },
    });

    if (!execution) {
      throw new NotFoundException(`Execution "${id}" not found for this organisation`);
    }

    const steps = await this.prisma.enterpriseWorkflowStepExecution.findMany({
      where: { executionId: id },
      include: {
        logs: {
          orderBy: { timestamp: 'asc' },
        },
      },
      orderBy: { startedAt: 'asc' },
    });

    return {
      success: true,
      executionId: id,
      count: steps.length,
      data: steps,
    };
  }

  // ============================================================================
  // 4. CONTROL ACTIONS (CANCEL, PAUSE, RESUME, RETRY)
  // ============================================================================

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending, queued, or running execution' })
  async cancelExecution(
    @CurrentTenant() tenant: { organisationId: string },
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: ExecutionActionReasonDto,
  ) {
    const result = await this.executionEngine.cancelExecution(
      id,
      tenant.organisationId,
      dto.reason,
      user?.id,
    );
    return {
      success: true,
      message: 'Execution cancelled',
      data: result,
    };
  }

  @Post(':id/pause')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pause an active execution' })
  async pauseExecution(
    @CurrentTenant() tenant: { organisationId: string },
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: ExecutionActionReasonDto,
  ) {
    const result = await this.executionEngine.pauseExecution(
      id,
      tenant.organisationId,
      dto.reason,
      user?.id,
    );
    return {
      success: true,
      message: 'Execution paused',
      data: result,
    };
  }

  @Post(':id/resume')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resume a paused execution' })
  async resumeExecution(
    @CurrentTenant() tenant: { organisationId: string },
    @CurrentUser() user: any,
    @Param('id') id: string,
  ) {
    const result = await this.executionEngine.resumeExecution(
      id,
      tenant.organisationId,
      user?.id,
    );
    return {
      success: true,
      message: 'Execution resumed',
      data: result,
    };
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry an eligible failed or timed-out execution' })
  async retryExecution(
    @CurrentTenant() tenant: { organisationId: string },
    @CurrentUser() user: any,
    @Param('id') id: string,
  ) {
    const result = await this.executionEngine.retryFailedExecution(
      id,
      tenant.organisationId,
      user?.id,
    );
    return {
      success: true,
      message: 'Execution retry scheduled',
      data: result,
    };
  }
}
