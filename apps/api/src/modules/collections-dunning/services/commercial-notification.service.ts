// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 12: COMMERCIAL NOTIFICATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import {
  CommercialNotificationChannel,
  CommercialNotificationEventType,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { EmailService } from '../../email/email.service';

export interface DispatchCommercialNotificationInput {
  organisationId: string;
  subscriptionId?: string;
  invoiceId?: string;
  dunningRecordId?: string;
  eventType: CommercialNotificationEventType | string;
  channel?: CommercialNotificationChannel | string;
  recipientEmail?: string;
  subject: string;
  bodyPreview: string;
  idempotencyKey?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class CommercialNotificationService {
  private readonly logger = new Logger(CommercialNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  async dispatch(input: DispatchCommercialNotificationInput) {
    const channel = (input.channel || 'EMAIL').toUpperCase();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const idempotencyKey =
      input.idempotencyKey?.trim() ||
      `notif:${input.organisationId}:${input.eventType}:${
        input.subscriptionId || input.invoiceId || input.dunningRecordId || 'org'
      }:${channel}:${dateStamp}`;

    const existing = await this.prisma.commercialNotificationLog.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return {
        deduplicated: true,
        notification: existing,
      };
    }

    let recipientEmail = input.recipientEmail?.trim() || null;
    if (channel === 'EMAIL' && !recipientEmail) {
      const [billingProfile, commercialProfile] = await Promise.all([
        this.prisma.billingProfile.findUnique({
          where: { organisationId: input.organisationId },
          select: { billingEmail: true },
        }),
        this.prisma.commercialCustomerProfile.findUnique({
          where: { organisationId: input.organisationId },
          select: { billingEmail: true },
        }),
      ]);
      recipientEmail =
        billingProfile?.billingEmail?.trim() ||
        commercialProfile?.billingEmail?.trim() ||
        null;
    }

    let status: 'SENT' | 'FAILED' | 'SKIPPED' = 'SENT';
    let providerMessageId: string | null = null;
    let errorMessage: string | null = null;
    let sentAt: Date | null = null;

    if (channel === 'EMAIL') {
      if (!recipientEmail) {
        status = 'SKIPPED';
        errorMessage = 'No billing or commercial recipient email configured for organisation.';
      } else if (this.emailService) {
        try {
          const emailRes = await this.emailService.sendEmail({
            to: recipientEmail,
            subject: input.subject,
            template: 'account_notification',
            organisationId: input.organisationId,
            variables: {
              title: input.subject,
              message: input.bodyPreview,
              actionUrl: '/portal',
            },
          });
          if (emailRes.success) {
            status = 'SENT';
            providerMessageId = emailRes.messageId || null;
            sentAt = new Date();
          } else {
            status = 'FAILED';
            errorMessage = 'Email provider reported unsuccessful delivery.';
          }
        } catch (err: any) {
          status = 'FAILED';
          errorMessage = err?.message || 'Unexpected email delivery exception.';
          this.logger.warn(
            `Commercial email failed for org ${input.organisationId} (${input.eventType}): ${errorMessage}`,
          );
        }
      } else {
        sentAt = new Date();
      }
    } else {
      sentAt = new Date();
    }

    const notification = await this.prisma.commercialNotificationLog.create({
      data: {
        idempotencyKey,
        organisationId: input.organisationId,
        subscriptionId: input.subscriptionId || null,
        invoiceId: input.invoiceId || null,
        dunningRecordId: input.dunningRecordId || null,
        eventType: input.eventType,
        channel,
        recipientEmail,
        subject: input.subject,
        bodyPreview: input.bodyPreview,
        status,
        providerMessageId,
        errorMessage,
        sentAt,
        metadata: input.metadata || {},
      },
    });

    return {
      deduplicated: false,
      notification,
    };
  }

  async listForOrganisation(organisationId: string, limit = 50) {
    const take = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return this.prisma.commercialNotificationLog.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  async markAsRead(organisationId: string, notificationId: string) {
    const existing = await this.prisma.commercialNotificationLog.findUnique({
      where: { id: notificationId },
    });
    if (!existing || existing.organisationId !== organisationId) {
      throw new NotFoundException(
        `Commercial notification '${notificationId}' not found for organisation.`,
      );
    }

    return this.prisma.commercialNotificationLog.update({
      where: { id: notificationId },
      data: {
        readAt: existing.readAt || new Date(),
      },
    });
  }

  async listAll(filters?: {
    eventType?: string;
    status?: string;
    channel?: string;
    organisationId?: string;
    limit?: number;
  }) {
    const where: any = {};
    if (filters?.eventType && filters.eventType !== 'ALL') where.eventType = filters.eventType;
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.channel && filters.channel !== 'ALL') where.channel = filters.channel;
    if (filters?.organisationId) where.organisationId = filters.organisationId;

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    return this.prisma.commercialNotificationLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });
  }
}
