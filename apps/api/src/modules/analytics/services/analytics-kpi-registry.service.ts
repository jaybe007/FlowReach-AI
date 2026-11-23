import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { STANDARD_METRICS } from '@flowreach/shared';
import {
  CreateMetricDefinitionDto,
  UpdateMetricDefinitionDto,
} from '../dto/analytics.dto';

@Injectable()
export class AnalyticsKpiRegistryService {
  private readonly logger = new Logger(AnalyticsKpiRegistryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ensure default standard KPIs exist for the organisation
   */
  async ensureDefaultMetrics(organisationId: string): Promise<void> {
    const count = await this.prisma.analyticsMetricDefinition.count({
      where: { organisationId },
    });

    if (count === 0) {
      this.logger.log(`Seeding standard analytics metrics for organisation: ${organisationId}`);
      const standardList = Object.values(STANDARD_METRICS);

      for (const m of standardList) {
        await this.prisma.analyticsMetricDefinition.create({
          data: {
            organisationId,
            metricKey: m.key,
            name: m.name,
            description: m.description,
            category: m.category,
            formulaType: 'standard',
            unit: m.unit,
            warningThreshold: m.warningThreshold ?? null,
            criticalThreshold: m.criticalThreshold ?? null,
            freshnessIntervalMinutes: 60,
            isActive: true,
            metadata: {
              formula: m.formula,
              directionIsGood: m.directionIsGood,
            },
          },
        });
      }
    }
  }

  /**
   * List all metric definitions for organisation
   */
  async listMetricDefinitions(organisationId: string, category?: string) {
    await this.ensureDefaultMetrics(organisationId);

    return this.prisma.analyticsMetricDefinition.findMany({
      where: {
        organisationId,
        ...(category ? { category } : {}),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /**
   * Get single metric definition by key
   */
  async getMetricDefinition(organisationId: string, metricKey: string) {
    await this.ensureDefaultMetrics(organisationId);

    const metric = await this.prisma.analyticsMetricDefinition.findUnique({
      where: {
        organisationId_metricKey: {
          organisationId,
          metricKey,
        },
      },
    });

    if (!metric) {
      throw new NotFoundException(`Metric definition ${metricKey} not found for organisation`);
    }

    return metric;
  }

  /**
   * Create custom metric definition
   */
  async createMetricDefinition(organisationId: string, dto: CreateMetricDefinitionDto) {
    return this.prisma.analyticsMetricDefinition.create({
      data: {
        organisationId,
        metricKey: dto.metricKey.toUpperCase().replace(/\s+/g, '_'),
        name: dto.name,
        description: dto.description,
        category: dto.category,
        formulaType: dto.formulaType,
        numerator: dto.numerator,
        denominator: dto.denominator,
        unit: dto.unit,
        ownerRole: dto.ownerRole,
        targetValue: dto.targetValue ?? null,
        warningThreshold: dto.warningThreshold ?? null,
        criticalThreshold: dto.criticalThreshold ?? null,
        freshnessIntervalMinutes: dto.freshnessIntervalMinutes ?? 60,
        isActive: true,
      },
    });
  }

  /**
   * Update metric definition
   */
  async updateMetricDefinition(organisationId: string, metricKey: string, dto: UpdateMetricDefinitionDto) {
    const existing = await this.getMetricDefinition(organisationId, metricKey);

    return this.prisma.analyticsMetricDefinition.update({
      where: { id: existing.id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.targetValue !== undefined ? { targetValue: dto.targetValue } : {}),
        ...(dto.warningThreshold !== undefined ? { warningThreshold: dto.warningThreshold } : {}),
        ...(dto.criticalThreshold !== undefined ? { criticalThreshold: dto.criticalThreshold } : {}),
        ...(dto.freshnessIntervalMinutes !== undefined
          ? { freshnessIntervalMinutes: dto.freshnessIntervalMinutes }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  /**
   * Evaluate metric threshold status given current value
   */
  evaluateStatus(
    currentValue: number,
    warningThreshold?: number | null,
    criticalThreshold?: number | null,
    directionIsGood: 'higher' | 'lower' = 'higher',
  ): 'healthy' | 'warning' | 'critical' | 'neutral' {
    if (warningThreshold == null && criticalThreshold == null) {
      return 'neutral';
    }

    if (directionIsGood === 'higher') {
      if (criticalThreshold != null && currentValue < criticalThreshold) {
        return 'critical';
      }
      if (warningThreshold != null && currentValue < warningThreshold) {
        return 'warning';
      }
      return 'healthy';
    } else {
      if (criticalThreshold != null && currentValue > criticalThreshold) {
        return 'critical';
      }
      if (warningThreshold != null && currentValue > warningThreshold) {
        return 'warning';
      }
      return 'healthy';
    }
  }
}
