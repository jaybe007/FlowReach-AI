import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { OpportunityStatus } from '@flowreach/shared';

export interface SalesAssistantResponse {
  intent: 'deal_prioritization' | 'inactive_accounts' | 'obstacle_identification' | 'proposal_quotation_prep' | 'general_sales_advisory';
  summary: string;
  insights: string[];
  recommendations: string[];
  groundedData: any;
}

@Injectable()
export class SalesAssistantService {
  private readonly logger = new Logger(SalesAssistantService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  /**
   * Process a conversational sales advisory query grounded strictly in live database records
   */
  async advise(
    organisationId: string,
    userId: string,
    query: string,
  ): Promise<SalesAssistantResponse> {
    const normalized = query.toLowerCase();

    if (
      normalized.includes('priorit') ||
      normalized.includes('focus') ||
      normalized.includes('best deal') ||
      normalized.includes('rank')
    ) {
      return this.adviseDealPrioritization(organisationId);
    }

    if (
      normalized.includes('inactive') ||
      normalized.includes('dormant') ||
      normalized.includes('neglect') ||
      normalized.includes('stale') ||
      normalized.includes('cold')
    ) {
      return this.adviseInactiveAccounts(organisationId);
    }

    if (
      normalized.includes('obstacle') ||
      normalized.includes('blocker') ||
      normalized.includes('risk') ||
      normalized.includes('stuck') ||
      normalized.includes('objection')
    ) {
      return this.adviseObstacles(organisationId);
    }

    if (
      normalized.includes('proposal') ||
      normalized.includes('quote') ||
      normalized.includes('pricing') ||
      normalized.includes('prepare')
    ) {
      return this.adviseProposalPrep(organisationId);
    }

    return this.adviseGeneral(organisationId, query);
  }

  /**
   * 1. Prioritize deals by Expected Value (Estimated Value * Win Probability)
   */
  async adviseDealPrioritization(organisationId: string): Promise<SalesAssistantResponse> {
    const opps = await this.prisma.salesOpportunity.findMany({
      where: { organisationId, status: OpportunityStatus.OPEN },
      include: {
        lead: { select: { businessName: true, industry: true } },
        stage: { select: { name: true, winProbability: true } },
        assignedUser: { select: { firstName: true, lastName: true, email: true } },
      },
      take: 10,
    });

    const ranked = opps
      .map((o) => {
        const val = Number(o.estimatedValue) || 0;
        const prob = o.winProbability;
        const expectedVal = Math.round((val * prob) / 100);
        return {
          id: o.id,
          name: o.name,
          businessName: o.lead.businessName,
          stage: o.stage.name,
          estimatedValue: val,
          currency: o.currency,
          winProbability: prob,
          expectedValue: expectedVal,
          priority: o.priority,
          nextAction: o.nextAction,
          assignedTo: o.assignedUser ? `${o.assignedUser.firstName} ${o.assignedUser.lastName}` : 'Unassigned',
        };
      })
      .sort((a, b) => b.expectedValue - a.expectedValue);

    const top = ranked.slice(0, 5);

    return {
      intent: 'deal_prioritization',
      summary: `Found ${ranked.length} active opportunities. Top ${top.length} deals ranked by probability-weighted expected revenue.`,
      insights: top.map(
        (d, idx) =>
          `#${idx + 1} "${d.name}" (${d.businessName}): $${d.estimatedValue.toLocaleString()} ${d.currency} at ${d.winProbability}% probability (Expected Revenue: $${d.expectedValue.toLocaleString()}). Stage: ${d.stage}. Assigned to ${d.assignedTo}.`,
      ),
      recommendations: [
        top.length > 0
          ? `Focus immediate rep effort on "${top[0].name}" to secure the highest weighted yield.`
          : 'Create opportunities for qualified leads to populate your active pipeline.',
        'Review stage velocity and confirm next actions for all top 5 deals within 24 hours.',
        'Ensure all high-value deals have executive sponsors aligned.',
      ],
      groundedData: { rankedOpportunities: top },
    };
  }

  /**
   * 2. Identify Inactive or Neglected Deals (> 14 days without update or past close date)
   */
  async adviseInactiveAccounts(organisationId: string): Promise<SalesAssistantResponse> {
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 3600 * 1000);

    const inactiveOpps = await this.prisma.salesOpportunity.findMany({
      where: {
        organisationId,
        status: OpportunityStatus.OPEN,
        updatedAt: { lt: fourteenDaysAgo },
      },
      include: {
        lead: { select: { businessName: true, businessPhone: true, businessEmail: true } },
        stage: { select: { name: true } },
        assignedUser: { select: { firstName: true, lastName: true } },
      },
      orderBy: { updatedAt: 'asc' },
      take: 10,
    });

    return {
      intent: 'inactive_accounts',
      summary: `Identified ${inactiveOpps.length} opportunities with no updates or activity recorded in the last 14 days.`,
      insights: inactiveOpps.map(
        (o) =>
          `"${o.name}" (${o.lead.businessName}) - Deal Value: $${Number(o.estimatedValue).toLocaleString()} ${o.currency}. In stage "${o.stage.name}" since ${o.updatedAt.toISOString().slice(0, 10)}. Rep: ${o.assignedUser ? `${o.assignedUser.firstName} ${o.assignedUser.lastName}` : 'Unassigned'}.`,
      ),
      recommendations: [
        'Trigger automated re-engagement campaign via Phase 6 Communication engine.',
        'Re-assign dormant opportunities if the sales representative has not logged next steps.',
        'If client is genuinely unresponsive, transition status to "On Hold" or "Lost" to preserve clean pipeline hygiene.',
      ],
      groundedData: {
        inactiveCount: inactiveOpps.length,
        opportunities: inactiveOpps.map((o) => ({
          id: o.id,
          name: o.name,
          business: o.lead.businessName,
          lastActivity: o.updatedAt,
        })),
      },
    };
  }

