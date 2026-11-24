import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';

// Controllers
import { OpenApiV1Controller } from './controllers/open-api-v1.controller';
import { OAuthServerController } from './controllers/oauth-server.controller';
import { DeveloperPortalController } from './controllers/developer-portal.controller';
import { WebhookManagementController } from './controllers/webhook-management.controller';
import { IntegrationMarketplaceController } from './controllers/integration-marketplace.controller';
import { IntegrationSyncController } from './controllers/integration-sync.controller';
import { EnterpriseIntegrationHubController } from './controllers/enterprise-integration-hub.controller';

// Services
import { ApiKeyService } from './services/api-key.service';
import { OAuthServerService } from './services/oauth-server.service';
import { ApiUsageMeterService } from './services/api-usage-meter.service';
import { OpenApiResourceService } from './services/open-api-resource.service';
import { WebhookManagementService } from './services/webhook-management.service';
import { ConnectorRegistryService } from './services/connector-registry.service';
import { IntegrationMarketplaceService } from './services/integration-marketplace.service';
import { DataSynchronisationService } from './services/data-synchronisation.service';
import { EnterpriseIntegrationHubService } from './services/enterprise-integration-hub.service';
import { OAuthClientManagerService } from './services/oauth-client-manager.service';
import { IntelligentSyncEngineService } from './services/intelligent-sync-engine.service';
import { InboundWebhookService } from './services/inbound-webhook.service';
import { AiIntegrationAssistantService } from './services/ai-integration-assistant.service';
import { IntegrationAgentToolsService } from './services/integration-agent-tools.service';
import { IntegrationGovernanceService } from './services/integration-governance.service';
import { IntegrationUsageBillingService } from './services/integration-usage-billing.service';

// Connectors
import { HubSpotConnector } from './connectors/hubspot.connector';
import { SlackConnector } from './connectors/slack.connector';
import { GoogleWorkspaceConnector } from './connectors/google-workspace.connector';
import { GenericWebhookConnector } from './connectors/generic-webhook.connector';
import { SalesforceConnector } from './connectors/salesforce.connector';
import { ShopifyConnector } from './connectors/shopify.connector';
import { JiraConnector } from './connectors/jira.connector';
import { TwilioConnector } from './connectors/twilio.connector';
import { MailchimpConnector } from './connectors/mailchimp.connector';
import { QuickBooksConnector } from './connectors/quickbooks.connector';

// Guards & Interceptors
import { OpenApiAuthGuard } from './guards/open-api-auth.guard';
import { RequireScopesGuard } from './guards/require-scopes.guard';
import { ApiUsageInterceptor } from './interceptors/api-usage.interceptor';

@Module({
  imports: [PrismaModule],
  controllers: [
    OpenApiV1Controller,
    OAuthServerController,
    DeveloperPortalController,
    WebhookManagementController,
    IntegrationMarketplaceController,
    IntegrationSyncController,
    EnterpriseIntegrationHubController,
  ],
  providers: [
    ApiKeyService,
    OAuthServerService,
    ApiUsageMeterService,
    OpenApiResourceService,
    WebhookManagementService,
    ConnectorRegistryService,
    IntegrationMarketplaceService,
    DataSynchronisationService,
    EnterpriseIntegrationHubService,
    OAuthClientManagerService,
    IntelligentSyncEngineService,
    InboundWebhookService,
    AiIntegrationAssistantService,
    IntegrationAgentToolsService,
    IntegrationGovernanceService,
    IntegrationUsageBillingService,
    // Connectors
    HubSpotConnector,
    SlackConnector,
    GoogleWorkspaceConnector,
    GenericWebhookConnector,
    SalesforceConnector,
    ShopifyConnector,
    JiraConnector,
    TwilioConnector,
    MailchimpConnector,
    QuickBooksConnector,
    // Guards & Interceptors
    OpenApiAuthGuard,
    RequireScopesGuard,
    ApiUsageInterceptor,
  ],
  exports: [
    ApiKeyService,
    OAuthServerService,
    ApiUsageMeterService,
    OpenApiResourceService,
    WebhookManagementService,
    ConnectorRegistryService,
    IntegrationMarketplaceService,
    DataSynchronisationService,
    EnterpriseIntegrationHubService,
    OAuthClientManagerService,
    IntelligentSyncEngineService,
    InboundWebhookService,
    AiIntegrationAssistantService,
    IntegrationAgentToolsService,
    IntegrationGovernanceService,
    IntegrationUsageBillingService,
  ],
})
export class IntegrationsModule {}
