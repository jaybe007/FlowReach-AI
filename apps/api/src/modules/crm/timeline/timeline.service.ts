import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LogInteractionDto } from '../dto/crm.dto';

@Injectable()
export class TimelineService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForLead(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    return this.prisma.customerInteraction.findMany({
      where: { organisationId, leadId },
      include: {
        contact: { select: { id: true, firstName: true, lastName: true, jobTitle: true } },
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async logInteraction(
    organisationId: string,
    userId: string,
    dto: LogInteractionDto,
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: dto.leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${dto.leadId}' not found`);
    }

    const interaction = await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId: dto.leadId,
        contactId: dto.contactId,
        userId,
        interactionType: dto.interactionType,
        summary: dto.summary,
        outcome: dto.outcome,
        nextAction: dto.nextAction,
        details: dto.details || {},
      },
      include: {
        contact: true,
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    await this.prisma.lead.update({
      where: { id: dto.leadId },
      data: { lastInteractionAt: new Date() },
    });

    return interaction;
  }
}