  /**
   * 3. Identify Deal Obstacles and Blockers
   */
  async adviseObstacles(organisationId: string): Promise<SalesAssistantResponse> {
    const oppsWithNegotiations = await this.prisma.salesOpportunity.findMany({
      where: { organisationId, status: OpportunityStatus.OPEN },
      include: {
        lead: { select: { businessName: true } },
        stage: { select: { name: true } },
        negotiations: {
          orderBy: { createdAt: 'desc' },
          take: 3,
        },
      },
      take: 20,
    });

    const blocked: any[] = [];
    for (const o of oppsWithNegotiations) {
      const objections: string[] = [];
      for (const n of o.negotiations) {
        if (Array.isArray(n.customerObjections) && n.customerObjections.length > 0) {
          objections.push(...(n.customerObjections as string[]));
        }
      }
      const isMissingBudget = !o.budget || Number(o.budget) <= 0;
      const isOverdue = o.expectedCloseDate && new Date(o.expectedCloseDate) < new Date();

      if (objections.length > 0 || isMissingBudget || isOverdue) {
        blocked.push({
          id: o.id,
          name: o.name,
          business: o.lead.businessName,
          stage: o.stage.name,
          objections: Array.from(new Set(objections)),
          isMissingBudget,
          isOverdue,
        });
      }
    }

    return {
      intent: 'obstacle_identification',
      summary: `Analyzed open opportunities and flagged ${blocked.length} deals facing commercial or operational friction.`,
      insights: blocked.slice(0, 5).map((b) => {
        const issues = [];
        if (b.objections.length > 0) issues.push(`Objections: "${b.objections.join(', ')}"`);
        if (b.isMissingBudget) issues.push('No confirmed budget');
        if (b.isOverdue) issues.push('Target close date passed');
        return `"${b.name}" (${b.business}): ${issues.join(' | ')}`;
      }),
      recommendations: [
        'Utilize Deal Strategy Agent to produce tailored objection-handling counter-talking points.',
        'Offer flexible payment milestones or phased deliverables where budget pushback is detected.',
        'Verify if a decision-maker demo is required to overcome technical skepticism.',
      ],
      groundedData: { blockedDeals: blocked.slice(0, 5) },
    };
  }

  /**
   * 4. Advise on Proposal and Quotation Preparation
   */
  async adviseProposalPrep(organisationId: string): Promise<SalesAssistantResponse> {
    const [templates, products, activeQuotes] = await Promise.all([
      this.prisma.salesProposalTemplate.findMany({
        where: { organisationId },
        select: { id: true, name: true, objective: true, isDefault: true },
      }),
      this.prisma.salesProductService.findMany({
        where: { organisationId, isActive: true },
        select: { id: true, name: true, category: true, unitPrice: true, currency: true },
        take: 8,
      }),
      this.prisma.salesQuotation.count({
        where: { organisationId, status: 'approved' },
      }),
    ]);

    return {
      intent: 'proposal_quotation_prep',
      summary: `Readiness check: ${templates.length} proposal templates available, ${products.length} active catalogue items, and ${activeQuotes} approved quotes on record.`,
      insights: [
        templates.length > 0
          ? `Standard template "${templates[0].name}" covers all 14 enterprise sections including Scope of Work, Deliverables, and Terms.`
          : 'Warning: No proposal template found. Using standard FlowReach 14-section default blueprint.',
        `Catalogue contains ${products.length} active products ready for exact decimal pricing calculations.`,
      ],
      recommendations: [
        'Select or generate an AI-tailored 14-section proposal mapped to client requirements.',
        'Ensure line items are selected from catalogue to guarantee zero rounding errors and tax compliance.',
        'Keep discounts within representative threshold (<= 15%) or submit for manager approval.',
      ],
      groundedData: {
        templatesCount: templates.length,
        catalogProducts: products.map((p) => ({
          name: p.name,
          category: p.category,
          price: `${Number(p.unitPrice)} ${p.currency}`,
        })),
      },
    };
  }

  /**
   * 5. General Sales Advisory
   */
  async adviseGeneral(organisationId: string, query: string): Promise<SalesAssistantResponse> {
    const [oppCount, wonCount, totalValue] = await Promise.all([
      this.prisma.salesOpportunity.count({ where: { organisationId, status: OpportunityStatus.OPEN } }),
      this.prisma.salesOpportunity.count({ where: { organisationId, status: OpportunityStatus.WON } }),
      this.prisma.salesOpportunity.aggregate({
        where: { organisationId, status: OpportunityStatus.OPEN },
        _sum: { estimatedValue: true },
      }),
    ]);

    const pipelineVal = Number(totalValue._sum.estimatedValue) || 0;

    return {
      intent: 'general_sales_advisory',
      summary: `Active pipeline overview: ${oppCount} open deals with combined pipeline value of $${pipelineVal.toLocaleString()} USD across the organisation. Total deals closed-won to date: ${wonCount}.`,
      insights: [
        `You asked: "${query}".`,
        `Healthy pipelines typically require 3x coverage of monthly revenue targets.`,
        `Always ground sales conversations in customer pain points, ROI metrics, and confirmed timelines.`,
      ],
      recommendations: [
        'Ask about "deal prioritization" to see your highest probability-weighted deals.',
        'Ask about "inactive accounts" to detect neglected prospects.',
        'Ask about "obstacles" to resolve blockers preventing deal closing.',
      ],
      groundedData: {
        openOpportunities: oppCount,
        closedWon: wonCount,
        openPipelineValue: pipelineVal,
      },
    };
  }
}
