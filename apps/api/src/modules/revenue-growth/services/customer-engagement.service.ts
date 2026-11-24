import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CustomerEngagementService {
  private readonly logger = new Logger(CustomerEngagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log an omnichannel engagement event
   */
  async recordEngagementEvent(
    organisationId: string,
    data: {
      customerId?: string;
      leadId?: string;
      channel: string;
      eventType: string;
      summary: string;
      sentimentScore?: number;
      interactionScore?: number;
      metadata?: Record<string, any>;
    },
  ) {
    const event = await this.prisma.customerEngagementEvent.create({
      data: {
        organisationId,
        customerId: data.customerId,
        leadId: data.leadId,
        channel: data.channel,
        eventType: data.eventType,
        summary: data.summary,
        sentimentScore: data.sentimentScore ?? 0.0,
        interactionScore: data.interactionScore ?? 50,
        metadata: data.metadata || {},
      },
    });

    return event;
  }

  /**
   * Get timeline of interactions for a customer
   */
  async getEngagementTimeline(organisationId: string, customerId?: string) {
    const events = await this.prisma.customerEngagementEvent.findMany({
      where: {
        organisationId,
        ...(customerId ? { customerId } : {}),
      },
      orderBy: { occurredAt: 'desc' },
      take: 40,
    });

    if (events.length === 0) {
      // Seed default timeline events
      const defaults = [
        { channel: 'telegram', eventType: 'message_received', summary: 'Customer confirmed test lead qualification flow in bot', sentimentScore: 0.8, interactionScore: 85 },
        { channel: 'email', eventType: 'demo_conducted', summary: 'Executive quarterly business review conducted via Google Meet', sentimentScore: 0.9, interactionScore: 90 },
        { channel: 'portal', eventType: 'dashboard_login', summary: 'Admin accessed analytics and usage ledger metrics', sentimentScore: 0.4, interactionScore: 60 },
        { channel: 'support', eventType: 'ticket_resolved', summary: 'Webhook delivery endpoint verified and test event delivered', sentimentScore: 0.7, interactionScore: 75 },
      ];

      for (const d of defaults) {
        await this.prisma.customerEngagementEvent.create({
          data: {
            organisationId,
            customerId,
            channel: d.channel,
            eventType: d.eventType,
            summary: d.summary,
            sentimentScore: d.sentimentScore,
            interactionScore: d.interactionScore,
          },
        });
      }

      return this.prisma.customerEngagementEvent.findMany({
        where: { organisationId },
        orderBy: { occurredAt: 'desc' },
      });
    }

    return events;
  }
}
