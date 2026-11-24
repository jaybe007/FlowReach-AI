import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

export interface IWebhookDeliveryJob {
  deliveryId?: string;
  organisationId?: string;
}

@Injectable()
export class WebhookDeliveryProcessor {
  private readonly logger = new Logger(WebhookDeliveryProcessor.name);
  private readonly prisma = new PrismaClient();
  private readonly encryptionKey = crypto
    .createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'flowreach-webhook-signing-secret-master-key-32')
    .digest();

  private decryptSecret(encryptedPayload: string): string {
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

  async process(job: { id?: string; data: IWebhookDeliveryJob }) {
    this.logger.log(`Processing webhook delivery job ${job.id || 'direct'}`);

    // If specific delivery ID passed, process it; otherwise process pending deliveries
    const deliveries = job.data.deliveryId
      ? await this.prisma.integrationWebhookDelivery.findMany({
          where: { id: job.data.deliveryId },
          include: { endpoint: true, event: true },
        })
      : await this.prisma.integrationWebhookDelivery.findMany({
          where: {
            OR: [
              { status: 'pending' },
              { status: 'retrying', nextRetryAt: { lte: new Date() } },
            ],
          },
          take: 20,
          include: { endpoint: true, event: true },
        });

    for (const delivery of deliveries) {
      await this.executeDelivery(delivery);
    }

    return { status: 'completed', count: deliveries.length };
  }

  private async executeDelivery(delivery: any) {
    const { endpoint, event } = delivery;

    if (!endpoint || !event || endpoint.status === 'disabled') {
      await this.prisma.integrationWebhookDelivery.update({
        where: { id: delivery.id },
        data: { status: 'failed', errorMessage: 'Endpoint disabled or event missing' },
      });
      return;
    }

    const filterMetadata = (endpoint.filterMetadata as Record<string, any>) || {};
    const encSecret = filterMetadata._encSecret;
    const secret = encSecret ? this.decryptSecret(encSecret) : 'flowreach-default';

    const timestamp = Math.floor(Date.now() / 1000);
    const payloadString = JSON.stringify({
      id: event.id,
      topic: event.eventTopic,
      occurredAt: event.occurredAt,
      data: event.payload,
    });

    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${payloadString}`)
      .digest('hex');

    const startTime = Date.now();
    let httpStatus: number | null = null;
    let responseBody: string | null = null;
    let isSuccess = false;
    let errorMessage: string | null = null;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const res = await fetch(endpoint.targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-FlowReach-Signature': `sha256=${signature}`,
          'X-FlowReach-Timestamp': timestamp.toString(),
          'X-FlowReach-Event-Id': event.id,
          'X-FlowReach-Event-Topic': event.eventTopic,
          'User-Agent': 'FlowReach-Webhook/1.0',
        },
        body: payloadString,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      httpStatus = res.status;
      const text = await res.text();
      responseBody = text.substring(0, 500); // truncate response body preview

      if (res.ok) {
        isSuccess = true;
      } else {
        errorMessage = `HTTP error status ${res.status}`;
      }
    } catch (err: any) {
      errorMessage = err.name === 'AbortError' ? 'Request timed out after 10s' : err.message;
    }

    const durationMs = Date.now() - startTime;

    if (isSuccess) {
      await this.prisma.integrationWebhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: 'delivered',
          httpStatus,
          responseDurationMs: durationMs,
          responseBody,
          nextRetryAt: null,
          errorMessage: null,
        },
      });

      // Reset endpoint consecutive failures
      await this.prisma.integrationWebhookEndpoint.update({
        where: { id: endpoint.id },
        data: { consecutiveFailures: 0 },
      });

      this.logger.log(`Webhook delivery ${delivery.id} succeeded in ${durationMs}ms`);
    } else {
      const nextAttempt = delivery.attemptNumber + 1;
      const maxAttempts = 5;

      if (nextAttempt <= maxAttempts) {
        // Exponential backoff: 15s * 2^(attempt - 1)
        const delaySeconds = 15 * Math.pow(2, delivery.attemptNumber - 1);
        const nextRetryAt = new Date(Date.now() + delaySeconds * 1000);

        await this.prisma.integrationWebhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'retrying',
            attemptNumber: nextAttempt,
            httpStatus,
            responseDurationMs: durationMs,
            errorMessage,
            nextRetryAt,
          },
        });

        this.logger.warn(
          `Webhook delivery ${delivery.id} failed (${errorMessage}). Retrying attempt ${nextAttempt} in ${delaySeconds}s`,
        );
      } else {
        await this.prisma.integrationWebhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'dead_letter',
            httpStatus,
            responseDurationMs: durationMs,
            errorMessage: `Max attempts (${maxAttempts}) exceeded: ${errorMessage}`,
            nextRetryAt: null,
          },
        });

        // Increment endpoint failure counter
        const updatedEndpoint = await this.prisma.integrationWebhookEndpoint.update({
          where: { id: endpoint.id },
          data: { consecutiveFailures: { increment: 1 } },
        });

        if (updatedEndpoint.consecutiveFailures >= 20) {
          await this.prisma.integrationWebhookEndpoint.update({
            where: { id: endpoint.id },
            data: { status: 'failing' },
          });
          this.logger.error(`Webhook endpoint ${endpoint.id} marked as failing (20 consecutive errors).`);
        }
      }
    }
  }
}
