import { Injectable, Logger } from '@nestjs/common';

export interface ISalesOpportunityJobPayload {
  action: 'assess_deal_strategy' | 'check_deal_inactivity' | 'sync_forecast_snapshot' | 'send_closing_onboarding_notice';
  organisationId: string;
  opportunityId?: string;
  pipelineId?: string;
  data?: any;
}

@Injectable()
export class SalesOpportunityProcessor {
  private readonly logger = new Logger(SalesOpportunityProcessor.name);

  async process(job: { id?: string; data: ISalesOpportunityJobPayload }) {
    const { action, organisationId, opportunityId, pipelineId, data } = job.data;
    this.logger.log(
      `⚙️ [SalesOpportunityProcessor] Processing job ${job.id || 'direct'} [${action}] for org ${organisationId}`,
    );

    switch (action) {
      case 'assess_deal_strategy':
        return this.processDealStrategyAssessment(organisationId, opportunityId!);
      case 'check_deal_inactivity':
        return this.processInactivityScan(organisationId);
      case 'sync_forecast_snapshot':
        return this.processForecastSnapshot(organisationId, pipelineId!);
      case 'send_closing_onboarding_notice':
        return this.processClosingNotice(organisationId, opportunityId!, data);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processDealStrategyAssessment(organisationId: string, opportunityId: string) {
    this.logger.log(`Evaluating deal strategy & objection risks for opportunity ${opportunityId} in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'assess_deal_strategy',
      opportunityId,
      assessedAt: new Date().toISOString(),
    };
  }

  private async processInactivityScan(organisationId: string) {
    this.logger.log(`Scanning opportunities for inactivity (>14 days) in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'check_deal_inactivity',
      scannedAt: new Date().toISOString(),
    };
  }

  private async processForecastSnapshot(organisationId: string, pipelineId: string) {
    this.logger.log(`Generating periodic revenue forecast snapshot for pipeline ${pipelineId} in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'sync_forecast_snapshot',
      pipelineId,
      capturedAt: new Date().toISOString(),
    };
  }

  private async processClosingNotice(organisationId: string, opportunityId: string, data: any) {
    this.logger.log(`Dispatching onboarding kick-off notice for closed-won deal ${opportunityId}`);
    return {
      status: 'completed',
      action: 'send_closing_onboarding_notice',
      opportunityId,
      notifiedAt: new Date().toISOString(),
    };
  }
}
