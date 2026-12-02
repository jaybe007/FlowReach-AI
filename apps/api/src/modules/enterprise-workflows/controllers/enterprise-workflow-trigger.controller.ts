// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW TRIGGER CONTROLLER
// REST API for triggers, schedules, manual dispatches, and public webhook ingestion.
// ==============================================================================

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Headers,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../../common/guards/tenant.guard';
import { CurrentTenant } from '../../../common/decorators/current-tenant.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { EnterpriseWorkflowTriggerService } from '../services/enterprise-workflow-trigger.service';
import {
  CreateEnterpriseWorkflowTriggerDto,
  UpdateEnterpriseWorkflowTriggerDto,
  CreateEnterpriseWorkflowScheduleDto,
  UpdateEnterpriseWorkflowScheduleDto,
  ManualTriggerWorkflowDto,
  WebhookIngestionResponseDto,
} from '../dto/enterprise-workflow-trigger.dto';

@ApiTags('enterprise-workflow-triggers')
@Controller(['enterprise-workflows', 'workflows/enterprise'])
export class EnterpriseWorkflowTriggerController {
  constructor(private readonly triggerService: EnterpriseWorkflowTriggerService) {}

  // ============================================================================
  // 1. PUBLIC WEBHOOK INGESTION (Unauthenticated at HTTP; HMAC token verified)
  // ============================================================================

  @Post('triggers/webhook/:token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Public endpoint to ingest authenticated third-party webhooks' })
  @ApiResponse({ status: 200, type: WebhookIngestionResponseDto })
  async handleWebhook(
    @Param('token') token: string,
    @Body() body: any,
    @Req() req: any,
    @Headers('x-flowreach-signature') flowreachSig?: string,
    @Headers('x-hub-signature-256') hubSig?: string,
  ) {
    const signature = flowreachSig || hubSig;
    const rawBody = req.rawBody || JSON.stringify(body);
    return this.triggerService.ingestWebhook(token, body, rawBody, signature);
  }

  // ============================================================================
  // 2. TRIGGER DEFINITION MANAGEMENT
  // ============================================================================

  @Post(':id/triggers')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Configure a domain event, webhook, or schedule trigger for a workflow' })
  async createTrigger(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Body() dto: CreateEnterpriseWorkflowTriggerDto,
  ) {
    return this.triggerService.createTrigger(organisationId, workflowId, userId, dto);
  }

  @Get(':id/triggers')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all trigger configurations for a workflow' })
  async listTriggers(
    @CurrentTenant() organisationId: string,
    @Param('id') workflowId: string,
  ) {
    return this.triggerService.getTriggers(organisationId, workflowId);
  }

  @Patch(':id/triggers/:triggerId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update trigger active state, filter expression, or debounce window' })
  async updateTrigger(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Param('triggerId') triggerId: string,
    @Body() dto: UpdateEnterpriseWorkflowTriggerDto,
  ) {
    return this.triggerService.updateTrigger(organisationId, workflowId, triggerId, userId, dto);
  }

  @Delete(':id/triggers/:triggerId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a trigger configuration' })
  async deleteTrigger(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Param('triggerId') triggerId: string,
  ) {
    return this.triggerService.deleteTrigger(organisationId, workflowId, triggerId, userId);
  }

  // ============================================================================
  // 3. SCHEDULE DEFINITION MANAGEMENT
  // ============================================================================

  @Post(':id/schedules')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a recurring cron schedule for an enterprise workflow' })
  async createSchedule(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Body() dto: CreateEnterpriseWorkflowScheduleDto,
  ) {
    return this.triggerService.createSchedule(organisationId, workflowId, userId, dto);
  }

  @Get(':id/schedules')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all recurring schedules for a workflow' })
  async listSchedules(
    @CurrentTenant() organisationId: string,
    @Param('id') workflowId: string,
  ) {
    return this.triggerService.getSchedules(organisationId, workflowId);
  }

  @Patch(':id/schedules/:scheduleId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update cron expression, timezone, or active state' })
  async updateSchedule(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Param('scheduleId') scheduleId: string,
    @Body() dto: UpdateEnterpriseWorkflowScheduleDto,
  ) {
    return this.triggerService.updateSchedule(organisationId, workflowId, scheduleId, userId, dto);
  }

  @Delete(':id/schedules/:scheduleId')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a schedule configuration' })
  async deleteSchedule(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Param('scheduleId') scheduleId: string,
  ) {
    return this.triggerService.deleteSchedule(organisationId, workflowId, scheduleId, userId);
  }

  // ============================================================================
  // 4. MANUAL WORKFLOW TRIGGER
  // ============================================================================

  @Post(':id/trigger')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger an active enterprise workflow execution' })
  async manualTrigger(
    @CurrentTenant() organisationId: string,
    @CurrentUser('id') userId: string,
    @Param('id') workflowId: string,
    @Body() dto: ManualTriggerWorkflowDto,
  ) {
    return this.triggerService.triggerWorkflowManually(organisationId, workflowId, userId, dto);
  }
}
