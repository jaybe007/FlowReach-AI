import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CommunicationChannel,
  OutreachTone,
} from '@flowreach/shared';
import { OutreachAgentGenerateDto } from '../dto/communication.dto';

export interface IOutreachRecommendation {
  recommendedChannel: CommunicationChannel;
  channelReasoning: string;
  tone: OutreachTone;
  subjectLines: string[];
  personalizedMessage: string;
  sequenceSteps: Array<{
    stepOrder: number;
    channel: CommunicationChannel;
    delayDays: number;
    goal: string;
    suggestedSubject?: string;
    suggestedContent: string;
  }>;
}

@Injectable()
export class SalesOutreachAgentService {
  private readonly logger = new Logger(SalesOutreachAgentService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY', '');
    this.openaiModel = this.configService.get<string>('OPENAI_MODEL', 'gpt-4o-mini');
  }

  /**
   * Analyze lead and generate intelligent multichannel sales copy
   */
  async generateOutreach(
    organisationId: string,
    dto: OutreachAgentGenerateDto,
  ): Promise<IOutreachRecommendation> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: dto.leadId, organisationId },
      include: {
        contacts: true,
        businessProfile: true,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead with id ${dto.leadId} not found in this organisation`);
    }

    const primaryContact = lead.contacts?.[0];
    const contactName = primaryContact
      ? `${primaryContact.firstName} ${primaryContact.lastName}`.trim()
      : (lead.contactName || 'there');
    const companyName = lead.businessName || 'your company';
    const industry = lead.industry || 'your industry';
    const tone = dto.tone || OutreachTone.PROFESSIONAL;

    // Determine recommended channel
    const recommendedChannel = this.determineChannel(lead, dto.channel);

    // If OpenAI API key is available, generate via LLM, else fall back to intelligent heuristic synthesis
    if (this.openaiApiKey && !this.openaiApiKey.startsWith('mock-')) {
      try {
        return await this.generateViaOpenAI(lead, primaryContact, recommendedChannel, tone, dto);
      } catch (err: any) {
        this.logger.warn(`OpenAI generation failed: ${err.message}. Falling back to rule-based synthesis.`);
      }
    }

    return this.synthesizeRuleBasedOutreach(
      companyName,
      contactName,
      industry,
      recommendedChannel,
      tone,
      lead.leadScore,
      dto.offeringDescription,
    );
  }

  private determineChannel(lead: any, preferred?: CommunicationChannel): CommunicationChannel {
    if (preferred) return preferred;
    if (lead.businessPhone && !lead.businessEmail) return CommunicationChannel.WHATSAPP;
    if (lead.businessEmail && !lead.businessPhone) return CommunicationChannel.EMAIL;
    if (lead.leadScore >= 80) return CommunicationChannel.EMAIL;
    return CommunicationChannel.EMAIL;
  }

  private async generateViaOpenAI(
    lead: any,
    contact: any,
    channel: CommunicationChannel,
    tone: OutreachTone,
    dto: OutreachAgentGenerateDto,
  ): Promise<IOutreachRecommendation> {
    const prompt = `
You are the FlowReach AI Sales Outreach Agent.
Generate a high-converting, personalized B2B outreach recommendation for the following verified lead:
- Company: ${lead.businessName}
- Industry: ${lead.industry || 'Unknown'}
- Contact: ${contact?.fullName || contact?.firstName || 'Sales Team'} (${contact?.jobTitle || 'Executive'})
- Location: ${lead.city || ''}, ${lead.countryCode || ''}
- Score: ${lead.leadScore}/100
- Website: ${lead.website || 'N/A'}
- Primary Channel: ${channel}
- Tone Required: ${tone}
- Value Offering: ${dto.offeringDescription || 'Automated client acquisition and growth infrastructure'}

STRICT RULES:
1. Do not hallucinate or invent fake metrics, case studies, or partnerships.
2. Ground arguments in the prospect's industry challenges.
3. Provide 3 subject line options (if Email) or 2 hook openers (if WhatsApp/Telegram).
4. Provide a full personalized outreach message.
5. Provide a 6-step multi-channel sequence outline.

Return strictly valid JSON with this shape:
{
  "channelReasoning": "string",
  "subjectLines": ["string", "string", "string"],
  "personalizedMessage": "string",
  "sequenceSteps": [
    { "stepOrder": 1, "channel": "${channel}", "delayDays": 0, "goal": "Introduction", "suggestedSubject": "...", "suggestedContent": "..." }
  ]
}
`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: this.openaiModel,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      }),
    });

    const json = (await res.json()) as any;
    const parsed = JSON.parse(json.choices[0].message.content);

    return {
      recommendedChannel: channel,
      channelReasoning: parsed.channelReasoning || `Optimal engagement for ${lead.businessName} via ${channel}.`,
      tone,
      subjectLines: parsed.subjectLines || [],
      personalizedMessage: parsed.personalizedMessage || '',
      sequenceSteps: parsed.sequenceSteps || [],
    };
  }

  private synthesizeRuleBasedOutreach(
    companyName: string,
    contactName: string,
    industry: string,
    channel: CommunicationChannel,
    tone: OutreachTone,
    score: number,
    offeringDescription?: string,
  ): IOutreachRecommendation {
    const valueProp =
      offeringDescription ||
      `helping ${industry} leaders accelerate customer acquisition and streamline sales workflows`;

    let greeting = `Hi ${contactName},`;
    let signoff = `Best regards,\nThe FlowReach AI Team`;

    if (tone === OutreachTone.FORMAL) {
      greeting = `Dear ${contactName},`;
      signoff = `Sincerely,\nFlowReach AI Business Solutions`;
    } else if (tone === OutreachTone.EXECUTIVE) {
      greeting = `${contactName} -`;
      signoff = `Regards,`;
    } else if (tone === OutreachTone.CONVERSATIONAL) {
      greeting = `Hey ${contactName}! Hope your week is going well.`;
      signoff = `Cheers,\nFlowReach Team`;
    }

    const subjectLines = [
      `Quick question regarding ${companyName}'s growth strategy`,
      `Streamlining customer discovery for ${companyName}`,
      `Partnership inquiry for ${companyName} (${industry})`,
    ];

    const personalizedMessage = `${greeting}\n\nI noticed ${companyName}'s recent developments in the ${industry} sector and wanted to reach out.\n\nWe specialize in ${valueProp}, delivering measurable pipeline velocity without bloated overhead.\n\nWould you be open to a brief 10-minute conversation this Thursday or Friday to explore if our solutions align with your upcoming goals?\n\n${signoff}`;

    const sequenceSteps = [
      {
        stepOrder: 1,
        channel,
        delayDays: 0,
        goal: 'Initial Introduction & Value Hook',
        suggestedSubject: subjectLines[0],
        suggestedContent: personalizedMessage,
      },
      {
        stepOrder: 2,
        channel,
        delayDays: 2,
        goal: 'Pain Point Deep-Dive',
        suggestedSubject: `Following up: Growth challenges in ${industry}`,
        suggestedContent: `${greeting}\n\nReaching back out with a quick follow-up. Many ${industry} executives we work with mention client acquisition and manual outreach as key bottlenecks.\n\nDoes this resonate with your current team focus at ${companyName}?\n\n${signoff}`,
      },
      {
        stepOrder: 3,
        channel,
        delayDays: 5,
        goal: 'Social Proof / Case Study',
        suggestedSubject: `How similar ${industry} teams scaled pipeline 3x`,
        suggestedContent: `${greeting}\n\nWanted to share a quick metric: teams adopting automated pipeline discovery saw a 3x increase in qualified lead capture within 30 days.\n\nHappy to share the brief case study if useful.\n\n${signoff}`,
      },
      {
        stepOrder: 4,
        channel,
        delayDays: 8,
        goal: 'Direct Consultation Offer',
        suggestedSubject: `15-minute alignment chat for ${companyName}?`,
        suggestedContent: `${greeting}\n\nI'd love to offer a complimentary pipeline diagnostic tailored to ${companyName}. Would you have 15 minutes next Tuesday?\n\n${signoff}`,
      },
      {
        stepOrder: 5,
        channel: channel === CommunicationChannel.EMAIL ? CommunicationChannel.WHATSAPP : CommunicationChannel.EMAIL,
        delayDays: 12,
        goal: 'Alternative Channel Pivot',
        suggestedSubject: `Connecting across channels`,
        suggestedContent: `Hi ${contactName}, sharing a brief note here in case this channel is more convenient than email. Wanted to ensure you received our note regarding ${companyName}'s pipeline expansion.\n\nBest, FlowReach AI`,
      },
      {
        stepOrder: 6,
        channel,
        delayDays: 16,
        goal: 'Graceful Breakup Message',
        suggestedSubject: `Permission to close file for ${companyName}`,
        suggestedContent: `${greeting}\n\nI understand priorities shift and now might not be the right timing. I will close our active file for now so I don't clutter your inbox.\n\nFeel free to reach out anytime if pipeline growth becomes a priority.\n\n${signoff}`,
      },
    ];

    return {
      recommendedChannel: channel,
      channelReasoning: `Selected ${channel} based on verified contact details and viability score of ${score}/100.`,
      tone,
      subjectLines,
      personalizedMessage,
      sequenceSteps,
    };
  }
}
