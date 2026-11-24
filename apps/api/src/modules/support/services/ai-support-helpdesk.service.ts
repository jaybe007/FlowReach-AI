import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  UpdateSupportAiConfigDto,
  GenerateAiClassificationDto,
  GenerateAiResponseDraftDto,
} from '../dto/support.dto';
import {
  SUPPORT_AI_AUTONOMY_MODE,
  SUPPORT_AI_TONE,
  SUPPORT_SECURITY_GUARDRAILS,
} from '@flowreach/shared';

@Injectable()
export class AiSupportHelpdeskService {
  private readonly logger = new Logger(AiSupportHelpdeskService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  // ==========================================
  // Tenant AI Config & Emergency Shutoff
  // ==========================================

  async getOrCreateAiConfig(organisationId: string) {
    let config = await this.prisma.supportAiConfig.findUnique({
      where: { organisationId },
    });

    if (!config) {
      config = await this.prisma.supportAiConfig.create({
        data: {
          organisationId,
          autonomyMode: SUPPORT_AI_AUTONOMY_MODE.MODE_A, // Default safe mode: human assisted
          responseTone: SUPPORT_AI_TONE.PROFESSIONAL,
          confidenceThreshold: 0.85,
          autoEscalateUrgent: true,
          emergencyShutoff: false,
          allowedCategories: ['general_inquiry', 'account_navigation', 'onboarding'],
          restrictedKeywords: ['refund', 'credit card', 'password', 'delete my data', 'lawyer', 'sue'],
        },
      });
    }

    return config;
  }

  async updateAiConfig(organisationId: string, dto: UpdateSupportAiConfigDto) {
    await this.getOrCreateAiConfig(organisationId);

    return this.prisma.supportAiConfig.update({
      where: { organisationId },
      data: {
        ...(dto.autonomyMode ? { autonomyMode: dto.autonomyMode } : {}),
        ...(dto.responseTone ? { responseTone: dto.responseTone } : {}),
        ...(dto.confidenceThreshold !== undefined ? { confidenceThreshold: dto.confidenceThreshold } : {}),
        ...(dto.autoEscalateUrgent !== undefined ? { autoEscalateUrgent: dto.autoEscalateUrgent } : {}),
        ...(dto.emergencyShutoff !== undefined ? { emergencyShutoff: dto.emergencyShutoff } : {}),
        ...(dto.allowedCategories ? { allowedCategories: dto.allowedCategories } : {}),
        ...(dto.restrictedKeywords ? { restrictedKeywords: dto.restrictedKeywords } : {}),
      },
    });
  }

  async setEmergencyShutoff(organisationId: string, shutoff: boolean, reason?: string) {
    this.logger.warn(
      `Emergency shutoff for organisation ${organisationId} set to ${shutoff}. Reason: ${reason || 'Operator manual intervention'}`,
    );

    return this.prisma.supportAiConfig.upsert({
      where: { organisationId },
      create: {
        organisationId,
        emergencyShutoff: shutoff,
        autonomyMode: SUPPORT_AI_AUTONOMY_MODE.MODE_A,
      },
      update: {
        emergencyShutoff: shutoff,
      },
    });
  }

  // ==========================================
  // AI Classification & Sentiment Analysis
  // ==========================================

  async classifyTicket(dto: GenerateAiClassificationDto) {
    const text = `${dto.subject} ${dto.description}`.toLowerCase();

    let category = 'general_inquiry';
    let priority = 'medium';
    let sentiment: 'positive' | 'neutral' | 'negative' | 'frustrated' = 'neutral';
    let confidenceScore = 0.88;
    const suggestedTags: string[] = [];

    // Sentiment heuristics
    if (
      text.includes('urgent') ||
      text.includes('angry') ||
      text.includes('terrible') ||
      text.includes('unacceptable') ||
      text.includes('furious') ||
      text.includes('broken immediately')
    ) {
      sentiment = 'frustrated';
    } else if (text.includes('error') || text.includes('not working') || text.includes('failed') || text.includes('bug')) {
      sentiment = 'negative';
    } else if (text.includes('thank') || text.includes('great') || text.includes('appreciate') || text.includes('helpful')) {
      sentiment = 'positive';
    }

    // Category & Priority
    if (text.includes('outage') || text.includes('crash') || text.includes('500 server error') || text.includes('data loss')) {
      category = 'technical_support';
      priority = 'urgent';
      confidenceScore = 0.96;
      suggestedTags.push('critical-incident', 'infrastructure');
    } else if (text.includes('bug') || text.includes('broken') || text.includes('exception') || text.includes('api fail')) {
      category = 'technical_support';
      priority = 'high';
      confidenceScore = 0.92;
      suggestedTags.push('bug', 'diagnostics');
    } else if (text.includes('invoice') || text.includes('bill') || text.includes('charge') || text.includes('payment') || text.includes('subscription')) {
      category = 'billing_enquiry';
      priority = 'medium';
      confidenceScore = 0.94;
      suggestedTags.push('billing', 'finance');
    } else if (text.includes('feature') || text.includes('integration') || text.includes('would like to request') || text.includes('enhancement')) {
      category = 'feature_request';
      priority = 'low';
      confidenceScore = 0.89;
      suggestedTags.push('product-feedback');
    } else if (text.includes('password') || text.includes('login') || text.includes('sso') || text.includes('2fa') || text.includes('lockout')) {
      category = 'account_access';
      priority = 'high';
      confidenceScore = 0.93;
      suggestedTags.push('security', 'authentication');
    }

    const summary = `${priority.toUpperCase()} priority ${category.replace('_', ' ')}: ${dto.subject.substring(0, 60)}`;

    return {
      category,
      priority,
      sentiment,
      confidenceScore,
      suggestedTags,
      summary,
    };
  }

  // ==========================================
  // AI Response Generation & Safety Guardrails
  // ==========================================

  async generateResponseDraft(organisationId: string, dto: GenerateAiResponseDraftDto) {
    const config = await this.getOrCreateAiConfig(organisationId);

    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: dto.ticketId, organisationId },
      include: {
        customer: true,
        contact: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${dto.ticketId} not found`);
    }

    const targetTone = dto.tone || config.responseTone || SUPPORT_AI_TONE.PROFESSIONAL;
    const lowerText = `${ticket.subject} ${ticket.description}`.toLowerCase();

    // Guardrail Check: Restricted Keywords & Forbidden Actions
    const restrictedKeywords = (config.restrictedKeywords as string[]) || [];
    const matchedRestricted = restrictedKeywords.filter((kw) => lowerText.includes(kw.toLowerCase()));

    const forbiddenActions = SUPPORT_SECURITY_GUARDRAILS.FORBIDDEN_AI_ACTIONS.filter((act) =>
      lowerText.includes(act.replace('_', ' ')),
    );

    const hasSecurityRisk = matchedRestricted.length > 0 || forbiddenActions.length > 0;

    // Search knowledge base for grounding
    const articles = await this.prisma.customerKnowledgeArticle.findMany({
      where: {
        organisationId,
        isPublished: true,
      },
      take: 3,
    });

    let draftResponse = '';
    const customerName = ticket.contact
      ? `${ticket.contact.firstName}`
      : ticket.customer?.companyName || 'Valued Customer';

    // Tone-tailored greeting and body
    if (targetTone === SUPPORT_AI_TONE.FRIENDLY) {
      draftResponse = `Hi ${customerName}! 👋\n\nThanks for reaching out to us. We understand how important this is for your team and we're on it.\n\n`;
    } else if (targetTone === SUPPORT_AI_TONE.TECHNICAL) {
      draftResponse = `Hello ${customerName},\n\nOur engineering diagnostics have analyzed the reported issue regarding "${ticket.subject}".\n\n`;
    } else if (targetTone === SUPPORT_AI_TONE.CONCISE) {
      draftResponse = `Hello ${customerName},\n\nRegarding ticket #${ticket.ticketNumber}:\n\n`;
    } else {
      // Professional default
      draftResponse = `Dear ${customerName},\n\nThank you for contacting FlowReach AI Enterprise Support. We have received your inquiry regarding "${ticket.subject}".\n\n`;
    }

    if (ticket.category === 'billing_enquiry') {
      draftResponse += `We have escalated your billing inquiry to our Finance team. You can view your current invoices and subscription details anytime under Organization Settings > Billing.\n\n`;
    } else if (ticket.category === 'account_access') {
      draftResponse += `For security reasons, authentication and credential issues must follow our standard verification protocol. Please check your registered email for security verification.\n\n`;
    } else {
      draftResponse += `We are actively investigating the details provided. Here are recommended initial steps:\n1. Verify your network connection and session status.\n2. Ensure all API keys or webhook destinations are current in your integration dashboard.\n\n`;
    }

    draftResponse += `Best regards,\nFlowReach AI Support Team`;

    const confidenceScore = hasSecurityRisk ? 0.65 : 0.91;
    const requiresHumanReview =
      config.emergencyShutoff ||
      config.autonomyMode === SUPPORT_AI_AUTONOMY_MODE.MODE_A ||
      hasSecurityRisk ||
      confidenceScore < Number(config.confidenceThreshold);

    const reasonForReview = config.emergencyShutoff
      ? 'Emergency AI shutoff is active'
      : hasSecurityRisk
      ? `Restricted triggers detected: ${[...matchedRestricted, ...forbiddenActions].join(', ')}`
      : config.autonomyMode === SUPPORT_AI_AUTONOMY_MODE.MODE_A
      ? 'Tenant operates in Autonomy Mode A (Assistance Only - Human Approval Required)'
      : undefined;

    return {
      draftResponse,
      tone: targetTone,
      confidenceScore,
      retrievedArticleIds: articles.map((a) => a.id),
      suggestedNextSteps: ['Verify customer account tier', 'Review audit log for recent changes'],
      requiresHumanReview,
      reasonForReview,
    };
  }

