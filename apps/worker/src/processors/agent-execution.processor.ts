import { Injectable, Logger } from '@nestjs/common';

export interface IAgentExecutionJob {
  action: 'execute_goal' | 'execute_task' | 'retry_step';
  executionId: string;
  organisationId: string;
  userId: string;
  agentKey?: string;
  goal?: string;
  taskId?: string;
  payload?: any;
}

@Injectable()
export class AgentExecutionProcessor {
  private readonly logger = new Logger(AgentExecutionProcessor.name);

  async process(job: { id?: string; data: IAgentExecutionJob }) {
    const { action, executionId, organisationId, userId, agentKey, goal } = job.data;
    this.logger.log(
      `🤖 [AgentExecutionProcessor] Processing job ${job.id || 'direct'} [${action}] for execution ${executionId} in org ${organisationId}`,
    );

    switch (action) {
      case 'execute_goal':
        return this.handleExecuteGoal(executionId, organisationId, userId, agentKey, goal);
      case 'execute_task':
        return this.handleExecuteTask(executionId, job.data.taskId!, job.data.payload);
      case 'retry_step':
        return this.handleRetryStep(executionId, job.data.payload);
      default:
        this.logger.warn(`Unknown agent execution action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async handleExecuteGoal(
    executionId: string,
    organisationId: string,
    userId: string,
    agentKey?: string,
    goal?: string,
  ) {
    this.logger.log(
      `[AgentExecutionProcessor] Executing autonomous agent goal: "${goal}" using agent ${agentKey || 'auto'}`,
    );
    return {
      status: 'completed',
      executionId,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleExecuteTask(executionId: string, taskId: string, payload: any) {
    this.logger.log(`[AgentExecutionProcessor] Executing task ${taskId} for execution ${executionId}`);
    return {
      status: 'completed',
      executionId,
      taskId,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleRetryStep(executionId: string, payload: any) {
    this.logger.log(`[AgentExecutionProcessor] Retrying failed step for execution ${executionId}`);
    return {
      status: 'completed',
      executionId,
      processedAt: new Date().toISOString(),
    };
  }
}
