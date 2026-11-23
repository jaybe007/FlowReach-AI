import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MessageDeliveryStatus } from '@flowreach/shared';

export interface ISendEmailOptions {
  to: string;
  from?: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  headers?: Record<string, string>;
  unsubscribeUrl?: string;
  credentials?: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
  };
}

export interface IEmailSendOutput {
  success: boolean;
  providerMessageId?: string;
  status: MessageDeliveryStatus;
  error?: string;
}

@Injectable()
export class EmailChannelAdapter {
  private readonly logger = new Logger(EmailChannelAdapter.name);
  private defaultTransporter: nodemailer.Transporter | null = null;
  private readonly defaultFrom: string;
  private readonly appUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.defaultFrom = this.configService.get<string>(
      'EMAIL_FROM_ADDRESS',
      'outreach@flowreach.ai',
    );
    this.appUrl = this.configService.get<string>('APP_URL', 'http://localhost:5173');
    this.initDefaultTransporter();
  }

  private initDefaultTransporter() {
    try {
      const host = this.configService.get<string>('SMTP_HOST', 'localhost');
      const port = this.configService.get<number>('SMTP_PORT', 1025);
      const secure = this.configService.get<boolean>('SMTP_SECURE', false);
      const user = this.configService.get<string>('SMTP_USER', '');
      const pass = this.configService.get<string>('SMTP_PASSWORD', '');

      this.defaultTransporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: user ? { user, pass } : undefined,
      });
      this.logger.log(`Initialized default email adapter (${host}:${port})`);
    } catch (err: any) {
      this.logger.warn(`Could not initialize default SMTP transporter: ${err.message}`);
    }
  }

  async send(options: ISendEmailOptions): Promise<IEmailSendOutput> {
    const fromAddress = options.from || this.defaultFrom;
    const unsubUrl =
      options.unsubscribeUrl ||
      `${this.appUrl}/api/communication/unsubscribe?target=${encodeURIComponent(options.to)}`;

    // Standard CAN-SPAM / GDPR / NDPA Unsubscribe Headers
    const headers: Record<string, string> = {
      'List-Unsubscribe': `<${unsubUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      'X-Entity-Ref-ID': `FR-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      ...(options.headers || {}),
    };

    // Append compliant unsubscribe footer if not already present
    let htmlContent = options.bodyHtml;
    if (htmlContent && !htmlContent.includes('unsubscribe')) {
      htmlContent += `<br/><br/><hr style="border:none;border-top:1px solid #e2e8f0;margin-top:24px;"/><p style="font-size:12px;color:#718096;">You are receiving this business inquiry from FlowReach AI. If you wish to stop receiving these communications, please <a href="${unsubUrl}">unsubscribe here</a>.</p>`;
    }

    try {
      let transporter = this.defaultTransporter;

      // Custom account SMTP credentials if provided
      if (options.credentials?.host) {
        transporter = nodemailer.createTransport({
          host: options.credentials.host,
          port: options.credentials.port || 587,
          secure: options.credentials.secure || false,
          auth: options.credentials.user
            ? {
                user: options.credentials.user,
                pass: options.credentials.pass || '',
              }
            : undefined,
        });
      }

      if (!transporter) {
        this.logger.warn(`No transporter available for email dispatch to ${options.to}. Simulating delivery.`);
        return {
          success: true,
          providerMessageId: `sim-mail-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          status: MessageDeliveryStatus.SENT,
        };
      }

      const info = await transporter.sendMail({
        from: fromAddress,
        to: options.to,
        subject: options.subject,
        text: options.bodyText,
        html: htmlContent || options.bodyText,
        headers,
      });

      this.logger.log(`Email dispatched to ${options.to} (MessageId: ${info.messageId})`);

      return {
        success: true,
        providerMessageId: info.messageId,
        status: MessageDeliveryStatus.SENT,
      };
    } catch (err: any) {
      this.logger.error(`Failed to send email to ${options.to}: ${err.message}`);
      return {
        success: false,
        status: MessageDeliveryStatus.FAILED,
        error: err.message,
      };
    }
  }
}
