import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RegisterMobileDeviceDto } from '../dto/mobile.dto';
import * as crypto from 'crypto';

@Injectable()
export class MobileDeviceService {
  private readonly logger = new Logger(MobileDeviceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Register or update mobile device hardware registration and establish session
   */
  async registerDevice(
    userId: string,
    organisationId: string,
    dto: RegisterMobileDeviceDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.logger.log(`Registering device ${dto.deviceId} for user ${userId}`);

    // Upsert device record
    const device = await this.prisma.mobileDevice.upsert({
      where: { deviceId: dto.deviceId },
      create: {
        userId,
        organisationId,
        deviceId: dto.deviceId,
        platform: dto.platform,
        model: dto.model,
        osVersion: dto.osVersion,
        appVersion: dto.appVersion,
        isActive: true,
        lastActiveAt: new Date(),
      },
      update: {
        userId,
        organisationId,
        platform: dto.platform,
        model: dto.model ?? undefined,
        osVersion: dto.osVersion ?? undefined,
        appVersion: dto.appVersion ?? undefined,
        isActive: true,
        lastActiveAt: new Date(),
      },
    });

    // Create session token hash
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30-day session

    const session = await this.prisma.mobileDeviceSession.create({
      data: {
        deviceId: device.id,
        userId,
        tokenHash,
        ipAddress,
        userAgent,
        expiresAt,
      },
    });

    // Register push token if provided
    if (dto.pushToken) {
      await this.prisma.mobilePushToken.upsert({
        where: { token: dto.pushToken },
        create: {
          deviceId: device.id,
          token: dto.pushToken,
          provider: dto.pushProvider || 'expo',
          isValid: true,
        },
        update: {
          deviceId: device.id,
          provider: dto.pushProvider || 'expo',
          isValid: true,
          updatedAt: new Date(),
        },
      });
    }

    // Record audit log
    await this.prisma.mobileDeviceAuditLog.create({
      data: {
        deviceId: device.id,
        userId,
        action: 'registered',
        ipAddress,
        userAgent,
        metadata: {
          model: dto.model,
          osVersion: dto.osVersion,
          appVersion: dto.appVersion,
          platform: dto.platform,
        },
      },
    });

    return {
      device,
      session: {
        id: session.id,
        token: rawToken,
        expiresAt: session.expiresAt,
      },
    };
  }

  /**
   * List all registered devices for a user
   */
  async listUserDevices(userId: string, organisationId: string) {
    return this.prisma.mobileDevice.findMany({
      where: {
        userId,
        organisationId,
      },
      include: {
        pushTokens: {
          where: { isValid: true },
          select: { id: true, provider: true, registeredAt: true },
        },
        sessions: {
          where: { isRevoked: false },
          select: { id: true, lastUsedAt: true, createdAt: true, ipAddress: true, userAgent: true },
        },
      },
      orderBy: { lastActiveAt: 'desc' },
    });
  }

  /**
   * Revoke device access remotely (e.g. lost phone, compliance wipe)
   */
  async revokeDevice(
    userId: string,
    deviceId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const device = await this.prisma.mobileDevice.findFirst({
      where: {
        OR: [{ id: deviceId }, { deviceId }],
        userId,
      },
    });

    if (!device) {
      throw new NotFoundException(`Device ${deviceId} not found or unauthorized`);
    }

    // Revoke all active sessions
    await this.prisma.mobileDeviceSession.updateMany({
      where: { deviceId: device.id, isRevoked: false },
      data: { isRevoked: true },
    });

    // Invalidate push tokens
    await this.prisma.mobilePushToken.updateMany({
      where: { deviceId: device.id, isValid: true },
      data: { isValid: false },
    });

    // Mark device inactive
    const updated = await this.prisma.mobileDevice.update({
      where: { id: device.id },
      data: { isActive: false },
    });

    // Record audit trail
    await this.prisma.mobileDeviceAuditLog.create({
      data: {
        deviceId: device.id,
        userId,
        action: 'revoked',
        ipAddress,
        userAgent,
        metadata: { reason: 'User or Admin revoked device access' },
      },
    });

    return {
      success: true,
      message: `Device ${device.model || device.deviceId} has been deactivated and all sessions revoked.`,
      device: updated,
    };
  }

  /**
   * Update heartbeat / last active timestamp
   */
  async recordHeartbeat(deviceId: string) {
    return this.prisma.mobileDevice.updateMany({
      where: {
        OR: [{ id: deviceId }, { deviceId }],
      },
      data: { lastActiveAt: new Date() },
    });
  }
}
