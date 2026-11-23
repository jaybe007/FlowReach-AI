import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { CrmModule } from '../crm/crm.module';
import { TelegramModule } from '../telegram/telegram.module';
import { ApprovalsModule } from '../approvals/approvals.module';
import { AgentRegistryService } from './services/agent-registry.service';
import { AgentToolRegistryService } from './services/agent-tool-registry.service';
import { AiMemoryService } from './services/ai-memory.service';
import { AiOrchestratorService } from './services/ai-orchestrator.service';
import { AgentController } from './controllers/agent.controller';

@Module({
  imports: [
    PrismaModule,
    DiscoveryModule,
    CrmModule,
    forwardRef(() => TelegramModule),
    forwardRef(() => ApprovalsModule),
  ],
  controllers: [AgentController],
  providers: [
    AgentRegistryService,
    AgentToolRegistryService,
    AiMemoryService,
    AiOrchestratorService,
  ],
  exports: [
    AgentRegistryService,
    AgentToolRegistryService,
    AiMemoryService,
    AiOrchestratorService,
  ],
})
export class AgentsModule {}
