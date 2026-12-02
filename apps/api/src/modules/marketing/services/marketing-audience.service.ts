import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MarketingConsentService } from './marketing-consent.service';
import {
  CreateAudienceSegmentDto,
  UpdateAudienceSegmentDto,
  PreviewAudienceSegmentDto,
  AudienceRuleDto,
} from '../dto/marketing.dto';
import { MarketingChannel } from '@flowreach/shared';

@Injectable()
export class MarketingAudienceService {
  private readonly logger = new Logger(MarketingAudienceService.name);

  // Allowlist of permissible CRM fields for rule evaluation
  private readonly allowedFields = new Set([
    'status',
    'countryCode',
    'city',
    'industry',
    'businessName',
    'leadScore',
    'source',
    'has_email',
    'has_phone',
  ]);

  constructor(
    private readonly prisma: PrismaService,
    private readonly consentService: MarketingConsentService,
  ) {}

  /**
   * Create dynamic or static audience segment with rule set
   */
  async createSegment(organisationId: string, dto: CreateAudienceSegmentDto) {
    this.validateRules(dto.rules);

    return this.prisma.$transaction(async (tx) => {
      const segment = await tx.marketingAudienceSegment.create({
        data: {
          organisationId,
          name: dto.name,
          description: dto.description || null,
          segmentType: dto.segmentType || 'dynamic',
          targetEntity: 'lead',
          matchType: 'all',
          estimatedSize: 0,
        },
      });

      for (let i = 0; i < dto.rules.length; i++) {
        const rule = dto.rules[i];
        await tx.marketingAudienceRule.create({
          data: {
            segmentId: segment.id,
            field: rule.field,
            operator: rule.operator,
            value: String(rule.value),
            orderIndex: i,
          },
        });
      }

      const preview = await this.previewSegment(organisationId, { rules: dto.rules });
      await tx.marketingAudienceSegment.update({
        where: { id: segment.id },
        data: {
          estimatedSize: preview.eligibleCount,
          eligibleCount: preview.eligibleCount,
          suppressedCount: preview.suppressedCount,
          lastCalculatedAt: new Date(),
        },
      });

      return {
        ...segment,
        estimatedReach: preview.eligibleCount,
        rules: dto.rules,
      };
    });
  }

