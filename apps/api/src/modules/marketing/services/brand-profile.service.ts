import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateBrandProfileDto,
  UpdateBrandProfileDto,
} from '../dto/marketing.dto';
import {
  MARKETING_CONTENT_TONE,
  DEFAULT_SPAM_RESTRICTED_WORDS,
} from '@flowreach/shared';

@Injectable()
export class BrandProfileService {
  private readonly logger = new Logger(BrandProfileService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get or create primary brand profile for organisation
   */
  async getOrCreateBrandProfile(organisationId: string) {
    let profile = await this.prisma.marketingBrandProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      const org = await this.prisma.organisation.findUnique({
        where: { id: organisationId },
      });

      profile = await this.prisma.marketingBrandProfile.create({
        data: {
          organisationId,
          brandName: org?.name || 'Enterprise Brand',
          tagline: 'Discover. Connect. Automate. Grow.',
          brandDescription: 'Empowering enterprise revenue growth through autonomous marketing intelligence',
          toneOfVoice: MARKETING_CONTENT_TONE.PROFESSIONAL,
          preferredVocabulary: ['Enterprise', 'Autonomous', 'Compliance', 'Growth'],
          restrictedVocabulary: [...DEFAULT_SPAM_RESTRICTED_WORDS],
          approvedSlogans: ['Discover. Connect. Automate. Grow.'],
          styleGuidelines: 'Clear, concise, professional, data-driven',
          targetAudiencePersona: {
            title: 'Enterprise Decision Maker',
            industry: 'Technology & Services',
          },
        },
      });
      this.logger.log(`Initialized default brand profile for organisation ${organisationId}`);
    }

    return profile;
  }

  /**
   * Create or upsert brand profile
   */
  async createProfile(organisationId: string, dto: CreateBrandProfileDto) {
    const mergedProhibited = Array.from(
      new Set([...(dto.prohibitedWords || []), ...DEFAULT_SPAM_RESTRICTED_WORDS]),
    );

    return this.prisma.marketingBrandProfile.upsert({
      where: { organisationId },
      update: {
        brandName: dto.brandName,
        tagline: dto.industry || null,
        brandDescription: dto.websiteUrl || null,
        toneOfVoice: dto.toneOfVoice || MARKETING_CONTENT_TONE.PROFESSIONAL,
        preferredVocabulary: dto.brandValues || [],
        restrictedVocabulary: mergedProhibited,
        approvedSlogans: dto.approvedSlogans || [],
        targetAudiencePersona: dto.brandIdentity || {},
      },
      create: {
        organisationId,
        brandName: dto.brandName,
        tagline: dto.industry || null,
        brandDescription: dto.websiteUrl || null,
        toneOfVoice: dto.toneOfVoice || MARKETING_CONTENT_TONE.PROFESSIONAL,
        preferredVocabulary: dto.brandValues || [],
        restrictedVocabulary: mergedProhibited,
        approvedSlogans: dto.approvedSlogans || [],
        targetAudiencePersona: dto.brandIdentity || {},
      },
    });
  }

  /**
   * Update brand profile
   */
  async updateProfile(
    organisationId: string,
    profileId: string,
    dto: UpdateBrandProfileDto,
  ) {
    const existing = await this.prisma.marketingBrandProfile.findFirst({
      where: { id: profileId, organisationId },
    });

    if (!existing) {
      throw new NotFoundException(`Brand profile ${profileId} not found`);
    }

    return this.prisma.marketingBrandProfile.update({
      where: { id: profileId },
      data: {
        ...(dto.brandName ? { brandName: dto.brandName } : {}),
        ...(dto.industry !== undefined ? { tagline: dto.industry } : {}),
        ...(dto.websiteUrl !== undefined ? { brandDescription: dto.websiteUrl } : {}),
        ...(dto.toneOfVoice ? { toneOfVoice: dto.toneOfVoice } : {}),
        ...(dto.brandValues ? { preferredVocabulary: dto.brandValues } : {}),
        ...(dto.prohibitedWords ? { restrictedVocabulary: dto.prohibitedWords } : {}),
        ...(dto.approvedSlogans ? { approvedSlogans: dto.approvedSlogans } : {}),
        ...(dto.brandIdentity ? { targetAudiencePersona: dto.brandIdentity } : {}),
      },
    });
  }

  /**
   * List brand profiles for organisation
   */
  async listProfiles(organisationId: string) {
    return this.prisma.marketingBrandProfile.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Check content against prohibited words in brand profile
   */
  async validateContentAgainstBrandVoice(
    organisationId: string,
    content: string,
    brandProfileId?: string,
  ): Promise<{ isValid: boolean; violations: string[] }> {
    let profile = await this.getOrCreateBrandProfile(organisationId);

    const prohibited = (profile?.restrictedVocabulary as string[]) || [];
    const lowerContent = content.toLowerCase();

    const violations = prohibited.filter((word) =>
      lowerContent.includes(word.toLowerCase()),
    );

    return {
      isValid: violations.length === 0,
      violations,
    };
  }
}
