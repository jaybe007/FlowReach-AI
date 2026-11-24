import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailProcessor } from './processors/email.processor';
import { AuditProcessor } from './processors/audit.processor';
import { DiscoveryProcessor } from './processors/discovery.processor';
import { CrmProcessor } from './processors/crm.processor';
import { TelegramProcessor } from './processors/telegram.processor';
import { AgentExecutionProcessor } from './processors/agent-execution.processor';
import { WorkflowExecutionProcessor } from './processors/workflow-execution.processor';
import { CommunicationOutreachProcessor } from './processors/communication-outreach.processor';
import { CommunicationInboundProcessor } from './processors/communication-inbound.processor';
import { SalesOpportunityProcessor } from './processors/sales-opportunity.processor';
import { SalesProposalProcessor } from './processors/sales-proposal.processor';
import { CustomerHealthProcessor } from './processors/customer-health.processor';
import { CustomerRenewalProcessor } from './processors/customer-renewal.processor';
import { AnalyticsAggregationProcessor } from './processors/analytics-aggregation.processor';
import { SaasSubscriptionProcessor } from './processors/saas-subscription.processor';
import { SecurityThreatMonitorProcessor } from './processors/security-threat-monitor.processor';
import { WebhookDeliveryProcessor } from './processors/webhook-delivery.processor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
  ],
  providers: [
    EmailProcessor,
    AuditProcessor,
    DiscoveryProcessor,
    CrmProcessor,
    TelegramProcessor,
    AgentExecutionProcessor,
    WorkflowExecutionProcessor,
    CommunicationOutreachProcessor,
    CommunicationInboundProcessor,
    SalesOpportunityProcessor,
    SalesProposalProcessor,
    CustomerHealthProcessor,
    CustomerRenewalProcessor,
    AnalyticsAggregationProcessor,
    SaasSubscriptionProcessor,
    SecurityThreatMonitorProcessor,
    WebhookDeliveryProcessor,
  ],
  exports: [
    EmailProcessor,
    AuditProcessor,
    DiscoveryProcessor,
    CrmProcessor,
    TelegramProcessor,
    AgentExecutionProcessor,
    WorkflowExecutionProcessor,
    CommunicationOutreachProcessor,
    CommunicationInboundProcessor,
    SalesOpportunityProcessor,
    SalesProposalProcessor,
    CustomerHealthProcessor,
    CustomerRenewalProcessor,
    AnalyticsAggregationProcessor,
    SaasSubscriptionProcessor,
    SecurityThreatMonitorProcessor,
    WebhookDeliveryProcessor,
  ],
})
export class WorkerModule {}
