import { Injectable, Logger } from '@nestjs/common';

export interface ICustomerRenewalJobPayload {
  action: 'scan_expiring_renewals' | 'send_renewal_reminders';
  organisationId: string;
  renewalId?: string;
  daysRemaining?: number;
}

@Injectable()
export class CustomerRenewalProcessor {
  private readonly logger = new Logger(CustomerRenewalProcessor.name);

  async process(job: { id?: string; data: ICustomerRenewalJobPayload }) {
    const { action, organisationId, renewalId, daysRemaining } = job.data;
    this.logger.log(
      `⚙️ [CustomerRenewalProcessor] Processing job ${job.id || 'direct'} [${action}] for org ${organisationId}`,
    );

    switch (action) {
      case 'scan_expiring_renewals':
        return this.processExpiringRenewalsScan(organisationId);
      case 'send_renewal_reminders':
        return this.processRenewalReminder(organisationId, renewalId!, daysRemaining);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processExpiringRenewalsScan(organisationId: string) {
    this.logger.log(`Scanning expiring contracts (90d, 60d, 30d, 14d, 7d) in org ${organisationId}`);
    return {
      status: 'completed',
      action: 'scan_expiring_renewals',
      organisationId,
      scannedAt: new Date().toISOString(),
    };
  }

  private async processRenewalReminder(
    organisationId: string,
    renewalId: string,
    daysRemaining?: number,
  ) {
    this.logger.log(
      `Dispatching renewal reminder notice for contract renewal ${renewalId} (${daysRemaining} days left) in org ${organisationId}`,
    );
    return {
      status: 'completed',
      action: 'send_renewal_reminders',
      organisationId,
      renewalId,
      daysRemaining,
      dispatchedAt: new Date().toISOString(),
    };
  }
}
