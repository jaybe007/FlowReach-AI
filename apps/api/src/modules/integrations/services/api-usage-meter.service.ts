import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

export interface IRecordUsageParams {
  organisationId: string;
  apiKeyId?: string | null;
  oauthClientId?: string | null;
  endpoint: string;
  httpMethod: string;
  statusCode: number;
  latencyMs: number;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class ApiUsageMeterService {
  private readonly logger = new Logger(ApiUsageMeterService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Persists an API usage record asynchronously without blocking HTTP response.
   */
  async recordUsage(params: IRecordUsageParams): Promise<void> {
    try {
      await this.prisma.integrationApiUsage.create({
        data: {
          organisationId: params.organisationId,
          apiKeyId: params.apiKeyId || null,
          oauthClientId: params.oauthClientId || null,
          endpoint: params.endpoint,
          httpMethod: params.httpMethod,
          statusCode: params.statusCode,
          latencyMs: params.latencyMs,
          ipAddress: params.ipAddress || null,
          userAgent: params.userAgent || null,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record API usage metric: ${err.message}`);
    }
  }

  /**
   * Computes aggregated usage statistics for the Developer Portal.
   */
  async getUsageAnalytics(organisationId: string, hours: number = 24) {
    const sinceDate = new Date(Date.now() - hours * 60 * 60 * 1000);

    const records = await this.prisma.integrationApiUsage.findMany({
      where: {
        organisationId,
        createdAt: { gte: sinceDate },
      },
      select: {
        statusCode: true,
        latencyMs: true,
        endpoint: true,
        createdAt: true,
      },
    });

    const totalRequests = records.length;
    let successfulRequests = 0;
    let clientErrors = 0;
    let serverErrors = 0;
    let totalLatency = 0;

    const endpointCounts: Record<string, number> = {};

    for (const r of records) {
      if (r.statusCode >= 200 && r.statusCode < 400) {
        successfulRequests++;
      } else if (r.statusCode >= 400 && r.statusCode < 500) {
        clientErrors++;
      } else if (r.statusCode >= 500) {
        serverErrors++;
      }

      totalLatency += r.latencyMs;

      endpointCounts[r.endpoint] = (endpointCounts[r.endpoint] || 0) + 1;
    }

    const avgLatencyMs = totalRequests > 0 ? Math.round(totalLatency / totalRequests) : 0;
    const errorRatePercent =
      totalRequests > 0
        ? parseFloat((((clientErrors + serverErrors) / totalRequests) * 100).toFixed(2))
        : 0;

    // Top endpoints
    const topEndpoints = Object.entries(endpointCounts)
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      timeframeHours: hours,
      totalRequests,
      successfulRequests,
      clientErrors,
      serverErrors,
      errorRatePercent,
      avgLatencyMs,
      topEndpoints,
    };
  }
}
