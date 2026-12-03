import {
  Injectable,
  NotFoundException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateIncidentDto, UpdateIncidentDto } from '../dto/operations.dto';
import {
  AlertStatus,
  IncidentStatus,
  DEFAULT_ALERT_RULES,
} from '@flowreach/shared';

@Injectable()
export class AlertIncidentService implements OnModuleInit {
  private readonly logger = new Logger(AlertIncidentService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.seedAlertRules();
    } catch (err: any) {
      this.logger.warn(`Failed to seed alert rules (DB may be offline): ${err.message}`);
    }
  }

  private async seedAlertRules() {
    for (const rule of DEFAULT_ALERT_RULES) {
      const existing = await this.prisma.alertRule.findFirst({
        where: { metricName: rule.metricName },
      });
      if (!existing) {
        await this.prisma.alertRule.create({
          data: {
            metricName: rule.metricName,
            threshold: rule.threshold,
            condition: rule.condition,
            durationSeconds: rule.durationSeconds,
            severity: rule.severity,
            description: rule.description,
            isEnabled: true,
          },
        });
      }
    }
  }

  async listAlerts(status?: string) {
    return this.prisma.operationalAlert.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async acknowledgeAlert(alertId: string, acknowledgedBy: string) {
    const alert = await this.prisma.operationalAlert.findUnique({
      where: { id: alertId },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found.');
    }

    return this.prisma.operationalAlert.update({
      where: { id: alertId },
      data: {
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedBy,
        acknowledgedAt: new Date(),
      },
    });
  }

  async resolveAlert(alertId: string) {
    const alert = await this.prisma.operationalAlert.findUnique({
      where: { id: alertId },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found.');
    }

    return this.prisma.operationalAlert.update({
      where: { id: alertId },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });
  }

  async listIncidents(status?: string) {
    return this.prisma.incidentRecord.findMany({
      where: status ? { status } : undefined,
      orderBy: { startedAt: 'desc' },
      take: 50,
    });
  }

  async createIncident(dto: CreateIncidentDto) {
    const count = await this.prisma.incidentRecord.count();
    const incidentNumber = `INC-2026-${String(count + 1).padStart(3, '0')}`;

    const incident = await this.prisma.incidentRecord.create({
      data: {
        incidentNumber,
        title: dto.title,
        summary: dto.summary,
        severity: dto.severity,
        status: IncidentStatus.DETECTED,
        commander: dto.commander || 'DevOpsLead',
        affectedServices: dto.affectedServices,
        startedAt: new Date(),
      },
    });

    this.logger.warn(`Opened incident ${incident.incidentNumber} [${incident.severity}]: ${incident.title}`);
    return incident;
  }

  async updateIncident(incidentId: string, dto: UpdateIncidentDto) {
    const incident = await this.prisma.incidentRecord.findUnique({
      where: { id: incidentId },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found.');
    }

    const resolvedAt = dto.status === IncidentStatus.CLOSED ? new Date() : incident.resolvedAt;

    const updated = await this.prisma.incidentRecord.update({
      where: { id: incidentId },
      data: {
        status: dto.status || incident.status,
        rootCause: dto.rootCause !== undefined ? dto.rootCause : incident.rootCause,
        resolution: dto.resolution !== undefined ? dto.resolution : incident.resolution,
        postmortemUrl: dto.postmortemUrl !== undefined ? dto.postmortemUrl : incident.postmortemUrl,
        resolvedAt,
      },
    });

    this.logger.log(`Updated incident ${updated.incidentNumber} status to ${updated.status}`);
    return updated;
  }
}
