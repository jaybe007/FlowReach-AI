import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateCampaignStepDto } from '../dto/communication.dto';

@Injectable()
export class CommunicationSequenceService {
  private readonly logger = new Logger(CommunicationSequenceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Add a step to a campaign sequence
   */
  async createStep(
    organisationId: string,
    campaignId: string,
    dto: CreateCampaignStepDto,
  ) {
    const campaign = await this.prisma.communicationCampaign.findFirst({
      where: { id: campaignId, organisationId },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return this.prisma.communicationCampaignStep.create({
      data: {
        campaignId,
        stepNumber: dto.stepOrder,
        channel: dto.channel,
        delayDays: Math.ceil(dto.delayHours / 24),
        subjectTemplate: dto.subjectTemplate || null,
        bodyTemplate: dto.bodyTemplate,
        tone: 'professional',
        conditions: dto.templateVariables || {},
      },
    });
  }

  /**
   * Get all sequence steps for a campaign
   */
  async getCampaignSteps(campaignId: string) {
    return this.prisma.communicationCampaignStep.findMany({
      where: { campaignId },
      orderBy: { stepNumber: 'asc' },
    });
  }

  /**
   * Update a sequence step
   */
  async updateStep(stepId: string, data: Partial<CreateCampaignStepDto>) {
    return this.prisma.communicationCampaignStep.update({
      where: { id: stepId },
      data: {
        ...(data.stepOrder !== undefined ? { stepNumber: data.stepOrder } : {}),
        ...(data.channel ? { channel: data.channel } : {}),
        ...(data.delayHours !== undefined ? { delayDays: Math.ceil(data.delayHours / 24) } : {}),
        ...(data.subjectTemplate !== undefined ? { subjectTemplate: data.subjectTemplate } : {}),
        ...(data.bodyTemplate !== undefined ? { bodyTemplate: data.bodyTemplate } : {}),
        ...(data.templateVariables !== undefined ? { conditions: data.templateVariables } : {}),
      },
    });
  }

  /**
   * Delete a sequence step
   */
  async deleteStep(stepId: string) {
    return this.prisma.communicationCampaignStep.delete({
      where: { id: stepId },
    });
  }

  /**
   * Interpolate template variables with lead and contact details
   */
  renderTemplate(template: string, lead: any, contact?: any): string {
    if (!template) return '';

    const replacements: Record<string, string> = {
      '{{companyName}}': lead.businessName || 'your company',
      '{{lead.companyName}}': lead.businessName || 'your company',
      '{{lead.businessName}}': lead.businessName || 'your company',
      '{{industry}}': lead.industry || 'your industry',
      '{{lead.industry}}': lead.industry || 'your industry',
      '{{city}}': lead.city || '',
      '{{lead.city}}': lead.city || '',
      '{{country}}': lead.countryCode || '',
      '{{lead.country}}': lead.countryCode || '',
      '{{contactName}}': contact?.fullName || contact?.firstName || lead.contactName || 'there',
      '{{contact.name}}': contact?.fullName || contact?.firstName || lead.contactName || 'there',
      '{{contact.firstName}}': contact?.firstName || 'there',
      '{{contact.jobTitle}}': contact?.jobTitle || 'Executive',
    };

    let rendered = template;
    for (const [key, value] of Object.entries(replacements)) {
      rendered = rendered.split(key).join(value);
    }
    return rendered;
  }
}
