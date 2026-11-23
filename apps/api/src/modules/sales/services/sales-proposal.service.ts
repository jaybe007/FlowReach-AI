import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  ProposalStatus,
  PROPOSAL_STANDARD_SECTIONS,
} from '@flowreach/shared';
import {
  CreateProposalDto,
  UpdateProposalDto,
  QueryProposalsDto,
  CreateProposalTemplateDto,
} from '../dto/sales.dto';
import { Prisma } from '@prisma/client';

export interface ProposalSectionItem {
  sectionNumber: number;
  key: string;
  title: string;
  content: string;
}

@Injectable()
export class SalesProposalService {
  private readonly logger = new Logger(SalesProposalService.name);
  private readonly openAiApiKey?: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  /**
   * Create an enterprise 14-section proposal
   */
  async createProposal(
    organisationId: string,
    createdById: string,
    dto: CreateProposalDto,
  ) {
    const opp = await this.prisma.salesOpportunity.findFirst({
      where: { id: dto.opportunityId, organisationId },
      include: {
        lead: {
          include: {
            contacts: true,
            businessProfile: true,
          },
        },
        products: {
          include: { product: true },
        },
      },
    });

    if (!opp) {
      throw new NotFoundException(`Opportunity ${dto.opportunityId} not found`);
    }

    // 1. Generate Proposal Number
    const count = await this.prisma.salesProposal.count({ where: { organisationId } });
    const proposalNumber = `PROP-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    // 2. Build 14 Standard Sections
    let sections: ProposalSectionItem[] = [];

    if (dto.sections && dto.sections.length > 0) {
      sections = dto.sections;
    } else if (dto.templateId) {
      const template = await this.prisma.salesProposalTemplate.findFirst({
        where: { id: dto.templateId, organisationId },
      });
      if (template && Array.isArray(template.defaultSections) && template.defaultSections.length > 0) {
        sections = template.defaultSections as any;
      }
    }

    // If sections not provided or incomplete, generate default 14 sections
    if (sections.length === 0) {
      sections = this.buildDefault14Sections(opp, dto);
    }

    // 3. AI Generation Enhancement if requested
    if (dto.generateWithAi && this.openAiApiKey) {
      try {
        const enhancedSections = await this.enhanceSectionsWithAi(opp, sections);
        if (enhancedSections) {
          sections = enhancedSections;
        }
      } catch (err: any) {
        this.logger.warn(`AI proposal section enhancement failed: ${err.message}. Using structured defaults.`);
      }
    }

    // 4. Create Proposal
    const proposal = await this.prisma.salesProposal.create({
      data: {
        organisationId,
        opportunityId: dto.opportunityId,
        leadId: opp.leadId,
        templateId: dto.templateId || null,
        proposalNumber,
        versionNumber: 1,
        title: dto.title || `Commercial Proposal: ${opp.name}`,
        status: ProposalStatus.DRAFT,
        totalValue: new Prisma.Decimal(dto.totalValue || opp.estimatedValue || 0),
        currency: dto.currency || opp.currency || 'USD',
        executiveSummary: sections.find((s) => s.key === 'executive_summary')?.content || null,
        scopeOfWork: sections.find((s) => s.key === 'scope_of_work')?.content || null,
        deliverables: (dto.deliverables as any) || [
          { phase: 'Phase 1', item: 'Discovery & Solution Architecture', timeline: 'Week 1-2' },
          { phase: 'Phase 2', item: 'System Configuration & Customization', timeline: 'Week 3-4' },
          { phase: 'Phase 3', item: 'Integration & Acceptance Testing', timeline: 'Week 5' },
          { phase: 'Phase 4', item: 'Go-Live & Staff Training', timeline: 'Week 6' },
        ],
        timeline: dto.timeline || '6 Weeks from Contract Execution',
        termsAndConditions: sections.find((s) => s.key === 'terms_and_conditions')?.content || null,
        sections: sections as any,
        createdById,
      },
      include: {
        opportunity: true,
        lead: true,
      },
    });

    return proposal;
  }

  /**
   * Generate default structured 14 standard sections
   */
  private buildDefault14Sections(opp: any, dto: CreateProposalDto): ProposalSectionItem[] {
    const orgClientName = opp.lead?.businessName || 'Valued Client';
    const dealValueStr = `$${Number(dto.totalValue || opp.estimatedValue || 0).toLocaleString()} ${dto.currency || opp.currency || 'USD'}`;
    const primaryContact = opp.lead?.contacts?.[0]?.fullName || 'Authorized Representative';

    return PROPOSAL_STANDARD_SECTIONS.map((sec) => {
      let content = '';

      switch (sec.key) {
        case 'cover_page':
          content = `# Commercial Proposal & Technical Solution Architecture\n\n**Prepared For:** ${orgClientName}\n**Attention:** ${primaryContact}\n**Opportunity:** ${opp.name}\n**Date:** ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}\n**Prepared By:** FlowReach AI Enterprise Sales Team`;
          break;
        case 'executive_summary':
          content = `FlowReach AI is pleased to submit this comprehensive commercial proposal to ${orgClientName}. This document outlines an intelligent, scalable technical solution specifically tailored to address your operational growth and customer acquisition requirements. Our unified solution streamlines business discovery, multichannel engagement, and autonomous AI-driven workflows to accelerate your revenue pipeline.`;
          break;
        case 'customer_requirements':
          const reqs = Array.isArray(opp.requirements) && opp.requirements.length > 0
            ? opp.requirements.map((r: string) => `- ${r}`).join('\n')
            : `- Automated lead acquisition and enrichment\n- Multichannel customer communication\n- High-conversion sales pipeline management`;
          content = `Based on discovery consultations with ${orgClientName}, the following core business and operational requirements have been identified:\n\n${reqs}`;
          break;
        case 'proposed_solution':
          content = `FlowReach AI proposes a dedicated deployment configured to meet ${orgClientName}'s specific operational architecture. The platform combines intelligent business discovery, CRM synchronization, automated outreach, and revenue analytics into a single robust operational console.`;
          break;
        case 'scope_of_work':
          content = `The scope of work comprises:\n1. Dedicated Tenant Configuration and Security Isolation.\n2. Data Ingestion, Contact Synchronization, and Pipeline Setup.\n3. Multichannel Communication Setup (Email, Telegram, WhatsApp).\n4. AI Strategy Agent Calibration and Rule Governance.\n5. User Acceptance Testing and Executive Sign-off.`;
          break;
        case 'technical_approach':
          content = `The technical implementation leverages modern modular microservices, PostgreSQL with transactional isolation, BullMQ asynchronous queues, Redis caching, and OpenAI enterprise APIs. High availability and automated failover are built into the core design.`;
          break;
        case 'deliverables':
          content = `1. Production Environment Provisioning.\n2. Configured Sales Pipelines and Lead Scoring Models.\n3. Custom AI Agent Prompts and Governance Workflows.\n4. Complete Technical Documentation and User Training Guides.`;
          break;
        case 'implementation_methodology':
          content = `We employ an agile, milestone-driven implementation framework: Discovery -> Architecture -> Configuration -> Sprint Validations -> User Training -> Production Cutover.`;
          break;
        case 'project_timeline':
          content = `Project duration: ${dto.timeline || '6 Weeks from formal acceptance'}.\n- Weeks 1-2: Environment Setup & Data Model Configuration\n- Weeks 3-4: Workflow & Agent Tuning\n- Weeks 5: Testing & Team Training\n- Week 6: Production Launch & Post-Deployment Support`;
          break;
        case 'pricing_summary':
          content = `Total Proposed Commercial Investment: ${dealValueStr}.\nDetailed itemization is attached in the accompanying binding quotation document.`;
          break;
        case 'payment_milestones':
          content = `Invoicing shall be executed against verified project milestones:\n- 40% upon Agreement Execution and Project Kickoff\n- 40% upon Successful User Acceptance Testing\n- 20% upon Production Go-Live and Training Completion`;
          break;
        case 'support_maintenance':
          content = `Includes 12 months of Enterprise Level 2 & 3 Support:\n- 99.9% Platform Availability SLA\n- Critical Issue Response Time: < 1 Hour\n- Dedicated Customer Success Manager`;
          break;
        case 'terms_and_conditions':
          content = `1. Validity: This proposal remains valid for 30 days from date of issuance.\n2. Confidentiality: Both parties agree to maintain strict confidentiality regarding proprietary materials.\n3. Intellectual Property: Client retains complete ownership of all customer data and proprietary business rules.`;
          break;
        case 'acceptance_section':
          content = `By signing below, the authorized representatives of ${orgClientName} and FlowReach AI agree to the scope, commercial terms, and conditions specified in this proposal.\n\n_______________________________\nAuthorized Signature (${orgClientName})\nDate: \n\n_______________________________\nAuthorized Signature (FlowReach AI)\nDate: `;
          break;
        default:
          content = `Details for ${(sec as any).title}`;
      }

