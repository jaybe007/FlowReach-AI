export type AuditAction =
  | 'auth.register'
  | 'auth.login'
  | 'auth.logout'
  | 'auth.failed_attempt'
  | 'auth.password_reset_request'
  | 'auth.password_reset_complete'
  | 'auth.email_verified'
  | 'organisation.created'
  | 'organisation.updated'
  | 'organisation.suspended'
  | 'organisation.reactivated'
  | 'member.invited'
  | 'member.joined'
  | 'member.removed'
  | 'role.assigned'
  | 'role.revoked'
  | 'role.created'
  | 'role.updated'
  | 'subscription.created'
  | 'subscription.upgraded'
  | 'subscription.downgraded'
  | 'subscription.renewed'
  | 'subscription.suspended'
  | 'subscription.reactivated'
  | 'subscription.cancelled'
  | 'subscription.terminated'
  | 'subscription.trial_started'
  | 'subscription.trial_converted'
  | 'subscription.addon_purchased'
  | 'subscription.addon_cancelled'
  | 'payment.initialized'
  | 'payment.verified'
  | 'payment.succeeded'
  | 'payment.failed'
  | 'payment.refunded'
  | 'payment.webhook_processed'
  | 'payment.reconciliation_completed'
  | 'payment.gateway_configured';

export interface IAuditLogEntry {
  id: string;
  organisationId?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  action: AuditAction;
  resource: string;
  resourceId?: string | null;
  details?: Record<string, any>;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date | string;
}
