import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MultichannelDispatcherService } from './multichannel-dispatcher.service';
import { MarketingRecipientService } from './marketing-recipient.service';
import { PrismaService } from '../../../prisma/prisma.service';

export interface QueueJobPayload {
  jobId: string;
  type: 'prepare_recipients' | 'dispatch_recipient' | 'dispatch_campaign_batch' | 'track_event';
  organisationId: string;
  campaignId?: string;
  recipientId?: string;
  payload?: any;
}

@Injectable()
export class MarketingQueueService {
  private readonly logger = new Logger(MarketingQueueService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly dispatcherService: MultichannelDispatcherService,
    private readonly recipientService: MarketingRecipientService,
  ) {}

  /**
   * Enqueue campaign recipient preparation job
   */
  async enqueueRecipientPreparation(organisationId: string, campaignId: string) {
    const jobId = `prepare_${campaignId}_${Date.now()}`;
    this.logger.log(`[MarketingQueue] Enqueueing recipient preparation for campaign: ${campaignId}`);

    // Asynchronous worker execution (or background queue execution in Redis)
    setImmediate(async () => {
      try {
        await this.recipientService.prepareCampaignRecipients(organisationId, campaignId);
      } catch (err: any) {
        this.logger.error(`[MarketingQueue] Failed recipient preparation job ${jobId}: ${err.message}`);
      }
    });

    return {
      jobId,
      status: 'queued',
      type: 'prepare_recipients',
    };
  }

  /**
   * Enqueue batch dispatch for a running campaign
   */
  async enqueueCampaignBatchDispatch(organisationId: string, campaignId: string, batchLimit: number = 100) {
    const jobId = `dispatch_${campaignId}_${Date.now()}`;
    this.logger.log(`[MarketingQueue] Enqueueing batch dispatch for campaign: ${campaignId} (limit: ${batchLimit})`);

    setImmediate(async () => {
      try {
        await this.dispatcherService.dispatchCampaignBatch(organisationId, campaignId, batchLimit);
      } catch (err: any) {
        this.logger.error(`[MarketingQueue] Failed batch dispatch job ${jobId}: ${err.message}`);
      }
    });

    return {
      jobId,
      status: 'queued',
      type: 'dispatch_campaign_batch',
    };
  }

  /**
   * Enqueue single message dispatch
   */
  async enqueueSingleDispatch(organisationId: string, recipientId: string) {
    const jobId = `dispatch_rec_${recipientId}_${Date.now()}`;

    setImmediate(async () => {
      try {
        await this.dispatcherService.dispatchRecipient(organisationId, recipientId);
      } catch (err: any) {
        this.logger.error(`[MarketingQueue] Failed single dispatch job ${jobId}: ${err.message}`);
      }
    });

    return {
      jobId,
      status: 'queued',
      type: 'dispatch_recipient',
    };
  }
}
