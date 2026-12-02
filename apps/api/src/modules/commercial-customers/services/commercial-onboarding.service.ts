import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  CUSTOMER_ONBOARDING_STAGES,
  COMMERCIAL_LIFECYCLE_STATUS,
  COMMERCIAL_EVENT_NAMES,
  IOnboardingStatusResponse,
} from '@flowreach/shared';
import { OnboardingStepDto } from '../dto/commercial-customer.dto';

@Injectable()
export class CommercialOnboardingService {
  private readonly logger = new Logger(CommercialOnboardingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Retrieves the current resumable onboarding progress for an organisation.
   */
  async getOnboardingProgress(organisationId: string): Promise<IOnboardingStatusResponse> {
    const profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    const currentStage = profile?.onboardingStage || 1;
    const isCompleted = currentStage >= CUSTOMER_ONBOARDING_STAGES.STAGE_9_COMPLETED;

    const stageDefinitions = [
      { stage: 1, title: 'Account Registration' },
      { stage: 2, title: 'Email Verification' },
      { stage: 3, title: 'Organisation Creation' },
      { stage: 4, title: 'Organisation Profile' },
      { stage: 5, title: 'Commercial Customer Profile' },
      { stage: 6, title: 'Billing Contact Configuration' },
      { stage: 7, title: 'Country & Currency Selection' },
      { stage: 8, title: 'Initial Plan Selection' },
      { stage: 9, title: 'Onboarding Completed' },
    ];

    const stageProgress = stageDefinitions.map((s) => ({
      stage: s.stage,
      title: s.title,
      completed: s.stage <= currentStage,
    }));

    return {
      organisationId,
      currentStage,
      isCompleted,
      completedAt: profile?.onboardingCompletedAt,
      stageProgress,
    };
  }

  /**
   * Advances an onboarding step, saving partial progress and metadata.
   */
  async advanceOnboardingStep(
    organisationId: string,
    dto: OnboardingStepDto,
    userId?: string,
  ) {
    let profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    const targetStage = dto.stage;
    if (targetStage < 1 || targetStage > 9) {
      throw new BadRequestException('Onboarding stage must be between 1 and 9.');
    }

    // Merge existing metadata with step data
    const existingMetadata = (profile?.metadata as Record<string, any>) || {};
    const updatedMetadata = {
      ...existingMetadata,
      [`stage_${targetStage}_data`]: dto.data,
      [`stage_${targetStage}_completedAt`]: new Date().toISOString(),
    };

    if (!profile) {
      // Auto-initialize profile if on step 4 or 5
      const org = await this.prisma.organisation.findUnique({
        where: { id: organisationId },
      });

      if (!org) {
        throw new NotFoundException(`Organisation '${organisationId}' not found.`);
      }

      profile = await this.prisma.commercialCustomerProfile.create({
        data: {
          organisationId,
          companyLegalName: dto.data.companyLegalName || org.name,
          billingEmail: dto.data.billingEmail || 'billing@' + org.slug + '.local',
          billingContactName: dto.data.billingContactName || 'Finance Manager',
          billingAddressLine1: dto.data.billingAddressLine1 || 'Pending Address',
          city: dto.data.city || 'Lagos',
          countryCode: dto.data.countryCode || org.countryCode || 'NG',
          preferredCurrency: dto.data.preferredCurrency || org.currency || 'USD',
          lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
          onboardingStage: targetStage,
          metadata: updatedMetadata,
        },
      });
    } else {
      const isFinishing = targetStage >= CUSTOMER_ONBOARDING_STAGES.STAGE_9_COMPLETED;
      const previousStatus = profile.lifecycleStatus;

      profile = await this.prisma.commercialCustomerProfile.update({
        where: { organisationId },
        data: {
          onboardingStage: Math.max(profile.onboardingStage, targetStage),
          onboardingCompletedAt: isFinishing ? new Date() : profile.onboardingCompletedAt,
          lifecycleStatus: isFinishing
            ? COMMERCIAL_LIFECYCLE_STATUS.ACTIVE
            : profile.lifecycleStatus,
          metadata: updatedMetadata,
          updatedAt: new Date(),
        },
      });

      if (isFinishing && previousStatus !== COMMERCIAL_LIFECYCLE_STATUS.ACTIVE) {
        // Record lifecycle transition to ACTIVE upon onboarding completion
        await this.prisma.customerLifecycleAudit.create({
          data: {
            organisationId,
            actorUserId: userId || null,
            actorType: userId ? 'user' : 'system',
            fromState: previousStatus,
            toState: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
            triggerReason: 'Customer onboarding successfully completed',
            metadata: { completedAt: new Date().toISOString() },
          },
        });
      }
    }

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialOnboarding',
      resourceId: profile.id,
      details: { stage: targetStage },
    });

    return this.getOnboardingProgress(organisationId);
  }

  /**
   * Finalizes the onboarding journey and transitions organization to ACTIVE status.
   */
  async completeOnboarding(organisationId: string, userId?: string) {
    return this.advanceOnboardingStep(
      organisationId,
      {
        stage: CUSTOMER_ONBOARDING_STAGES.STAGE_9_COMPLETED,
        data: { manuallyCompleted: true },
      },
      userId,
    );
  }
}
