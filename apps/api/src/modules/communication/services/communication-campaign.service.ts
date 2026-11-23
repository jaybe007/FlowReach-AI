import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CampaignStatus,
  CommunicationChannel,
} from '@flowreach/shared';
import {
  CreateCampaignDto,
  UpdateCampaignDto,
} from '../dto/communication.dto';
import { CommunicationSequenceService } from './communication-sequence.service';
import { CommunicationGatewayService } from './communication-gateway.service';
import { ApprovalService } from '../../approvals/services/approval.service';

@Injectable()
export class CommunicationCampaignService {
  private readonly logger = new Logger(CommunicationCampaignService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sequenceService: CommunicationSequenceService,
    private readonly gatewayService: CommunicationGatewayService,
    private readonly approvalService: ApprovalService,
  ) {}

  /**
   * Create a new sales outreach campaign with default 6-step sequence
   */
  async createCampaign(
    organisationId: string,
    createdById: string,
    dto: CreateCampaignDto,
  ) {
    const channels = [dto.primaryChannel, ...(dto.fallbackChannels || [])];

    const campaign = await this.prisma.communicationCampaign.create({
      data: {
        organisationId,
        createdById,
        name: dto.name,
        description: dto.description || null,
        objective: dto.objective || 'outreach_pipeline_expansion',
        channels,
        targetCriteria: dto.targetCriteria || {},
        sendingWindowStart: dto.sendingWindow?.startTime || '09:00',
        sendingWindowEnd: dto.sendingWindow?.endTime || '17:00',
        timezone: dto.sendingWindow?.timezone || 'UTC',
        dailySendingLimit: dto.dailyLimit || 50,
        status: CampaignStatus.DRAFT,
      },
    });

    // Auto-populate 6 standard sequential steps tailored to primary channel
    await this.initializeStandardSteps(campaign.id, dto.primaryChannel);

    return this.getCampaignById(organisationId, campaign.id);
  }

  /**
   * Populate 6 standard sequence steps
   */
  private async initializeStandardSteps(
    campaignId: string,
    channel: CommunicationChannel,
  ) {
    const standardSteps = [
      {
        stepNumber: 1,
        channel,
        delayDays: 0,
        subjectTemplate: 'Quick question regarding {{companyName}} growth',
        bodyTemplate:
          'Hi {{contactName}},\n\nI noticed {{companyName}}\'s presence in {{industry}} and wanted to reach out. We help companies like yours accelerate pipeline discovery.\n\nWould you be open to a brief chat this week?\n\nBest,\nFlowReach AI',
      },
      {
        stepNumber: 2,
        channel,
        delayDays: 2,
        subjectTemplate: 'Following up: Growth challenges in {{industry}}',
        bodyTemplate:
          'Hi {{contactName}},\n\nFollowing up on my previous message. Many {{industry}} teams struggle with prospect verification and manual data collection.\n\nDoes this resonate with your current workflow at {{companyName}}?\n\nBest,\nFlowReach AI',
      },
      {
        stepNumber: 3,
        channel,
        delayDays: 3,
        subjectTemplate: 'How similar {{industry}} teams scale outbound pipeline',
        bodyTemplate:
          'Hi {{contactName}},\n\nWanted to share a quick insight: teams adopting automated pipeline discovery saw a 3x increase in qualified lead capture within 30 days.\n\nHappy to share the brief case study if useful.\n\nBest,\nFlowReach AI',
      },
      {
        stepNumber: 4,
        channel,
        delayDays: 3,
        subjectTemplate: '15-minute diagnostic for {{companyName}}?',
        bodyTemplate:
          'Hi {{contactName}},\n\nI would love to offer a complimentary pipeline diagnostic tailored to {{companyName}}. Would you have 15 minutes next Tuesday?\n\nBest,\nFlowReach AI',
      },
      {
        stepNumber: 5,
        channel:
          channel === CommunicationChannel.EMAIL
            ? CommunicationChannel.WHATSAPP
            : CommunicationChannel.EMAIL,
        delayDays: 4,
        subjectTemplate: 'Connecting across channels with {{companyName}}',
        bodyTemplate:
          'Hi {{contactName}}, sharing a quick note here in case this channel is more convenient than my prior note. Wanted to ensure you received our message regarding {{companyName}}\'s pipeline expansion.\n\nBest,\nFlowReach AI',
      },
      {
        stepNumber: 6,
        channel,
        delayDays: 5,
        subjectTemplate: 'Permission to close file for {{companyName}}',
        bodyTemplate:
          'Hi {{contactName}},\n\nI understand priorities shift and now might not be the right timing. I will close our active file for now.\n\nFeel free to reach out anytime if pipeline growth becomes a priority.\n\nBest,\nFlowReach AI',
      },
    ];

    for (const step of standardSteps) {
      await this.prisma.communicationCampaignStep.create({
        data: {
          campaignId,
          stepNumber: step.stepNumber,
          channel: step.channel,
          delayDays: step.delayDays,
          subjectTemplate: step.subjectTemplate,
          bodyTemplate: step.bodyTemplate,
          tone: 'professional',
        },
      });
    }
  }

