import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class AuditProcessor {
  private readonly logger = new Logger(AuditProcessor.name);

  async process(job: { id?: string; data: any }) {
    this.logger.log(`⚙️ Processing audit job ${job.id} for action: ${job.data?.action}`);
    return {
      status: 'success',
      processedAt: new Date().toISOString(),
      action: job.data?.action,
    };
  }
}
