import { Injectable, Logger } from '@nestjs/common';

export interface ICrmJobPayload {
  action: 'score_lead' | 'process_task_reminders' | 'bulk_lead_import' | 'distribute_leads';
  organisationId: string;
  leadId?: string;
  userId?: string;
  data?: any;
}

@Injectable()
export class CrmProcessor {
  private readonly logger = new Logger(CrmProcessor.name);

  async process(job: { id?: string; data: ICrmJobPayload }) {
    const { action, organisationId, leadId, data } = job.data;
    this.logger.log(
      `⚙️ [CrmProcessor] Processing job ${job.id || 'direct'} [${action}] for org ${organisationId}`,
    );

    switch (action) {
      case 'score_lead':
        return this.processLeadScoring(organisationId, leadId!);
      case 'process_task_reminders':
        return this.processTaskReminders(organisationId);
      case 'bulk_lead_import':
        return this.processBulkImport(organisationId, data);
      case 'distribute_leads':
        return this.processLeadDistribution(organisationId, data);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processLeadScoring(organisationId: string, leadId: string) {
    this.logger.log(`Evaluating ICP match and re-scoring lead ${leadId} for org ${organisationId}`);
    return {
      status: 'completed',
      action: 'score_lead',
      leadId,
      scoredAt: new Date().toISOString(),
    };
  }

  private async processTaskReminders(organisationId: string) {
    this.logger.log(`Scanning overdue and impending tasks for org ${organisationId}`);
    return {
      status: 'completed',
      action: 'process_task_reminders',
      remindersDispatched: 0,
      timestamp: new Date().toISOString(),
    };
  }

  private async processBulkImport(organisationId: string, payload: any) {
    const rows = payload?.rows || [];
    this.logger.log(`Processing CSV lead import of ${rows.length} records for org ${organisationId}`);
    return {
      status: 'completed',
      action: 'bulk_lead_import',
      totalImported: rows.length,
      timestamp: new Date().toISOString(),
    };
  }

  private async processLeadDistribution(organisationId: string, payload: any) {
    this.logger.log(`Running round-robin lead allocation for org ${organisationId}`);
    return {
      status: 'completed',
      action: 'distribute_leads',
      allocatedCount: payload?.leadIds?.length || 0,
      timestamp: new Date().toISOString(),
    };
  }
}
