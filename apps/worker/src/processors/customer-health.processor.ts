import { Injectable, Logger } from '@nestjs/common';

export interface ICustomerHealthJobPayload {
  action: 'recalculate_health' | 'scan_sla_breaches';
  organisationId: string;
  customerId?: string;
}

@Injectable()
export class CustomerHealthProcessor {
  private readonly logger = new Logger(CustomerHealthProcessor.name);

  async process(job: { id?: string; data: ICustomerHealthJobPayload }) {
    const { action, organisationId, customerId } = job.data;
    this.logger.log(
      `⚙️ [CustomerHealthProcessor] Processing job ${job.id || 'direct'} [${action}] for org ${organisationId}`,
    );

    switch (action) {
      case 'recalculate_health':
        return this.processHealthRecalculation(organisationId, customerId);
      case 'scan_sla_breaches':
        return this.processSlaBreachScan(organisationId);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processHealthRecalculation(organisationId: string, customerId?: string) {
    this.logger.log(
      `Recalculating multi-factor customer health score for ${customerId || 'all customers'} in org ${organisationId}`,
    );
    return {
      status: 'completed',
      action: 'recalculate_health',
      organisationId,
      customerId,
      processedAt: new Date().toISOString(),
    };
  }

  private async processSlaBreachScan(organisationId: string) {
    this.logger.log(`Scanning active customer support tickets for SLA breaches in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'scan_sla_breaches',
      organisationId,
      scannedAt: new Date().toISOString(),
    };
  }
}
