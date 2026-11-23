import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LogNegotiationActivityDto } from '../dto/sales.dto';

@Injectable()
export class SalesNegotiationService {
  private readonly logger = new Logger(SalesNegotiationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log negotiation activity (call, meeting, objection, concession, counter-proposal)
   */
  async logActivity(
    organisationId: string,
    userId: string,
    dto: LogNegotiationActivityDto,
  ) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: dto.opportunityId, organisationId },
      include: { lead: true },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${dto.opportunityId} not found`);
    }

    // Generate smart talking points for logged objections
    let talkingPoints = dto.talkingPoints || [];
    if ((!talkingPoints || talkingPoints.length === 0) && dto.customerObjections && dto.customerObjections.length > 0) {
      talkingPoints = this.generateDeterministicTalkingPoints(dto.customerObjections);
    }

    const negotiation = await this.prisma.salesNegotiation.create({
      data: {
        organisationId,
        opportunityId: dto.opportunityId,
        userId,
        activityType: dto.activityType,
        summary: dto.summary,
        details: (dto.details as any) || {},
        customerObjections: (dto.customerObjections as any) || [],
        talkingPoints: (talkingPoints as any) || [],
        nextActionDate: dto.nextActionDate ? new Date(dto.nextActionDate) : null,
      },
    });

    // Update opportunity next follow-up date and next action
    if (dto.nextActionDate) {
      await this.prisma.salesOpportunity.update({
        where: { id: dto.opportunityId },
        data: {
          nextFollowUpDate: new Date(dto.nextActionDate),
          nextAction: `Follow-up post ${dto.activityType}: ${dto.summary.slice(0, 50)}...`,
        },
      });
    }

    return negotiation;
  }

  /**
   * Get negotiation timeline for an opportunity
   */
  async getOpportunityNegotiations(organisationId: string, opportunityId: string) {
    return this.prisma.salesNegotiation.findMany({
      where: { organisationId, opportunityId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Generate tactical negotiation talking points based on objections
   */
  generateDeterministicTalkingPoints(objections: string[]): string[] {
    const points: string[] = [];

    for (const obj of objections) {
      const lower = obj.toLowerCase();
      if (lower.includes('price') || lower.includes('cost') || lower.includes('expensive') || lower.includes('budget')) {
        points.push('Focus on Total Cost of Ownership (TCO) and rapid 6-month payback period.');
        points.push('Offer milestone-based payment structure (40/40/20) to ease upfront capital burden.');
      } else if (lower.includes('time') || lower.includes('busy') || lower.includes('bandwidth') || lower.includes('resource')) {
        points.push('Emphasize turnkey onboarding where FlowReach team handles initial tenant configuration.');
        points.push('Highlight automated workflows that reduce manual lead handling by up to 70%.');
      } else if (lower.includes('competitor') || lower.includes('evaluating') || lower.includes('alternative')) {
        points.push('Reiterate unique multichannel unification (Telegram, WhatsApp, Web, Email in one database).');
        points.push('Provide side-by-side comparison matrix highlighting enterprise security and custom AI agents.');
      } else if (lower.includes('feature') || lower.includes('capability') || lower.includes('integration')) {
        points.push('Confirm support for custom REST endpoints and webhook payload ingestions.');
      } else {
        points.push(`Address "${obj}" directly with reference case studies and verified performance benchmarks.`);
      }
    }

    return Array.from(new Set(points));
  }
}
