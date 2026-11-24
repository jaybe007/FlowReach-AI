import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';

// Controllers
import { SupportController } from './controllers/support.controller';

// Services
import { SupportDepartmentService } from './services/support-department.service';
import { TicketManagementService } from './services/ticket-management.service';
import { TicketAssignmentService } from './services/ticket-assignment.service';
import { AiSupportHelpdeskService } from './services/ai-support-helpdesk.service';
import { KnowledgeBaseService } from './services/knowledge-base.service';
import { CustomerPortalSupportService } from './services/customer-portal-support.service';
import { OmnichannelConversationService } from './services/omnichannel-conversation.service';
import { LivechatWidgetService } from './services/livechat-widget.service';
import { SupportSlaService } from './services/support-sla.service';
import { CustomerSatisfactionService } from './services/customer-satisfaction.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [SupportController],
  providers: [
    SupportDepartmentService,
    TicketManagementService,
    TicketAssignmentService,
    AiSupportHelpdeskService,
    KnowledgeBaseService,
    CustomerPortalSupportService,
    OmnichannelConversationService,
    LivechatWidgetService,
    SupportSlaService,
    CustomerSatisfactionService,
  ],
  exports: [
    SupportDepartmentService,
    TicketManagementService,
    TicketAssignmentService,
    AiSupportHelpdeskService,
    KnowledgeBaseService,
    CustomerPortalSupportService,
    OmnichannelConversationService,
    LivechatWidgetService,
    SupportSlaService,
    CustomerSatisfactionService,
  ],
})
export class SupportModule {}
