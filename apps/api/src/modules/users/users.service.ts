import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        isActive: true,
        isSuperAdmin: true,
        isEmailVerified: true,
        createdAt: true,
        memberships: {
          include: {
            organisation: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName?.trim(),
        lastName: dto.lastName?.trim(),
        phone: dto.phone?.trim(),
        avatarUrl: dto.avatarUrl,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        updatedAt: true,
      },
    });

    await this.auditService.log({
      userId,
      action: 'user.profile_updated',
      resource: 'user',
      resourceId: userId,
      details: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) {
      await this.auditService.log({
        userId,
        action: 'auth.password_change_failed',
        resource: 'user',
        resourceId: userId,
        details: { email: user.email, reason: 'invalid_current_password' },
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException('Current password does not match');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    // Revoke all sessions except current one
    await this.prisma.userSession.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });

    await this.auditService.log({
      userId,
      action: 'auth.password_changed',
      resource: 'user',
      resourceId: userId,
      details: { email: user.email, sessionsRevoked: true },
      ipAddress,
      userAgent,
    });

    return { message: 'Password updated successfully' };
  }

  async getSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: { userId, isRevoked: false },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const session = await this.prisma.userSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    await this.prisma.userSession.update({
      where: { id: sessionId },
      data: { isRevoked: true },
    });

    await this.auditService.log({
      userId,
      action: 'user.session_revoked',
      resource: 'session',
      resourceId: sessionId,
      details: { revokedIp: session.ipAddress },
    });

    return { message: 'Session revoked successfully' };
  }

  async deactivateAccount(userId: string) {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { isActive: false },
      }),
      this.prisma.userSession.updateMany({
        where: { userId },
        data: { isRevoked: true },
      }),
    ]);

    await this.auditService.log({
      userId,
      action: 'user.deactivated',
      resource: 'user',
      resourceId: userId,
      details: { sessionsRevoked: true },
    });

    return { message: 'Account has been deactivated' };
  }
}
