import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Controllers
import { PipelinesController } from './pipelines/pipelines.controller';
import { LeadsController } from './leads/leads.controller';
import { ContactsController } from './contacts/contacts.controller';
import { ScoringController } from './scoring/scoring.controller';
import { TasksController } from './tasks/tasks.controller';
import { TimelineController } from './timeline/timeline.controller';
import { AiAssistantController } from './ai-assistant/ai-assistant.controller';
import { CrmDeduplicationController } from './deduplication/crm-deduplication.controller';
import { CrmAnalyticsController } from './analytics/crm-analytics.controller';
import { DocumentsController } from './documents/documents.controller';

// Services
import { PipelinesService } from './pipelines/pipelines.service';
import { LeadsService } from './leads/leads.service';
import { ContactsService } from './contacts/contacts.service';
import { ScoringService } from './scoring/scoring.service';
import { TasksService } from './tasks/tasks.service';
import { TimelineService } from './timeline/timeline.service';
import { AiAssistantService } from './ai-assistant/ai-assistant.service';
import { CrmDeduplicationService } from './deduplication/crm-deduplication.service';
import { CrmAnalyticsService } from './analytics/crm-analytics.service';
import { DocumentsService } from './documents/documents.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [
    PipelinesController,
    LeadsController,
    ContactsController,
    ScoringController,
    TasksController,
    TimelineController,
    AiAssistantController,
    CrmDeduplicationController,
    CrmAnalyticsController,
    DocumentsController,
  ],
  providers: [
    PipelinesService,
    LeadsService,
    ContactsService,
    ScoringService,
    TasksService,
    TimelineService,
    AiAssistantService,
    CrmDeduplicationService,
    CrmAnalyticsService,
    DocumentsService,
  ],
  exports: [
    PipelinesService,
    LeadsService,
    ContactsService,
    ScoringService,
    TasksService,
    TimelineService,
    AiAssistantService,
    CrmDeduplicationService,
    CrmAnalyticsService,
    DocumentsService,
  ],
})
export class CrmModule {}
