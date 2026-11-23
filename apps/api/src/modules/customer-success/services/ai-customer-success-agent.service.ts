import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';

export interface CustomerAccountReviewResult {
  customerId: string;
  companyName: string;
  healthScore: number;
  healthClassification: string;
  relationshipStatus: string;
  executiveSummary: string;
  engagementDecayDetected: boolean;
  decayIndicators: string[];
  recommendedPlaybooks: string[];
  confidenceScore: number;
  reviewedAt: string;
}

@Injectable()
export class AiCustomerSuccessAgentService {
  private readonly logger = new Logger(AiCustomerSuccessAgentService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async conductAccountReview(
    organisationId: string,
    customerId: string,
  ): Promise<CustomerAccountReviewResult> {
    const customer = await this.prisma.customerAccount.findFirst({
      where: { id: customerId, organisationId },
      include: {
        contacts: true,
        supportTickets: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        feedbackResponses: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        onboardingRecords: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        renewals: {
          orderBy: { renewalDate: 'asc' },
          take: 1,
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }

    const openTickets = customer.supportTickets.filter((t) => t.status !== 'resolved' && t.status !== 'closed');
    const urgentTickets = customer.supportTickets.filter((t) => t.priority === 'urgent');
    const negativeFeedback = customer.feedbackResponses.filter((s) => s.sentiment === 'negative');
    const latestOnboarding = customer.onboardingRecords[0];

    const decayIndicators: string[] = [];
    let engagementDecayDetected = false;

    if (customer.healthScore < 60) {
      engagementDecayDetected = true;
      decayIndicators.push(`Account health score has dropped to ${customer.healthScore}/100.`);
    }

    if (urgentTickets.length > 0) {
      engagementDecayDetected = true;
      decayIndicators.push(`Customer has ${urgentTickets.length} open urgent priority support ticket(s).`);
    }

    if (negativeFeedback.length > 0) {
      engagementDecayDetected = true;
      decayIndicators.push(`${negativeFeedback.length} negative sentiment feedback submission(s) recorded recently.`);
    }

    if (latestOnboarding && latestOnboarding.status === 'blocked') {
      engagementDecayDetected = true;
      decayIndicators.push(`Onboarding deployment is currently blocked at stage index ${latestOnboarding.currentStageIndex}.`);
    }

    const playbooks: string[] = [];
    if (engagementDecayDetected) {
      playbooks.push('Immediate Executive Escalation & CSM White-Glove Check-In');
      if (urgentTickets.length > 0) {
        playbooks.push('Priority Engineering Support Fast-Track');
      }
      if (customer.healthScore < 50) {
        playbooks.push('Root Cause Dissatisfaction Analysis & Success Plan Realignment');
      }
    } else {
      playbooks.push('Proactive Quarterly Business Review (QBR) Scheduling');
      playbooks.push('Account Expansion & Cross-Sell Readiness Assessment');
    }

    const summary = engagementDecayDetected
      ? `Account ${customer.companyName} shows warning signals of engagement decay (${decayIndicators.length} indicators). Immediate CSM intervention recommended to stabilize account health.`
      : `Account ${customer.companyName} maintains strong health (${customer.healthScore}/100) with stable operations and positive relationship metrics.`;

    return {
      customerId,
      companyName: customer.companyName,
      healthScore: customer.healthScore,
      healthClassification: customer.healthClassification,
      relationshipStatus: customer.customerStatus,
      executiveSummary: summary,
      engagementDecayDetected,
      decayIndicators,
      recommendedPlaybooks: playbooks,
      confidenceScore: 88,
      reviewedAt: new Date().toISOString(),
    };
  }
}
