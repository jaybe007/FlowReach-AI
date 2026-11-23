import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';

export interface DealStrategyAssessment {
  opportunityId: string;
  opportunityName: string;
  score: number; // 0 - 100
  confidence: number; // 0 - 100
  recommendedWinProbability: number; // 0 - 100
  viabilityStatus: 'high_potential' | 'moderate_risk' | 'at_risk' | 'requires_attention';
  keyStrengths: string[];
  objectionRisks: string[];
  missingInformation: string[];
  recommendedWinStrategies: string[];
  suggestedNextAction: string;
  assessedAt: string;
}

@Injectable()
export class DealStrategyAgentService {
  private readonly logger = new Logger(DealStrategyAgentService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  /**
   * Assess sales opportunity viability, risk factors, and generate win strategy
   */
  async assessOpportunity(
    organisationId: string,
    opportunityId: string,
  ): Promise<DealStrategyAssessment> {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: opportunityId, organisationId },
      include: {
        lead: {
          include: {
            contacts: true,
            businessProfile: true,
          },
        },
        stage: true,
        pipeline: true,
        products: {
          include: {
            product: true,
          },
        },
        quotations: {
          orderBy: { versionNumber: 'desc' },
          take: 3,
        },
        negotiations: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${opportunityId} not found in this organisation`);
    }

    // 1. Evaluate grounded business attributes
    const assessment = this.computeDeterministicStrategy(opp);

    // 2. Optionally augment with OpenAI if configured
    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const aiAssessment = await this.callOpenAiStrategy(opp, assessment);
        if (aiAssessment) {
          Object.assign(assessment, aiAssessment);
        }
      } catch (err: any) {
        this.logger.warn(`OpenAI deal strategy augmentation failed: ${err.message}. Using grounded analysis.`);
      }
    }

    // 3. Persist score and confidence to opportunity
    await this.prisma.salesOpportunity.update({
      where: { id: opportunityId },
      data: {
        opportunityScore: assessment.score,
        scoreConfidence: assessment.confidence,
        nextAction: assessment.suggestedNextAction,
      },
    });

    return assessment;
  }

  /**
   * Deterministic, zero-hallucination analysis strictly grounded in database records
   */
  private computeDeterministicStrategy(opp: any): DealStrategyAssessment {
    let score = 50;
    let confidence = 50;
    const strengths: string[] = [];
    const risks: string[] = [];
    const missing: string[] = [];
    const strategies: string[] = [];

    // Factor 1: Decision-Maker Presence
    const contacts = opp.lead?.contacts || [];
    const hasDecisionMaker = contacts.some(
      (c: any) =>
        c.isPrimary ||
        /director|ceo|founder|vp|head|manager|owner/i.test(c.jobTitle || ''),
    );

    if (hasDecisionMaker) {
      score += 12;
      confidence += 15;
      strengths.push('Verified decision-maker or C-level executive contact identified in lead profile.');
    } else {
      score -= 10;
      missing.push('No primary executive or authorized decision-maker contact confirmed.');
      risks.push('Risk of deal stall due to lack of direct access to budget holder.');
      strategies.push('Identify and engage the executive decision-maker before formal pricing submission.');
    }

    // Factor 2: Budget Clarity
    const budget = opp.budget ? Number(opp.budget) : 0;
    const estimatedValue = Number(opp.estimatedValue) || 0;

    if (budget > 0) {
      confidence += 15;
      if (budget >= estimatedValue) {
        score += 10;
        strengths.push(`Customer budget ($${budget.toLocaleString()}) covers the proposed deal value ($${estimatedValue.toLocaleString()}).`);
      } else {
        score -= 8;
        risks.push(`Customer budget ($${budget.toLocaleString()}) is below estimated deal value ($${estimatedValue.toLocaleString()}).`);
        strategies.push('Structure tiered packages or phased milestone payments to match customer cash flow.');
      }
    } else {
      missing.push('Customer formal budget limit has not been documented.');
      risks.push('Financial qualification incomplete; potential scope-to-budget mismatch.');
      strategies.push('Conduct a budget discovery dialogue during next technical/commercial touchpoint.');
    }

    // Factor 3: Requirements Completeness
    const reqs = Array.isArray(opp.requirements) ? opp.requirements : [];
    if (reqs.length >= 3) {
      score += 10;
      confidence += 10;
      strengths.push(`Detailed customer requirements defined (${reqs.length} specific items documented).`);
    } else if (reqs.length > 0) {
      score += 5;
      strengths.push('Preliminary customer requirements outlined.');
    } else {
      score -= 10;
      missing.push('Customer functional specifications and technical requirements not yet logged.');
      strategies.push('Schedule structured requirements gathering session with technical stakeholders.');
    }

    // Factor 4: Timeline and Close Date
    if (opp.expectedCloseDate) {
      confidence += 10;
      const daysUntilClose = Math.ceil(
        (new Date(opp.expectedCloseDate).getTime() - Date.now()) / (1000 * 3600 * 24),
      );
      if (daysUntilClose > 0 && daysUntilClose <= 60) {
        score += 8;
        strengths.push(`Active closing timeline targeted in ${daysUntilClose} days.`);
      } else if (daysUntilClose < 0) {
        score -= 12;
        risks.push(`Opportunity target close date expired ${Math.abs(daysUntilClose)} days ago.`);
        strategies.push('Re-establish commercial urgency and recalibrate realistic delivery milestone dates.');
      }
    } else {
      missing.push('No target close date committed by sales representative.');
      confidence -= 10;
    }

    // Factor 5: Competitor Dynamics
    const comps = Array.isArray(opp.competitors) ? opp.competitors : [];
    if (comps.length > 0) {
      risks.push(`Active competitive evaluation against ${comps.join(', ')}.`);
      strategies.push(`Highlight key FlowReach AI technological differentiators against ${comps[0]}.`);
    } else {
      strengths.push('No aggressive direct competitor pressure recorded for this opportunity.');
    }

    // Factor 6: Quotation & Negotiation History
    const quotes = opp.quotations || [];
    const hasApprovedQuote = quotes.some((q: any) => q.status === 'approved' || q.status === 'sent');
    if (hasApprovedQuote) {
      score += 10;
      strengths.push('Official quotation issued and approved under organizational pricing governance.');
    }

    const negotiations = opp.negotiations || [];
    if (negotiations.length > 0) {
      const recentObjections = negotiations
        .filter((n: any) => n.customerObjections && Array.isArray(n.customerObjections))
        .flatMap((n: any) => n.customerObjections);
      
      if (recentObjections.length > 0) {
        risks.push(`Active objections under discussion: "${recentObjections.slice(0, 2).join('; ')}".`);
        strategies.push('Prepare objective evidence, ROI case studies, and reference testimonials.');
      }
    }

    // Factor 7: Stage Momentum
    const stageProb = opp.stage?.winProbability ?? 10;
    score = Math.min(95, Math.max(10, Math.round((score * 0.6) + (stageProb * 0.4))));
    confidence = Math.min(100, Math.max(20, confidence));

    let viabilityStatus: 'high_potential' | 'moderate_risk' | 'at_risk' | 'requires_attention' = 'moderate_risk';
    if (score >= 75) viabilityStatus = 'high_potential';
    else if (score >= 50) viabilityStatus = 'moderate_risk';
    else if (score >= 35) viabilityStatus = 'requires_attention';
    else viabilityStatus = 'at_risk';

    // Next action recommendation
    let suggestedNextAction = 'Follow up with customer contact to confirm next step';
    if (missing.length > 0) {
      suggestedNextAction = `Obtain missing critical data: ${missing[0]}`;
    } else if (strategies.length > 0) {
      suggestedNextAction = strategies[0];
    }

    return {
      opportunityId: opp.id,
      opportunityName: opp.name,
      score,
      confidence,
      recommendedWinProbability: Math.min(100, Math.max(5, score)),
      viabilityStatus,
      keyStrengths: strengths,
      objectionRisks: risks,
      missingInformation: missing,
      recommendedWinStrategies: strategies,
      suggestedNextAction,
      assessedAt: new Date().toISOString(),
    };
  }

  /**
   * Optional OpenAI enhancement for nuanced language and strategy synthesis
   */
  private async callOpenAiStrategy(opp: any, fallback: DealStrategyAssessment): Promise<Partial<DealStrategyAssessment> | null> {
    const prompt = `You are a B2B Enterprise Deal Strategy AI Advisor. Analyze this opportunity data:
Opportunity: ${opp.name}
Value: ${opp.estimatedValue} ${opp.currency}
Stage: ${opp.stage?.name}
Requirements: ${JSON.stringify(opp.requirements)}
Competitors: ${JSON.stringify(opp.competitors)}
Budget: ${opp.budget || 'Not specified'}
Contacts: ${opp.lead?.contacts?.map((c: any) => `${c.fullName} (${c.jobTitle})`).join(', ') || 'None'}

Provide an objective strategy assessment. Do NOT promise deal closure. Output JSON matching:
{
  "keyStrengths": string[],
  "objectionRisks": string[],
  "missingInformation": string[],
  "recommendedWinStrategies": string[],
  "suggestedNextAction": string
}`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API returned status ${res.status}`);
    }

    const data: any = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content);
    return {
      keyStrengths: Array.isArray(parsed.keyStrengths) && parsed.keyStrengths.length > 0 ? parsed.keyStrengths : fallback.keyStrengths,
      objectionRisks: Array.isArray(parsed.objectionRisks) && parsed.objectionRisks.length > 0 ? parsed.objectionRisks : fallback.objectionRisks,
      missingInformation: Array.isArray(parsed.missingInformation) && parsed.missingInformation.length > 0 ? parsed.missingInformation : fallback.missingInformation,
      recommendedWinStrategies: Array.isArray(parsed.recommendedWinStrategies) && parsed.recommendedWinStrategies.length > 0 ? parsed.recommendedWinStrategies : fallback.recommendedWinStrategies,
      suggestedNextAction: parsed.suggestedNextAction || fallback.suggestedNextAction,
    };
  }
}
