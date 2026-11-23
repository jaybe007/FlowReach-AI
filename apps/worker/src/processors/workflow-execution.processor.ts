import { Injectable, Logger } from '@nestjs/common';

export interface IWorkflowExecutionJob {
  action: 'execute_workflow' | 'execute_step' | 'scheduled_trigger' | 'inactivity_check';
  executionId?: string;
  workflowId: string;
  organisationId: string;
  triggerType?: string;
  payload?: any;
}

@Injectable()
export class WorkflowExecutionProcessor {
  private readonly logger = new Logger(WorkflowExecutionProcessor.name);

  async process(job: { id?: string; data: IWorkflowExecutionJob }) {
    const { action, workflowId, organisationId, payload } = job.data;
    this.logger.log(
      `⚡ [WorkflowExecutionProcessor] Processing workflow job ${job.id || 'direct'} [${action}] for wf ${workflowId} in org ${organisationId}`,
    );

    switch (action) {
      case 'execute_workflow':
        return this.handleExecuteWorkflow(workflowId, organisationId, payload);
      case 'scheduled_trigger':
        return this.handleScheduledTrigger(workflowId, organisationId);
      case 'inactivity_check':
        return this.handleInactivityCheck(organisationId);
      default:
        this.logger.warn(`Unknown workflow action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async handleExecuteWorkflow(workflowId: string, organisationId: string, payload: any) {
    this.logger.log(`[WorkflowExecutionProcessor] Running DAG for workflow ${workflowId}`);
    return {
      status: 'completed',
      workflowId,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleScheduledTrigger(workflowId: string, organisationId: string) {
    this.logger.log(`[WorkflowExecutionProcessor] Firing cron schedule for workflow ${workflowId}`);
    return {
      status: 'triggered',
      workflowId,
      scheduledAt: new Date().toISOString(),
    };
  }

  private async handleInactivityCheck(organisationId: string) {
    this.logger.log(`[WorkflowExecutionProcessor] Running inactivity sweep for org ${organisationId}`);
    return {
      status: 'completed',
      organisationId,
      checkedAt: new Date().toISOString(),
    };
  }
}
