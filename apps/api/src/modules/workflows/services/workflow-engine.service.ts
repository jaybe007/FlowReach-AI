import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AgentToolRegistryService } from '../../agents/services/agent-tool-registry.service';
import { ApprovalService } from '../../approvals/services/approval.service';
import { TelegramNotificationService } from '../../telegram/services/telegram-notification.service';
import { IWorkflowStepDefinition } from '@flowreach/shared';

@Injectable()
export class WorkflowEngineService {
  private readonly logger = new Logger(WorkflowEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly toolRegistry: AgentToolRegistryService,
    private readonly approvalService: ApprovalService,
    private readonly telegramNotificationService: TelegramNotificationService,
  ) {}

  async executeWorkflow(
    orgId: string,
    workflowId: string,
    triggerPayload: Record<string, any> = {},
    userId = 'system',
  ) {
    const workflow = await this.prisma.automationWorkflow.findFirst({
      where: { id: workflowId, organisationId: orgId },
    });

    if (!workflow) {
      throw new BadRequestException(`Workflow '${workflowId}' not found in organisation.`);
    }

    if (!workflow.isActive) {
      throw new BadRequestException(`Workflow '${workflow.name}' is currently paused/disabled.`);
    }

    this.logger.log(`Starting execution of workflow '${workflow.name}' (ID: ${workflow.id})`);

    // 1. Create Execution Run
    const execution = await this.prisma.automationExecution.create({
      data: {
        organisationId: orgId,
        workflowId: workflow.id,
        triggerType: workflow.triggerType,
        triggerPayload,
        status: 'running',
        startedAt: new Date(),
      },
    });

    const steps = (workflow.stepsDefinition as unknown as IWorkflowStepDefinition[]) || [];
    let currentStepIndex = 0;
    let finalStatus = 'completed';
    let errorMessage: string | null = null;
    const executionStartTime = Date.now();

    // 2. Sequential / DAG Step Execution
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepStartTime = Date.now();
      this.logger.log(`Executing workflow step: ${step.name} (${step.actionType})`);

      // Evaluate condition gate if defined
      if (step.conditions && step.conditions.length > 0) {
        const passed = this.evaluateConditions(step.conditions, triggerPayload);
        if (!passed) {
          this.logger.log(`Conditions not met for step '${step.name}'. Skipping.`);
          await this.prisma.automationExecutionStep.create({
            data: {
              executionId: execution.id,
              stepKey: step.id,
              actionType: step.actionType,
              status: 'skipped',
              inputPayload: step.params,
              outputPayload: { reason: 'Condition evaluation returned false' },
              durationMs: Date.now() - stepStartTime,
            },
          });
          continue;
        }
      }

      // Handle Human Approval Gated Action
      if (step.actionType === 'request_approval') {
        this.logger.log(`Workflow step '${step.name}' requested Human Approval.`);
        const approval = await this.approvalService.createApproval(orgId, userId, {
          actionType: step.params.actionType || 'workflow_action',
          targetEntity: 'workflow_execution',
          targetEntityId: execution.id,
          proposedPayload: step.params,
          workflowExecutionId: execution.id,
          stepKey: step.id,
        });

        await this.prisma.automationExecutionStep.create({
          data: {
            executionId: execution.id,
            stepKey: step.id,
            actionType: step.actionType,
            status: 'waiting_approval',
            inputPayload: step.params,
            outputPayload: { approvalId: approval.id, status: 'pending_approval' },
            durationMs: Date.now() - stepStartTime,
          },
        });

        finalStatus = 'waiting_approval';
        break; // Pause execution for human review
      }

      // Handle Standard Actions
      try {
        let outputPayload: any = {};

        switch (step.actionType) {
          case 'search_businesses':
            outputPayload = await this.toolRegistry.executeTool('SearchBusinesses', orgId, userId, {
              query: step.params.query || triggerPayload.query || 'businesses',
              limit: step.params.limit || 10,
            });
            break;

          case 'score_lead':
            if (triggerPayload.leadId) {
              outputPayload = await this.toolRegistry.executeTool('ScoreLead', orgId, userId, {
                leadId: triggerPayload.leadId,
              });
            } else {
              outputPayload = { status: 'mock_scored', score: 85 };
            }
            break;

          case 'update_lead':
            if (triggerPayload.leadId) {
              outputPayload = await this.toolRegistry.executeTool('UpdateLead', orgId, userId, {
                leadId: triggerPayload.leadId,
                data: step.params,
              });
            }
            break;

          case 'create_task':
            outputPayload = await this.toolRegistry.executeTool('CreateTask', orgId, userId, {
              title: step.params.title || 'Automated Workflow Follow-up',
              leadId: triggerPayload.leadId,
              dueInHours: step.params.dueInHours || 24,
              priority: step.params.priority || 'medium',
            });
            break;

          case 'send_telegram_alert':
            try {
              await this.telegramNotificationService.dispatchNotification({
                userId,
                organisationId: orgId,
                title: 'Workflow Alert',
                message: step.params.message || `Workflow alert from ${workflow.name}`,
                category: 'task_reminder',
              });
              outputPayload = { delivered: true };
            } catch (tgErr: any) {
              outputPayload = { delivered: false, error: tgErr.message };
            }
            break;

          case 'delay':
            this.logger.log(`Workflow step delay: ${step.params.durationMs || 100}ms`);
            outputPayload = { delayedMs: step.params.durationMs || 100 };
            break;

          default:
            outputPayload = { executed: true, params: step.params };
        }

        await this.prisma.automationExecutionStep.create({
          data: {
            executionId: execution.id,
            stepKey: step.id,
            actionType: step.actionType,
            status: 'completed',
            inputPayload: step.params,
            outputPayload,
            durationMs: Date.now() - stepStartTime,
            startedAt: new Date(stepStartTime),
            completedAt: new Date(),
          },
        });
      } catch (stepErr: any) {
        this.logger.error(`Error in workflow step '${step.name}': ${stepErr.message}`);
        finalStatus = 'failed';
        errorMessage = `Step '${step.name}' failed: ${stepErr.message}`;

        await this.prisma.automationExecutionStep.create({
          data: {
            executionId: execution.id,
            stepKey: step.id,
            actionType: step.actionType,
            status: 'failed',
            inputPayload: step.params,
            errorMessage: stepErr.message,
            durationMs: Date.now() - stepStartTime,
            startedAt: new Date(stepStartTime),
            completedAt: new Date(),
          },
        });
        break;
      }
    }

    const durationMs = Date.now() - executionStartTime;

    // 3. Complete Execution Run
    return this.prisma.automationExecution.update({
      where: { id: execution.id },
      data: {
        status: finalStatus,
        errorMessage,
        durationMs,
        completedAt: finalStatus !== 'running' ? new Date() : null,
      },
      include: {
        stepRuns: true,
        approvals: true,
      },
    });
  }

  private evaluateConditions(conditions: any[], context: Record<string, any>): boolean {
    for (const c of conditions) {
      const val = context[c.field];
      switch (c.operator) {
        case 'greater_than':
          if (!(Number(val) > Number(c.value))) return false;
          break;
        case 'less_than':
          if (!(Number(val) < Number(c.value))) return false;
          break;
        case 'equals':
          if (String(val) !== String(c.value)) return false;
          break;
        case 'not_equals':
          if (String(val) === String(c.value)) return false;
          break;
        case 'contains':
          if (!String(val).toLowerCase().includes(String(c.value).toLowerCase())) return false;
          break;
        case 'is_true':
          if (!Boolean(val)) return false;
          break;
      }
    }
    return true;
  }
}
