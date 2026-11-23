import { Injectable, Logger } from '@nestjs/common';

export interface IDiscoveryJobPayload {
  searchId: string;
  organisationId: string;
  userId: string;
  criteria: {
    query: string;
    countryCode?: string;
    cityOrRegion?: string;
    categoryCode?: string;
    radiusMeters?: number;
    providerCode?: string;
    maxResults?: number;
  };
}

@Injectable()
export class DiscoveryProcessor {
  private readonly logger = new Logger(DiscoveryProcessor.name);

  async process(job: { id?: string; data: IDiscoveryJobPayload }) {
    const { searchId, organisationId, criteria } = job.data;
    this.logger.log(
      `⚙️ [DiscoveryProcessor] Processing search job ${job.id || searchId} for org ${organisationId} ("${criteria.query}")`,
    );

    // Simulate asynchronous batch progression
    const steps = [25, 50, 75, 100];
    for (const progress of steps) {
      this.logger.debug(`[DiscoveryProcessor] Search ${searchId} progress: ${progress}%`);
    }

    return {
      status: 'completed',
      searchId,
      organisationId,
      completedAt: new Date().toISOString(),
      providerUsed: criteria.providerCode || 'google_places',
    };
  }
}
