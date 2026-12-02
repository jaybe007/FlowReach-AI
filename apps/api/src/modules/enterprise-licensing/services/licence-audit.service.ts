// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: LICENCE AUDIT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

export interface RecordLicenceAuditInput {
  licenceId?: string | null;
  organisationId?: string | null;
  action: string;
  actorType?: 'USER' | 'ADMIN' | 'NODE' | 'SYSTEM';
  actorId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, any>;
}

@Injectable()
export class LicenceAuditService {
  private readonly logger = new Logger(LicenceAuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordLicenceAuditInput) {
    try {
      return await this.prisma.licenceAuditLog.create({
        data: {
          licenceId: input.licenceId ?? null,
          organisationId: input.organisationId ?? null,
          action: input.action,
          actorType: input.actorType || 'SYSTEM',
          actorId: input.actorId ?? null,
          ipAddress: input.ipAddress ?? null,
          details: this.sanitizeDetails(input.details || {}),
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to write licence audit event (${input.action}): ${err.message}`);
      return null;
    }
  }

  async listLogs(filters?: {
    licenceId?: string;
    organisationId?: string;
    action?: string;
    limit?: number;
  }) {
    const where: any = {};
    if (filters?.licenceId) where.licenceId = filters.licenceId;
    if (filters?.organisationId) where.organisationId = filters.organisationId;
    if (filters?.action) where.action = filters.action;

    const take = Math.min(Math.max(Number(filters?.limit) || 50, 1), 200);
    const [items, total] = await Promise.all([
      this.prisma.licenceAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
      }),
      this.prisma.licenceAuditLog.count({ where }),
    ]);

    return { items, total };
  }

  private sanitizeDetails(details: Record<string, any>): Record<string, any> {
    const redacted: Record<string, any> = {};
    const sensitiveKeys = new Set([
      'privateKey',
      'privateKeyPem',
      'encryptedPrivateKey',
      'masterKey',
      'secret',
      'password',
      'token',
    ]);

    for (const [k, v] of Object.entries(details)) {
      if (sensitiveKeys.has(k)) {
        redacted[k] = '[REDACTED]';
      } else if (typeof v === 'bigint') {
        redacted[k] = v.toString();
      } else {
        redacted[k] = v;
      }
    }
    return redacted;
  }
}
