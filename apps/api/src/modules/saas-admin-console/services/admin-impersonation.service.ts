// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: AUDITED ADMIN IMPERSONATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { IMPERSONATION_DEFAULTS, SAAS_ADMIN_AUDIT_ACTIONS } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { StartImpersonationSessionDto } from '../dto/saas-admin-console.dto';
import { SaasAdminAuditService } from './saas-admin-audit.service';

@Injectable()
export class AdminImpersonationService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: SaasAdminAuditService,
  ) {}

  async startSession(
    dto: StartImpersonationSessionDto,
    adminUserId: string,
    ipAddress?: string,
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: dto.targetOrganisationId },
      select: { id: true, name: true, slug: true },
    });
    if (!org) {
      throw new NotFoundException(`Target organisation '${dto.targetOrganisationId}' not found.`);
    }

    const ttlMinutes = dto.ttlMinutes ?? IMPERSONATION_DEFAULTS.DEFAULT_TTL_MINUTES;
    if (
      ttlMinutes < IMPERSONATION_DEFAULTS.MIN_TTL_MINUTES ||
      ttlMinutes > IMPERSONATION_DEFAULTS.MAX_TTL_MINUTES
    ) {
      throw new BadRequestException(
        `Impersonation session TTL must be between ${IMPERSONATION_DEFAULTS.MIN_TTL_MINUTES} and ${IMPERSONATION_DEFAULTS.MAX_TTL_MINUTES} minutes.`,
      );
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);
    const sessionCode = `IMP-${now.getUTCFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const session = await this.prisma.adminImpersonationSession.create({
      data: {
        sessionCode,
        adminUserId,
        targetOrganisationId: dto.targetOrganisationId,
        targetUserId: dto.targetUserId ?? null,
        accessMode: dto.accessMode || 'READ_ONLY',
        reason: dto.reason.trim(),
        ticketReference: dto.ticketReference?.trim() || null,
        status: 'ACTIVE',
        ipAddress: ipAddress ?? null,
        startedAt: now,
        expiresAt,
      },
      include: {
        targetOrganisation: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditService?.record({
      organisationId: session.targetOrganisationId,
      actorUserId: adminUserId,
      category: 'IMPERSONATION',
      action: SAAS_ADMIN_AUDIT_ACTIONS.IMPERSONATION_STARTED,
      targetEntityType: 'AdminImpersonationSession',
      targetEntityId: session.id,
      ipAddress,
      details: {
        sessionCode: session.sessionCode,
        accessMode: session.accessMode,
        ttlMinutes,
        ticketReference: session.ticketReference,
        reason: session.reason,
      },
    });

    return session;
  }

  async endSession(sessionId: string, actorUserId: string, ipAddress?: string) {
    const existing = await this.prisma.adminImpersonationSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing) {
      throw new NotFoundException(`Impersonation session '${sessionId}' not found.`);
    }
    if (existing.status !== 'ACTIVE') {
      throw new BadRequestException(`Session '${existing.sessionCode}' is already ${existing.status}.`);
    }

    const ended = await this.prisma.adminImpersonationSession.update({
      where: { id: sessionId },
      data: {
        status: 'ENDED',
        endedAt: new Date(),
        endedByUserId: actorUserId,
      },
      include: {
        targetOrganisation: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditService?.record({
      organisationId: ended.targetOrganisationId,
      actorUserId,
      category: 'IMPERSONATION',
      action: SAAS_ADMIN_AUDIT_ACTIONS.IMPERSONATION_ENDED,
      targetEntityType: 'AdminImpersonationSession',
      targetEntityId: ended.id,
      ipAddress,
      details: { sessionCode: ended.sessionCode },
    });

    return ended;
  }

  async listSessions(filters?: { status?: string; targetOrganisationId?: string }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.targetOrganisationId) where.targetOrganisationId = filters.targetOrganisationId;

    const now = new Date();
    const rows = await this.prisma.adminImpersonationSession.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: 100,
      include: {
        targetOrganisation: { select: { id: true, name: true, slug: true } },
      },
    });

    return rows.map((row) => ({
      ...row,
      isExpired: row.status === 'ACTIVE' && row.expiresAt < now,
    }));
  }
}
