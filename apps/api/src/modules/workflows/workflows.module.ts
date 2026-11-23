import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AgentsModule } from '../agents/agents.module';
import { ApprovalsModule } from '../approvals/approvals.module';
import { TelegramModule } from '../telegram/telegram.module';
import { WorkflowService } from './services/workflow.service';
import { WorkflowEngineService } from './services/workflow-engine.service';
import { WorkflowTriggerService } from './services/workflow-trigger.service';
import { WorkflowController } from './controllers/workflow.controller';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => AgentsModule),
    forwardRef(() => ApprovalsModule),
    forwardRef(() => TelegramModule),
  ],
  controllers: [WorkflowController],
  providers: [WorkflowService, WorkflowEngineService, WorkflowTriggerService],
  exports: [WorkflowService, WorkflowEngineService, WorkflowTriggerService],
})
export class WorkflowsModule {}
