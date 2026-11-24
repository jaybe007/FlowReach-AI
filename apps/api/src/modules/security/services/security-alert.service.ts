import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateSecurityAlertDto,
  UpdateSecurityAlertDto,
  QuerySecurityAlertsDto,
} from '../dto/security.dto';
import { SecurityAlertStatus, SecuritySeverity } from '@flowreach/shared';

@Injectable()
export class SecurityAlertService {
  private readonly logger = new Logger(SecurityAlertService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new security alert
   */
  async createAlert(dto: CreateSecurityAlertDto, defaultOrgId?: string) {
    const alert = await this.prisma.securityAlert.create({
      data: {
        organisationId: dto.organisationId || defaultOrgId || null,
        title: dto.title,
        description: dto.description || dto.title,
        severity: dto.severity || SecuritySeverity.MEDIUM,
        status: SecurityAlertStatus.OPEN,
        source: dto.source,
        metadata: (dto.details || {}) as any,
      },
    });

    this.logger.warn(`Security alert created: [${alert.severity}] ${alert.title} (Source: ${alert.source})`);
    return alert;
  }

  /**
   * Queries security alerts with tenant isolation
   */
  async queryAlerts(
    query: QuerySecurityAlertsDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 25));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (!isSuperAdmin) {
      if (!organisationId) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      where.organisationId = organisationId;
    } else if (organisationId) {
      where.organisationId = organisationId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.severity) {
      where.severity = query.severity;
    }

    if (query.source) {
      where.source = { contains: query.source, mode: 'insensitive' };
    }

    const [alerts, total] = await Promise.all([
      this.prisma.securityAlert.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.securityAlert.count({ where }),
    ]);

    return {
      data: alerts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single security alert
   */
  async getAlertById(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const alert = await this.prisma.securityAlert.findUnique({
      where: { id },
    });

    if (!alert) {
      throw new NotFoundException(`Security alert with ID ${id} not found`);
    }

    if (!isSuperAdmin && organisationId && alert.organisationId !== organisationId) {
      throw new NotFoundException(`Security alert with ID ${id} not found`);
    }

    return alert;
  }

  /**
   * Updates status of an alert (e.g. triaged, investigating, resolved, false_positive)
   */
  async updateAlertStatus(
    id: string,
    dto: UpdateSecurityAlertDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const existing = await this.getAlertById(id, organisationId, isSuperAdmin);

    const isResolved =
      dto.status === SecurityAlertStatus.RESOLVED ||
      dto.status === SecurityAlertStatus.FALSE_POSITIVE;

    const updated = await this.prisma.securityAlert.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        resolvedAt: isResolved ? new Date() : existing.resolvedAt,
        metadata: dto.resolutionNotes
          ? {
              ...((existing.metadata as any) || {}),
              resolutionNotes: dto.resolutionNotes,
              resolvedAt: new Date().toISOString(),
            }
          : (existing.metadata as any),
      },
    });

    this.logger.log(`Alert ${id} updated to status ${dto.status}`);
    return updated;
  }
}
