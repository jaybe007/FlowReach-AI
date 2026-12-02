// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW WEBHOOK SERVICE
// Public webhook ingestion, cryptographic token management & timing-safe HMAC verification.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';

export interface IWebhookCredentials {
  webhookToken: string;
  webhookSecret: string;
}

@Injectable()
export class EnterpriseWorkflowWebhookService {
  private readonly logger = new Logger(EnterpriseWorkflowWebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a high-entropy webhook token and cryptographic HMAC secret.
   */
  generateWebhookCredentials(): IWebhookCredentials {
    const webhookToken = `whk_${crypto.randomBytes(24).toString('hex')}`;
    const webhookSecret = `whsec_${crypto.randomBytes(32).toString('hex')}`;
    return { webhookToken, webhookSecret };
  }

  /**
   * Verifies an incoming HMAC-SHA256 signature using timing-safe buffer comparison.
   */
  verifyHmacSignature(
    rawPayload: string | Buffer,
    signatureHeader: string | undefined,
    secret: string,
  ): boolean {
    if (!signatureHeader || !secret) {
      return false;
    }

    try {
      // Support GitHub/Stripe style: "sha256=<hex>" or raw hex
      const cleanSignature = signatureHeader.startsWith('sha256=')
        ? signatureHeader.slice(7)
        : signatureHeader;

      const payloadBuffer = Buffer.isBuffer(rawPayload)
        ? rawPayload
        : Buffer.from(typeof rawPayload === 'object' ? JSON.stringify(rawPayload) : String(rawPayload));

      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(payloadBuffer)
        .digest('hex');

      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
      const actualBuffer = Buffer.from(cleanSignature, 'utf8');

      if (expectedBuffer.length !== actualBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    } catch (err: any) {
      this.logger.warn(`Signature verification failed with error: ${err.message}`);
      return false;
    }
  }

  /**
   * Resolves a webhook trigger by token and verifies its active state and parent workflow.
   */
  async resolveWebhookTrigger(token: string) {
    const trigger = await this.prisma.enterpriseWorkflowTrigger.findUnique({
      where: { webhookToken: token },
      include: {
        workflow: {
          select: {
            id: true,
            organisationId: true,
            status: true,
            activeVersion: true,
            name: true,
          },
        },
      },
    });

    if (!trigger) {
      throw new NotFoundException(`Webhook token '${token}' is invalid or expired.`);
    }

    if (!trigger.isActive) {
      throw new BadRequestException(`Webhook trigger for workflow '${trigger.workflow.name}' is inactive.`);
    }

    if (trigger.workflow.status !== 'active') {
      throw new BadRequestException(
        `Workflow '${trigger.workflow.name}' is currently in '${trigger.workflow.status}' status and cannot accept triggers.`,
      );
    }

    return trigger;
  }
}
