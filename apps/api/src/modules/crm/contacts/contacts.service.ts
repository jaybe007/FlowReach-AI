import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateLeadContactDto } from '../dto/crm.dto';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForLead(organisationId: string, leadId: string) {
    return this.prisma.leadContact.findMany({
      where: { organisationId, leadId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async create(
    organisationId: string,
    leadId: string,
    dto: CreateLeadContactDto,
  ) {
    // If setting as primary, demote other contacts for this lead
    if (dto.isPrimary) {
      await this.prisma.leadContact.updateMany({
        where: { organisationId, leadId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return this.prisma.leadContact.create({
      data: {
        organisationId,
        leadId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        jobTitle: dto.jobTitle,
        department: dto.department,
        email: dto.email,
        phone: dto.phone,
        preferredChannel: dto.preferredChannel || 'email',
        isPrimary: Boolean(dto.isPrimary),
        notes: dto.notes,
      },
    });
  }

  async update(
    organisationId: string,
    contactId: string,
    data: Partial<CreateLeadContactDto>,
  ) {
    const contact = await this.prisma.leadContact.findFirst({
      where: { id: contactId, organisationId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact '${contactId}' not found`);
    }

    if (data.isPrimary) {
      await this.prisma.leadContact.updateMany({
        where: { organisationId, leadId: contact.leadId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return this.prisma.leadContact.update({
      where: { id: contactId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        jobTitle: data.jobTitle,
        department: data.department,
        email: data.email,
        phone: data.phone,
        preferredChannel: data.preferredChannel,
        isPrimary: data.isPrimary,
        notes: data.notes,
      },
    });
  }

  async delete(organisationId: string, contactId: string) {
    const contact = await this.prisma.leadContact.findFirst({
      where: { id: contactId, organisationId },
    });

    if (!contact) {
      throw new NotFoundException(`Contact '${contactId}' not found`);
    }

    return this.prisma.leadContact.delete({
      where: { id: contactId },
    });
  }
}
