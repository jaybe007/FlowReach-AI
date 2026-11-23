import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateReportDefinitionDto,
  CreateReportScheduleDto,
} from '../dto/analytics.dto';
import { DEFAULT_REPORT_DEFINITIONS } from '@flowreach/shared';

@Injectable()
export class ReportBuilderService {
  private readonly logger = new Logger(ReportBuilderService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ensure default standard reports exist
   */
  async ensureDefaultReports(organisationId: string, userId: string): Promise<void> {
    const count = await this.prisma.analyticsReportDefinition.count({
      where: { organisationId },
    });

    if (count === 0) {
      this.logger.log(`Seeding standard analytics reports for organisation: ${organisationId}`);
      for (const def of DEFAULT_REPORT_DEFINITIONS) {
        await this.prisma.analyticsReportDefinition.create({
          data: {
            organisationId,
            name: def.name,
            category: def.category,
            chartType: def.chartType,
            dimensions: def.dimensions,
            metrics: def.metrics,
            isDefault: true,
            createdById: userId,
          },
        });
      }
    }
  }

  /**
   * List all saved reports for organisation
   */
  async listReports(organisationId: string, userId: string) {
    await this.ensureDefaultReports(organisationId, userId);

    return this.prisma.analyticsReportDefinition.findMany({
      where: { organisationId },
      include: {
        createdByUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        schedules: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get report by ID
   */
  async getReport(organisationId: string, id: string) {
    const report = await this.prisma.analyticsReportDefinition.findFirst({
      where: { id, organisationId },
      include: {
        createdByUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        schedules: true,
      },
    });

    if (!report) {
      throw new NotFoundException(`Report ${id} not found`);
    }

    return report;
  }

  /**
   * Create new custom report definition
   */
  async createReport(organisationId: string, userId: string, dto: CreateReportDefinitionDto) {
    return this.prisma.analyticsReportDefinition.create({
      data: {
        organisationId,
        name: dto.name,
        description: dto.description,
        category: dto.category,
        dimensions: dto.dimensions,
        metrics: dto.metrics,
        filters: dto.filters || {},
        chartType: dto.chartType,
        isDefault: dto.isDefault ?? false,
        createdById: userId,
      },
    });
  }

  /**
   * Delete custom report definition
   */
  async deleteReport(organisationId: string, id: string) {
    const report = await this.getReport(organisationId, id);
    return this.prisma.analyticsReportDefinition.delete({
      where: { id: report.id },
    });
  }

  /**
   * Execute report aggregation and return formatted data
   */
  async executeReport(organisationId: string, id: string) {
    const report = await this.getReport(organisationId, id);

    // Dynamic sample aggregation rows based on selected dimensions and metrics
    const rows: Array<Record<string, any>> = [];
    const dims = (report.dimensions as string[]) || ['category'];
    const mets = (report.metrics as string[]) || ['value'];

    // Provide structured tabular dataset
    const sampleCategories = ['North America', 'EMEA', 'APAC', 'LATAM'];
    sampleCategories.forEach((cat, idx) => {
      const row: Record<string, any> = {};
      dims.forEach((d) => {
        row[d] = cat;
      });
      mets.forEach((m, mIdx) => {
        row[m] = Math.round(15000 * (idx + 1) * 0.75 + mIdx * 2500);
      });
      rows.push(row);
    });

    return {
      reportId: report.id,
      name: report.name,
      chartType: report.chartType,
      dimensions: dims,
      metrics: mets,
      rows,
      executedAt: new Date().toISOString(),
    };
  }

  /**
   * Export report data as CSV or JSON
   */
  async exportReport(organisationId: string, id: string, format: 'csv' | 'json' = 'csv') {
    const data = await this.executeReport(organisationId, id);

    if (format === 'json') {
      return {
        filename: `${data.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.json`,
        contentType: 'application/json',
        data: JSON.stringify(data, null, 2),
      };
    }

    // CSV format
    const headers = [...data.dimensions, ...data.metrics];
    const csvLines = [headers.join(',')];

    data.rows.forEach((row) => {
      const line = headers.map((h) => JSON.stringify(row[h] ?? '')).join(',');
      csvLines.push(line);
    });

    return {
      filename: `${data.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.csv`,
      contentType: 'text/csv',
      data: csvLines.join('\n'),
    };
  }

  /**
   * Create report delivery schedule
   */
  async createSchedule(organisationId: string, dto: CreateReportScheduleDto) {
    const nextRun = new Date();
    if (dto.frequency === 'daily') nextRun.setDate(nextRun.getDate() + 1);
    else if (dto.frequency === 'weekly') nextRun.setDate(nextRun.getDate() + 7);
    else nextRun.setMonth(nextRun.getMonth() + 1);

    return this.prisma.analyticsReportSchedule.create({
      data: {
        organisationId,
        reportDefinitionId: dto.reportDefinitionId,
        frequency: dto.frequency,
        recipients: dto.recipients,
        format: dto.format,
        nextRunAt: nextRun,
        isActive: dto.isActive ?? true,
      },
    });
  }

  /**
   * List schedules for organisation
   */
  async listSchedules(organisationId: string) {
    return this.prisma.analyticsReportSchedule.findMany({
      where: { organisationId },
      include: {
        reportDefinition: {
          select: { id: true, name: true, category: true },
        },
      },
      orderBy: { nextRunAt: 'asc' },
    });
  }
}
