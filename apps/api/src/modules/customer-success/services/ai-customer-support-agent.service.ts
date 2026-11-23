import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';

export interface TicketClassificationResult {
  ticketId: string;
  suggestedCategory: string;
  suggestedPriority: string;
  confidenceScore: number;
  matchedArticles: { id: string; title: string; slug: string }[];
  troubleshootingSteps: string[];
  suggestedDraftReply: string;
}

@Injectable()
export class AiCustomerSupportAgentService {
  private readonly logger = new Logger(AiCustomerSupportAgentService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async classifyAndTriageTicket(
    organisationId: string,
    ticketId: string,
  ): Promise<TicketClassificationResult> {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
      include: {
        customer: true,
        contact: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const text = `${ticket.subject} ${ticket.description}`.toLowerCase();

    let category = 'technical_support';
    let priority = 'medium';

    if (text.includes('crash') || text.includes('down') || text.includes('error 500') || text.includes('outage')) {
      category = 'technical_support';
      priority = 'urgent';
    } else if (text.includes('bug') || text.includes('broken') || text.includes('fails') || text.includes('exception')) {
      category = 'technical_support';
      priority = 'high';
    } else if (text.includes('bill') || text.includes('invoice') || text.includes('payment') || text.includes('charge')) {
      category = 'billing_enquiry';
      priority = 'medium';
    } else if (text.includes('onboarding') || text.includes('setup') || text.includes('sso') || text.includes('domain')) {
      category = 'account_assistance';
      priority = 'medium';
    } else if (text.includes('feature') || text.includes('add') || text.includes('support for')) {
      category = 'feature_request';
      priority = 'low';
    }

    const words = ticket.subject.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const articles = await this.prisma.customerKnowledgeArticle.findMany({
      where: {
        organisationId,
        isPublished: true,
        OR: words.length > 0 ? words.map((w) => ({
          title: { contains: w, mode: 'insensitive' as const },
        })) : undefined,
      },
      take: 3,
      select: { id: true, title: true, slug: true },
    });

    const troubleshootingSteps: string[] = [
      `Verify reported behavior against ${category} diagnostic checklists.`,
      `Inspect application logs around the timestamp of the event.`,
    ];

    if (priority === 'urgent' || priority === 'high') {
      troubleshootingSteps.push('Check external provider status endpoints (OpenAI, Telegram Bot API).');
      troubleshootingSteps.push('Verify network firewall and webhook SSL certificate validity.');
    } else if (category === 'billing_enquiry') {
      troubleshootingSteps.push('Verify payment gateway transaction records.');
    }

    const contactName = ticket.contact ? ticket.contact.firstName : 'Valued Customer';
    const draftReply = `Hello ${contactName},\n\nThank you for contacting FlowReach AI Support. We have received your inquiry regarding "${ticket.subject}".\n\nOur engineering team is actively investigating. If this is an urgent service disruption, please verify your network configuration while we examine server logs.\n\nBest regards,\nFlowReach AI Customer Support`;

    await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: {
        aiClassification: {
          category,
          priority,
          confidence: 85,
        },
        aiSuggestedResponse: draftReply,
      },
    });

    return {
      ticketId,
      suggestedCategory: category,
      suggestedPriority: priority,
      confidenceScore: 85,
      matchedArticles: articles,
      troubleshootingSteps,
      suggestedDraftReply: draftReply,
    };
  }
}
