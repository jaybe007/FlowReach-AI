import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { DEFAULT_INFRASTRUCTURE_RESOURCES } from '@flowreach/shared';

@Injectable()
export class CostResourceService implements OnModuleInit {
  private readonly logger = new Logger(CostResourceService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.seedResources();
    } catch (err: any) {
      this.logger.warn(`Failed to seed infrastructure resources (DB may be offline): ${err.message}`);
    }
  }

  private async seedResources() {
    const count = await this.prisma.infrastructureResource.count();
    if (count === 0) {
      for (const res of DEFAULT_INFRASTRUCTURE_RESOURCES) {
        await this.prisma.infrastructureResource.create({
          data: {
            name: res.name,
            serviceType: res.serviceType,
            tier: res.tier,
            region: res.region,
            estimatedMonthlyCostUsd: res.estimatedMonthlyCostUsd,
            utilizationPercent: res.utilizationPercent,
            status: res.status,
          },
        });
      }
    }
  }

  async listResources() {
    const resources = await this.prisma.infrastructureResource.findMany({
      orderBy: { estimatedMonthlyCostUsd: 'desc' },
    });

    const totalMonthlyCost = resources.reduce((acc, r) => acc + r.estimatedMonthlyCostUsd, 0);
    const avgUtilization =
      resources.length > 0
        ? Math.round((resources.reduce((acc, r) => acc + r.utilizationPercent, 0) / resources.length) * 10) / 10
        : 0;

    return {
      resources,
      summary: {
        totalMonthlyCostUsd: Math.round(totalMonthlyCost * 100) / 100,
        averageUtilizationPercent: avgUtilization,
        activeResourceCount: resources.filter((r) => r.status === 'active').length,
        billingCycle: 'November 2026',
        owner: 'Cloud Current International Limited',
      },
    };
  }
}
