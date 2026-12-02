// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMIN AUDIT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { AdminAuditCategory } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';

export interface RecordSaasAdminAuditInput {
  organisationId?: string | null;
  actorUserId: string;
  category?: AdminAuditCategory;
  action: string;
  targetEntityType?: string | null;
  targetEntityId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, any>;
}

@Injectable()
export class SaasAdminAuditService {
  private readonly logger = new Logger(SaasAdminAuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordSaasAdminAuditInput) {
    try {
      return await this.prisma.saasAdminAuditEvent.create({
        data: {
          organisationId: input.organisationId ?? null,
          actorUserId: input.actorUserId,
          category: input.category || 'GOVERNANCE',
          action: input.action,
          targetEntityType: input.targetEntityType ?? null,
          targetEntityId: input.targetEntityId ?? null,
          ipAddress: input.ipAddress ?? null,
          details: this.sanitizeDetails(input.details || {}),
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to write SaaS admin audit event (${input.action}): ${err.message}`);
      return null;
    }
  }

  async listEvents(filters?: {
    organisationId?: string;
    category?: string;
    actorUserId?: string;
    limit?: number;
  }) {
    const where: any = {};
    if (filters?.organisationId) where.organisationId = filters.organisationId;
    if (filters?.category) where.category = filters.category;
    if (filters?.actorUserId) where.actorUserId = filters.actorUserId;

    const take = Math.min(Math.max(Number(filters?.limit) || 50, 1), 200);
    const [items, total] = await Promise.all([
      this.prisma.saasAdminAuditEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        include: {
          organisation: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.saasAdminAuditEvent.count({ where }),
    ]);

    return { items, total };
  }

  private sanitizeDetails(details: Record<string, any>): Record<string, any> {
    const clean: Record<string, any> = {};
    const sensitive = new Set([
      'password',
      'secret',
      'token',
      'privateKey',
      'encryptedCredentials',
      'accessKey',
    ]);
    for (const [k, v] of Object.entries(details)) {
      if (sensitive.has(k)) {
        clean[k] = '[REDACTED]';
      } else if (typeof v === 'bigint') {
        clean[k] = v.toString();
      } else {
        clean[k] = v;
      }
    }
    return clean;
  }
}
