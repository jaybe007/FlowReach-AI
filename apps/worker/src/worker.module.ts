import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailProcessor } from './processors/email.processor';
import { AuditProcessor } from './processors/audit.processor';
import { DiscoveryProcessor } from './processors/discovery.processor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
  ],
  providers: [EmailProcessor, AuditProcessor, DiscoveryProcessor],
  exports: [EmailProcessor, AuditProcessor, DiscoveryProcessor],
})
export class WorkerModule {}