  // ==========================================
  // Automated AI Triage Pipeline
  // ==========================================

  async processIncomingTicketAiWorkflow(organisationId: string, ticketId: string) {
    const config = await this.getOrCreateAiConfig(organisationId);

    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // 1. Classify ticket
    const classification = await this.classifyTicket({
      subject: ticket.subject,
      description: ticket.description,
    });

    // 2. Draft response
    const draft = await this.generateResponseDraft(organisationId, { ticketId });

    // 3. Save AI intelligence onto ticket
    await this.prisma.customerSupportTicket.update({
      where: { id: ticketId },
      data: {
        aiClassification: classification as any,
        aiSuggestedResponse: draft.draftResponse,
        category: classification.category,
        priority: classification.priority,
      },
    });

    // 4. Auto-escalate if urgent and configured
    if (config.autoEscalateUrgent && (classification.priority === 'urgent' || classification.sentiment === 'frustrated')) {
      await this.prisma.customerSupportTicket.update({
        where: { id: ticketId },
        data: { status: 'escalated' },
      });

      await this.prisma.supportTicketEvent.create({
        data: {
          ticketId,
          actorType: 'ai_assistant',
          eventType: 'ESCALATED',
          eventDetails: {
            reason: `AI detected ${classification.sentiment} customer sentiment with ${classification.priority} priority`,
            confidence: classification.confidenceScore,
          },
        },
      });
    }

    // 5. Autonomy Mode Evaluation for Direct Auto-Reply
    const canAutoReply =
      !config.emergencyShutoff &&
      (config.autonomyMode === SUPPORT_AI_AUTONOMY_MODE.MODE_B ||
        config.autonomyMode === SUPPORT_AI_AUTONOMY_MODE.MODE_C) &&
      !draft.requiresHumanReview &&
      (config.allowedCategories as string[]).includes(classification.category);

    if (canAutoReply) {
      this.logger.log(`Dispatching automated AI response for ticket ${ticket.ticketNumber} under ${config.autonomyMode}`);

      await this.prisma.customerSupportComment.create({
        data: {
          ticketId,
          authorType: 'ai_assistant',
          authorName: 'FlowReach AI Helpdesk',
          content: draft.draftResponse,
          isInternal: false,
        },
      });

      await this.prisma.customerSupportTicket.update({
        where: { id: ticketId },
        data: {
          status: 'waiting_customer',
        },
      });

      await this.prisma.supportTicketEvent.create({
        data: {
          ticketId,
          actorType: 'ai_assistant',
          eventType: 'REPLIED_AI',
          eventDetails: {
            autonomyMode: config.autonomyMode,
            confidenceScore: draft.confidenceScore,
            snippet: draft.draftResponse.substring(0, 100),
          },
        },
      });

      return {
        autoReplied: true,
        classification,
        draft,
      };
    }

    return {
      autoReplied: false,
      classification,
      draft,
    };
  }
}
