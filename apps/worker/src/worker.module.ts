import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailProcessor } from './processors/email.processor';
import { AuditProcessor } from './processors/audit.processor';
import { DiscoveryProcessor } from './processors/discovery.processor';
import { CrmProcessor } from './processors/crm.processor';
import { TelegramProcessor } from './processors/telegram.processor';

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
  ],
  exports: [
    EmailProcessor,
    AuditProcessor,
    DiscoveryProcessor,
    CrmProcessor,
    TelegramProcessor,
  ],
})
export class WorkerModule {}
