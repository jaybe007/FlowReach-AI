import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { IntegrationUsageMeterDto } from '@flowreach/shared';

@Injectable()
export class IntegrationUsageBillingService {
  private readonly logger = new Logger(IntegrationUsageBillingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Record metered operations for an organisation.
   */
  async recordUsage(
    organisationId: string,
    providerKey: string,
    operationType: 'api_call' | 'sync_batch' | 'webhook_inbound' | 'webhook_outbound',
    count: number = 1,
    bytesProcessed: number = 0,
  ): Promise<void> {
    const meteredDate = new Date(new Date().setHours(0, 0, 0, 0));

    await this.prisma.integrationUsageMeterRecord.upsert({
      where: {
        organisationId_providerKey_operationType_meteredDate: {
          organisationId,
          providerKey,
          operationType,
          meteredDate,
        },
      },
      create: {
        organisationId,
        providerKey,
        operationType,
        operationsCount: count,
        bytesProcessed,
        billedUnits: Math.ceil(count / 100) || 1,
        meteredDate,
      },
      update: {
        operationsCount: { increment: count },
        bytesProcessed: { increment: bytesProcessed },
        billedUnits: { increment: Math.ceil(count / 100) || 1 },
      },
    });
  }

  /**
   * Get 30-day usage summary for an organisation.
   */
  async getUsageSummary(organisationId: string): Promise<{
    totalOperations: number;
    totalBytes: number;
    totalBilledUnits: number;
    byProvider: Record<string, number>;
    byOperation: Record<string, number>;
  }> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);

    const records = await this.prisma.integrationUsageMeterRecord.findMany({
      where: {
        organisationId,
        meteredDate: { gte: thirtyDaysAgo },
      },
    });

    let totalOperations = 0;
    let totalBytes = 0;
    let totalBilledUnits = 0;
    const byProvider: Record<string, number> = {};
    const byOperation: Record<string, number> = {};

    for (const r of records) {
      totalOperations += r.operationsCount;
      totalBytes += r.bytesProcessed;
      totalBilledUnits += r.billedUnits;

      byProvider[r.providerKey] = (byProvider[r.providerKey] || 0) + r.operationsCount;
      byOperation[r.operationType] = (byOperation[r.operationType] || 0) + r.operationsCount;
    }

    return {
      totalOperations,
      totalBytes,
      totalBilledUnits,
      byProvider,
      byOperation,
    };
  }
}
