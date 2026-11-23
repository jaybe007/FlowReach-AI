import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ChurnRiskLevel, CHURN_RISK_THRESHOLDS } from '@flowreach/shared';

@Injectable()
export class CustomerRetentionService {
  private readonly logger = new Logger(CustomerRetentionService.name);

  constructor(private readonly prisma: PrismaService) {}

  classifyChurnRisk(score: number): ChurnRiskLevel {
    if (score >= CHURN_RISK_THRESHOLDS.CRITICAL.min) return 'critical';
    if (score >= CHURN_RISK_THRESHOLDS.HIGH.min) return 'high';
    if (score >= CHURN_RISK_THRESHOLDS.MODERATE.min) return 'moderate';
    return 'low';
  }

  async assessChurnRisk(organisationId: string, customerId: string) {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: customerId, organisationId },
      include: {
        supportTickets: {
          where: {
            status: { notIn: ['resolved', 'closed'] },
          },
        },
        feedbackResponses: {
          orderBy: { createdAt: 'desc' },
          take: 3,
        },
        onboardingRecords: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }

    let churnRiskScore = Math.max(0, 100 - customer.healthScore);
    const riskDrivers: string[] = [];
    const recommendedInterventions: string[] = [];

    const urgentTickets = customer.supportTickets.filter((t) => t.priority === 'urgent');
    if (urgentTickets.length > 0) {
      churnRiskScore += urgentTickets.length * 15;
      riskDrivers.push(`${urgentTickets.length} unresolved urgent tickets`);
      recommendedInterventions.push('Initiate high-priority technical escalation and dispatch senior support engineer');
    }

    const negativeFeedback = customer.feedbackResponses.filter((s) => s.sentiment === 'negative');
    if (negativeFeedback.length > 0) {
      churnRiskScore += 15;
      riskDrivers.push(`${negativeFeedback.length} recent negative survey responses`);
      recommendedInterventions.push('Schedule executive relationship touchpoint with VP of Customer Success');
    }

    const onboarding = customer.onboardingRecords[0];
    if (onboarding && onboarding.status === 'blocked') {
      churnRiskScore += 20;
      riskDrivers.push(`Onboarding stalled at stage index ${onboarding.currentStageIndex}`);
      recommendedInterventions.push('Conduct implementation unblocking review with customer technical lead');
    }

    if (customer.contractRenewalDate) {
      const daysToRenewal = Math.ceil(
        (new Date(customer.contractRenewalDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
      );
      if (daysToRenewal < 60 && daysToRenewal > 0 && customer.healthScore < 70) {
        churnRiskScore += 15;
        riskDrivers.push(`Renewal approaching in ${daysToRenewal} days with sub-optimal account health`);
        recommendedInterventions.push('Prepare renewal alignment proposal and value demonstration report');
      }
    }

    churnRiskScore = Math.min(100, Math.max(5, churnRiskScore));
    const churnRiskLevel = this.classifyChurnRisk(churnRiskScore);

    if (riskDrivers.length === 0) {
      riskDrivers.push('Standard low-risk profile');
      recommendedInterventions.push('Maintain regular quarterly business review check-in');
    }

    const assessment = await this.prisma.customerRetentionAssessment.create({
      data: {
        customerId,
        churnRiskScore,
        riskClassification: churnRiskLevel,
        confidence: 85,
        riskFactors: riskDrivers,
        recommendedInterventions,
        status: churnRiskLevel === 'critical' || churnRiskLevel === 'high' ? 'intervention_in_progress' : 'active',
      },
    });

    if (churnRiskLevel === 'critical' || churnRiskLevel === 'high') {
      await this.prisma.customerAccount.update({
        where: { id: customerId },
        data: {
          customerStatus: churnRiskLevel === 'critical' ? 'at_risk' : 'needs_attention',
        },
      });
    }

    return assessment;
  }

  async listAssessments(
    organisationId: string,
    params?: {
      customerId?: string;
      churnRiskLevel?: string;
      status?: string;
      skip?: number;
      take?: number;
    },
  ) {
    const { customerId, churnRiskLevel, status, skip = 0, take = 50 } = params || {};
    const where: any = { customer: { organisationId } };

    if (customerId) where.customerId = customerId;
    if (churnRiskLevel) where.riskClassification = churnRiskLevel;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      this.prisma.customerRetentionAssessment.findMany({
        where,
        skip,
        take,
        orderBy: { assessedAt: 'desc' },
        include: {
          customer: { select: { id: true, companyName: true, customerNumber: true, healthScore: true } },
        },
      }),
      this.prisma.customerRetentionAssessment.count({ where }),
    ]);

    return { items, total, skip, take };
  }

  async updateAssessmentStatus(
    organisationId: string,
    assessmentId: string,
    status: string,
  ) {
    const assessment = await this.prisma.customerRetentionAssessment.findFirst({
      where: { id: assessmentId, customer: { organisationId } },
    });

    if (!assessment) {
      throw new NotFoundException(`Assessment ${assessmentId} not found`);
    }

    const updated = await this.prisma.customerRetentionAssessment.update({
      where: { id: assessmentId },
      data: { status },
    });

    return updated;
  }
}
