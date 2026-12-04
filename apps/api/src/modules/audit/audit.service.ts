import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AuditAction,
  AuditSecurityCategory,
  AUDIT_SECURITY_CATEGORY_ACTIONS,
} from '@flowreach/shared';

const SENSITIVE_DETAIL_KEYS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'passwordHash',
  'secret',
  'mfaSecret',
  'token',
  'refreshToken',
  'accessToken',
  'rawKey',
  'signingSecret',
  'privateKey',
  'encryptedCredentials',
  'credentials',
  'accessKey',
]);

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  private sanitizeDetails(details?: Record<string, any>): Record<string, any> {
    if (!details || typeof details !== 'object') {
      return {};
    }
    const clean: Record<string, any> = {};
    for (const [key, value] of Object.entries(details)) {
      if (SENSITIVE_DETAIL_KEYS.has(key)) {
        clean[key] = '[REDACTED]';
      } else if (typeof value === 'bigint') {
        clean[key] = value.toString();
      } else if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        clean[key] = this.sanitizeDetails(value);
      } else {
        clean[key] = value;
      }
    }
    return clean;
  }

  private async resolveOrganisationId(
    organisationId: string | null | undefined,
    userId: string | null | undefined,
  ): Promise<string | null> {
    if (organisationId) {
      return organisationId;
    }
    if (!userId || !this.prisma?.organisationMember?.findFirst) {
      return null;
    }
    try {
      const membership = await this.prisma.organisationMember.findFirst({
        where: { userId, status: 'active' },
        select: { organisationId: true },
        orderBy: { joinedAt: 'asc' },
      });
      return membership?.organisationId ?? null;
    } catch {
      return null;
    }
  }

  async log(params: {
    organisationId?: string | null;
    userId?: string | null;
    action: AuditAction;
    resource: string;
    resourceId?: string | null;
    details?: Record<string, any>;
    ipAddress?: string | null;
    userAgent?: string | null;
  }) {
    try {
      const resolvedOrgId = await this.resolveOrganisationId(
        params.organisationId,
        params.userId,
      );

      return await this.prisma.auditLog.create({
        data: {
          organisationId: resolvedOrgId,
          userId: params.userId ?? null,
          action: params.action,
          resource: params.resource,
          resourceId: params.resourceId ?? null,
          details: this.sanitizeDetails(params.details),
          ipAddress: params.ipAddress ?? null,
          userAgent: params.userAgent ?? null,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record audit log: ${err.message}`);
      return null;
    }
  }

  async findAll(params: {
    organisationId?: string;
    page?: number;
    limit?: number;
    action?: string;
    category?: AuditSecurityCategory;
    search?: string;
    includePlatformEvents?: boolean;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.organisationId) {
      if (params.includePlatformEvents) {
        where.OR = [
          { organisationId: params.organisationId },
          { organisationId: null },
        ];
      } else {
        where.organisationId = params.organisationId;
      }
    }

    if (params.action) {
      where.action = params.action;
    } else if (
      params.category &&
      params.category !== 'all' &&
      AUDIT_SECURITY_CATEGORY_ACTIONS[params.category]
    ) {
      where.action = { in: AUDIT_SECURITY_CATEGORY_ACTIONS[params.category] };
    }

    if (params.search && params.search.trim().length > 0) {
      const term = params.search.trim();
      const searchFilter = {
        OR: [
          { action: { contains: term, mode: 'insensitive' } },
          { resource: { contains: term, mode: 'insensitive' } },
          { ipAddress: { contains: term, mode: 'insensitive' } },
          { user: { email: { contains: term, mode: 'insensitive' } } },
        ],
      };
      where.AND = Array.isArray(where.AND) ? [...where.AND, searchFilter] : [searchFilter];
    }

    const [items, totalItems] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        hasNextPage: page * limit < totalItems,
        hasPreviousPage: page > 1,
      },
    };
  }
}
