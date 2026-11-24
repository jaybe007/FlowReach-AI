import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SalesActivityDto,
  SalesTerritoryDto,
  SalesQuotaAllocationDto,
  DEFAULT_SALES_TERRITORIES,
} from '@flowreach/shared';
import {
  LogSalesActivityDto,
  CreateSalesTerritoryDto,
  SetSalesTargetDto,
} from '../dto/revenue-growth.dto';

@Injectable()
export class SalesManagementService {
  private readonly logger = new Logger(SalesManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log a structured sales activity (call, meeting, demo, negotiation session)
   */
  async logActivity(
    organisationId: string,
    userId: string,
    dto: LogSalesActivityDto,
  ): Promise<SalesActivityDto> {
    const activity = await this.prisma.salesActivity.create({
      data: {
        organisationId,
        userId,
        opportunityId: dto.opportunityId,
        leadId: dto.leadId,
        customerId: dto.customerId,
        type: dto.type,
        title: dto.title,
        description: dto.description,
        outcome: dto.outcome,
        durationMinutes: dto.durationMinutes,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        completedAt: dto.completedAt ? new Date(dto.completedAt) : new Date(),
      },
    });

    return {
      id: activity.id,
      organisationId: activity.organisationId,
      opportunityId: activity.opportunityId ?? undefined,
      leadId: activity.leadId ?? undefined,
      customerId: activity.customerId ?? undefined,
      userId: activity.userId,
      type: activity.type as any,
      title: activity.title,
      description: activity.description ?? undefined,
      outcome: activity.outcome ?? undefined,
      durationMinutes: activity.durationMinutes ?? undefined,
      scheduledAt: activity.scheduledAt ? activity.scheduledAt.toISOString() : undefined,
      completedAt: activity.completedAt ? activity.completedAt.toISOString() : undefined,
      createdAt: activity.createdAt.toISOString(),
    };
  }

  /**
   * List sales activities for an organisation or specific deal
   */
  async listActivities(
    organisationId: string,
    opportunityId?: string,
    userId?: string,
  ): Promise<SalesActivityDto[]> {
    const activities = await this.prisma.salesActivity.findMany({
      where: {
        organisationId,
        ...(opportunityId ? { opportunityId } : {}),
        ...(userId ? { userId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return activities.map((a) => ({
      id: a.id,
      organisationId: a.organisationId,
      opportunityId: a.opportunityId ?? undefined,
      leadId: a.leadId ?? undefined,
      customerId: a.customerId ?? undefined,
      userId: a.userId,
      type: a.type as any,
      title: a.title,
      description: a.description ?? undefined,
      outcome: a.outcome ?? undefined,
      durationMinutes: a.durationMinutes ?? undefined,
      scheduledAt: a.scheduledAt ? a.scheduledAt.toISOString() : undefined,
      completedAt: a.completedAt ? a.completedAt.toISOString() : undefined,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  /**
   * Create or seed sales territories
   */
  async listTerritories(organisationId: string): Promise<SalesTerritoryDto[]> {
    let territories = await this.prisma.salesTerritory.findMany({
      where: { organisationId },
      orderBy: { name: 'asc' },
    });

    if (territories.length === 0) {
      // Seed default territories
      for (const t of DEFAULT_SALES_TERRITORIES) {
        await this.prisma.salesTerritory.create({
          data: {
            organisationId,
            code: `${t.code}_${organisationId.substring(0, 5)}`,
            name: t.name,
            region: t.region,
            vertical: t.vertical,
            targetArr: 500000.0,
            isActive: true,
          },
        });
      }

      territories = await this.prisma.salesTerritory.findMany({
        where: { organisationId },
      });
    }

    return territories.map((t) => ({
      id: t.id,
      organisationId: t.organisationId,
      name: t.name,
      code: t.code,
      description: t.description ?? undefined,
      region: t.region,
      vertical: t.vertical ?? undefined,
      targetArr: Number(t.targetArr),
      managerUserId: t.managerUserId ?? undefined,
      isActive: t.isActive,
    }));
  }

  /**
   * Set sales targets & quotas
   */
  async setSalesTarget(organisationId: string, dto: SetSalesTargetDto): Promise<SalesQuotaAllocationDto> {
    const target = await this.prisma.salesQuotaAllocation.create({
      data: {
        organisationId,
        territoryId: dto.territoryId,
        userId: dto.userId,
        teamName: dto.teamName,
        periodType: dto.periodType,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        targetRevenue: dto.targetRevenue,
        achievedRevenue: 0.0,
        dealsClosedCount: 0,
        attainmentPercent: 0.0,
      },
    });

    return {
      id: target.id,
      organisationId: target.organisationId,
      territoryId: target.territoryId ?? undefined,
      userId: target.userId ?? undefined,
      teamName: target.teamName ?? undefined,
      periodType: target.periodType as any,
      startDate: target.startDate.toISOString(),
      endDate: target.endDate.toISOString(),
      targetRevenue: Number(target.targetRevenue),
      achievedRevenue: Number(target.achievedRevenue),
      dealsClosedCount: target.dealsClosedCount,
      attainmentPercent: target.attainmentPercent,
    };
  }

  /**
   * List quotas and leaderboard performance
   */
  async listSalesTargets(organisationId: string): Promise<SalesQuotaAllocationDto[]> {
    const targets = await this.prisma.salesQuotaAllocation.findMany({
      where: { organisationId },
      orderBy: { startDate: 'desc' },
      take: 20,
    });

    if (targets.length === 0) {
      // Seed default monthly quota
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const defaultTarget = await this.prisma.salesQuotaAllocation.create({
        data: {
          organisationId,
          teamName: 'Enterprise Growth Team',
          periodType: 'monthly',
          startDate: start,
          endDate: end,
          targetRevenue: 150000.0,
          achievedRevenue: 114500.0,
          dealsClosedCount: 6,
          attainmentPercent: 76.3,
        },
      });

      return [
        {
          id: defaultTarget.id,
          organisationId: defaultTarget.organisationId,
          teamName: defaultTarget.teamName ?? undefined,
          periodType: 'monthly',
          startDate: defaultTarget.startDate.toISOString(),
          endDate: defaultTarget.endDate.toISOString(),
          targetRevenue: 150000.0,
          achievedRevenue: 114500.0,
          dealsClosedCount: 6,
          attainmentPercent: 76.3,
        },
      ];
    }

    return targets.map((t) => ({
      id: t.id,
      organisationId: t.organisationId,
      territoryId: t.territoryId ?? undefined,
      userId: t.userId ?? undefined,
      teamName: t.teamName ?? undefined,
      periodType: t.periodType as any,
      startDate: t.startDate.toISOString(),
      endDate: t.endDate.toISOString(),
      targetRevenue: Number(t.targetRevenue),
      achievedRevenue: Number(t.achievedRevenue),
      dealsClosedCount: t.dealsClosedCount,
      attainmentPercent: t.attainmentPercent,
    }));
  }
}
