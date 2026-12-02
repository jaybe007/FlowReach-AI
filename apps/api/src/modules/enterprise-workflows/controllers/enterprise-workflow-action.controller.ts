// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW ACTION CONTROLLER
// REST API for domain adapters metadata, live action testing, and Saga compensation.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Param,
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
import { EnterpriseWorkflowAdapterRegistryService } from '../services/enterprise-workflow-adapter-registry.service';
import { EnterpriseWorkflowActionRunnerService } from '../services/enterprise-workflow-action-runner.service';
import { EnterpriseWorkflowCompensationService } from '../services/enterprise-workflow-compensation.service';
import { TestRunActionDto, TriggerCompensationDto } from '../dto/enterprise-workflow-action.dto';

@ApiTags('enterprise-workflow-actions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller(['enterprise-workflows', 'workflows/enterprise'])
export class EnterpriseWorkflowActionController {
  constructor(
    private readonly adapterRegistry: EnterpriseWorkflowAdapterRegistryService,
    private readonly actionRunner: EnterpriseWorkflowActionRunnerService,
    private readonly compensationService: EnterpriseWorkflowCompensationService,
  ) {}

  // ============================================================================
  // 1. DOMAIN ADAPTERS DISCOVERY & METADATA
  // ============================================================================

  @Get('actions/adapters')
  @ApiOperation({ summary: 'List all registered domain adapters and action definitions' })
  async getAdapters() {
    const adapters = this.adapterRegistry.getAllMetadata();
    return {
      success: true,
      totalCount: adapters.length,
      data: adapters,
    };
  }

  @Get('actions/adapters/:adapterKey')
  @ApiOperation({ summary: 'Get metadata and action schemas for a specific domain adapter' })
  async getAdapterByKey(@Param('adapterKey') adapterKey: string) {
    const adapter = this.adapterRegistry.getAdapter(adapterKey);
    if (!adapter) {
      throw new NotFoundException(`Domain adapter "${adapterKey}" is not registered`);
    }
    return {
      success: true,
      data: adapter.getMetadata(),
    };
  }

  // ============================================================================
  // 2. LIVE ACTION TEST RUN
  // ============================================================================

  @Post('actions/test-run')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute an isolated test run of an action with sample inputs' })
  async testRunAction(
    @CurrentTenant() tenant: { organisationId: string },
    @Body() dto: TestRunActionDto,
  ) {
    const result = await this.actionRunner.testRunAction(
      tenant.organisationId,
      dto.adapterKey,
      dto.actionName,
      dto.params,
      dto.contextData || {},
      dto.connectorId,
    );
    return {
      success: result.success,
      data: result.data || null,
      error: result.error || null,
      errorCode: result.errorCode || null,
      logs: result.logs || [],
      retryable: result.retryable ?? false,
      executionDurationMs: result.executionDurationMs,
    };
  }

  // ============================================================================
  // 3. SAGA COMPENSATION & AUDIT
  // ============================================================================

  @Get('executions/:executionId/compensations')
  @ApiOperation({ summary: 'List registered compensation actions for a workflow execution' })
  async getCompensations(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('executionId') executionId: string,
  ) {
    const compensations = await this.compensationService.getCompensations(
      executionId,
      tenant.organisationId,
    );
    return {
      success: true,
      executionId,
      count: compensations.length,
      data: compensations,
    };
  }

  @Post('executions/:executionId/compensate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger Saga rollback of all registered compensations for an execution' })
  async triggerRollback(
    @CurrentTenant() tenant: { organisationId: string },
    @Param('executionId') executionId: string,
    @Body() dto: TriggerCompensationDto,
  ) {
    const result = await this.compensationService.rollbackExecution(
      executionId,
      tenant.organisationId,
      dto.reason,
    );
    return {
      success: result.status === 'compensated',
      data: result,
    };
  }
}
