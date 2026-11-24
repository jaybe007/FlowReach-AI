import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { EmailModule } from './modules/email/email.module';
import { AuditModule } from './modules/audit/audit.module';
import { QueuesModule } from './modules/queues/queues.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { MembersModule } from './modules/members/members.module';
import { RolesModule } from './modules/roles/roles.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { LocationsModule } from './modules/locations/locations.module';
import { ProvidersModule } from './modules/providers/providers.module';
import { AiInterpreterModule } from './modules/ai-interpreter/ai-interpreter.module';
import { EnrichmentModule } from './modules/enrichment/enrichment.module';
import { DeduplicationModule } from './modules/deduplication/deduplication.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { CrmModule } from './modules/crm/crm.module';
import { TelegramModule } from './modules/telegram/telegram.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AgentsModule } from './modules/agents/agents.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';
import { CommunicationModule } from './modules/communication/communication.module';
import { SalesModule } from './modules/sales/sales.module';
import { CustomerSuccessModule } from './modules/customer-success/customer-success.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { BillingModule } from './modules/billing/billing.module';
import { SecurityModule } from './modules/security/security.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { OperationsModule } from './modules/operations/operations.module';
import { MobileModule } from './modules/mobile/mobile.module';
import { IntelligenceModule } from './modules/intelligence/intelligence.module';
import { RevenueGrowthModule } from './modules/revenue-growth/revenue-growth.module';
import { GlobalSaasModule } from './modules/global-saas/global-saas.module';
import { SupportModule } from './modules/support/support.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    EmailModule,
    AuditModule,
    QueuesModule,
    HealthModule,
    AuthModule,
    UsersModule,
    OrganisationsModule,
    MembersModule,
    RolesModule,
    CategoriesModule,
    LocationsModule,
    ProvidersModule,
    AiInterpreterModule,
    EnrichmentModule,
    DeduplicationModule,
    DiscoveryModule,
    CrmModule,
    TelegramModule,
    ApprovalsModule,
    AgentsModule,
    WorkflowsModule,
    CommunicationModule,
    SalesModule,
    CustomerSuccessModule,
    AnalyticsModule,
    BillingModule,
    SecurityModule,
    IntegrationsModule,
    OperationsModule,
    MobileModule,
    IntelligenceModule,
    RevenueGrowthModule,
    GlobalSaasModule,
    SupportModule,
  ],
})
export class AppModule {}
