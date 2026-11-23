import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ICrmAnalyticsMetrics } from '@flowreach/shared';

@Injectable()
export class CrmAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(organisationId: string, pipelineId?: string): Promise<ICrmAnalyticsMetrics> {
    const now = new Date();

    // 1. Fetch all stages for the organisation (and specific pipeline if requested)
    const stages = await this.prisma.pipelineStage.findMany({
      where: {
        pipeline: {
          organisationId,
          ...(pipelineId ? { id: pipelineId } : {}),
        },
      },
      orderBy: { orderIndex: 'asc' },
    });

    // 2. Fetch all active leads for the organisation
    const leads = await this.prisma.lead.findMany({
      where: {
        organisationId,
        isSuppressed: false,
        ...(pipelineId ? { pipelineId } : {}),
      },
      include: {
        assignedUser: {
          select: { id: true, firstName: true, lastName: true },
        },
        stage: {
          select: { id: true, name: true, color: true, isWon: true, isLost: true },
        },
      },
    });

    // 3. Count overdue tasks
    const overdueTasksCount = await this.prisma.salesTask.count({
      where: {
        organisationId,
        status: { in: ['pending', 'in_progress'] },
        dueDate: { lt: now },
      },
    });

    // 4. Compute Lead & Revenue Aggregates
    let totalPipelineValue = 0;
    let closedRevenue = 0;
    let newLeads = 0;
    let qualifiedLeads = 0;
    let wonOpportunities = 0;
    let lostOpportunities = 0;
    let totalScoreSum = 0;

    // Stage aggregates map
    const stageMap = new Map<string, { stageId: string; stageName: string; color: string; count: number; value: number }>();
    for (const stage of stages) {
      stageMap.set(stage.id, {
        stageId: stage.id,
        stageName: stage.name,
        color: stage.color,
        count: 0,
        value: 0,
      });
    }

    // Rep aggregates map
    const repMap = new Map<string, { repId: string; repName: string; count: number; wonCount: number; pipelineValue: number }>();

    // Industry and Source maps
    const industryMap = new Map<string, number>();
    const sourceMap = new Map<string, number>();

    for (const lead of leads) {
      totalScoreSum += lead.leadScore;

      // Status classification
      if (lead.status === 'open' || lead.status === 'new') newLeads++;
      if (lead.status === 'qualified') qualifiedLeads++;

      if (lead.stage?.isWon) {
        wonOpportunities++;
        closedRevenue += Number(lead.estimatedValue || 0);
      } else if (lead.stage?.isLost) {
        lostOpportunities++;
      } else {
        totalPipelineValue += Number(lead.estimatedValue || 0);
      }

      // Stage breakdown
      if (lead.stageId && stageMap.has(lead.stageId)) {
        const item = stageMap.get(lead.stageId)!;
        item.count++;
        item.value += Number(lead.estimatedValue || 0);
      }

      // Industry breakdown
      const ind = lead.industry || 'Other';
      industryMap.set(ind, (industryMap.get(ind) || 0) + 1);

      // Source breakdown
      const src = lead.source || 'other';
      sourceMap.set(src, (sourceMap.get(src) || 0) + 1);

      // Rep breakdown
      const repId = lead.assignedUserId || 'unassigned';
      const repName = lead.assignedUser
        ? `${lead.assignedUser.firstName} ${lead.assignedUser.lastName}`.trim()
        : 'Unassigned';

      if (!repMap.has(repId)) {
        repMap.set(repId, {
          repId,
          repName,
          count: 0,
          wonCount: 0,
          pipelineValue: 0,
        });
      }
      const rep = repMap.get(repId)!;
      rep.count++;
      if (lead.stage?.isWon) {
        rep.wonCount++;
      } else if (!lead.stage?.isLost) {
        rep.pipelineValue += Number(lead.estimatedValue || 0);
      }
    }

    const totalLeads = leads.length;
    const averageLeadScore = totalLeads > 0 ? Math.round(totalScoreSum / totalLeads) : 0;
    const closedTotal = wonOpportunities + lostOpportunities;
    const conversionRatePercent = closedTotal > 0 ? Number(((wonOpportunities / closedTotal) * 100).toFixed(1)) : 0;

    const leadsByStage = Array.from(stageMap.values());
    const leadsByIndustry = Array.from(industryMap.entries())
      .map(([industry, count]) => ({ industry, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const leadsBySource = Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);

    const leadsByRep = Array.from(repMap.values()).sort((a, b) => b.count - a.count);

    return {
      totalLeads,
      newLeads,
      qualifiedLeads,
      wonOpportunities,
      lostOpportunities,
      totalPipelineValue,
      closedRevenue,
      averageLeadScore,
      conversionRatePercent,
      leadsByStage,
      leadsByIndustry,
      leadsBySource,
      leadsByRep,
      overdueTasksCount,
    };
  }
}
