export type EmailTemplateType =
  | 'welcome'
  | 'verify_email'
  | 'password_reset'
  | 'organisation_invitation'
  | 'account_notification'
  | 'invoice_issued'
  | 'payment_received'
  | 'credit_note_issued';

export interface IEmailJobData {
  to: string;
  subject: string;
  template: EmailTemplateType;
  variables: Record<string, any>;
  organisationId?: string;
  userId?: string;
}

export interface IEmailSendResult {
  success: boolean;
  messageId?: string;
  provider: 'development' | 'smtp' | 'ses';
  queued: boolean;
  previewUrl?: string;
}
