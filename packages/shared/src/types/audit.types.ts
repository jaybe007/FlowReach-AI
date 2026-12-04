export type AuditAction =
  // 1. Authentication & Login Attempts
  | 'auth.register'
  | 'auth.login'
  | 'auth.logout'
  | 'auth.failed_attempt'
  | 'auth.account_locked'
  | 'auth.account_unlocked'
  | 'auth.mfa_enabled'
  | 'auth.mfa_disabled'
  | 'auth.mfa_recovery_regenerated'
  | 'auth.mfa_failed'
  | 'auth.email_verified'
  // 2. Password Changes & Resets
  | 'auth.password_changed'
  | 'auth.password_change_failed'
  | 'auth.password_reset_request'
  | 'auth.password_reset_complete'
  // User Account & Session Operations
  | 'user.profile_updated'
  | 'user.session_revoked'
  | 'user.deactivated'
  // 3. User Invitations & Membership
  | 'member.invited'
  | 'member.invitation_cancelled'
  | 'member.joined'
  | 'member.removed'
  // 4. Role & Permission Changes
  | 'role.assigned'
  | 'role.revoked'
  | 'role.created'
  | 'role.updated'
  | 'role.deleted'
  | 'role.permissions_updated'
  // 5. API Key Creation & Revocation
  | 'api_key.created'
  | 'api_key.revoked'
  | 'api_key.auth_failed'
  // 6. Integration Connections & Webhooks
  | 'integration.connected'
  | 'integration.disconnected'
  | 'integration.installed'
  | 'integration.configured'
  | 'integration.webhook_created'
  | 'integration.webhook_deleted'
  | 'integration.webhook_secret_rotated'
  // 7. Sensitive Administrative Operations
  | 'organisation.created'
  | 'organisation.updated'
  | 'organisation.suspended'
  | 'organisation.reactivated'
  | 'admin.impersonation_started'
  | 'admin.impersonation_ended'
  | 'admin.maker_checker_requested'
  | 'admin.maker_checker_approved'
  | 'admin.maker_checker_rejected'
  | 'admin.sensitive_operation'
  // 8. Suspicious Account Activity & Security Incidents
  | 'security.suspicious_activity'
  | 'security.incident_created'
  | 'security.policy_updated'
  // Commercial Subscriptions & Payments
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

export type AuditSecurityCategory =
  | 'all'
  | 'login'
  | 'password'
  | 'invitation'
  | 'rbac'
  | 'api_key'
  | 'integration'
  | 'admin'
  | 'suspicious';

export const AUDIT_SECURITY_CATEGORY_ACTIONS: Record<
  Exclude<AuditSecurityCategory, 'all'>,
  AuditAction[]
> = {
  login: [
    'auth.login',
    'auth.logout',
    'auth.failed_attempt',
    'auth.account_locked',
    'auth.account_unlocked',
    'auth.mfa_enabled',
    'auth.mfa_disabled',
    'auth.mfa_failed',
    'auth.mfa_recovery_regenerated',
  ],
  password: [
    'auth.password_changed',
    'auth.password_change_failed',
    'auth.password_reset_request',
    'auth.password_reset_complete',
  ],
  invitation: [
    'member.invited',
    'member.invitation_cancelled',
    'member.joined',
    'member.removed',
  ],
  rbac: [
    'role.created',
    'role.updated',
    'role.deleted',
    'role.permissions_updated',
    'role.assigned',
    'role.revoked',
  ],
  api_key: [
    'api_key.created',
    'api_key.revoked',
    'api_key.auth_failed',
  ],
  integration: [
    'integration.connected',
    'integration.disconnected',
    'integration.installed',
    'integration.configured',
    'integration.webhook_created',
    'integration.webhook_deleted',
    'integration.webhook_secret_rotated',
  ],
  admin: [
    'organisation.created',
    'organisation.updated',
    'organisation.suspended',
    'organisation.reactivated',
    'admin.impersonation_started',
    'admin.impersonation_ended',
    'admin.maker_checker_requested',
    'admin.maker_checker_approved',
    'admin.maker_checker_rejected',
    'admin.sensitive_operation',
    'auth.account_unlocked',
    'user.deactivated',
  ],
  suspicious: [
    'security.suspicious_activity',
    'security.incident_created',
    'auth.account_locked',
    'auth.mfa_failed',
    'auth.password_change_failed',
    'api_key.auth_failed',
  ],
};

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
