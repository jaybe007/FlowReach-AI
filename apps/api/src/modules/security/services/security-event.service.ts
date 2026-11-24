import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateSecurityEventDto, QuerySecurityEventsDto } from '../dto/security.dto';
import { SecuritySeverity } from '@flowreach/shared';

@Injectable()
export class SecurityEventService {
  private readonly logger = new Logger(SecurityEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Logs a security-specific event to the immutable security ledger
   */
  async logEvent(
    dto: CreateSecurityEventDto,
    context?: {
      userId?: string;
      organisationId?: string;
      ipAddress?: string;
      userAgent?: string;
    },
  ) {
    const event = await this.prisma.securityEvent.create({
      data: {
        organisationId: dto.organisationId || context?.organisationId || null,
        userId: dto.userId || context?.userId || null,
        eventType: dto.eventType,
        severity: dto.severity || SecuritySeverity.INFO,
        ipAddress: dto.ipAddress || context?.ipAddress || null,
        userAgent: dto.userAgent || context?.userAgent || null,
        details: dto.details || {},
      },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    if (dto.severity === SecuritySeverity.HIGH || dto.severity === SecuritySeverity.CRITICAL) {
      this.logger.warn(
        `High/Critical Security Event logged: [${dto.eventType}] org=${event.organisationId} user=${event.userId}`,
      );
    }

    return event;
  }

  /**
   * Queries paginated security events with multi-tenant isolation
   */
  async queryEvents(
    query: QuerySecurityEventsDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 25));
    const skip = (page - 1) * limit;

    const where: any = {};

    // Multi-tenant scoping: Super admins can see all or filter by org, normal users strictly scoped
    if (!isSuperAdmin) {
      if (!organisationId) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      where.organisationId = organisationId;
    } else if (organisationId) {
      where.organisationId = organisationId;
    }

    if (query.eventType) {
      where.eventType = { contains: query.eventType, mode: 'insensitive' };
    }

    if (query.severity) {
      where.severity = query.severity;
    }

    if (query.userId) {
      where.userId = query.userId;
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) where.createdAt.lte = new Date(query.endDate);
    }

    const [events, total] = await Promise.all([
      this.prisma.securityEvent.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
        },
      }),
      this.prisma.securityEvent.count({ where }),
    ]);

    return {
      data: events,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single security event
   */
  async getEventById(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const event = await this.prisma.securityEvent.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Security event with ID ${id} not found`);
    }

    if (!isSuperAdmin && organisationId && event.organisationId !== organisationId) {
      throw new NotFoundException(`Security event with ID ${id} not found`);
    }

    return event;
  }
}
