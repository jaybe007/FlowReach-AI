import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ISessionInfo } from '@flowreach/shared';

@Injectable()
export class SessionSecurityService {
  private readonly logger = new Logger(SessionSecurityService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns all active (unrevoked, unexpired) sessions for a user
   */
  async getUserSessions(userId: string, currentSessionId?: string): Promise<ISessionInfo[]> {
    const sessions = await this.prisma.userSession.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions.map((session) => {
      const device = this.parseUserAgent(session.userAgent || '');
      return {
        id: session.id,
        userId: session.userId,
        ipAddress: session.ipAddress ? this.maskIpAddress(session.ipAddress) : 'Unknown',
        userAgent: session.userAgent || 'Unknown',
        device,
        browser: device.split(' on ')[0] || 'Browser',
        os: device.split(' on ')[1] || 'Unknown OS',
        isCurrent: session.id === currentSessionId,
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
      };
    });
  }

  /**
   * Revokes a specific session belonging to the user
   */
  async revokeSession(userId: string, sessionId: string): Promise<{ success: boolean; message: string }> {
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.userId !== userId) {
      throw new ForbiddenException('Cannot revoke a session belonging to another user');
    }

    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { isRevoked: true },
    });

    this.logger.log(`User ${userId} revoked session ${sessionId}`);
    return { success: true, message: 'Session revoked successfully' };
  }

  /**
   * Revokes all active sessions for the user except optionally the current one
   */
  async revokeAllUserSessions(
    userId: string,
    exceptSessionId?: string,
  ): Promise<{ revokedCount: number }> {
    const where: any = {
      userId,
      isRevoked: false,
    };

    if (exceptSessionId) {
      where.id = { not: exceptSessionId };
    }

    const result = await this.prisma.userSession.updateMany({
      where,
      data: { isRevoked: true },
    });

    this.logger.log(`Revoked ${result.count} active sessions for user ${userId}`);
    return { revokedCount: result.count };
  }

  /**
   * Periodically purges or invalidates expired sessions
   */
  async cleanupExpiredSessions(): Promise<{ expiredCount: number }> {
    const now = new Date();
    const result = await this.prisma.userSession.updateMany({
      where: {
        isRevoked: false,
        expiresAt: { lte: now },
      },
      data: { isRevoked: true },
    });

    this.logger.log(`Auto-cleaned ${result.count} expired sessions`);
    return { expiredCount: result.count };
  }

  /**
   * Helper to parse user agent strings into friendly device/os descriptions
   */
  private parseUserAgent(ua: string): string {
    if (!ua) return 'Unknown Device';
    let browser = 'Unknown Browser';
    let os = 'Unknown OS';

    if (ua.includes('Edg/')) browser = 'Microsoft Edge';
    else if (ua.includes('Chrome/')) browser = 'Google Chrome';
    else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Firefox/')) browser = 'Firefox';
    else if (ua.includes('PostmanRuntime')) browser = 'Postman API Client';
    else if (ua.includes('curl/')) browser = 'cURL';

    if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
    else if (ua.includes('Windows NT')) os = 'Windows';
    else if (ua.includes('Macintosh') || ua.includes('Mac OS X')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    return `${browser} on ${os}`;
  }

  /**
   * Helper to mask IP address for privacy
   */
  private maskIpAddress(ip: string): string {
    if (ip.includes('.')) {
      const parts = ip.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.*.*`;
      }
    }
    if (ip.includes(':')) {
      const parts = ip.split(':');
      if (parts.length > 2) {
        return `${parts[0]}:${parts[1]}:*:*`;
      }
    }
    return ip;
  }
}
