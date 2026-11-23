import { Injectable, Logger } from '@nestjs/common';
import { CommunicationChannel } from '@flowreach/shared';

export interface ICommunicationOutreachJob {
  action: 'process_campaign_batch' | 'send_outbound_message' | 'execute_sequence_step';
  organisationId: string;
  campaignId?: string;
  leadId?: string;
  stepNumber?: number;
  channel?: CommunicationChannel;
  recipientAddress?: string;
  payload?: any;
}

@Injectable()
export class CommunicationOutreachProcessor {
  private readonly logger = new Logger(CommunicationOutreachProcessor.name);

  async process(job: { id?: string; data: ICommunicationOutreachJob }) {
    const { action, organisationId, campaignId, channel, recipientAddress } = job.data;
    this.logger.log(
      `📡 [CommunicationOutreachProcessor] Processing job ${job.id || 'direct'} [${action}] in org ${organisationId}`,
    );

    switch (action) {
      case 'process_campaign_batch':
        return this.handleCampaignBatch(organisationId, campaignId!);
      case 'send_outbound_message':
        return this.handleSendOutbound(organisationId, channel!, recipientAddress!, job.data.payload);
      case 'execute_sequence_step':
        return this.handleExecuteSequenceStep(organisationId, campaignId!, job.data.leadId!, job.data.stepNumber!);
      default:
        this.logger.warn(`Unknown communication outreach action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async handleCampaignBatch(organisationId: string, campaignId: string) {
    this.logger.log(
      `[CommunicationOutreachProcessor] Processing outreach batch for campaign ${campaignId} in org ${organisationId}`,
    );
    return {
      status: 'completed',
      campaignId,
      processedAt: new Date().toISOString(),
    };
  }

  private async handleSendOutbound(
    organisationId: string,
    channel: CommunicationChannel,
    recipientAddress: string,
    payload: any,
  ) {
    this.logger.log(
      `[CommunicationOutreachProcessor] Dispatching outbound ${channel} message to ${recipientAddress}`,
    );
    return {
      status: 'completed',
      channel,
      recipientAddress,
      dispatchedAt: new Date().toISOString(),
    };
  }

  private async handleExecuteSequenceStep(
    organisationId: string,
    campaignId: string,
    leadId: string,
    stepNumber: number,
  ) {
    this.logger.log(
      `[CommunicationOutreachProcessor] Executing step ${stepNumber} for lead ${leadId} in campaign ${campaignId}`,
    );
    return {
      status: 'completed',
      campaignId,
      leadId,
      stepNumber,
      executedAt: new Date().toISOString(),
    };
  }
}
