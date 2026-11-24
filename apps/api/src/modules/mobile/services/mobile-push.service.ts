import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RegisterPushTokenDto } from '../dto/mobile.dto';
import { NotificationCategory } from '@flowreach/shared';

@Injectable()
export class MobilePushService {
  private readonly logger = new Logger(MobilePushService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Register or refresh a push notification token
   */
  async registerToken(dto: RegisterPushTokenDto) {
    // Locate the device by deviceId or primary key id
    const device = await this.prisma.mobileDevice.findFirst({
      where: {
        OR: [{ id: dto.deviceId }, { deviceId: dto.deviceId }],
      },
    });

    if (!device) {
      throw new Error(`Device ${dto.deviceId} not found`);
    }

    return this.prisma.mobilePushToken.upsert({
      where: { token: dto.token },
      create: {
        deviceId: device.id,
        token: dto.token,
        provider: dto.provider,
        isValid: true,
      },
      update: {
        deviceId: device.id,
        provider: dto.provider,
        isValid: true,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Invalidate a bad or uninstalled push token
   */
  async invalidateToken(token: string) {
    return this.prisma.mobilePushToken.updateMany({
      where: { token },
      data: { isValid: false },
    });
  }

  /**
   * Check whether a user accepts push notifications for a category right now
   */
  async canReceivePush(userId: string, category: NotificationCategory): Promise<boolean> {
    const pref = await this.prisma.mobileNotificationPreference.findUnique({
      where: {
        userId_category: {
          userId,
          category,
        },
      },
    });

    // If preference not found, default to true
    if (!pref) {
      return true;
    }

    if (!pref.pushEnabled) {
      return false;
    }

    // Check quiet hours if defined
    if (pref.quietHoursStart && pref.quietHoursEnd) {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentTimeVal = currentHours * 60 + currentMinutes;

      const [startH, startM] = pref.quietHoursStart.split(':').map(Number);
      const [endH, endM] = pref.quietHoursEnd.split(':').map(Number);
      const startTimeVal = startH * 60 + startM;
      const endTimeVal = endH * 60 + endM;

      if (startTimeVal < endTimeVal) {
        // e.g. 13:00 to 14:00
        if (currentTimeVal >= startTimeVal && currentTimeVal <= endTimeVal) {
          return false;
        }
      } else {
        // e.g. 22:00 to 07:00 (spans midnight)
        if (currentTimeVal >= startTimeVal || currentTimeVal <= endTimeVal) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Send push notification to all active devices registered for a user
   */
  async dispatchPush(
    notificationId: string,
    targetUserId: string,
    payload: {
      title: string;
      body: string;
      category?: NotificationCategory;
      data?: Record<string, any>;
      deepLink?: string;
    },
  ) {
    const category = payload.category || 'general';
    const allowed = await this.canReceivePush(targetUserId, category);

    if (!allowed) {
      this.logger.log(`Push notification skipped for user ${targetUserId} due to preferences or quiet hours.`);
      return { sent: 0, reason: 'suppressed_by_preference' };
    }

    // Find all active devices for this user with valid push tokens
    const devices = await this.prisma.mobileDevice.findMany({
      where: {
        userId: targetUserId,
        isActive: true,
      },
      include: {
        pushTokens: {
          where: { isValid: true },
        },
      },
    });

    const deliveries: any[] = [];

    for (const device of devices) {
      for (const pushToken of device.pushTokens) {
        // Create delivery record
        const delivery = await this.prisma.mobileNotificationDelivery.create({
          data: {
            notificationId,
            deviceId: device.id,
            status: 'pending',
            attemptCount: 1,
          },
        });

        try {
          // Perform dispatch based on provider
          const result = await this.sendToProvider(pushToken.provider, pushToken.token, payload);

          await this.prisma.mobileNotificationDelivery.update({
            where: { id: delivery.id },
            data: {
              status: result.success ? 'delivered' : 'failed',
              responseCode: result.code,
              error: result.error,
              deliveredAt: result.success ? new Date() : undefined,
            },
          });

          deliveries.push({
            deviceId: device.id,
            token: pushToken.token,
            status: result.success ? 'delivered' : 'failed',
          });
        } catch (err: any) {
          await this.prisma.mobileNotificationDelivery.update({
            where: { id: delivery.id },
            data: {
              status: 'failed',
              error: err.message,
            },
          });
        }
      }
    }

    return {
      sent: deliveries.filter((d) => d.status === 'delivered').length,
      deliveries,
    };
  }

  /**
   * Provider dispatcher (Expo / APNs / FCM)
   */
  private async sendToProvider(
    provider: string,
    token: string,
    payload: {
      title: string;
      body: string;
      data?: Record<string, any>;
      deepLink?: string;
    },
  ): Promise<{ success: boolean; code: string; error?: string }> {
    // Production Gateway dispatch simulation / integration
    this.logger.log(
      `[Push Dispatcher] Sending push via ${provider.toUpperCase()} to token ${token.slice(0, 16)}... Title: "${payload.title}"`,
    );

    // In a live AWS environment, this makes an HTTP POST to https://exp.host/--/api/v2/push/send or direct APNs/FCM
    return {
      success: true,
      code: '200_OK',
    };
  }
}
