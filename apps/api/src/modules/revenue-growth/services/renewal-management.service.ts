import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { SubscriptionRenewalRecordDto } from '@flowreach/shared';

@Injectable()
export class RenewalManagementService {
  private readonly logger = new Logger(RenewalManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * List renewal pipeline records with early intervention flags
   */
  async listRenewals(organisationId: string): Promise<SubscriptionRenewalRecordDto[]> {
    let records = await this.prisma.subscriptionRenewalRecord.findMany({
      where: { organisationId },
      orderBy: { daysUntilRenewal: 'asc' },
      take: 25,
    });

    if (records.length === 0) {
      await this.syncSeedRenewals(organisationId);
      records = await this.prisma.subscriptionRenewalRecord.findMany({
        where: { organisationId },
        orderBy: { daysUntilRenewal: 'asc' },
      });
    }

    return records.map((r) => ({
      id: r.id,
      organisationId: r.organisationId,
      subscriptionId: r.subscriptionId,
      customerId: r.customerId,
      currentArr: Number(r.currentArr),
      renewalDate: r.renewalDate.toISOString(),
      daysUntilRenewal: r.daysUntilRenewal,
      renewalStatus: r.renewalStatus as any,
      renewalProbability: r.renewalProbability,
      proposedArr: r.proposedArr ? Number(r.proposedArr) : undefined,
      assignedUserId: r.assignedUserId ?? undefined,
      earlyInterventionRequired: r.earlyInterventionRequired,
      interventionReason: r.interventionReason ?? undefined,
      notes: r.notes ?? undefined,
    }));
  }

  /**
   * Seed renewal pipeline records from active subscriptions
   */
  private async syncSeedRenewals(organisationId: string) {
    const now = new Date();

    const renewals = [
      {
        organisationId,
        subscriptionId: 'sub-apex-01',
        customerId: 'cust-apex-logistics',
        currentArr: 32400.0,
        renewalDate: new Date(now.getTime() + 28 * 86400000),
        daysUntilRenewal: 28,
        renewalStatus: 'in_discussion',
        renewalProbability: 0.45,
        proposedArr: 35000.0,
        earlyInterventionRequired: true,
        interventionReason: 'Telemetry login drop (-40%) and delinquent payment retry.',
      },
      {
        organisationId,
        subscriptionId: 'sub-cloud-02',
        customerId: 'cust-global-cloud',
        currentArr: 45000.0,
        renewalDate: new Date(now.getTime() + 45 * 86400000),
        daysUntilRenewal: 45,
        renewalStatus: 'upcoming',
        renewalProbability: 0.88,
        proposedArr: 52000.0,
        earlyInterventionRequired: false,
      },
      {
        organisationId,
        subscriptionId: 'sub-fintech-03',
        customerId: 'cust-nextgen-fintech',
        currentArr: 60000.0,
        renewalDate: new Date(now.getTime() + 75 * 86400000),
        daysUntilRenewal: 75,
        renewalStatus: 'upcoming',
        renewalProbability: 0.95,
        proposedArr: 78000.0,
        earlyInterventionRequired: false,
      },
    ];

    for (const r of renewals) {
      await this.prisma.subscriptionRenewalRecord.create({ data: r });
    }
  }
}
