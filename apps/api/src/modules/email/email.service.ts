import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { IEmailJobData, IEmailSendResult } from '@flowreach/shared';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly provider: string;
  private readonly fromAddress: string;
  private readonly appUrl: string;

  constructor(private configService: ConfigService) {
    this.provider = this.configService.get<string>('EMAIL_PROVIDER', 'development');
    this.fromAddress = this.configService.get<string>(
      'EMAIL_FROM_ADDRESS',
      'no-reply@flowreach.ai',
    );
    this.appUrl = this.configService.get<string>('APP_URL', 'http://localhost:5173');

    if (this.provider === 'smtp') {
      this.initSmtpTransporter();
    } else {
      this.logger.log('📧 EmailService running in DEVELOPMENT mode (emails logged to console/dev store)');
    }
  }

  private initSmtpTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST', 'localhost'),
        port: this.configService.get<number>('SMTP_PORT', 1025),
        secure: this.configService.get<boolean>('SMTP_SECURE', false),
        auth: {
          user: this.configService.get<string>('SMTP_USER', ''),
          pass: this.configService.get<string>('SMTP_PASSWORD', ''),
        },
      });
      this.logger.log('✅ SMTP Transporter initialized successfully');
    } catch (err: any) {
      this.logger.error(`Failed to initialize SMTP transporter: ${err.message}`);
    }
  }

  async sendEmail(data: IEmailJobData): Promise<IEmailSendResult> {
    const { to, subject, template, variables } = data;

    const html = this.renderTemplate(template, variables);

    if (this.provider === 'smtp' && this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: `"FlowReach AI" <${this.fromAddress}>`,
          to,
          subject,
          html,
        });

        this.logger.log(`📧 Email sent via SMTP to ${to} (MessageId: ${info.messageId})`);
        return {
          success: true,
          messageId: info.messageId,
          provider: 'smtp',
          queued: false,
        };
      } catch (err: any) {
        this.logger.error(`Failed to send email via SMTP to ${to}: ${err.message}`);
        return {
          success: false,
          provider: 'smtp',
          queued: false,
        };
      }
    }

    // Development Mode
    const logOutput = `
==================== [DEVELOPMENT EMAIL DISPATCH] ====================
TO: ${to}
SUBJECT: ${subject}
TEMPLATE: ${template}
VARIABLES: ${JSON.stringify(variables, null, 2)}
CONTENT PREVIEW:
${variables.actionUrl ? `ACTION LINK: ${variables.actionUrl}` : ''}
======================================================================`;

    this.logger.log(logOutput);

    return {
      success: true,
      messageId: `dev-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      provider: 'development',
      queued: false,
      previewUrl: variables.actionUrl,
    };
  }

  async sendVerificationEmail(email: string, firstName: string, token: string): Promise<IEmailSendResult> {
    const actionUrl = `${this.appUrl}/verify-email?token=${token}`;
    return this.sendEmail({
      to: email,
      subject: 'Verify your FlowReach AI account',
      template: 'verify_email',
      variables: {
        firstName,
        token,
        actionUrl,
      },
    });
  }

  async sendPasswordResetEmail(email: string, firstName: string, token: string): Promise<IEmailSendResult> {
    const actionUrl = `${this.appUrl}/reset-password?token=${token}`;
    return this.sendEmail({
      to: email,
      subject: 'Reset your FlowReach AI password',
      template: 'password_reset',
      variables: {
        firstName,
        token,
        actionUrl,
      },
    });
  }

  async sendInvitationEmail(
    email: string,
    organisationName: string,
    inviterName: string,
    roleName: string,
    token: string,
  ): Promise<IEmailSendResult> {
    const actionUrl = `${this.appUrl}/register?inviteToken=${token}&email=${encodeURIComponent(email)}`;
    return this.sendEmail({
      to: email,
      subject: `You have been invited to join ${organisationName} on FlowReach AI`,
      template: 'organisation_invitation',
      variables: {
        organisationName,
        inviterName,
        roleName,
        token,
        actionUrl,
      },
    });
  }

  private renderTemplate(template: string, vars: Record<string, any>): string {
    const header = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #020617; color: #f8fafc; border-radius: 8px;">
        <div style="text-align: center; padding-bottom: 20px; border-bottom: 1px solid #1e293b;">
          <h1 style="color: #6366f1; margin: 0;">FlowReach AI</h1>
          <p style="color: #94a3b8; margin: 5px 0 0 0; font-size: 13px;">Discover. Connect. Automate. Grow.</p>
        </div>
        <div style="padding: 24px 0;">
    `;

    const footer = `
        </div>
        <div style="border-top: 1px solid #1e293b; padding-top: 20px; text-align: center; color: #64748b; font-size: 12px;">
          <p>© 2026 FlowReach AI. A Cloud Current International Limited Product.</p>
        </div>
      </div>
    `;

    let body = '';
    if (template === 'verify_email') {
      body = `
        <h2 style="color: #f8fafc;">Verify Your Email Address</h2>
        <p>Hello ${vars.firstName},</p>
        <p>Welcome to FlowReach AI! Please click the button below to verify your email address and activate your workspace.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verify Email Address</a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">If you did not sign up for FlowReach AI, you can safely ignore this email.</p>
      `;
    } else if (template === 'password_reset') {
      body = `
        <h2 style="color: #f8fafc;">Reset Your Password</h2>
        <p>Hello ${vars.firstName},</p>
        <p>We received a request to reset your password. Click the link below to choose a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">This link will expire in 1 hour. If you didn't request a password reset, please secure your account immediately.</p>
      `;
    } else if (template === 'organisation_invitation') {
      body = `
        <h2 style="color: #f8fafc;">Workspace Invitation</h2>
        <p>Hello,</p>
        <p><strong>${vars.inviterName}</strong> has invited you to join <strong>${vars.organisationName}</strong> on FlowReach AI as a <strong>${vars.roleName}</strong>.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Accept Invitation & Join Team</a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">This invitation is valid for 7 days.</p>
      `;
    } else if (template === 'invoice_issued') {
      body = `
        <h2 style="color: #f8fafc;">New Invoice Issued</h2>
        <p>Hello,</p>
        <p>A new invoice has been issued for <strong>${vars.organisationName}</strong>.</p>
        <div style="background-color: #1e293b; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Invoice Number:</strong> ${vars.invoiceNumber}</p>
          <p style="margin: 4px 0;"><strong>Total Amount:</strong> ${vars.totalAmount}</p>
          <p style="margin: 4px 0;"><strong>Due Date:</strong> ${vars.dueDate}</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">View Invoice & Pay Online</a>
        </div>
        <p style="color: #94a3b8; font-size: 13px;">You can download your PDF invoice directly in the Customer Billing Portal.</p>
      `;
    } else if (template === 'payment_received') {
      body = `
        <h2 style="color: #16a34a;">Payment Receipt Confirmed</h2>
        <p>Hello,</p>
        <p>We have successfully received and allocated payment for <strong>${vars.organisationName}</strong>.</p>
        <div style="background-color: #1e293b; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Invoice Reference:</strong> ${vars.invoiceNumber}</p>
          <p style="margin: 4px 0;"><strong>Allocated Amount:</strong> ${vars.allocatedAmount}</p>
          <p style="margin: 4px 0;"><strong>Remaining Balance:</strong> ${vars.balanceDue}</p>
          <p style="margin: 4px 0;"><strong>Provider:</strong> ${vars.provider} (${vars.reference})</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #16a34a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">View Payment History</a>
        </div>
      `;
    } else if (template === 'credit_note_issued') {
      body = `
        <h2 style="color: #059669;">Credit Note Issued</h2>
        <p>Hello,</p>
        <p>A credit adjustment has been processed for <strong>${vars.organisationName}</strong>.</p>
        <div style="background-color: #1e293b; padding: 16px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Credit Note Number:</strong> ${vars.creditNoteNumber}</p>
          <p style="margin: 4px 0;"><strong>Original Invoice:</strong> ${vars.originalInvoiceNumber}</p>
          <p style="margin: 4px 0;"><strong>Credited Amount:</strong> ${vars.creditedAmount}</p>
          <p style="margin: 4px 0;"><strong>Reason:</strong> ${vars.reason}</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${vars.actionUrl}" style="background-color: #059669; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">View Credit Notes</a>
        </div>
      `;
    } else {
      body = `<p>Notification from FlowReach AI: ${JSON.stringify(vars)}</p>`;
    }

    return `${header}${body}${footer}`;
  }
}
