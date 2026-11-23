import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { MessageDeliveryStatus } from '@flowreach/shared';

export interface ISendWhatsAppOptions {
  recipientPhoneNumber: string; // E.164 e.g. "+1234567890" or "1234567890"
  bodyText?: string;
  templateName?: string;
  templateLanguage?: string;
  templateComponents?: any[];
  isWithin24HourWindow?: boolean;
  credentials?: {
    phoneNumberId?: string;
    accessToken?: string;
    wabaId?: string;
    appSecret?: string;
  };
}

export interface IWhatsAppSendOutput {
  success: boolean;
  providerMessageId?: string;
  status: MessageDeliveryStatus;
  error?: string;
  requiresTemplate?: boolean;
}

@Injectable()
export class WhatsAppChannelAdapter {
  private readonly logger = new Logger(WhatsAppChannelAdapter.name);
  private readonly defaultApiVersion = 'v20.0';
  private readonly defaultPhoneNumberId: string;
  private readonly defaultAccessToken: string;
  private readonly defaultAppSecret: string;
  private readonly verifyToken: string;

  constructor(private readonly configService: ConfigService) {
    this.defaultPhoneNumberId = this.configService.get<string>('META_WA_PHONE_NUMBER_ID', '');
    this.defaultAccessToken = this.configService.get<string>('META_WA_ACCESS_TOKEN', '');
    this.defaultAppSecret = this.configService.get<string>('META_WA_APP_SECRET', '');
    this.verifyToken = this.configService.get<string>('META_WA_VERIFY_TOKEN', 'flowreach_wa_webhook_token');
  }

  /**
   * Verify Meta Webhook Subscription Handshake
   */
  verifyWebhookChallenge(mode: string, token: string, challenge: string): string | null {
    if (mode === 'subscribe' && token === this.verifyToken) {
      this.logger.log('Meta WhatsApp Webhook subscription verified successfully');
      return challenge;
    }
    this.logger.warn(`Invalid webhook verification attempt: mode=${mode}, token=${token}`);
    return null;
  }

  /**
   * Verify HMAC-SHA256 signature from X-Hub-Signature-256 header
   */
  verifySignature(rawBody: string | Buffer, signatureHeader?: string, appSecretOverride?: string): boolean {
    const appSecret = appSecretOverride || this.defaultAppSecret;
    if (!appSecret) {
      // In development or if not configured, log warning and allow
      this.logger.warn('META_WA_APP_SECRET not configured; skipping HMAC signature check in development');
      return true;
    }

    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
      this.logger.warn('Missing or malformed X-Hub-Signature-256 header');
      return false;
    }

