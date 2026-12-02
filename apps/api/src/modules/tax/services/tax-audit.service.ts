// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 7: TAX AUDIT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { TaxAuditActionType } from '@flowreach/shared';

export interface RecordTaxAuditEventParams {
  organisationId?: string;
  action: TaxAuditActionType | string;
  actorId?: string;
  actorType?: 'USER' | 'SYSTEM' | 'API';
  ipAddress?: string;
  userAgent?: string;
  previousState?: any;
  newState?: any;
  notes?: string;
}

@Injectable()
export class TaxAuditService {
  private readonly logger = new Logger(TaxAuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Records an immutable tax audit event in tax_audit_events.
   */
  async recordEvent(params: RecordTaxAuditEventParams) {
    try {
      const event = await this.prisma.taxAuditEvent.create({
        data: {
          organisationId: params.organisationId || null,
          action: params.action,
          actorId: params.actorId || null,
          actorType: params.actorType || 'SYSTEM',
          ipAddress: params.ipAddress || null,
          userAgent: params.userAgent || null,
          previousState: params.previousState ? JSON.stringify(params.previousState) : undefined,
          newState: params.newState ? JSON.stringify(params.newState) : undefined,
          notes: params.notes || null,
        },
      });

      this.logger.debug(`Tax audit event recorded: ${params.action} [ID: ${event.id}]`);
      return event;
    } catch (err: any) {
      // Audit logging failures must not silently fail, but should not crash critical operations
      this.logger.error(`Failed to record tax audit event ${params.action}: ${err.message}`, err.stack);
      return null;
    }
  }

  /**
   * Retrieves audit trail for an organisation or action.
   */
  async getAuditTrail(filter: {
    organisationId?: string;
    action?: string;
    limit?: number;
    offset?: number;
  }) {
    const where: any = {};
    if (filter.organisationId) where.organisationId = filter.organisationId;
    if (filter.action) where.action = filter.action;

    const [events, total] = await Promise.all([
      this.prisma.taxAuditEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: filter.limit || 50,
        skip: filter.offset || 0,
      }),
      this.prisma.taxAuditEvent.count({ where }),
    ]);

    return {
      items: events,
      total,
      limit: filter.limit || 50,
      offset: filter.offset || 0,
    };
  }
}