  /**
   * List campaigns for an organisation
   */
  async getCampaigns(organisationId: string) {
    return this.prisma.communicationCampaign.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      include: {
        steps: {
          orderBy: { stepNumber: 'asc' },
        },
        _count: {
          select: {
            campaignLeads: true,
          },
        },
      },
    });
  }

  /**
   * Get single campaign by ID
   */
  async getCampaignById(organisationId: string, campaignId: string) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
      include: {
        steps: {
          orderBy: { stepNumber: 'asc' },
        },
        campaignLeads: {
          take: 50,
          include: {
            lead: {
              select: {
                id: true,
                businessName: true,
                businessEmail: true,
                businessPhone: true,
                leadScore: true,
                industry: true,
                city: true,
                countryCode: true,
              },
            },
          },
        },
        _count: {
          select: {
            campaignLeads: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return campaign;
  }

  /**
   * Update campaign details
   */
  async updateCampaign(
    organisationId: string,
    campaignId: string,
    dto: UpdateCampaignDto,
  ) {
    const exists = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!exists) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    const channels = dto.primaryChannel
      ? [dto.primaryChannel, ...(dto.fallbackChannels || [])]
      : undefined;

    return this.prisma.communicationCampaign.update({
      where: { id: campaignId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.objective ? { objective: dto.objective } : {}),
        ...(channels ? { channels } : {}),
        ...(dto.targetCriteria ? { targetCriteria: dto.targetCriteria } : {}),
        ...(dto.sendingWindow?.startTime ? { sendingWindowStart: dto.sendingWindow.startTime } : {}),
        ...(dto.sendingWindow?.endTime ? { sendingWindowEnd: dto.sendingWindow.endTime } : {}),
        ...(dto.dailyLimit ? { dailySendingLimit: dto.dailyLimit } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });
  }

  /**
   * Enroll specific lead IDs into a campaign
   */
  async enrollLeads(
    organisationId: string,
    campaignId: string,
    leadIds: string[],
  ) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    // Verify leads belong to organisation
    const validLeads = await this.prisma.lead.findMany({
      where: {
        id: { in: leadIds },
        organisationId,
      },
      select: { id: true },
    });

    let enrolledCount = 0;
    for (const lead of validLeads) {
      const existing = await this.prisma.communicationCampaignLead.findUnique({
        where: {
          campaignId_leadId: {
            campaignId,
            leadId: lead.id,
          },
        },
      });

      if (!existing) {
        await this.prisma.communicationCampaignLead.create({
          data: {
            campaignId,
            leadId: lead.id,
            currentStepNumber: 1,
            status: 'enrolled',
          },
        });
        enrolledCount++;
      }
    }

    return {
      success: true,
      enrolledCount,
    };
  }

  /**
   * Enroll all leads matching campaign target criteria
   */
  async enrollMatchingLeads(organisationId: string, campaignId: string) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    const criteria = (campaign.targetCriteria || {}) as any;
    const where: any = { organisationId };

    if (criteria.industries && criteria.industries.length > 0) {
      where.industry = { in: criteria.industries };
    }
    if (criteria.countries && criteria.countries.length > 0) {
      where.countryCode = { in: criteria.countries };
    }
    if (criteria.cities && criteria.cities.length > 0) {
      where.city = { in: criteria.cities };
    }
    if (criteria.minScore !== undefined) {
      where.leadScore = { ...(where.leadScore || {}), gte: criteria.minScore };
    }
    if (criteria.maxScore !== undefined) {
      where.leadScore = { ...(where.leadScore || {}), lte: criteria.maxScore };
    }
    if (criteria.pipelineStageIds && criteria.pipelineStageIds.length > 0) {
      where.stageId = { in: criteria.pipelineStageIds };
    }

    const matchingLeads = await this.prisma.lead.findMany({
      where,
      select: { id: true },
      take: 500,
    });

    const leadIds = matchingLeads.map((l) => l.id);
    return this.enrollLeads(organisationId, campaignId, leadIds);
  }

  /**
   * Launch Campaign - Enforces Human Approval Requirement
   */
  async launchCampaign(
    organisationId: string,
    userId: string,
    campaignId: string,
  ) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
      include: {
        steps: true,
        _count: { select: { campaignLeads: true } },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    if (campaign.steps.length === 0) {
      throw new BadRequestException('Cannot launch a campaign with no sequence steps defined');
    }

    if (campaign._count.campaignLeads === 0) {
      throw new BadRequestException('Cannot launch a campaign with zero enrolled leads');
    }

    // Submit for Human Approval (Category C: High Impact - outbound communication)
    const approval = await this.approvalService.createApproval(organisationId, userId, {
      actionType: 'launch_outreach_campaign',
      riskCategory: 'category_c_high_impact',
      targetEntity: 'communication_campaign',
      targetEntityId: campaign.id,
      proposedPayload: {
        campaignId: campaign.id,
        campaignName: campaign.name,
        channels: campaign.channels,
        enrolledCount: campaign._count.campaignLeads,
        stepCount: campaign.steps.length,
      },
      stepKey: 'campaign_launch_gate',
    });

    // Mark campaign as awaiting approval / paused
    await this.prisma.communicationCampaign.update({
      where: { id: campaignId },
      data: { status: CampaignStatus.PAUSED, approvalId: approval.id },
    });

    return {
      message: 'Campaign launch submitted for mandatory human approval.',
      approvalId: approval.id,
      campaignId: campaign.id,
      status: CampaignStatus.PAUSED,
      requiresApproval: true,
    };
  }

  /**
   * Activate campaign directly once approved
   */
  async activateCampaign(organisationId: string, campaignId: string) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return this.prisma.communicationCampaign.update({
      where: { id: campaignId },
      data: {
        status: CampaignStatus.ACTIVE,
        startDate: campaign.startDate || new Date(),
      },
    });
  }

  /**
   * Pause an active campaign
   */
  async pauseCampaign(organisationId: string, campaignId: string) {
    return this.prisma.communicationCampaign.updateMany({
      where: { id: campaignId, organisationId },
      data: { status: CampaignStatus.PAUSED },
    });
  }

  /**
   * Process a batch of outreach steps for active campaigns
   */
  async processActiveOutreachBatch(campaignId: string) {
    const campaign = await this.prisma.communicationCampaign.findUnique({
      where: { id: campaignId },
      include: {
        steps: { orderBy: { stepNumber: 'asc' } },
      },
    });

    if (!campaign || campaign.status !== CampaignStatus.ACTIVE) {
      return { processed: 0, reason: 'Campaign is not active' };
    }

    // Find leads ready for outreach
    const campaignLeads = await this.prisma.communicationCampaignLead.findMany({
      where: {
        campaignId,
        status: { in: ['enrolled', 'in_progress'] },
      },
      include: {
        lead: {
          include: { contacts: true },
        },
      },
      take: 10,
    });

    let sentCount = 0;

    for (const record of campaignLeads) {
      const currentStep = campaign.steps.find((s) => s.stepNumber === record.currentStepNumber);
      if (!currentStep) {
        // All steps completed
        await this.prisma.communicationCampaignLead.update({
          where: { id: record.id },
          data: { status: 'completed' },
        });
        continue;
      }

      // Check delay
      if (record.lastSentAt && currentStep.delayDays > 0) {
        const daysPassed = (Date.now() - record.lastSentAt.getTime()) / (1000 * 3600 * 24);
        if (daysPassed < currentStep.delayDays) {
          continue; // Wait until delay elapses
        }
      }

      const lead = record.lead;
      const contact = lead.contacts?.[0];

      // Resolve recipient address based on step channel
      let recipientAddress = lead.businessEmail;
      if (currentStep.channel === CommunicationChannel.WHATSAPP) {
        recipientAddress = lead.businessPhone || contact?.phone || '';
      } else if (currentStep.channel === CommunicationChannel.TELEGRAM) {
        recipientAddress = contact?.phone || lead.businessPhone || '';
      }

      if (!recipientAddress) {
        this.logger.warn(`No recipient address for lead ${lead.id} on channel ${currentStep.channel}`);
        continue;
      }

      const renderedBody = this.sequenceService.renderTemplate(currentStep.bodyTemplate, lead, contact);
      const renderedSubject = this.sequenceService.renderTemplate(
        currentStep.subjectTemplate || 'Business Inquiry',
        lead,
        contact,
      );

      try {
        await this.gatewayService.sendMessage(campaign.organisationId, null, {
          channel: currentStep.channel as any,
          recipientAddress,
          subject: renderedSubject,
          bodyText: renderedBody,
          leadId: lead.id,
          contactId: contact?.id,
          campaignId: campaign.id,
          metadata: { stepNumber: currentStep.stepNumber },
        });

        sentCount++;

        // Advance to next step
        const nextStepNumber = record.currentStepNumber + 1;
        const hasMoreSteps = campaign.steps.some((s) => s.stepNumber === nextStepNumber);

        await this.prisma.communicationCampaignLead.update({
          where: { id: record.id },
          data: {
            currentStepNumber: nextStepNumber,
            status: hasMoreSteps ? 'in_progress' : 'completed',
            lastSentAt: new Date(),
          },
        });
      } catch (err: any) {
        this.logger.error(`Failed to dispatch campaign step to lead ${lead.id}: ${err.message}`);
      }
    }

    return { processed: sentCount };
  }
}
