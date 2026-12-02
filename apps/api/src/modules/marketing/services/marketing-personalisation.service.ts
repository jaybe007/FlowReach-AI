import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateContentTemplateDto,
  UpdateContentTemplateDto,
} from '../dto/marketing.dto';
import {
  MARKETING_CHANNEL,
  MARKETING_LIMITS,
  MarketingChannel,
} from '@flowreach/shared';

@Injectable()
export class MarketingPersonalisationService {
  private readonly logger = new Logger(MarketingPersonalisationService.name);

  private readonly safeTokens = new Set([
    'first_name',
    'last_name',
    'full_name',
    'company_name',
    'email',
    'phone',
    'city',
    'country',
    'industry',
    'lead_status',
    'campaign_name',
    'unsubscribe_url',
    'custom_offer',
  ]);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Safely render template string with recipient variables and fallbacks
   */
  renderTemplate(
    templateText: string,
    context: Record<string, any>,
    fallbacks: Record<string, string> = {},
  ): string {
    if (!templateText) return '';

    return templateText.replace(/\{\{\s*([a-zA-Z0-9_]+)(?:\|([^}]+))?\s*\}\}/g, (_, token, inlineFallback) => {
      const trimmedToken = token.trim().toLowerCase();

      if (!this.safeTokens.has(trimmedToken) && !trimmedToken.startsWith('attr_')) {
        return inlineFallback ? inlineFallback.trim() : '';
      }

      const value = context[trimmedToken] ?? context[token];
      if (value !== undefined && value !== null && String(value).trim().length > 0) {
        return this.sanitizeHtmlEntities(String(value));
      }

      if (inlineFallback) {
        return inlineFallback.trim();
      }

      if (fallbacks[trimmedToken]) {
        return fallbacks[trimmedToken];
      }

      if (trimmedToken === 'first_name') return 'there';
      if (trimmedToken === 'company_name') return 'your company';
      if (trimmedToken === 'unsubscribe_url') return 'https://reach.ai/optout';

      return '';
    });
  }

  /**
   * Validate channel length limits
   */
  validateLengthLimit(channel: MarketingChannel, text: string): { valid: boolean; max: number; current: number } {
    let max = 10000;
    if (channel === MARKETING_CHANNEL.SMS) {
      max = MARKETING_LIMITS.MAX_SMS_LENGTH;
    } else if (channel === MARKETING_CHANNEL.WHATSAPP) {
      max = MARKETING_LIMITS.MAX_WHATSAPP_TEMPLATE_LENGTH;
    }

    return {
      valid: text.length <= max,
      max,
      current: text.length,
    };
  }

  // ==========================================
  // Template CRUD
  // ==========================================

  async createTemplate(
    organisationId: string,
    dto: CreateContentTemplateDto,
  ) {
    return this.prisma.marketingContentTemplate.create({
      data: {
        organisationId,
        name: dto.name,
        channel: dto.channel,
        category: 'promotional',
        subjectTemplate: dto.subject || null,
        bodyTemplate: dto.bodyContent,
        tokens: dto.variables || this.extractVariables(dto.bodyContent),
        tokenFallbacks: dto.fallbackValues || {},
        isHtml: false,
        version: 1,
      },
    });
  }

  async updateTemplate(
    organisationId: string,
    templateId: string,
    dto: UpdateContentTemplateDto,
  ) {
    return this.prisma.marketingContentTemplate.update({
      where: { id: templateId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.subject !== undefined ? { subjectTemplate: dto.subject } : {}),
        ...(dto.bodyContent ? { bodyTemplate: dto.bodyContent } : {}),
        ...(dto.variables ? { tokens: dto.variables } : {}),
        ...(dto.fallbackValues ? { tokenFallbacks: dto.fallbackValues } : {}),
      },
    });
  }

  async listTemplates(organisationId: string, channel?: MarketingChannel) {
    return this.prisma.marketingContentTemplate.findMany({
      where: {
        organisationId,
        ...(channel ? { channel } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private extractVariables(text: string): string[] {
    const matches = text.match(/\{\{\s*([a-zA-Z0-9_]+)/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map((m) => m.replace(/\{\{\s*/, '').toLowerCase())));
  }

  private sanitizeHtmlEntities(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