    const signature = signatureHeader.substring(7);
    const expectedSignature = crypto
      .createHmac('sha256', appSecret)
      .update(rawBody)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8'),
    );

    if (!isValid) {
      this.logger.error('Invalid WhatsApp webhook HMAC-SHA256 signature');
    }
    return isValid;
  }

  /**
   * Send WhatsApp message via official Meta Cloud API v20+
   */
  async send(options: ISendWhatsAppOptions): Promise<IWhatsAppSendOutput> {
    const phoneNumberId = options.credentials?.phoneNumberId || this.defaultPhoneNumberId;
    const accessToken = options.credentials?.accessToken || this.defaultAccessToken;

    // Normalize phone number (strip '+' and non-digits)
    const normalizedPhone = options.recipientPhoneNumber.replace(/\D/g, '');

    // 24-hour Customer Service Window Enforcement:
    // If not within the 24-hour window, Meta strictly requires a pre-approved Template message
    if (!options.isWithin24HourWindow && !options.templateName) {
      this.logger.warn(
        `Outreach to ${normalizedPhone} is outside 24h window and has no pre-approved template name. Freeform message rejected to prevent Meta policy violation.`,
      );
      return {
        success: false,
        status: MessageDeliveryStatus.FAILED,
        error: 'Outside 24-hour window: Meta Cloud API requires a verified template for business-initiated outreach.',
        requiresTemplate: true,
      };
    }

    // Build payload according to Meta Cloud API v20 specs
    let payload: Record<string, any>;

    if (options.templateName) {
      // Template message
      payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'template',
        template: {
          name: options.templateName,
          language: {
            code: options.templateLanguage || 'en_US',
          },
          components: options.templateComponents || [],
        },
      };
    } else {
      // Session/freeform text message within 24-hour window
      payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: options.bodyText || '',
        },
      };
    }

    // If no credentials in dev/test, simulate delivery
    if (!phoneNumberId || !accessToken) {
      this.logger.log(
        `Meta WA credentials not configured. Simulating WhatsApp Cloud API dispatch to ${normalizedPhone}`,
      );
      return {
        success: true,
        providerMessageId: `wamid.simulated.${Date.now()}.${Math.random().toString(36).substring(7)}`,
        status: MessageDeliveryStatus.SENT,
      };
    }

    try {
      const url = `https://graph.facebook.com/${this.defaultApiVersion}/${phoneNumberId}/messages`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as any;

      if (!response.ok) {
        const errorMsg = data.error?.message || response.statusText;
        this.logger.error(`Meta Cloud API error (${response.status}): ${errorMsg}`);
        return {
          success: false,
          status: MessageDeliveryStatus.FAILED,
          error: errorMsg,
        };
      }

      const wamid = data.messages?.[0]?.id;
      this.logger.log(`WhatsApp message dispatched to ${normalizedPhone}. WAMID: ${wamid}`);

      return {
        success: true,
        providerMessageId: wamid,
        status: MessageDeliveryStatus.SENT,
      };
    } catch (err: any) {
      this.logger.error(`Failed to send WhatsApp message via Meta Cloud API: ${err.message}`);
      return {
        success: false,
        status: MessageDeliveryStatus.FAILED,
        error: err.message,
      };
    }
  }

  /**
   * Parse Meta Webhook Inbound Message / Status Event
   */
  parseWebhookPayload(body: any): {
    statuses: Array<{
      providerMessageId: string;
      status: MessageDeliveryStatus;
      timestamp: Date;
      recipientPhone: string;
      error?: string;
    }>;
    messages: Array<{
      providerMessageId: string;
      fromPhone: string;
      text: string;
      timestamp: Date;
      type: string;
    }>;
  } {
    const statuses: Array<any> = [];
    const messages: Array<any> = [];

    if (!body || body.object !== 'whatsapp_business_account') {
      return { statuses, messages };
    }

    const entries = body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field === 'messages') {
          const value = change.value;

          // 1. Process delivery / read status updates
          if (value.statuses && Array.isArray(value.statuses)) {
            for (const item of value.statuses) {
              let mappedStatus: MessageDeliveryStatus = MessageDeliveryStatus.SENT;
              if (item.status === 'delivered') mappedStatus = MessageDeliveryStatus.DELIVERED;
              if (item.status === 'read') mappedStatus = MessageDeliveryStatus.READ;
              if (item.status === 'failed') mappedStatus = MessageDeliveryStatus.FAILED;

              statuses.push({
                providerMessageId: item.id,
                status: mappedStatus,
                timestamp: item.timestamp ? new Date(parseInt(item.timestamp, 10) * 1000) : new Date(),
                recipientPhone: item.recipient_id,
                error: item.errors?.[0]?.message,
              });
            }
          }

          // 2. Process incoming replies from leads/customers
          if (value.messages && Array.isArray(value.messages)) {
            for (const item of value.messages) {
              let textContent = '';
              if (item.type === 'text') {
                textContent = item.text?.body || '';
              } else if (item.type === 'button') {
                textContent = item.button?.text || '';
              } else if (item.type === 'interactive') {
                textContent =
                  item.interactive?.button_reply?.title ||
                  item.interactive?.list_reply?.title ||
                  '';
              }

              messages.push({
                providerMessageId: item.id,
                fromPhone: item.from,
                text: textContent,
                timestamp: item.timestamp ? new Date(parseInt(item.timestamp, 10) * 1000) : new Date(),
                type: item.type,
              });
            }
          }
        }
      }
    }

    return { statuses, messages };
  }
}
