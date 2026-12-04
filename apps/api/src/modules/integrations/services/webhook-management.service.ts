import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import * as crypto from 'crypto';
import {
  CreateWebhookEndpointDto,
  UpdateWebhookEndpointDto,
} from '../dto/integrations.dto';
import { validateDestinationUrl } from '../utils/ssrf-protection.util';
import {
  WebhookEndpointStatus,
  WebhookDeliveryStatus,
} from '@flowreach/shared';

@Injectable()
export class WebhookManagementService {
  private readonly logger = new Logger(WebhookManagementService.name);
  private readonly encryptionKey = crypto
    .createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'flowreach-webhook-signing-secret-master-key-32')
    .digest();

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Symmetrically encrypts a webhook signing secret for secure at-rest storage.
   */
  private encryptSecret(secret: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    let encrypted = cipher.update(secret, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  }

  /**
   * Decrypts a stored webhook signing secret to compute HMAC-SHA256 signatures.
   */
  public decryptSecret(encryptedPayload: string): string {
    try {
      const parts = encryptedPayload.split(':');
      if (parts.length !== 3) return '';
      const [ivHex, authTagHex, encrypted] = parts;
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch {
      return '';
    }
  }

  /**
   * Computes the HMAC-SHA256 signature for outgoing webhook payload.
   */
  public generateHmacSignature(payload: string, secret: string, timestamp: number): string {
    const signedData = `${timestamp}.${payload}`;
    return crypto.createHmac('sha256', secret).update(signedData).digest('hex');
  }

  /**
   * Registers a new outbound webhook endpoint with SSRF validation.
   */
  async createEndpoint(
    organisationId: string,
    dto: CreateWebhookEndpointDto,
    userId?: string,
  ) {
    // 1. SSRF destination verification
    await validateDestinationUrl(dto.targetUrl);

    // 2. Generate cryptographically strong signing secret
    const rawSecret = `whsec_${crypto.randomBytes(24).toString('hex')}`;
    const secretPrefix = rawSecret.substring(0, 14);
    const secretHash = crypto.createHash('sha256').update(rawSecret).digest('hex');
    const encryptedSecret = this.encryptSecret(rawSecret);

    // 3. Persist endpoint and topic subscriptions in a transaction
    const endpoint = await this.prisma.integrationWebhookEndpoint.create({
      data: {
        organisationId,
        name: dto.name,
        targetUrl: dto.targetUrl,
        secretHash,
        secretPrefix,
        rateLimitPerSecond: dto.rateLimitPerSecond || 10,
        filterMetadata: {
          ...(dto.filterMetadata || {}),
          _encSecret: encryptedSecret,
        },
        status: WebhookEndpointStatus.ACTIVE,
        subscriptions: {
          create: dto.eventTopics.map((topic) => ({ eventTopic: topic })),
        },
      },
      include: { subscriptions: true },
    });

    this.logger.log(`Created webhook endpoint "${endpoint.name}" (${endpoint.id}) for org ${organisationId}`);

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.webhook_created',
      resource: 'webhook_endpoint',
      resourceId: endpoint.id,
      details: {
        name: endpoint.name,
        targetUrl: endpoint.targetUrl,
        eventTopics: dto.eventTopics,
      },
    });

    return {
      endpoint: {
        id: endpoint.id,
        name: endpoint.name,
        targetUrl: endpoint.targetUrl,
        secretPrefix: endpoint.secretPrefix,
        status: endpoint.status,
        subscriptions: endpoint.subscriptions.map((s: any) => s.eventTopic),
        createdAt: endpoint.createdAt,
      },
      signingSecret: rawSecret, // Returned ONLY upon initial creation!
    };
  }

  /**
   * Lists all registered endpoints for an organisation.
   */
  async listEndpoints(organisationId: string) {
    const endpoints = await this.prisma.integrationWebhookEndpoint.findMany({
      where: { organisationId },
      include: { subscriptions: true },
      orderBy: { createdAt: 'desc' },
    });

    return endpoints.map((ep: any) => ({
      id: ep.id,
      name: ep.name,
      targetUrl: ep.targetUrl,
      secretPrefix: ep.secretPrefix,
      status: ep.status,
      consecutiveFailures: ep.consecutiveFailures,
      rateLimitPerSecond: ep.rateLimitPerSecond,
      subscriptions: ep.subscriptions.map((s: any) => s.eventTopic),
      createdAt: ep.createdAt,
      updatedAt: ep.updatedAt,
    }));
  }

  /**
   * Updates an existing webhook endpoint.
   */
  async updateEndpoint(organisationId: string, endpointId: string, dto: UpdateWebhookEndpointDto) {
    const endpoint = await this.prisma.integrationWebhookEndpoint.findFirst({
      where: { id: endpointId, organisationId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found.');
    }

    if (dto.targetUrl) {
      await validateDestinationUrl(dto.targetUrl);
    }

    if (dto.eventTopics && dto.eventTopics.length > 0) {
      // Replace subscriptions
      await this.prisma.integrationWebhookSubscription.deleteMany({
        where: { endpointId },
      });
      await this.prisma.integrationWebhookSubscription.createMany({
        data: dto.eventTopics.map((t) => ({ endpointId, eventTopic: t })),
      });
    }

    const updated = await this.prisma.integrationWebhookEndpoint.update({
      where: { id: endpointId },
      data: {
        name: dto.name,
        targetUrl: dto.targetUrl,
        status: dto.status,
      },
      include: { subscriptions: true },
    });

    return {
      id: updated.id,
      name: updated.name,
      targetUrl: updated.targetUrl,
      status: updated.status,
      subscriptions: updated.subscriptions.map((s: any) => s.eventTopic),
    };
  }

  /**
   * Deletes a webhook endpoint.
   */
  async deleteEndpoint(organisationId: string, endpointId: string, userId?: string) {
    const endpoint = await this.prisma.integrationWebhookEndpoint.findFirst({
      where: { id: endpointId, organisationId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found.');
    }

    await this.prisma.integrationWebhookEndpoint.delete({
      where: { id: endpointId },
    });

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.webhook_deleted',
      resource: 'webhook_endpoint',
      resourceId: endpointId,
      details: { name: endpoint.name, targetUrl: endpoint.targetUrl },
    });

    return { success: true, message: 'Webhook endpoint deleted.' };
  }

  /**
   * Rotates signing secret for an endpoint.
   */
  async rotateSecret(organisationId: string, endpointId: string, userId?: string) {
    const endpoint = await this.prisma.integrationWebhookEndpoint.findFirst({
      where: { id: endpointId, organisationId },
    });

    if (!endpoint) {
      throw new NotFoundException('Webhook endpoint not found.');
    }

    const rawSecret = `whsec_${crypto.randomBytes(24).toString('hex')}`;
    const secretPrefix = rawSecret.substring(0, 14);
    const secretHash = crypto.createHash('sha256').update(rawSecret).digest('hex');
    const encryptedSecret = this.encryptSecret(rawSecret);

    const filterMetadata = (endpoint.filterMetadata as Record<string, any>) || {};
    filterMetadata._encSecret = encryptedSecret;

    await this.prisma.integrationWebhookEndpoint.update({
      where: { id: endpointId },
      data: {
        secretHash,
        secretPrefix,
        filterMetadata,
      },
    });

    await this.auditService?.log({
      organisationId,
      userId: userId ?? null,
      action: 'integration.webhook_secret_rotated',
      resource: 'webhook_endpoint',
      resourceId: endpointId,
      details: { name: endpoint.name, secretPrefix },
    });

    return {
      endpointId,
      secretPrefix,
      newSigningSecret: rawSecret, // Displayed once!
    };
  }

  /**
   * Canonical event publishing method called across domain modules.
   * Matches subscriptions, creates deliveries, and persists to outbox.
   */
  async publishEvent(
    organisationId: string,
    eventTopic: string,
    payload: Record<string, any>,
    sourceModule: string,
  ) {
    try {
      // 1. Write to transactional outbox
      await this.prisma.integrationEventOutbox.create({
        data: {
          organisationId,
          eventTopic,
          payload,
          status: 'pending',
        },
      });

      // 2. Find matching active endpoints
      const endpoints = await this.prisma.integrationWebhookEndpoint.findMany({
        where: {
          organisationId,
          status: WebhookEndpointStatus.ACTIVE,
          subscriptions: {
            some: {
              eventTopic,
              isActive: true,
            },
          },
        },
      });

      if (endpoints.length === 0) {
        return; // No subscribers for this topic in this tenant
      }

      // 3. Create canonical WebhookEvent
      const webhookEvent = await this.prisma.integrationWebhookEvent.create({
        data: {
          organisationId,
          eventTopic,
          payload,
          sourceModule,
          occurredAt: new Date(),
        },
      });

      // 4. Create delivery record for each matching endpoint
      for (const ep of endpoints) {
        await this.prisma.integrationWebhookDelivery.create({
          data: {
            endpointId: ep.id,
            eventId: webhookEvent.id,
            attemptNumber: 1,
            status: WebhookDeliveryStatus.PENDING,
          },
        });
      }

      this.logger.log(
        `Dispatched event "${eventTopic}" to ${endpoints.length} webhook endpoint(s) for org ${organisationId}`,
      );
    } catch (err: any) {
      this.logger.error(`Failed to publish webhook event "${eventTopic}": ${err.message}`);
    }
  }

  /**
   * Retrieves delivery history for an organisation or specific endpoint.
   */
  async listDeliveries(organisationId: string, endpointId?: string, limit: number = 50) {
    const where: any = {
      endpoint: { organisationId },
    };

    if (endpointId) {
      where.endpointId = endpointId;
    }

    const deliveries = await this.prisma.integrationWebhookDelivery.findMany({
      where,
      take: limit,
      orderBy: { dispatchedAt: 'desc' },
      include: {
        endpoint: { select: { id: true, name: true, targetUrl: true } },
        event: { select: { id: true, eventTopic: true, sourceModule: true, occurredAt: true } },
      },
    });

    return deliveries;
  }

  /**
   * Manually replays an event delivery.
   */
  async replayDelivery(organisationId: string, deliveryId: string) {
    const delivery = await this.prisma.integrationWebhookDelivery.findFirst({
      where: {
        id: deliveryId,
        endpoint: { organisationId },
      },
      include: { endpoint: true, event: true },
    });

    if (!delivery) {
      throw new NotFoundException('Webhook delivery record not found.');
    }

    const newDelivery = await this.prisma.integrationWebhookDelivery.create({
      data: {
        endpointId: delivery.endpointId,
        eventId: delivery.eventId,
        attemptNumber: delivery.attemptNumber + 1,
        status: WebhookDeliveryStatus.PENDING,
      },
    });

    return {
      success: true,
      message: 'Webhook delivery re-queued successfully.',
      deliveryId: newDelivery.id,
    };
  }
}
