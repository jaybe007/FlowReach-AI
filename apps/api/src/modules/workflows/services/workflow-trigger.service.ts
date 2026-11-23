import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { WorkflowEngineService } from './workflow-engine.service';

@Injectable()
export class WorkflowTriggerService {
  private readonly logger = new Logger(WorkflowTriggerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workflowEngine: WorkflowEngineService,
  ) {}

  async dispatchTrigger(
    orgId: string,
    triggerType: string,
    payload: Record<string, any>,
    userId = 'system',
  ) {
    this.logger.log(`Dispatching event trigger '${triggerType}' for organisation ${orgId}`);

    // Find active workflows matching triggerType for this tenant
    const matchingWorkflows = await this.prisma.automationWorkflow.findMany({
      where: {
        organisationId: orgId,
        triggerType,
        isActive: true,
      },
    });

    this.logger.log(`Found ${matchingWorkflows.length} active workflows matching '${triggerType}'`);

    const executionResults = [];
    for (const wf of matchingWorkflows) {
      try {
        const res = await this.workflowEngine.executeWorkflow(orgId, wf.id, payload, userId);
        executionResults.push({ workflowId: wf.id, status: res.status });
      } catch (err: any) {
        this.logger.error(`Error triggering workflow ${wf.id}: ${err.message}`);
        executionResults.push({ workflowId: wf.id, status: 'failed', error: err.message });
      }
    }

    return executionResults;
  }
}
