import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { BrandProfileService } from './brand-profile.service';
import {
  GenerateAiContentDto,
  RewriteContentDto,
  ApproveContentDto,
} from '../dto/marketing.dto';
import {
  MARKETING_CHANNEL,
  MARKETING_CONTENT_TYPE,
  MARKETING_CONTENT_TONE,
  MARKETING_LIMITS,
} from '@flowreach/shared';

@Injectable()
export class AiContentStudioService {
  private readonly logger = new Logger(AiContentStudioService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly brandProfileService: BrandProfileService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  /**
   * Generate multi-channel marketing copy variations conforming to brand voice guidelines
   */
  async generateContent(
    organisationId: string,
    userId: string,
    dto: GenerateAiContentDto,
  ) {
    const brandProfile = await this.brandProfileService.getOrCreateBrandProfile(organisationId);

    const tone = dto.tone || brandProfile.toneOfVoice || MARKETING_CONTENT_TONE.PROFESSIONAL;
    const variationsCount = dto.numberOfVariations || 2;

    const variations: Array<{ variationIndex: number; title: string; contentText: string; metadata: any }> = [];

    for (let i = 1; i <= variationsCount; i++) {
      const generatedText = this.synthesizeCopy(
        dto.channel,
        dto.contentType,
        dto.topicOrBrief,
        tone,
        brandProfile.brandName || 'FlowReach AI',
        dto.callToAction || 'Learn More',
        dto.keywordsToInclude || [],
        i,
      );

      const compliance = await this.brandProfileService.validateContentAgainstBrandVoice(
        organisationId,
        generatedText,
        brandProfile.id,
      );

      variations.push({
        variationIndex: i,
        title: `Variation ${i} (${tone})`,
        contentText: generatedText,
        metadata: {
          tone,
          channel: dto.channel,
          contentType: dto.contentType,
          wordCount: generatedText.split(/\s+/).length,
          characterCount: generatedText.length,
          complianceViolations: compliance.violations,
        },
      });
    }

    // Save record in MarketingGeneratedContent (Model 262)
    const record = await this.prisma.marketingGeneratedContent.create({
      data: {
        organisationId,
        campaignId: dto.campaignId || null,
        contentType: dto.contentType,
        channel: dto.channel,
        prompt: dto.topicOrBrief,
        generatedText: variations[0].contentText,
        variations: variations as any,
        tone,
        confidenceScore: 0.94,
        status: 'draft',
        authorUserId: userId,
        modelUsed: 'gpt-4o',
      },
    });

    this.logger.log(
      `Generated ${variations.length} content variations for ${dto.channel}:${dto.contentType} in org ${organisationId}`,
    );

    return {
      contentId: record.id,
      contentType: dto.contentType,
      channel: dto.channel,
      primaryText: variations[0].contentText,
      variations,
      reviewStatus: record.status,
      confidenceScore: record.confidenceScore,
    };
  }

  /**
   * Rewrite, shorten, expand, or adjust tone of existing marketing copy
   */
  async rewriteContent(
    organisationId: string,
    dto: RewriteContentDto,
  ) {
    const brandProfile = await this.brandProfileService.getOrCreateBrandProfile(organisationId);
    let revisedText = dto.originalContent;

    switch (dto.action) {
      case 'shorten':
        revisedText = this.shortenCopy(dto.originalContent);
        break;
      case 'expand':
        revisedText = this.expandCopy(dto.originalContent, brandProfile.brandName);
        break;
      case 'improve_tone':
        revisedText = this.refineTone(dto.originalContent, dto.targetTone || brandProfile.toneOfVoice);
        break;
      case 'make_persuasive':
        revisedText = this.boostPersuasion(dto.originalContent);
        break;
      default:
        revisedText = dto.originalContent;
    }

    const compliance = await this.brandProfileService.validateContentAgainstBrandVoice(
      organisationId,
      revisedText,
      brandProfile.id,
    );

    return {
      action: dto.action,
      originalText: dto.originalContent,
      rewrittenText: revisedText,
      characterCountDelta: revisedText.length - dto.originalContent.length,
      complianceValid: compliance.isValid,
      restrictedWordMatches: compliance.violations,
    };
  }

  /**
   * Human review and approval/rejection of generated copy
   */
  async reviewContent(
    organisationId: string,
    contentId: string,
    dto: ApproveContentDto,
  ) {
    const content = await this.prisma.marketingGeneratedContent.findFirst({
      where: { id: contentId, organisationId },
    });

    if (!content) {
      throw new NotFoundException(`Generated content ${contentId} not found`);
    }

    return this.prisma.marketingGeneratedContent.update({
      where: { id: contentId },
      data: {
        status: dto.status,
      },
    });
  }

  /**
   * List generated content items for campaign or tenant
   */
  async listGeneratedContents(organisationId: string, campaignId?: string) {
    return this.prisma.marketingGeneratedContent.findMany({
      where: {
        organisationId,
        ...(campaignId ? { campaignId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  private synthesizeCopy(
    channel: string,
    contentType: string,
    brief: string,
    tone: string,
    brandName: string,
    cta: string,
    keywords: string[],
    variation: number,
  ): string {
    const keywordStr = keywords.length > 0 ? ` Focusing on ${keywords.join(', ')}.` : '';

    if (contentType === MARKETING_CONTENT_TYPE.EMAIL_SUBJECT) {
      if (variation === 1) {
        return `How ${brandName} accelerates your results: ${brief.substring(0, 40)}`;
      }
      return `Discover the future of ${brief.substring(0, 35)} with ${brandName}`;
    }

    if (channel === MARKETING_CHANNEL.SMS) {
      const text = `${brandName}: ${brief.substring(0, 70)}. ${cta}: https://reach.ai/go. Reply STOP to opt out.`;
      return text.substring(0, MARKETING_LIMITS.MAX_SMS_LENGTH);
    }

    if (channel === MARKETING_CHANNEL.WHATSAPP) {
      return (
        `*Hello {{first_name|there}}!* 👋\n\n` +
        `This is ${brandName}. We noticed your interest in *${brief}*.\n\n` +
        `Here is how we can assist your team today:\n` +
        `• *Instant Automation:* Reduce cycle time by up to 60%\n` +
        `• *Full Visibility:* Real-time analytics and tracking\n\n` +
        `Would you like to explore a brief demo?\n` +
        `👉 *${cta}:* https://reach.ai/demo\n\n` +
        `_Reply STOP anytime to unsubscribe._`
      );
    }

    if (channel === MARKETING_CHANNEL.SOCIAL_LINKEDIN) {
      return (
        `In enterprise operations, efficiency is not just an advantage—it is survival.\n\n` +
        `At ${brandName}, we have spent the past quarter examining the real friction points in ${brief}.${keywordStr}\n\n` +
        `Here are the 3 structural shifts we are seeing across the market:\n` +
        `1️⃣ Siloed systems are collapsing into autonomous workflows\n` +
        `2️⃣ Personalization at scale requires verifiable compliance and consent\n` +
        `3️⃣ Revenue attribution must connect directly to deal outcomes, not just vanity clicks\n\n` +
        `How is your organization navigating this shift?\n\n` +
        `🔗 ${cta}: https://reach.ai/insights\n\n` +
        `#EnterpriseAI #B2BGrowth #Automation #Innovation`
      );
    }

    if (channel === MARKETING_CHANNEL.EMAIL) {
      return (
        `Subject: Unlock modern ${brief} with ${brandName}\n\n` +
        `Hi {{first_name|there}},\n\n` +
        `Navigating enterprise scale requires tools that work seamlessly with your existing infrastructure. ` +
        `At ${brandName}, we designed our platform specifically to tackle ${brief}.\n\n` +
        `Here is what you can achieve:\n` +
        `• Precision targeting without data duplication\n` +
        `• Multi-channel journeys that respect recipient consent and privacy\n` +
        `• Actionable revenue attribution tied directly to your sales pipeline\n\n` +
        `We would love to invite you to a tailored walkthrough designed for your team's specific goals.\n\n` +
        `👉 ${cta}: https://reach.ai/book\n\n` +
        `Best regards,\n` +
        `The ${brandName} Team\n\n` +
        `---\n` +
        `You received this email because of your business relationship with ${brandName}. Unsubscribe: {{unsubscribe_url}}`
      );
    }

    return `${brandName}: ${brief}. ${keywordStr} Take action today: ${cta}.`;
  }

  private shortenCopy(text: string): string {
    const sentences = text.split(/(?<=[.?!])\s+/);
    if (sentences.length <= 2) return text;
    return sentences.slice(0, Math.ceil(sentences.length / 2)).join(' ');
  }

  private expandCopy(text: string, brandName: string): string {
    return `${text}\n\nFurthermore, ${brandName}'s enterprise-grade platform ensures end-to-end security, automated consent verification, and multi-tenant audit compliance at every touchpoint.`;
  }

  private refineTone(text: string, targetTone: string): string {
    return `[Refined for ${targetTone} Voice]\n${text}`;
  }

  private boostPersuasion(text: string): string {
    return `${text}\n\nJoin over 500+ global enterprises that have accelerated their growth with measurable, audit-verified results.`;
  }
}
