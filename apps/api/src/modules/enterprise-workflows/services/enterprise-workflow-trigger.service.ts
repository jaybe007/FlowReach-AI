// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW TRIGGER SERVICE
// Central trigger coordinator: domain events, webhooks, schedules & manual dispatches.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowWebhookService } from './enterprise-workflow-webhook.service';
import { EnterpriseWorkflowScheduleService } from './enterprise-workflow-schedule.service';
import { EnterpriseWorkflowEventBusService } from './enterprise-workflow-event-bus.service';
import { EnterpriseWorkflowDebounceService } from './enterprise-workflow-debounce.service';
import {
  CreateEnterpriseWorkflowTriggerDto,
  UpdateEnterpriseWorkflowTriggerDto,
  CreateEnterpriseWorkflowScheduleDto,
  UpdateEnterpriseWorkflowScheduleDto,
  ManualTriggerWorkflowDto,
} from '../dto/enterprise-workflow-trigger.dto';
import { WORKFLOW_TRIGGER_TYPE } from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowTriggerService {
  private readonly logger = new Logger(EnterpriseWorkflowTriggerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly webhookService: EnterpriseWorkflowWebhookService,
    private readonly scheduleService: EnterpriseWorkflowScheduleService,
    private readonly eventBus: EnterpriseWorkflowEventBusService,
    private readonly debounceService: EnterpriseWorkflowDebounceService,
  ) {}

  // ============================================================================
  // 1. TRIGGER DEFINITION CRUD
  // ============================================================================

  /**
   * Creates a trigger configuration for an enterprise workflow.
   * If triggerType is 'webhook', automatically provisions cryptographic token and HMAC secret.
   */
  async createTrigger(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: CreateEnterpriseWorkflowTriggerDto,
  ) {
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    let webhookToken: string | undefined;
    let webhookSecret: string | undefined;

    if (dto.triggerType === WORKFLOW_TRIGGER_TYPE.WEBHOOK) {
      const creds = this.webhookService.generateWebhookCredentials();
      webhookToken = creds.webhookToken;
      webhookSecret = creds.webhookSecret;
    }

    const trigger = await this.prisma.enterpriseWorkflowTrigger.create({
      data: {
        workflowId,
        organisationId,
        triggerType: dto.triggerType,
        eventName: dto.eventName,
        filterExpression: dto.filterExpression,
        debounceWindowMs: dto.debounceWindowMs || 0,
        webhookToken,
        webhookSecret,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });

    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        actorUserId: userId,
        actorType: 'user',
        action: 'workflow.trigger_created',
        details: {
          triggerId: trigger.id,
          triggerType: trigger.triggerType,
          eventName: trigger.eventName,
        },
      },
    });

    return trigger;
  }

  /**
   * Lists all triggers for a specific workflow.
   */
  async getTriggers(organisationId: string, workflowId: string) {
    const wf = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });
    if (!wf) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    return this.prisma.enterpriseWorkflowTrigger.findMany({
      where: { workflowId, organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Updates an existing trigger configuration.
   */
  async updateTrigger(
    organisationId: string,
    workflowId: string,
    triggerId: string,
    userId: string,
    dto: UpdateEnterpriseWorkflowTriggerDto,
  ) {
    const trigger = await this.prisma.enterpriseWorkflowTrigger.findFirst({
      where: { id: triggerId, workflowId, organisationId },
    });

    if (!trigger) {
      throw new NotFoundException(`Trigger '${triggerId}' not found in workflow.`);
    }

    const updated = await this.prisma.enterpriseWorkflowTrigger.update({
      where: { id: triggerId },
      data: {
        eventName: dto.eventName !== undefined ? dto.eventName : trigger.eventName,
        filterExpression: dto.filterExpression !== undefined ? dto.filterExpression : trigger.filterExpression,
        debounceWindowMs: dto.debounceWindowMs !== undefined ? dto.debounceWindowMs : trigger.debounceWindowMs,
        isActive: dto.isActive !== undefined ? dto.isActive : trigger.isActive,
      },
    });

    return updated;
  }

  /**
   * Deletes a trigger.
   */
  async deleteTrigger(
    organisationId: string,
    workflowId: string,
    triggerId: string,
    userId: string,
  ) {
    const trigger = await this.prisma.enterpriseWorkflowTrigger.findFirst({
      where: { id: triggerId, workflowId, organisationId },
    });

    if (!trigger) {
      throw new NotFoundException(`Trigger '${triggerId}' not found in workflow.`);
    }

    await this.prisma.enterpriseWorkflowTrigger.delete({
      where: { id: triggerId },
    });

    return { success: true, message: `Trigger '${triggerId}' removed.` };
  }

  // ============================================================================
  // 2. SCHEDULE DEFINITION CRUD
  // ============================================================================

  /**
   * Creates a recurring cron schedule for an enterprise workflow.
   */
  async createSchedule(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto: CreateEnterpriseWorkflowScheduleDto,
  ) {
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    const nextRunAt = this.scheduleService.calculateNextRun(
      dto.cronExpression,
      dto.timezone || 'UTC',
    );

    const schedule = await this.prisma.enterpriseWorkflowSchedule.create({
      data: {
        workflowId,
        organisationId,
        cronExpression: dto.cronExpression,
        timezone: dto.timezone || 'UTC',
        startTime: dto.startTime ? new Date(dto.startTime) : null,
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        nextRunAt,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });

    return schedule;
  }

  /**
   * Lists schedules for a workflow.
   */
  async getSchedules(organisationId: string, workflowId: string) {
    const wf = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });
    if (!wf) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    return this.prisma.enterpriseWorkflowSchedule.findMany({
      where: { workflowId, organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Updates an existing schedule.
   */
  async updateSchedule(
    organisationId: string,
    workflowId: string,
    scheduleId: string,
    userId: string,
    dto: UpdateEnterpriseWorkflowScheduleDto,
  ) {
    const schedule = await this.prisma.enterpriseWorkflowSchedule.findFirst({
      where: { id: scheduleId, workflowId, organisationId },
    });

    if (!schedule) {
      throw new NotFoundException(`Schedule '${scheduleId}' not found in workflow.`);
    }

    const newCron = dto.cronExpression || schedule.cronExpression;
    const newTz = dto.timezone || schedule.timezone;
    const nextRunAt = this.scheduleService.calculateNextRun(newCron, newTz);

    const updated = await this.prisma.enterpriseWorkflowSchedule.update({
      where: { id: scheduleId },
      data: {
        cronExpression: newCron,
        timezone: newTz,
        startTime: dto.startTime !== undefined ? (dto.startTime ? new Date(dto.startTime) : null) : schedule.startTime,
        endTime: dto.endTime !== undefined ? (dto.endTime ? new Date(dto.endTime) : null) : schedule.endTime,
        isActive: dto.isActive !== undefined ? dto.isActive : schedule.isActive,
        nextRunAt,
      },
    });

    return updated;
  }

  /**
   * Deletes a schedule.
   */
  async deleteSchedule(
    organisationId: string,
    workflowId: string,
    scheduleId: string,
    userId: string,
  ) {
    const schedule = await this.prisma.enterpriseWorkflowSchedule.findFirst({
      where: { id: scheduleId, workflowId, organisationId },
    });

    if (!schedule) {
      throw new NotFoundException(`Schedule '${scheduleId}' not found in workflow.`);
    }

    await this.prisma.enterpriseWorkflowSchedule.delete({
      where: { id: scheduleId },
    });

    return { success: true, message: `Schedule '${scheduleId}' removed.` };
  }

  // ============================================================================
  // 3. EXECUTION DISPATCH & INGESTION
  // ============================================================================

  /**
   * Manually triggers an active workflow by an authorized user.
   */
  async triggerWorkflowManually(
    organisationId: string,
    workflowId: string,
    userId: string,
    dto?: ManualTriggerWorkflowDto,
  ) {
    return this.dispatchExecution({
      organisationId,
      workflowId,
      triggerType: WORKFLOW_TRIGGER_TYPE.MANUAL,
      payload: dto?.payload || {},
      correlationId: dto?.correlationId,
      idempotencyKey: dto?.idempotencyKey,
      actorUserId: userId,
    });
  }

  /**
   * Ingests a public HTTP webhook call, validates signature, and dispatches execution.
   */
  async ingestWebhook(
    token: string,
    payload: any,
    rawBody: string | Buffer,
    signatureHeader?: string,
  ) {
    const trigger = await this.webhookService.resolveWebhookTrigger(token);

    // Verify HMAC-SHA256 signature if webhookSecret is configured on trigger
    if (trigger.webhookSecret) {
      const isValid = this.webhookService.verifyHmacSignature(
        rawBody,
        signatureHeader,
        trigger.webhookSecret,
      );
      if (!isValid) {
        throw new UnauthorizedException('Invalid or missing HMAC-SHA256 webhook signature.');
      }
    }

    // Handle debouncing if configured
    if (trigger.debounceWindowMs > 0) {
      await this.debounceService.bufferEvent(
        {
          organisationId: trigger.organisationId,
          workflowId: trigger.workflowId,
          triggerId: trigger.id,
          triggerType: 'webhook',
          payload,
        },
        trigger.debounceWindowMs,
        async (coalesced) => {
          await this.dispatchExecution({
            organisationId: trigger.organisationId,
            workflowId: trigger.workflowId,
            triggerType: 'webhook',
            payload: coalesced.payload,
          });
        },
      );

      return {
        received: true,
        status: 'debounced',
        debounceWindowMs: trigger.debounceWindowMs,
        timestamp: new Date().toISOString(),
      };
    }

    // Immediate dispatch
    const execution = await this.dispatchExecution({
      organisationId: trigger.organisationId,
      workflowId: trigger.workflowId,
      triggerType: 'webhook',
      payload,
    });

    return {
      received: true,
      status: 'dispatched',
      executionId: execution.id,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Dispatches workflow execution based on domain event publication.
   */
  async publishDomainEvent(
    organisationId: string,
    eventName: string,
    payload: Record<string, any>,
  ): Promise<number> {
    return this.eventBus.publishDomainEvent(
      organisationId,
      eventName,
      payload,
      async (trigger, eventPayload) => {
        await this.dispatchExecution({
          organisationId,
          workflowId: trigger.workflowId,
          triggerType: 'domain_event',
          payload: eventPayload,
        });
      },
    );
  }

  /**
   * Core execution dispatcher creating the EnterpriseWorkflowExecution record.
   * Enforces parent active status, published version linkage, idempotency, and audit logging.
   */
  async dispatchExecution(params: {
    organisationId: string;
    workflowId: string;
    triggerType: string;
    payload: Record<string, any>;
    correlationId?: string;
    idempotencyKey?: string;
    actorUserId?: string;
  }) {
    const { organisationId, workflowId, triggerType, payload, correlationId, idempotencyKey, actorUserId } = params;

    // 1. Assert workflow exists, belongs to tenant, and is active
    const workflow = await this.prisma.enterpriseWorkflow.findFirst({
      where: { id: workflowId, organisationId },
    });

    if (!workflow) {
      throw new NotFoundException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (workflow.status !== 'active') {
      throw new BadRequestException(
        `Cannot execute workflow '${workflow.name}'. Workflow status is '${workflow.status}' (must be 'active').`,
      );
    }

    // 2. Resolve active published version
    const publishedVersion = await this.prisma.enterpriseWorkflowVersion.findFirst({
      where: {
        workflowId,
        organisationId,
        version: workflow.activeVersion,
        isPublished: true,
      },
      include: {
        nodes: true,
      },
    });

    if (!publishedVersion) {
      throw new BadRequestException(
        `Workflow '${workflow.name}' activeVersion ${workflow.activeVersion} is not published. Cannot execute unpublished version.`,
      );
    }

    // 3. Idempotency Check
    if (idempotencyKey) {
      const existing = await this.prisma.enterpriseWorkflowExecution.findUnique({
        where: { idempotencyKey },
      });
      if (existing) {
        this.logger.log(`Idempotent hit for key '${idempotencyKey}'. Returning existing execution ${existing.id}.`);
        return existing;
      }
    }

    // 4. Identify initial trigger node(s)
    const triggerNodes = publishedVersion.nodes
      .filter((n) => n.nodeType === 'trigger')
      .map((n) => n.nodeKey);

    const resolvedCorrelationId = correlationId || `corr_${crypto.randomUUID()}`;

    // 5. Create execution record in pending state
    const execution = await this.prisma.enterpriseWorkflowExecution.create({
      data: {
        workflowId,
        versionId: publishedVersion.id,
        organisationId,
        correlationId: resolvedCorrelationId,
        idempotencyKey,
        status: 'pending',
        triggerType,
        triggerPayload: payload as any,
        contextData: {
          trigger: payload,
          variables: {},
        } as any,
        currentNodeKeys: triggerNodes as any,
        startedAt: new Date(),
      },
    });

    // 6. Write audit log
    await this.prisma.enterpriseWorkflowAuditLog.create({
      data: {
        organisationId,
        workflowId,
        executionId: execution.id,
        actorUserId: actorUserId || null,
        actorType: actorUserId ? 'user' : 'system',
        action: 'workflow.triggered',
        details: {
          triggerType,
          correlationId: resolvedCorrelationId,
          version: publishedVersion.version,
        },
      },
    });

    // 7. Emit internal event for execution coordinator (Stage 5)
    this.eventBus.emit('workflow.execution.queued', {
      executionId: execution.id,
      workflowId,
      versionId: publishedVersion.id,
      organisationId,
      triggerType,
      payload,
    });

    this.logger.log(
      `Dispatched workflow execution '${execution.id}' for '${workflow.name}' (Trigger: ${triggerType}, Tenant: ${organisationId}).`,
    );

    return execution;
  }
}