      return {
        sectionNumber: sec.sectionNumber,
        key: sec.key,
        title: sec.title,
        content,
      };
    });
  }

  /**
   * OpenAI enhancement for proposal copy
   */
  private async enhanceSectionsWithAi(opp: any, sections: ProposalSectionItem[]): Promise<ProposalSectionItem[] | null> {
    const prompt = `You are a Principal Enterprise Solutions Architect writing an enterprise B2B sales proposal.
Client: ${opp.lead?.businessName} (${opp.lead?.industry || 'Technology & Business Services'})
Deal: ${opp.name} ($${opp.estimatedValue} ${opp.currency})
Requirements: ${JSON.stringify(opp.requirements)}

Enhance the text of Section 2 (executive_summary), Section 4 (proposed_solution), and Section 6 (technical_approach).
Return JSON object:
{
  "executive_summary": "enhanced text",
  "proposed_solution": "enhanced text",
  "technical_approach": "enhanced text"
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
        temperature: 0.3,
      }),
    });

    if (!res.ok) return null;
    const data: any = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');

    return sections.map((s) => {
      if (parsed[s.key]) {
        return { ...s, content: parsed[s.key] };
      }
      return s;
    });
  }

  /**
   * Query Proposals
   */
  async getProposals(organisationId: string, query: QueryProposalsDto) {
    const where: Prisma.SalesProposalWhereInput = { organisationId };

    if (query.opportunityId) where.opportunityId = query.opportunityId;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { proposalNumber: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.salesProposal.findMany({
        where,
        include: {
          opportunity: { select: { id: true, name: true } },
          lead: { select: { id: true, businessName: true } },
          createdByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          approvedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.salesProposal.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get Proposal by ID
   */
  async getProposalById(organisationId: string, proposalId: string) {
    const proposal = await this.prisma.salesProposal.findFirst({
      where: { id: proposalId, organisationId },
      include: {
        opportunity: {
          include: {
            lead: true,
            stage: true,
          },
        },
        lead: {
          include: {
            contacts: true,
          },
        },
        quotations: {
          include: { items: true },
        },
        createdByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        approvedByUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!proposal) {
      throw new NotFoundException(`Proposal ${proposalId} not found`);
    }

    return proposal;
  }

  /**
   * Update Proposal Draft
   */
  async updateProposal(
    organisationId: string,
    userId: string,
    proposalId: string,
    dto: UpdateProposalDto,
  ) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    if (proposal.status !== ProposalStatus.DRAFT && proposal.status !== ProposalStatus.UNDER_REVIEW) {
      throw new BadRequestException(`Proposals in status "${proposal.status}" cannot be modified. Create a new revision.`);
    }

    const data: Prisma.SalesProposalUpdateInput = {};
    if (dto.title) data.title = dto.title;
    if (dto.totalValue !== undefined) data.totalValue = new Prisma.Decimal(dto.totalValue);
    if (dto.currency) data.currency = dto.currency;
    if (dto.executiveSummary !== undefined) data.executiveSummary = dto.executiveSummary;
    if (dto.scopeOfWork !== undefined) data.scopeOfWork = dto.scopeOfWork;
    if (dto.deliverables !== undefined) data.deliverables = dto.deliverables as any;
    if (dto.timeline !== undefined) data.timeline = dto.timeline;
    if (dto.termsAndConditions !== undefined) data.termsAndConditions = dto.termsAndConditions;
    if (dto.sections !== undefined) data.sections = dto.sections as any;

    return this.prisma.salesProposal.update({
      where: { id: proposalId },
      data,
    });
  }

  /**
   * Submit Proposal for Internal Approval
   */
  async submitForApproval(organisationId: string, proposalId: string) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    if (proposal.status !== ProposalStatus.DRAFT) {
      throw new BadRequestException(`Only draft proposals can be submitted for approval.`);
    }

    return this.prisma.salesProposal.update({
      where: { id: proposalId },
      data: { status: ProposalStatus.PENDING_APPROVAL },
    });
  }

  /**
   * Approve Proposal
   */
  async approveProposal(organisationId: string, approvedById: string, proposalId: string) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    if (proposal.status !== ProposalStatus.PENDING_APPROVAL && proposal.status !== ProposalStatus.DRAFT) {
      throw new BadRequestException(`Proposal in status "${proposal.status}" cannot be approved.`);
    }

    return this.prisma.salesProposal.update({
      where: { id: proposalId },
      data: {
        status: ProposalStatus.APPROVED,
        approvedById,
        approvedAt: new Date(),
      },
    });
  }

  /**
   * Mark Proposal as Sent to Customer
   */
  async sendProposal(organisationId: string, proposalId: string) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    if (proposal.status !== ProposalStatus.APPROVED) {
      throw new BadRequestException(`Only approved proposals can be sent to clients.`);
    }

    return this.prisma.salesProposal.update({
      where: { id: proposalId },
      data: {
        status: ProposalStatus.SENT,
        sentAt: new Date(),
      },
    });
  }

  /**
   * Mark Proposal as Accepted
   */
  async acceptProposal(organisationId: string, proposalId: string) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    if (proposal.status !== ProposalStatus.SENT && proposal.status !== ProposalStatus.APPROVED) {
      throw new BadRequestException(`Only sent or approved proposals can be accepted.`);
    }

    return this.prisma.salesProposal.update({
      where: { id: proposalId },
      data: {
        status: ProposalStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
    });
  }

  /**
   * Generate Full Printable HTML / PDF Export Payload
   */
  async generatePdfExportPayload(organisationId: string, proposalId: string) {
    const proposal = await this.getProposalById(organisationId, proposalId);

    const sections = (proposal.sections as any[]) || [];

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${proposal.title} - ${proposal.proposalNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; line-height: 1.6; padding: 40px; margin: 0 auto; max-width: 900px; }
    h1 { color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; margin-top: 32px; font-size: 24px; }
    h2 { color: #1e293b; font-size: 18px; margin-top: 24px; }
    .header-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; margin-bottom: 32px; }
    .badge { display: inline-block; background: #3b82f6; color: white; padding: 4px 10px; border-radius: 4px; font-weight: bold; font-size: 12px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; font-size: 14px; }
    .section-block { margin-bottom: 32px; page-break-inside: avoid; }
    .section-title { font-weight: bold; color: #2563eb; font-size: 16px; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .footer { margin-top: 50px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; }
    pre { white-space: pre-wrap; font-family: inherit; }
  </style>
</head>
<body>
  <div class="header-box">
    <span class="badge">PROPOSAL ${proposal.proposalNumber}</span>
    <h1>${proposal.title}</h1>
    <div class="meta-grid">
      <div><strong>Client:</strong> ${proposal.lead?.businessName || 'Valued Client'}</div>
      <div><strong>Total Value:</strong> $${Number(proposal.totalValue).toLocaleString()} ${proposal.currency}</div>
      <div><strong>Status:</strong> ${proposal.status.toUpperCase()}</div>
      <div><strong>Date:</strong> ${proposal.createdAt.toISOString().slice(0, 10)}</div>
    </div>
  </div>

  ${sections
    .map(
      (sec) => `
    <div class="section-block">
      <div class="section-title">Section ${sec.sectionNumber}: ${sec.title}</div>
      <div class="section-content"><pre>${sec.content}</pre></div>
    </div>
  `,
    )
    .join('')}

  <div class="footer">
    Generated by FlowReach AI Enterprise Revenue Operations Platform &bull; Confidential
  </div>
</body>
</html>
    `;

    return {
      proposalId: proposal.id,
      proposalNumber: proposal.proposalNumber,
      title: proposal.title,
      totalValue: Number(proposal.totalValue),
      currency: proposal.currency,
      status: proposal.status,
      htmlContent,
    };
  }

  /**
   * Proposal Templates Management
   */
  async createTemplate(organisationId: string, dto: CreateProposalTemplateDto) {
    return this.prisma.salesProposalTemplate.create({
      data: {
        organisationId,
        name: dto.name,
        description: dto.description || null,
        objective: dto.objective,
        defaultSections: (dto.defaultSections as any) || (PROPOSAL_STANDARD_SECTIONS as any),
        isDefault: dto.isDefault || false,
      },
    });
  }

  async getTemplates(organisationId: string) {
    return this.prisma.salesProposalTemplate.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
