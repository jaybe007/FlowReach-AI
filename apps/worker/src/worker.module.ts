import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailProcessor } from './processors/email.processor';
import { AuditProcessor } from './processors/audit.processor';
import { DiscoveryProcessor } from './processors/discovery.processor';
import { CrmProcessor } from './processors/crm.processor';
import { TelegramProcessor } from './processors/telegram.processor';
import { AgentExecutionProcessor } from './processors/agent-execution.processor';
import { WorkflowExecutionProcessor } from './processors/workflow-execution.processor';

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
  ],
  exports: [
    EmailProcessor,
    AuditProcessor,
    DiscoveryProcessor,
    CrmProcessor,
    TelegramProcessor,
    AgentExecutionProcessor,
    WorkflowExecutionProcessor,
  ],
})
export class WorkerModule {}
