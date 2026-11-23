import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MergeLeadsDto } from '../dto/crm.dto';

@Injectable()
export class CrmDeduplicationService {
  private readonly logger = new Logger(CrmDeduplicationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async scanForDuplicates(organisationId: string) {
    const leads = await this.prisma.lead.findMany({
      where: { organisationId },
      select: {
        id: true,
        businessName: true,
        businessEmail: true,
        businessPhone: true,
        website: true,
      },
    });

    let detectedCount = 0;

    for (let i = 0; i < leads.length; i++) {
      for (let j = i + 1; j < leads.length; j++) {
        const a = leads[i];
        const b = leads[j];

        const matchReasons: string[] = [];
        let score = 0;

        // 1. Normalized Website Domain Match
        if (a.website && b.website) {
          const domA = this.extractDomain(a.website);
          const domB = this.extractDomain(b.website);
          if (domA && domB && domA === domB) {
            matchReasons.push(`Identical website domain: ${domA}`);
            score += 50;
          }
        }

        // 2. Email Match
        if (a.businessEmail && b.businessEmail) {
          if (a.businessEmail.trim().toLowerCase() === b.businessEmail.trim().toLowerCase()) {
            matchReasons.push(`Identical business email: ${a.businessEmail}`);
            score += 50;
          }
        }

        // 3. Normalized Phone Match
        if (a.businessPhone && b.businessPhone) {
          const phoneA = a.businessPhone.replace(/\D/g, '');
          const phoneB = b.businessPhone.replace(/\D/g, '');
          if (phoneA.length >= 7 && phoneA === phoneB) {
            matchReasons.push(`Identical phone number: ${a.businessPhone}`);
            score += 40;
          }
        }

        // 4. Normalized Business Name Match
        const normNameA = this.normalizeName(a.businessName);
        const normNameB = this.normalizeName(b.businessName);
        if (normNameA.length > 3 && normNameA === normNameB) {
          matchReasons.push(`Identical company name: ${a.businessName}`);
          score += 40;
        }

        if (score >= 40) {
          const matchScore = Math.min(score, 100);
          try {
            await this.prisma.crmDuplicateMatch.upsert({
              where: {
                primaryLeadId_duplicateLeadId: {
                  primaryLeadId: a.id,
                  duplicateLeadId: b.id,
                },
              },
              create: {
                organisationId,
                primaryLeadId: a.id,
                duplicateLeadId: b.id,
                matchScore,
                matchReasons,
                status: 'pending_review',
              },
              update: {
                matchScore,
                matchReasons,
              },
            });
            detectedCount++;
          } catch (err: any) {
            this.logger.debug(`Could not upsert match: ${err.message}`);
          }
        }
      }
    }

    return {
      scannedLeads: leads.length,
      detectedMatches: detectedCount,
    };
  }

  async getDuplicateMatches(organisationId: string, status?: string) {
    return this.prisma.crmDuplicateMatch.findMany({
      where: {
        organisationId,
        ...(status ? { status } : {}),
      },
      include: {
        primaryLead: {
          select: {
            id: true,
            businessName: true,
            businessEmail: true,
            businessPhone: true,
            website: true,
            estimatedValue: true,
            createdAt: true,
          },
        },
        duplicateLead: {
          select: {
            id: true,
            businessName: true,
            businessEmail: true,
            businessPhone: true,
            website: true,
            estimatedValue: true,
            createdAt: true,
          },
        },
      },
      orderBy: { matchScore: 'desc' },
    });
  }

  async mergeLeads(organisationId: string, userId: string, dto: MergeLeadsDto) {
    if (dto.primaryLeadId === dto.duplicateLeadId) {
      throw new BadRequestException('Primary and duplicate lead IDs cannot be the same');
    }

    const [primary, duplicate] = await Promise.all([
      this.prisma.lead.findFirst({
        where: { id: dto.primaryLeadId, organisationId },
      }),
      this.prisma.lead.findFirst({
        where: { id: dto.duplicateLeadId, organisationId },
      }),
    ]);

    if (!primary) throw new NotFoundException(`Primary lead '${dto.primaryLeadId}' not found`);
    if (!duplicate) throw new NotFoundException(`Duplicate lead '${dto.duplicateLeadId}' not found`);

    return this.prisma.$transaction(async (tx) => {
      // 1. Move contacts
      await tx.leadContact.updateMany({
        where: { leadId: duplicate.id },
        data: { leadId: primary.id },
      });

      // 2. Move tasks
      await tx.salesTask.updateMany({
        where: { leadId: duplicate.id },
        data: { leadId: primary.id },
      });

      // 3. Move timeline interactions
      await tx.customerInteraction.updateMany({
        where: { leadId: duplicate.id },
        data: { leadId: primary.id },
      });

      // 4. Move documents
      await tx.salesDocument.updateMany({
        where: { leadId: duplicate.id },
        data: { leadId: primary.id },
      });

      // 5. Backfill empty primary fields from duplicate
      const updateData: any = {};
      if (!primary.businessPhone && duplicate.businessPhone) updateData.businessPhone = duplicate.businessPhone;
      if (!primary.businessEmail && duplicate.businessEmail) updateData.businessEmail = duplicate.businessEmail;
      if (!primary.website && duplicate.website) updateData.website = duplicate.website;
      if (!primary.physicalAddress && duplicate.physicalAddress) updateData.physicalAddress = duplicate.physicalAddress;
      if (!primary.city && duplicate.city) updateData.city = duplicate.city;
      if (primary.estimatedValue === 0 && duplicate.estimatedValue > 0) updateData.estimatedValue = duplicate.estimatedValue;

      if (Object.keys(updateData).length > 0) {
        await tx.lead.update({
          where: { id: primary.id },
          data: updateData,
        });
      }

      // 6. Record timeline event in primary lead
      await tx.customerInteraction.create({
        data: {
          organisationId,
          leadId: primary.id,
          userId,
          interactionType: 'note',
          summary: 'Lead Records Merged',
          details: {
            mergedFromId: duplicate.id,
            mergedFromName: duplicate.businessName,
          },
        },
      });

      // 7. Update duplicate matches record
      await tx.crmDuplicateMatch.updateMany({
        where: {
          OR: [
            { primaryLeadId: primary.id, duplicateLeadId: duplicate.id },
            { primaryLeadId: duplicate.id, duplicateLeadId: primary.id },
          ],
        },
        data: {
          status: 'merged',
          reviewedById: userId,
          reviewedAt: new Date(),
        },
      });

      // 8. Delete the duplicate lead
      await tx.lead.delete({
        where: { id: duplicate.id },
      });

      return {
        success: true,
        primaryLeadId: primary.id,
        mergedDuplicateId: duplicate.id,
        message: `Successfully merged "${duplicate.businessName}" into "${primary.businessName}"`,
      };
    });
  }

  async dismissMatch(organisationId: string, userId: string, matchId: string) {
    const match = await this.prisma.crmDuplicateMatch.findFirst({
      where: { id: matchId, organisationId },
    });

    if (!match) {
      throw new NotFoundException(`Duplicate match record '${matchId}' not found`);
    }

    return this.prisma.crmDuplicateMatch.update({
      where: { id: matchId },
      data: {
        status: 'dismissed',
        reviewedById: userId,
        reviewedAt: new Date(),
      },
    });
  }

  private extractDomain(url: string): string | null {
    try {
      const withHttp = url.startsWith('http') ? url : `https://${url}`;
      const hostname = new URL(withHttp).hostname.toLowerCase();
      return hostname.replace(/^www\./, '');
    } catch {
      return null;
    }
  }

  private normalizeName(name: string): string {
    return name
      .toLowerCase()
      .replace(/\b(ltd|limited|inc|incorporated|llc|plc|corp|corporation|co|group)\b/gi, '')
      .replace(/[^a-z0-9]/gi, '')
      .trim();
  }
}
