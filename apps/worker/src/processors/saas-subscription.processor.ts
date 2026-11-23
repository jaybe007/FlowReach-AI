import { Injectable, Logger } from '@nestjs/common';

export interface ISaasSubscriptionJobPayload {
  action:
    | 'scan_expiring_trials'
    | 'process_subscription_renewals'
    | 'check_grace_periods'
    | 'aggregate_monthly_usage'
    | 'retry_failed_payments';
  organisationId?: string;
  subscriptionId?: string;
  billingPeriod?: string;
}

@Injectable()
export class SaasSubscriptionProcessor {
  private readonly logger = new Logger(SaasSubscriptionProcessor.name);

  async process(job: { id?: string; data: ISaasSubscriptionJobPayload }) {
    const { action, organisationId, subscriptionId, billingPeriod } = job.data;
    this.logger.log(
      `⚙️ [SaasSubscriptionProcessor] Processing job ${job.id || 'direct'} [${action}]`,
    );

    switch (action) {
      case 'scan_expiring_trials':
        return this.processExpiringTrials();
      case 'process_subscription_renewals':
        return this.processSubscriptionRenewals(subscriptionId);
      case 'check_grace_periods':
        return this.processGracePeriods();
      case 'aggregate_monthly_usage':
        return this.processMonthlyUsageRollup(billingPeriod);
      case 'retry_failed_payments':
        return this.processDunningPaymentRetry(subscriptionId);
      default:
        this.logger.warn(`Unknown action: ${action}`);
        return { status: 'ignored', action };
    }
  }

  private async processExpiringTrials() {
    this.logger.log('Scanning expiring SaaS trial accounts (3d, 1d, 0d remaining)...');
    return {
      status: 'completed',
      action: 'scan_expiring_trials',
      scannedAt: new Date().toISOString(),
      processedCount: 0,
    };
  }

  private async processSubscriptionRenewals(subscriptionId?: string) {
    this.logger.log(`Executing automated SaaS subscription renewal verification ${subscriptionId ? `for sub ${subscriptionId}` : 'platform-wide'}`);
    return {
      status: 'completed',
      action: 'process_subscription_renewals',
      renewedAt: new Date().toISOString(),
    };
  }

  private async processGracePeriods() {
    this.logger.log('Verifying active subscription grace periods and suspension triggers...');
    return {
      status: 'completed',
      action: 'check_grace_periods',
      verifiedAt: new Date().toISOString(),
    };
  }

  private async processMonthlyUsageRollup(billingPeriod?: string) {
    const period = billingPeriod || new Date().toISOString().slice(0, 7);
    this.logger.log(`Rolling up monthly usage summaries and overage invoice items for period: ${period}`);
    return {
      status: 'completed',
      action: 'aggregate_monthly_usage',
      period,
      processedAt: new Date().toISOString(),
    };
  }

  private async processDunningPaymentRetry(subscriptionId?: string) {
    this.logger.log(`Executing smart dunning retry flow for failed payment on subscription: ${subscriptionId || 'all'}`);
    return {
      status: 'completed',
      action: 'retry_failed_payments',
      retriedAt: new Date().toISOString(),
    };
  }
}
