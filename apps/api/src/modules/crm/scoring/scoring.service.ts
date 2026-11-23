import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { UpsertIcpDto } from '../dto/crm.dto';
import { ScoreClassification } from '@flowreach/shared';

@Injectable()
export class ScoringService {
  private readonly logger = new Logger(ScoringService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async getIcp(organisationId: string) {
    let icp = await this.prisma.idealCustomerProfile.findFirst({
      where: { organisationId, isDefault: true },
    });

    if (!icp) {
      icp = await this.prisma.idealCustomerProfile.create({
        data: {
          organisationId,
          name: 'Default Enterprise ICP Profile',
          description: 'High-value commercial businesses seeking digital automation and AI solutions.',
          isDefault: true,
          targetIndustries: [
            'INFORMATION_TECHNOLOGY',
            'FINANCIAL_SERVICES',
            'REAL_ESTATE',
            'ENERGY',
            'HEALTHCARE',
            'LOGISTICS_TRANSPORTATION',
          ],
          targetCountries: ['NG', 'GB', 'US', 'AU', 'CA', 'AE'],
          businessSizes: ['11-50 employees', '51-200 employees'],
          requireWebsite: true,
          requirePhone: true,
          scoringWeights: {
            industryFit: 30,
            geographicFit: 25,
            websiteOnline: 15,
            decisionMakerContact: 15,
            companySize: 15,
          },
        },
      });
    }

    return icp;
  }

  async upsertIcp(organisationId: string, dto: UpsertIcpDto) {
    const existing = await this.prisma.idealCustomerProfile.findFirst({
      where: { organisationId, isDefault: true },
    });

    if (existing) {
      return this.prisma.idealCustomerProfile.update({
        where: { id: existing.id },
        data: {
          name: dto.name,
          description: dto.description,
          targetIndustries: dto.targetIndustries || [],
          targetCountries: dto.targetCountries || [],
          targetLocations: dto.targetLocations || [],
          businessSizes: dto.businessSizes || [],
          requireWebsite: Boolean(dto.requireWebsite),
          requirePhone: Boolean(dto.requirePhone),
          excludedIndustries: dto.excludedIndustries || [],
          scoringWeights: dto.scoringWeights || {},
        },
      });
    }

    return this.prisma.idealCustomerProfile.create({
      data: {
        organisationId,
        name: dto.name,
        description: dto.description,
        isDefault: true,
        targetIndustries: dto.targetIndustries || [],
        targetCountries: dto.targetCountries || [],
        targetLocations: dto.targetLocations || [],
        businessSizes: dto.businessSizes || [],
        requireWebsite: Boolean(dto.requireWebsite),
        requirePhone: Boolean(dto.requirePhone),
        excludedIndustries: dto.excludedIndustries || [],
        scoringWeights: dto.scoringWeights || {},
      },
    });
  }

  /**
   * Rule-based & ICP Lead Scoring Engine
   */
  async calculateLeadScore(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
      include: {
        contacts: true,
        businessProfile: {
          include: { enrichments: { take: 1, orderBy: { enrichedAt: 'desc' } } },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found in this organisation`);
    }

    const icp = await this.getIcp(organisationId);
    const targetIndustries = (icp.targetIndustries as string[]) || [];
    const targetCountries = (icp.targetCountries as string[]) || [];
    const targetLocations = (icp.targetLocations as string[]) || [];

    let score = 0;
    const evidence: string[] = [];

    // 1. Industry Fit (30 Points Max)
    const categoryCode = lead.categoryCode || lead.industry;
    if (categoryCode && targetIndustries.some((ti) => categoryCode.toUpperCase().includes(ti.toUpperCase()))) {
      score += 30;
      evidence.push(`Industry matches target ICP sector (${categoryCode}) (+30 pts)`);
    } else if (categoryCode) {
      score += 15;
      evidence.push(`General industry sector identified (${categoryCode}) (+15 pts)`);
    }

    // 2. Geographic Fit (25 Points Max)
    if (targetCountries.includes(lead.countryCode.toUpperCase())) {
      score += 15;
      evidence.push(`Country (${lead.countryCode}) matches target market (+15 pts)`);
    }
    if (lead.city && targetLocations.some((loc) => lead.city!.toLowerCase().includes(loc.toLowerCase()))) {
      score += 10;
      evidence.push(`Metropolitan city (${lead.city}) matches primary hub (+10 pts)`);
    } else if (lead.city) {
      score += 5;
    }

    // 3. Digital Footprint & Website Online (15 Points Max)
    if (lead.website) {
      score += 10;
      evidence.push('Verified official website present (+10 pts)');
      const enrichment = lead.businessProfile?.enrichments?.[0];
      if (enrichment?.hasMxRecords) {
        score += 5;
        evidence.push('Active domain MX mail exchange records verified (+5 pts)');
      }
    }

    // 4. Contact Accessibility & Decision Maker (15 Points Max)
    if (lead.businessPhone || lead.contacts.some((c) => c.phone)) {
      score += 8;
      evidence.push('Direct telephone contact available (+8 pts)');
    }
    if (lead.contactName || lead.contacts.some((c) => c.jobTitle)) {
      score += 7;
      evidence.push('Named executive contact identified (+7 pts)');
    }

    // 5. Verification & Ratings (15 Points Max)
    if (lead.source === 'discovery') {
      score += 10;
      evidence.push('Verified via Discovery Engine directory (+10 pts)');
    }
    if (lead.businessProfile?.rating && lead.businessProfile.rating >= 4.0) {
      score += 5;
      evidence.push(`High customer rating (${lead.businessProfile.rating.toFixed(1)}/5.0) (+5 pts)`);
    }

    const finalScore = Math.min(100, Math.max(10, score));

    let scoreClassification: ScoreClassification = 'low';
    if (finalScore >= 80) scoreClassification = 'high';
    else if (finalScore >= 60) scoreClassification = 'good';
    else if (finalScore >= 40) scoreClassification = 'moderate';

    const reasoningSummary = `Score calculated at ${finalScore}/100 (${scoreClassification.toUpperCase()} priority). Key drivers: ${evidence.slice(0, 3).join(', ')}.`;

    // Update lead record
    await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        leadScore: finalScore,
        scoreClassification,
        scoreReasoning: reasoningSummary,
      },
    });

    return {
      leadScore: finalScore,
      scoreClassification,
      scoreReasoning: reasoningSummary,
      evidence,
    };
  }

  /**
   * AI-Assisted Lead Qualification Assessment (BANT Evaluation)
   */
  async qualifyLeadWithAI(
    organisationId: string,
    leadId: string,
    qualificationAnswers?: string,
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
      include: {
        contacts: true,
        businessProfile: true,
      },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    const icp = await this.getIcp(organisationId);

    // If OpenAI API key is configured, call GPT-4o-mini
    if (this.openAiApiKey && this.openAiApiKey.trim().length > 0) {
      try {
        const assessment = await this.evaluateWithOpenAI(lead, icp, qualificationAnswers);
        if (assessment) {
          return this.saveAssessment(organisationId, leadId, icp.id, assessment);
        }
      } catch (err: any) {
        this.logger.warn(`OpenAI qualification failed: ${err.message}. Using rule-based fallback.`);
      }
    }

    // Deterministic Rule-Based Qualification Fallback
    const scoreResult = await this.calculateLeadScore(organisationId, leadId);
    const fitScore = Math.min(100, scoreResult.leadScore + 5);
    const engagementScore = lead.contacts.length > 0 ? 70 : 40;
    const readinessScore = lead.estimatedValue > 0 ? 75 : 50;

    const fallbackAssessment = {
      overallScore: scoreResult.leadScore,
      scoreClassification: scoreResult.scoreClassification,
      fitScore,
      engagementScore,
      readinessScore,
      reasoningSummary: scoreResult.scoreReasoning,
      supportingEvidence: scoreResult.evidence,
      suggestedQuestions: [
        'What is your primary commercial priority for the next quarter?',
        'Do you currently use automated systems for client communication?',
        'Who is the decision-maker responsible for technology implementation?',
      ],
      recommendedNextAction: 'Schedule an introductory consultation call with key decision-maker.',
    };

    return this.saveAssessment(organisationId, leadId, icp.id, fallbackAssessment);
  }

  private async evaluateWithOpenAI(
    lead: any,
    icp: any,
    qualificationAnswers?: string,
  ) {
    const prompt = `You are an enterprise Sales Qualification AI for FlowReach AI.
Evaluate this prospective B2B lead against the organization's Ideal Customer Profile (ICP).

Lead Data:
- Business: ${lead.businessName}
- Industry: ${lead.industry || lead.categoryCode || 'Unknown'}
- Location: ${lead.city || 'Unknown'}, ${lead.countryCode}
- Website: ${lead.website || 'None'}
- Phone: ${lead.businessPhone || 'None'}
- Estimated Deal: $${lead.estimatedValue} ${lead.currency}
- Additional Notes: ${lead.notes || 'None'}
- Qualification Input: ${qualificationAnswers || 'None provided'}

Target ICP:
- Target Industries: ${JSON.stringify(icp.targetIndustries)}
- Target Countries: ${JSON.stringify(icp.targetCountries)}

Return a JSON object matching this schema:
{
  "overallScore": number (0-100),
  "scoreClassification": "high" | "good" | "moderate" | "low",
  "fitScore": number (0-100),
  "engagementScore": number (0-100),
  "readinessScore": number (0-100),
  "reasoningSummary": string (concise 2-sentence rationale),
  "supportingEvidence": string[] (3-5 bullet points),
  "suggestedQuestions": string[] (3 targeted qualification questions),
  "recommendedNextAction": string
}`;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openAiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are an objective enterprise sales qualification analyst.' },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const content = data.choices?.[0]?.message?.content;
    return content ? JSON.parse(content) : null;
  }

  private async saveAssessment(
    organisationId: string,
    leadId: string,
    icpId: string,
    assessment: any,
  ) {
    const created = await this.prisma.leadQualificationAssessment.create({
      data: {
        organisationId,
        leadId,
        icpId,
        overallScore: assessment.overallScore,
        scoreClassification: assessment.scoreClassification,
        fitScore: assessment.fitScore,
        engagementScore: assessment.engagementScore,
        readinessScore: assessment.readinessScore,
        reasoningSummary: assessment.reasoningSummary,
        supportingEvidence: assessment.supportingEvidence,
        suggestedQuestions: assessment.suggestedQuestions,
        recommendedNextAction: assessment.recommendedNextAction,
        evaluatedById: 'ai_qualification_engine',
      },
    });

    // Sync score onto Lead
    await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        leadScore: assessment.overallScore,
        scoreClassification: assessment.scoreClassification,
        scoreReasoning: assessment.reasoningSummary,
      },
    });

    return created;
  }
}
