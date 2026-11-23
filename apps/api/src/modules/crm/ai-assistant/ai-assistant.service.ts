import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { DraftSalesMessageDto } from '../dto/crm.dto';

@Injectable()
export class AiAssistantService {
  private readonly logger = new Logger(AiAssistantService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async summarizeLead(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
      include: {
        contacts: true,
        stage: true,
        timeline: { take: 5, orderBy: { createdAt: 'desc' } },
        businessProfile: true,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const aiSummary = await this.callOpenAiSummary(lead);
        if (aiSummary) return aiSummary;
      } catch (err: any) {
        this.logger.warn(`OpenAI summary failed: ${err.message}. Using fallback.`);
      }
    }

    // Deterministic Rule Fallback
    return {
      executiveSummary: `${lead.businessName} is a commercial entity in the ${lead.industry || 'targeted'} sector located in ${lead.city || 'unspecified city'}, ${lead.countryCode}. Current deal stage is "${lead.stage?.name || 'New Lead'}" with an estimated value of $${lead.estimatedValue} ${lead.currency}.`,
      keyStrengths: [
        `Lead priority is set to ${lead.priority.toUpperCase()}`,
        `Lead qualification score is ${lead.leadScore}/100 (${lead.scoreClassification.toUpperCase()})`,
        lead.website ? `Official website verified (${lead.website})` : 'Digital presence pending discovery',
      ],
      recommendedNextSteps: [
        'Confirm primary decision-maker contact details',
        'Schedule discovery qualification consultation',
        'Prepare tailored commercial proposal',
      ],
    };
  }

  async draftSalesMessage(
    organisationId: string,
    userId: string,
    dto: DraftSalesMessageDto,
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: dto.leadId, organisationId },
      include: {
        contacts: true,
        businessProfile: true,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${dto.leadId}' not found`);
    }

    const contact = dto.contactId
      ? lead.contacts.find((c) => c.id === dto.contactId)
      : lead.contacts[0];

    const contactName = contact ? `${contact.firstName} ${contact.lastName}` : lead.contactName || 'Team';
    const company = lead.businessName;
    const tone = dto.tone || 'professional';
    const valueProp = dto.valueProposition || 'cutting-edge automation and AI-driven growth systems';

    let subject = '';
    let bodyText = '';

    // If OpenAI is available, generate highly contextual content
    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const aiDraft = await this.callOpenAiDraft(lead, contactName, dto.messageType, tone, valueProp);
        if (aiDraft) {
          subject = aiDraft.subject;
          bodyText = aiDraft.bodyText;
        }
      } catch (err: any) {
        this.logger.warn(`OpenAI draft generation failed: ${err.message}. Using fallback template.`);
      }
    }

    if (!bodyText) {
      // Deterministic Templated Fallback
      switch (dto.messageType) {
        case 'intro_email':
          subject = `Partnership & Digital Growth Opportunities for ${company}`;
          bodyText = `Hi ${contactName},\n\nI hope this email finds you well at ${company}.\n\nI have been following your growth in the ${lead.industry || 'market'} sector and wanted to reach out. FlowReach AI helps leading organizations streamline client acquisition and business automation.\n\nWe would love to share a few ideas on how ${company} could accelerate operational efficiency.\n\nWould you have 10 minutes for a brief introductory call this week?\n\nBest regards,\nSales Development Team`;
          break;
        case 'proposal_cover':
          subject = `Commercial Proposal & Implementation Roadmap: ${company}`;
          bodyText = `Dear ${contactName},\n\nThank you for taking the time to discuss ${company}'s operational priorities.\n\nFollowing our discussion, we have outlined a proposal covering our tailored automation and outreach architecture.\n\nPlease find the details summarized here, and let us know if you have any questions.\n\nBest regards,\nEnterprise Accounts Team`;
          break;
        case 'follow_up_email':
        default:
          subject = `Following up regarding our discussion: ${company}`;
          bodyText = `Hi ${contactName},\n\nI wanted to follow up on my previous message regarding automation solutions for ${company}.\n\nWe know your team is busy, but we believe our solution can deliver significant value for your operations in ${lead.city || lead.countryCode}.\n\nPlease let me know if you would be open to a quick 5-minute conversation.\n\nWarm regards,\nSales Team`;
          break;
      }
    }

    const bodyHtml = `<p>${bodyText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;

    // Persist to SalesMessageDraft
    const draft = await this.prisma.salesMessageDraft.create({
      data: {
        organisationId,
        leadId: dto.leadId,
        contactId: contact?.id,
        createdById: userId,
        messageType: dto.messageType,
        tone,
        subject,
        bodyHtml,
        bodyText,
        status: 'draft',
      },
    });

    return {
      draftId: draft.id,
      subject,
      bodyText,
      bodyHtml,
      status: 'draft',
      tone,
    };
  }

  async recommendNextActions(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
      include: { stage: true, tasks: { where: { status: 'pending' } } },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    const hasPendingTasks = lead.tasks.length > 0;

    return {
      recommendedAction: hasPendingTasks
        ? `Complete scheduled follow-up: "${lead.tasks[0].title}"`
        : 'Schedule next sales follow-up task or introductory call',
      urgency: lead.priority === 'urgent' || lead.priority === 'high' ? 'High' : 'Normal',
      suggestedTiming: 'Within next 24 to 48 business hours',
      bestChannel: lead.businessPhone ? 'Telephone Call' : 'Email Introduction',
    };
  }

  private async callOpenAiSummary(lead: any) {
    const prompt = `Summarize this B2B sales lead for executive review:
- Company: ${lead.businessName}
- Industry: ${lead.industry || 'Unknown'}
- Location: ${lead.city || 'Unknown'}, ${lead.countryCode}
- Stage: ${lead.stage?.name || 'New'}
- Score: ${lead.leadScore}/100
- Value: $${lead.estimatedValue}

Return JSON with schema:
{
  "executiveSummary": string,
  "keyStrengths": string[],
  "recommendedNextSteps": string[]
}`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const content = data.choices?.[0]?.message?.content;
    return content ? JSON.parse(content) : null;
  }

  private async callOpenAiDraft(
    lead: any,
    contactName: string,
    messageType: string,
    tone: string,
    valueProp: string,
  ) {
    const prompt = `Write a personalized sales message draft:
- Recipient: ${contactName} at ${lead.businessName}
- Industry: ${lead.industry || 'General Business'}
- Location: ${lead.city || lead.countryCode}
- Message Type: ${messageType}
- Desired Tone: ${tone}
- Value Proposition: ${valueProp}

Return JSON with schema:
{
  "subject": string,
  "bodyText": string
}`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const content = data.choices?.[0]?.message?.content;
    return content ? JSON.parse(content) : null;
  }
}
