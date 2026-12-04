import {
  Injectable,
  NotFoundException,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  CreateSecurityIncidentDto,
  UpdateSecurityIncidentDto,
  CreateIncidentActionDto,
  QuerySecurityIncidentsDto,
} from '../dto/security.dto';
import { SecurityIncidentStatus, SecuritySeverity } from '@flowreach/shared';

@Injectable()
export class SecurityIncidentService {
  private readonly logger = new Logger(SecurityIncidentService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  /**
   * Creates a new security incident report and initializes the 7-stage response lifecycle
   */
  async createIncident(dto: CreateSecurityIncidentDto, defaultOrgId?: string) {
    const referenceNumber =
      'INC-' +
      new Date().toISOString().slice(0, 7).replace('-', '') +
      '-' +
      Math.floor(1000 + Math.random() * 9000);

    const incident = await this.prisma.securityIncident.create({
      data: {
        referenceNumber,
        organisationId: dto.organisationId || defaultOrgId || null,
        title: dto.title,
        description: dto.summary || dto.title,
        category: dto.category,
        severity: dto.severity || SecuritySeverity.MEDIUM,
        status: SecurityIncidentStatus.DETECTION,
        containmentNotes: dto.containmentStrategy || null,
        assignedInvestigatorId: dto.assignedToUserId || null,
      },
      include: {
        assignedInvestigator: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    // Create initial action log
    await this.prisma.securityIncidentAction.create({
      data: {
        incidentId: incident.id,
        actionType: 'INCIDENT_CREATED',
        description: `Incident detected and logged with severity ${incident.severity}. Reference: ${referenceNumber}.`,
        performedById: dto.assignedToUserId || null,
      },
    });

    this.logger.warn(`Security Incident logged: #${incident.id} [${incident.severity}] ${incident.title}`);

    await this.auditService?.log({
      organisationId: incident.organisationId,
      userId: dto.assignedToUserId || null,
      action: 'security.incident_created',
      resource: 'security_incident',
      resourceId: incident.id,
      details: {
        referenceNumber: incident.referenceNumber,
        title: incident.title,
        category: incident.category,
        severity: incident.severity,
      },
    });

    if (
      incident.severity === SecuritySeverity.HIGH ||
      incident.severity === SecuritySeverity.CRITICAL
    ) {
      await this.auditService?.log({
        organisationId: incident.organisationId,
        userId: dto.assignedToUserId || null,
        action: 'security.suspicious_activity',
        resource: 'security_incident',
        resourceId: incident.id,
        details: {
          signal: 'high_severity_security_incident',
          referenceNumber: incident.referenceNumber,
          title: incident.title,
          severity: incident.severity,
        },
      });
    }

    return incident;
  }

  /**
   * Queries paginated incidents with multi-tenant isolation
   */
  async queryIncidents(
    query: QuerySecurityIncidentsDto,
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

    if (query.status) where.status = query.status;
    if (query.severity) where.severity = query.severity;
    if (query.category) where.category = query.category;
    if (query.assignedToUserId) where.assignedInvestigatorId = query.assignedToUserId;

    const [incidents, total] = await Promise.all([
      this.prisma.securityIncident.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignedInvestigator: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
          actions: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
      }),
      this.prisma.securityIncident.count({ where }),
    ]);

    return {
      data: incidents,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single security incident with action logs
   */
  async getIncidentById(id: string, organisationId?: string, isSuperAdmin: boolean = false) {
    const incident = await this.prisma.securityIncident.findUnique({
      where: { id },
      include: {
        assignedInvestigator: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        actions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!incident) {
      throw new NotFoundException(`Security incident #${id} not found`);
    }

    if (!isSuperAdmin && organisationId && incident.organisationId !== organisationId) {
      throw new NotFoundException(`Security incident #${id} not found`);
    }

    return incident;
  }

  /**
   * Updates incident stage and details across the 7-stage lifecycle
   */
  async updateIncident(
    id: string,
    dto: UpdateSecurityIncidentDto,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const existing = await this.getIncidentById(id, organisationId, isSuperAdmin);

    const data: any = {};
    if (dto.title) data.title = dto.title;
    if (dto.summary) data.description = dto.summary;
    if (dto.severity) data.severity = dto.severity;
    if (dto.containmentNotes !== undefined) data.containmentNotes = dto.containmentNotes;
    if (dto.containmentStrategy !== undefined) data.containmentNotes = dto.containmentStrategy;
    if (dto.resolutionNotes !== undefined) data.resolutionNotes = dto.resolutionNotes;
    if (dto.recoveryPlan !== undefined || dto.lessonsLearned !== undefined) {
      data.resolutionNotes = `${dto.recoveryPlan || ''} ${dto.lessonsLearned || ''}`.trim();
    }
    if (dto.assignedInvestigatorId !== undefined) data.assignedInvestigatorId = dto.assignedInvestigatorId;
    if (dto.assignedToUserId !== undefined) data.assignedInvestigatorId = dto.assignedToUserId;

    if (dto.status && dto.status !== existing.status) {
      data.status = dto.status;
      if (dto.status === SecurityIncidentStatus.CLOSED && !existing.closedAt) {
        data.closedAt = new Date();
      }
    }

    const updated = await this.prisma.securityIncident.update({
      where: { id: existing.id },
      data,
      include: {
        assignedInvestigator: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        actions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    this.logger.log(`Security Incident #${id} updated: status=${updated.status}`);
    return updated;
  }

  /**
   * Adds an incident response playbook action log
   */
  async recordAction(
    incidentId: string,
    dto: CreateIncidentActionDto,
    performedByUserId?: string,
    organisationId?: string,
    isSuperAdmin: boolean = false,
  ) {
    const incident = await this.getIncidentById(incidentId, organisationId, isSuperAdmin);

    const action = await this.prisma.securityIncidentAction.create({
      data: {
        incidentId: incident.id,
        actionType: dto.actionType,
        description: dto.description,
        performedById: performedByUserId || null,
      },
    });

    this.logger.log(`Action recorded for incident #${incidentId}: [${dto.actionType}]`);
    return action;
  }

  /**
   * Evaluates all open incidents for SLA breaches (default 4 hour SLA)
   */
  async evaluateSlaBreaches(): Promise<{ evaluated: number; breached: number }> {
    const openIncidents = await this.prisma.securityIncident.findMany({
      where: {
        status: { not: SecurityIncidentStatus.CLOSED },
      },
    });

    let breachedCount = 0;
    const now = Date.now();
    const defaultSlaHours = 4;

    for (const incident of openIncidents) {
      const elapsedHours = (now - incident.createdAt.getTime()) / (1000 * 60 * 60);
      if (elapsedHours > defaultSlaHours) {
        await this.prisma.securityIncidentAction.create({
          data: {
            incidentId: incident.id,
            actionType: 'SLA_BREACH_DETECTED',
            description: `Incident exceeded SLA target of ${defaultSlaHours} hours (Elapsed: ${elapsedHours.toFixed(1)}h).`,
          },
        });

        breachedCount++;
      }
    }

    return { evaluated: openIncidents.length, breached: breachedCount };
  }
}