  /**
   * Update audience segment rules and recalculate reach
   */
  async updateSegment(
    organisationId: string,
    segmentId: string,
    dto: UpdateAudienceSegmentDto,
  ) {
    const existing = await this.prisma.marketingAudienceSegment.findFirst({
      where: { id: segmentId, organisationId },
    });

    if (!existing) {
      throw new NotFoundException(`Audience segment ${segmentId} not found`);
    }

    if (dto.rules) {
      this.validateRules(dto.rules);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.rules) {
        await tx.marketingAudienceRule.deleteMany({
          where: { segmentId },
        });

        for (let i = 0; i < dto.rules.length; i++) {
          const rule = dto.rules[i];
          await tx.marketingAudienceRule.create({
            data: {
              segmentId,
              field: rule.field,
              operator: rule.operator,
              value: String(rule.value),
              orderIndex: i,
            },
          });
        }
      }

      const updated = await tx.marketingAudienceSegment.update({
        where: { id: segmentId },
        data: {
          ...(dto.name ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.segmentType ? { segmentType: dto.segmentType } : {}),
        },
      });

      if (dto.rules) {
        const preview = await this.previewSegment(organisationId, { rules: dto.rules });
        await tx.marketingAudienceSegment.update({
          where: { id: segmentId },
          data: {
            estimatedSize: preview.eligibleCount,
            eligibleCount: preview.eligibleCount,
            suppressedCount: preview.suppressedCount,
            lastCalculatedAt: new Date(),
          },
        });
      }

      return updated;
    });
  }

  /**
   * Preview audience size, eligible contacts, and suppression totals without saving
   */
  async previewSegment(organisationId: string, dto: PreviewAudienceSegmentDto) {
    this.validateRules(dto.rules);

    const whereClause = this.buildPrismaWhereClause(organisationId, dto.rules);

    const matchingLeads = await this.prisma.lead.findMany({
      where: whereClause,
      select: {
        id: true,
        businessEmail: true,
        businessPhone: true,
        contactName: true,
        businessName: true,
      },
      take: 2000,
    });

    let eligibleCount = 0;
    let missingContactCount = 0;
    let suppressedCount = 0;

    const sampleProfiles: Array<any> = [];
    const targetChannel = dto.targetChannel || 'email';

    for (const lead of matchingLeads) {
      const identifier = targetChannel === 'email' ? lead.businessEmail : lead.businessPhone;

      if (!identifier || identifier.trim().length === 0) {
        missingContactCount++;
        continue;
      }

      const eligibility = await this.consentService.verifyEligibility(
        organisationId,
        targetChannel as MarketingChannel,
        identifier,
        lead.id,
      );

      if (!eligibility.eligible) {
        suppressedCount++;
      } else {
        eligibleCount++;
        if (sampleProfiles.length < 5) {
          sampleProfiles.push({
            leadId: lead.id,
            name: lead.contactName || lead.businessName || 'Anonymous Lead',
            company: lead.businessName || 'N/A',
            contactChannel: targetChannel,
            maskedIdentifier: this.maskIdentifier(identifier),
          });
        }
      }
    }

    return {
      totalMatched: matchingLeads.length,
      eligibleCount,
      missingContactCount,
      suppressedCount,
      targetChannel,
      sampleProfiles,
    };
  }

  /**
   * List audience segments for organisation
   */
  async listSegments(organisationId: string) {
    return this.prisma.marketingAudienceSegment.findMany({
      where: { organisationId },
      include: { rules: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Retrieve matched lead IDs for execution/enrollment
   */
  async resolveMatchedLeads(
    organisationId: string,
    segmentId: string,
    batchSize: number = 500,
    cursor?: string,
  ) {
    const segment = await this.prisma.marketingAudienceSegment.findFirst({
      where: { id: segmentId, organisationId },
      include: { rules: true },
    });

    if (!segment) {
      throw new NotFoundException(`Segment ${segmentId} not found`);
    }

    const rules: AudienceRuleDto[] = segment.rules.map((r) => ({
      field: r.field,
      operator: r.operator as any,
      value: r.value,
    }));

    const whereClause = this.buildPrismaWhereClause(organisationId, rules);

    const leads = await this.prisma.lead.findMany({
      where: whereClause,
      take: batchSize,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
      select: {
        id: true,
        businessEmail: true,
        businessPhone: true,
        contactName: true,
        businessName: true,
        city: true,
        countryCode: true,
        industry: true,
        leadScore: true,
        status: true,
      },
    });

    return leads.map((l) => ({
      id: l.id,
      email: l.businessEmail,
      phone: l.businessPhone,
      firstName: l.contactName?.split(' ')[0] || '',
      lastName: l.contactName?.split(' ').slice(1).join(' ') || '',
      fullName: l.contactName || l.businessName,
      companyName: l.businessName,
      city: l.city,
      country: l.countryCode,
      industry: l.industry,
      leadScore: l.leadScore,
      status: l.status,
    }));
  }

  // ==========================================
  // Rule Validation & Safe Query Builder
  // ==========================================

  private validateRules(rules: AudienceRuleDto[]) {
    if (!rules || !Array.isArray(rules) || rules.length === 0) {
      throw new BadRequestException('At least one audience segmentation rule is required');
    }

    for (const rule of rules) {
      if (!this.allowedFields.has(rule.field)) {
        throw new BadRequestException(
          `Field "${rule.field}" is not allowed in audience rules. Permitted fields: ${Array.from(this.allowedFields).join(', ')}`,
        );
      }
    }
  }

  private buildPrismaWhereClause(organisationId: string, rules: AudienceRuleDto[]): any {
    const conditions: any[] = [{ organisationId }];

    for (const rule of rules) {
      if (rule.field === 'has_email') {
        conditions.push({ businessEmail: { not: null } });
        continue;
      }
      if (rule.field === 'has_phone') {
        conditions.push({ businessPhone: { not: null } });
        continue;
      }

      switch (rule.operator) {
        case 'equals':
          conditions.push({ [rule.field]: rule.value });
          break;
        case 'not_equals':
          conditions.push({ [rule.field]: { not: rule.value } });
          break;
        case 'contains':
          conditions.push({ [rule.field]: { contains: String(rule.value), mode: 'insensitive' } });
          break;
        case 'in':
          conditions.push({ [rule.field]: { in: Array.isArray(rule.value) ? rule.value : [rule.value] } });
          break;
        case 'greater_than':
          conditions.push({ [rule.field]: { gt: Number(rule.value) } });
          break;
        case 'less_than':
          conditions.push({ [rule.field]: { lt: Number(rule.value) } });
          break;
        case 'is_null':
          conditions.push({ [rule.field]: null });
          break;
        case 'is_not_null':
          conditions.push({ [rule.field]: { not: null } });
          break;
      }
    }

    return { AND: conditions };
  }

  private maskIdentifier(identifier: string): string {
    if (identifier.includes('@')) {
      const [user, domain] = identifier.split('@');
      return `${user.substring(0, 2)}***@${domain}`;
    }
    return `${identifier.substring(0, 3)}****${identifier.slice(-3)}`;
  }
}
