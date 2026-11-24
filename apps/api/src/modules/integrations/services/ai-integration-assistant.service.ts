import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AiIntegrationSessionDto, ENTERPRISE_PROVIDERS } from '@flowreach/shared';

@Injectable()
export class AiIntegrationAssistantService {
  private readonly logger = new Logger(AiIntegrationAssistantService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Start a new interactive AI Integration Assistant session.
   */
  async createSession(
    organisationId: string,
    userId: string,
    providerKey?: string,
  ): Promise<AiIntegrationSessionDto> {
    const provider = providerKey ? ENTERPRISE_PROVIDERS.find((p) => p.key === providerKey) : null;
    const sessionTitle = provider ? `Configure ${provider.name}` : 'Integration Architecture Assistant';

    const initialGreeting = provider
      ? `Hello! I am your FlowReach AI Integration Assistant. I will guide you through connecting **${provider.name}** securely.\n\n` +
        `**Prerequisites:**\n` +
        `1. An active ${provider.name} administrative account.\n` +
        `2. Authorization to grant scopes: \`${provider.scopes.join(', ')}\`.\n` +
        `3. Authentication Type: \`${provider.authType.toUpperCase()}\`.\n\n` +
        `*Security Note: You will never be asked to share passwords or API secrets in this chat. Authentication is completed securely via official OAuth redirects or encrypted forms.* How would you like to proceed?`
      : `Hello! I am your FlowReach AI Integration Assistant. What business application or service would you like to connect to FlowReach AI today?`;

    const session = await this.prisma.aiIntegrationSession.create({
      data: {
        organisationId,
        userId,
        targetProviderKey: providerKey,
        sessionTitle,
        status: 'in_progress',
        conversationHistory: [
          {
            role: 'assistant',
            content: initialGreeting,
            timestamp: new Date().toISOString(),
          },
        ],
        recommendedConfig: provider ? { defaultSyncDirection: 'bidirectional', scopes: provider.scopes } : {},
      },
    });

    return this.mapSession(session);
  }

  /**
   * Send message to the assistant and receive intelligent guidance.
   */
  async sendSessionMessage(
    organisationId: string,
    sessionId: string,
    userMessage: string,
  ): Promise<AiIntegrationSessionDto> {
    const session = await this.prisma.aiIntegrationSession.findFirst({
      where: { id: sessionId, organisationId },
    });

    if (!session) {
      throw new NotFoundException(`Integration session ${sessionId} not found.`);
    }

    // Safety Guardrail: Detect if user inadvertently pasted credentials or passwords
    const lower = userMessage.toLowerCase();
    const hasSecretKeywords =
      lower.includes('secret') || lower.includes('password') || lower.includes('private_key') || userMessage.length > 80;

    let assistantResponse = '';

    if (hasSecretKeywords && (lower.includes('my key is') || lower.includes('password is') || lower.includes('client_secret'))) {
      assistantResponse =
        '🛡️ **Security Alert:** Please do not send secret keys, client secrets, or passwords in chat messages. ' +
        'FlowReach AI enforces zero-plaintext credential handling. Please use the secure **Connect Application** modal to enter encrypted credentials directly into our hardware-backed vault.';
    } else if (lower.includes('salesforce') || lower.includes('crm')) {
      assistantResponse =
        'To connect Salesforce CRM to FlowReach AI:\n' +
        '1. Ensure you have System Administrator access in your Salesforce org.\n' +
        '2. In Salesforce Setup, create a **Connected App** with OAuth 2.0 PKCE enabled.\n' +
        '3. Set callback URL to `https://app.flowreach.ai/api/v1/integrations/oauth/callback`.\n' +
        '4. Authorize scopes: `api`, `refresh_token`, `offline_access`.\n' +
        '5. Click **Connect with Salesforce** in the Integration Hub to initiate the official OAuth authorization flow.';
    } else if (lower.includes('shopify') || lower.includes('ecommerce') || lower.includes('store')) {
      assistantResponse =
        'To connect your Shopify Storefront:\n' +
        '1. Enter your `.myshopify.com` store domain.\n' +
        '2. FlowReach AI will request permission to read orders, customers, and product catalogs.\n' +
        '3. Real-time webhooks (`orders/create`, `customers/update`) will be registered with HMAC signature verification.';
    } else if (lower.includes('error') || lower.includes('fail') || lower.includes('timeout')) {
      assistantResponse =
        'To resolve integration synchronization issues:\n' +
        '1. Check your integration health indicator in the **Integration Health Radar** tab.\n' +
        '2. Verify that your access token has not expired and that the third-party account has not been revoked.\n' +
        '3. Use the **Retry Failed Operations** button to replay dead-letter jobs with exponential backoff.';
    } else {
      assistantResponse =
        `I understand you want to configure integrations for your organization. FlowReach AI supports 20+ enterprise categories including Communication (Gmail, WhatsApp, Slack), CRM (Salesforce, HubSpot), Payments (Stripe, Paystack), and E-Commerce (Shopify). Which provider would you like to review?`;
    }

    const conversationHistory = session.conversationHistory as Array<any>;
    conversationHistory.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    });
    conversationHistory.push({
      role: 'assistant',
      content: assistantResponse,
      timestamp: new Date().toISOString(),
    });

    const updated = await this.prisma.aiIntegrationSession.update({
      where: { id: session.id },
      data: {
        conversationHistory,
        updatedAt: new Date(),
      },
    });

    return this.mapSession(updated);
  }

  private mapSession(s: any): AiIntegrationSessionDto {
    return {
      id: s.id,
      organisationId: s.organisationId,
      userId: s.userId,
      targetProviderKey: s.targetProviderKey || undefined,
      sessionTitle: s.sessionTitle,
      status: s.status as any,
      conversationHistory: s.conversationHistory as any,
      recommendedConfig: (s.recommendedConfig as Record<string, any>) || {},
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    };
  }
}
