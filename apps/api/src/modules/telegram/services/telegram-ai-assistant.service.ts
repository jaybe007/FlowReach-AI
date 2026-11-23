import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { LeadsService } from '../../crm/leads/leads.service';
import { TasksService } from '../../crm/tasks/tasks.service';
import { CrmAnalyticsService } from '../../crm/analytics/crm-analytics.service';
import { TelegramApiService } from './telegram-api.service';

@Injectable()
export class TelegramAiAssistantService {
  private readonly logger = new Logger(TelegramAiAssistantService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly leadsService: LeadsService,
    private readonly tasksService: TasksService,
    private readonly crmAnalyticsService: CrmAnalyticsService,
    private readonly apiService: TelegramApiService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async processNaturalLanguageMessage(
    token: string,
    chatId: string | number,
    text: string,
    context: any,
  ) {
    const { user, organisation } = context;
    const orgId = organisation.id;
    const userId = user.id;

    // Check if user is asking for a business discovery search
    const discoveryMatch = this.detectDiscoveryIntent(text);
    if (discoveryMatch) {
      return this.handleDiscoveryIntent(token, chatId, discoveryMatch);
    }

    // If OpenAI is available, execute natural tool calling
    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const responseText = await this.executeOpenAiToolLoop(text, orgId, userId);
        if (responseText) {
          return this.apiService.sendMessage(token, chatId, responseText);
        }
      } catch (err: any) {
        this.logger.warn(`OpenAI tool execution failed: ${err.message}. Using deterministic fallback.`);
      }
    }

    // Deterministic Rule-Based Fallback
    return this.executeDeterministicFallback(token, chatId, text, orgId, userId);
  }

  private detectDiscoveryIntent(text: string): { query: string; location?: string } | null {
    const lower = text.toLowerCase();
    const findPattern = /(?:find|search|discover|look for)\s+(\d+\s+)?([a-zA-Z\s]+?)\s+(?:in|at|around)\s+([a-zA-Z\s]+)/i;
    const match = lower.match(findPattern);

    if (match) {
      const target = match[2].trim();
      const location = match[3].trim();
      return { query: target, location };
    }

    return null;
  }

  private async handleDiscoveryIntent(
    token: string,
    chatId: string | number,
    intent: { query: string; location?: string },
  ) {
    const locationStr = intent.location ? ` in <b>${this.capitalize(intent.location)}</b>` : '';
    const message =
      `🔍 <b>Business Discovery Request Identified</b>\n\n` +
      `I understand you want to discover: <b>${this.capitalize(intent.query)}</b>${locationStr}.\n\n` +
      `Would you like me to initiate this search across verified business registers?`;

    const encodedQuery = encodeURIComponent(`${intent.query} in ${intent.location || ''}`.trim());
    const replyMarkup = {
      inline_keyboard: [
        [
          { text: '✅ Confirm Search', callback_data: `confirm_disc:${encodedQuery}` },
          { text: 'Cancel', callback_data: 'cancel_disc' },
        ],
      ],
    };

    return this.apiService.sendMessage(token, chatId, message, { replyMarkup });
  }

  private async executeDeterministicFallback(
    token: string,
    chatId: string | number,
    text: string,
    orgId: string,
    userId: string,
  ) {
    const lower = text.toLowerCase();

    // 1. Pipeline or revenue query
    if (lower.includes('pipeline') || lower.includes('revenue') || lower.includes('win rate')) {
      const metrics = await this.crmAnalyticsService.getMetrics(orgId);
      const reply =
        `📊 <b>Pipeline Summary</b>\n\n` +
        `• <b>Total Pipeline Value:</b> $${metrics.totalPipelineValue.toLocaleString()}\n` +
        `• <b>Closed Revenue:</b> $${metrics.closedRevenue.toLocaleString()}\n` +
        `• <b>Active Opportunities:</b> ${metrics.totalLeads}\n` +
        `• <b>Win Rate:</b> ${metrics.conversionRatePercent}%`;
      return this.apiService.sendMessage(token, chatId, reply);
    }

    // 2. Tasks or follow-ups query
    if (lower.includes('task') || lower.includes('follow') || lower.includes('todo')) {
      const tasks = await this.tasksService.findAll(orgId, {
        assignedUserId: userId,
        status: 'pending',
      });
      if (tasks.length === 0) {
        return this.apiService.sendMessage(token, chatId, `✅ You have no pending tasks right now!`);
      }
      let reply = `⏰ <b>Your Pending Tasks (${tasks.length}):</b>\n\n`;
      tasks.slice(0, 3).forEach((t: any, i: number) => {
        reply += `${i + 1}. <b>${t.title}</b> (${t.lead?.businessName || 'General'})\n`;
      });
      reply += `\nUse /tasks to complete actions.`;
      return this.apiService.sendMessage(token, chatId, reply);
    }

    // 3. Leads or scoring query
    if (lower.includes('lead') || lower.includes('prospect') || lower.includes('score')) {
      const leadsRes = await this.leadsService.findAll(orgId, { limit: 3 });
      const leads = leadsRes.leads || [];
      if (leads.length === 0) {
        return this.apiService.sendMessage(token, chatId, `📭 No leads found in your CRM yet.`);
      }
      let reply = `⭐️ <b>Recent Sales Leads:</b>\n\n`;
      leads.forEach((l: any, i: number) => {
        reply += `${i + 1}. <b>${l.businessName}</b> (Score: ${l.leadScore}/100) - $${(l.estimatedValue || 0).toLocaleString()}\n`;
      });
      reply += `\nUse /leads to see all opportunities.`;
      return this.apiService.sendMessage(token, chatId, reply);
    }

    // Default polite AI assistant guidance
    const defaultReply =
      `🤖 <i>I am your FlowReach AI Business Assistant.</i>\n\n` +
      `I can help you:\n` +
      `• Discover companies: <i>"Find 50 software companies in Canada"</i>\n` +
      `• Check pipeline: <i>"What is our active pipeline value?"</i>\n` +
      `• Review tasks: <i>"Show my pending follow-ups"</i>\n` +
      `• Browse leads: <i>"Show recent leads"</i>\n\n` +
      `Or use structured commands like /dashboard or /help.`;

    return this.apiService.sendMessage(token, chatId, defaultReply);
  }

  private async executeOpenAiToolLoop(
    userMessage: string,
    orgId: string,
    userId: string,
  ): Promise<string | null> {
    const prompt =
      `You are the FlowReach AI Business Assistant for an authorized team member in an active organization. ` +
      `Answer the user request accurately using the available CRM context. ` +
      `User request: "${userMessage}". ` +
      `Format your reply with clean HTML (<b>bold</b>, <i>italic</i>). Do NOT hallucinate data.`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as any;
    return data.choices?.[0]?.message?.content || null;
  }

  private capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}
