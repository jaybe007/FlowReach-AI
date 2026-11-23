import { Injectable, Logger } from '@nestjs/common';
import { IEmailJobData } from '@flowreach/shared';

@Injectable()
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: { id?: string; data: IEmailJobData }) {
    this.logger.log(`⚙️ Processing email job ${job.id} for recipient: ${job.data.to}`);
    // Simulate/execute job handling
    return {
      status: 'success',
      processedAt: new Date().toISOString(),
      recipient: job.data.to,
      template: job.data.template,
    };
  }
}
