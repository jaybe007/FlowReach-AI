import {
  Injectable,
  UnauthorizedException,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { SecuritySeverity, SecurityAlertStatus } from '@flowreach/shared';

@Injectable()
export class BruteForceProtectionService {
  private readonly logger = new Logger(BruteForceProtectionService.name);
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MINUTES = 15;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Asserts whether user is currently permitted to attempt login
   */
  async checkLoginAllowed(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, lockedUntil: true, failedLoginAttempts: true },
    });

    if (!user) return;

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / (60 * 1000),
      );
      this.logger.warn(`Locked account login attempt: ${user.email}. Remaining lockout: ${remainingMinutes}m`);
      throw new UnauthorizedException(
        `Account is temporarily locked due to repeated failed login attempts. Please try again in ${remainingMinutes} minute(s) or reset your password.`,
      );
    }
  }

  /**
   * Records a failed login attempt and locks account if threshold exceeded
   */
  async recordFailedAttempt(
    userId: string,
    organisationId?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<{ isLocked: boolean; attempts: number; remainingAttempts: number }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, failedLoginAttempts: true, lockedUntil: true },
    });

    if (!user) {
      return { isLocked: false, attempts: 1, remainingAttempts: this.MAX_FAILED_ATTEMPTS - 1 };
    }

    const currentAttempts = (user.failedLoginAttempts || 0) + 1;
    const shouldLock = currentAttempts >= this.MAX_FAILED_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(Date.now() + this.LOCKOUT_DURATION_MINUTES * 60 * 1000)
      : null;

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: currentAttempts,
        lockedUntil,
      },
    });

    // Record security event
    await this.prisma.securityEvent.create({
      data: {
        organisationId: organisationId || null,
        userId: user.id,
        eventType: shouldLock ? 'AUTH_ACCOUNT_LOCKED' : 'AUTH_LOGIN_FAILED',
        severity: shouldLock ? SecuritySeverity.HIGH : SecuritySeverity.LOW,
        ipAddress,
        userAgent,
        details: {
          email: user.email,
          attemptCount: currentAttempts,
          threshold: this.MAX_FAILED_ATTEMPTS,
          lockedUntil: lockedUntil?.toISOString() || null,
        },
      },
    });

    // If locked, create high-severity SecurityAlert
    if (shouldLock) {
      this.logger.warn(`Account locked for user ${user.email} after ${currentAttempts} failed attempts`);

      await this.prisma.securityAlert.create({
        data: {
          organisationId: organisationId || null,
          title: `Account Locked: Potential Brute-Force Attack on ${user.email}`,
          description: `User account locked for ${this.LOCKOUT_DURATION_MINUTES} minutes after ${currentAttempts} consecutive failed login attempts.`,
          severity: SecuritySeverity.HIGH,
          status: SecurityAlertStatus.NEW,
          source: 'BruteForceProtectionService',
          metadata: {
            userId: user.id,
            email: user.email,
            ipAddress,
            userAgent,
            failedAttempts: currentAttempts,
            lockoutMinutes: this.LOCKOUT_DURATION_MINUTES,
          },
        },
      });

      await this.auditService?.log({
        organisationId: organisationId || null,
        userId: user.id,
        action: 'auth.account_locked',
        resource: 'user',
        resourceId: user.id,
        details: {
          email: user.email,
          attempts: currentAttempts,
          lockoutMinutes: this.LOCKOUT_DURATION_MINUTES,
        },
        ipAddress,
        userAgent,
      });

      await this.auditService?.log({
        organisationId: organisationId || null,
        userId: user.id,
        action: 'security.suspicious_activity',
        resource: 'user',
        resourceId: user.id,
        details: {
          signal: 'brute_force_lockout',
          email: user.email,
          attempts: currentAttempts,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      isLocked: shouldLock,
      attempts: currentAttempts,
      remainingAttempts: Math.max(0, this.MAX_FAILED_ATTEMPTS - currentAttempts),
    };
  }

  /**
   * Resets failed login attempts upon successful authentication
   */
  async recordSuccessfulLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  }

  /**
   * Administrative unlock of an account
   */
  async adminUnlockAccount(userId: string, adminUserId: string): Promise<void> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await this.prisma.securityEvent.create({
      data: {
        userId,
        eventType: 'AUTH_ACCOUNT_UNLOCKED_BY_ADMIN',
        severity: SecuritySeverity.MEDIUM,
        details: {
          unlockedByUserId: adminUserId,
          targetEmail: user.email,
        },
      },
    });

    this.logger.log(`Account ${user.email} unlocked by admin ${adminUserId}`);

    await this.auditService?.log({
      userId: adminUserId,
      action: 'auth.account_unlocked',
      resource: 'user',
      resourceId: userId,
      details: {
        targetUserId: userId,
        targetEmail: user.email,
        unlockedByUserId: adminUserId,
      },
    });
  }
}
