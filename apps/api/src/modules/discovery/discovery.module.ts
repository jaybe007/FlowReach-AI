import { Module } from '@nestjs/common';
import { DiscoveryService } from './discovery.service';
import { DiscoveryController } from './discovery.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { ProvidersModule } from '../providers/providers.module';
import { AiInterpreterModule } from '../ai-interpreter/ai-interpreter.module';
import { EnrichmentModule } from '../enrichment/enrichment.module';
import { DeduplicationModule } from '../deduplication/deduplication.module';
import { QueuesModule } from '../queues/queues.module';

@Module({
  imports: [
    PrismaModule,
    ProvidersModule,
    AiInterpreterModule,
    EnrichmentModule,
    DeduplicationModule,
    QueuesModule,
  ],
  controllers: [DiscoveryController],
  providers: [DiscoveryService],
  exports: [DiscoveryService],
})
export class DiscoveryModule {}
