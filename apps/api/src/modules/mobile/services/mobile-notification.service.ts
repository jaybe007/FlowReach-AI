import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MobilePushService } from './mobile-push.service';
import { UpdateNotificationPreferenceDto } from '../dto/mobile.dto';
import { NotificationCategory, DEFAULT_MOBILE_NOTIFICATION_PREFERENCES } from '@flowreach/shared';

@Injectable()
export class MobileNotificationService {
  private readonly logger = new Logger(MobileNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pushService: MobilePushService,
  ) {}

  /**
   * Create an in-app notification and trigger mobile push dispatch
   */
  async createNotification(data: {
    userId: string;
    organisationId: string;
    category?: NotificationCategory;
    title: string;
    body: string;
    data?: Record<string, any>;
    deepLink?: string;
  }) {
    const notification = await this.prisma.mobileNotification.create({
      data: {
        userId: data.userId,
        organisationId: data.organisationId,
        category: data.category || 'general',
        title: data.title,
        body: data.body,
        data: data.data,
        deepLink: data.deepLink,
      },
    });

    // Asynchronously dispatch push notification to user's registered devices
    this.pushService.dispatchPush(notification.id, data.userId, {
      title: data.title,
      body: data.body,
      category: data.category,
      data: data.data,
      deepLink: data.deepLink,
    }).catch((err) => {
      this.logger.error(`Error dispatching push for notification ${notification.id}: ${err.message}`);
    });

    return notification;
  }

  /**
   * List paginated notifications for mobile feed
   */
  async listNotifications(
    userId: string,
    organisationId: string,
    params: {
      limit?: number;
      offset?: number;
      isRead?: boolean;
      category?: string;
    },
  ) {
    const take = Math.min(params.limit || 20, 100);
    const skip = params.offset || 0;

    const where: any = {
      userId,
      organisationId,
    };

    if (params.isRead !== undefined) {
      where.isRead = params.isRead;
    }

    if (params.category) {
      where.category = params.category;
    }

    const [items, total] = await Promise.all([
      this.prisma.mobileNotification.findMany({
        where,
        take,
        skip,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.mobileNotification.count({ where }),
    ]);

    return {
      items,
      total,
      limit: take,
      offset: skip,
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.mobileNotification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException(`Notification ${notificationId} not found`);
    }

    return this.prisma.mobileNotification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: string, organisationId: string) {
    const result = await this.prisma.mobileNotification.updateMany({
      where: {
        userId,
        organisationId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return {
      success: true,
      updatedCount: result.count,
    };
  }

  /**
   * Get unread notifications count for badge display
   */
  async getUnreadCount(userId: string, organisationId: string): Promise<number> {
    return this.prisma.mobileNotification.count({
      where: {
        userId,
        organisationId,
        isRead: false,
      },
    });
  }

  /**
   * Get user notification preferences (with defaults populated if missing)
   */
  async getPreferences(userId: string, organisationId: string) {
    const existing = await this.prisma.mobileNotificationPreference.findMany({
      where: { userId, organisationId },
    });

    if (existing.length === 0) {
      // Seed default preferences
      const created = await Promise.all(
        DEFAULT_MOBILE_NOTIFICATION_PREFERENCES.map((pref) =>
          this.prisma.mobileNotificationPreference.create({
            data: {
              userId,
              organisationId,
              category: pref.category,
              pushEnabled: pref.pushEnabled,
              emailEnabled: pref.emailEnabled,
              inAppEnabled: pref.inAppEnabled,
            },
          }),
        ),
      );
      return created;
    }

    return existing;
  }

  /**
   * Update notification preference for a specific category
   */
  async updatePreference(
    userId: string,
    organisationId: string,
    dto: UpdateNotificationPreferenceDto,
  ) {
    return this.prisma.mobileNotificationPreference.upsert({
      where: {
        userId_category: {
          userId,
          category: dto.category,
        },
      },
      create: {
        userId,
        organisationId,
        category: dto.category,
        pushEnabled: dto.pushEnabled ?? true,
        emailEnabled: dto.emailEnabled ?? true,
        inAppEnabled: dto.inAppEnabled ?? true,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
      },
      update: {
        pushEnabled: dto.pushEnabled ?? undefined,
        emailEnabled: dto.emailEnabled ?? undefined,
        inAppEnabled: dto.inAppEnabled ?? undefined,
        quietHoursStart: dto.quietHoursStart ?? undefined,
        quietHoursEnd: dto.quietHoursEnd ?? undefined,
        updatedAt: new Date(),
      },
    });
  }
}
