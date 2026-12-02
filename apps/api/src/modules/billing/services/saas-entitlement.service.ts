import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AdminOverrideEntitlementDto } from '../dto/billing.dto';

@Injectable()
export class SaasEntitlementService {
  private readonly logger = new Logger(SaasEntitlementService.name);

  constructor(private readonly prisma: PrismaService) {}

  private async getValidEnterpriseLicence(organisationId: string) {
    const repo = (this.prisma as any).enterpriseLicence;
    if (!repo || typeof repo.findFirst !== 'function') {
      return null;
    }

    const now = new Date();
    const candidate = await repo.findFirst({
      where: {
        organisationId,
        status: 'ACTIVE',
      },
      include: {
        entitlements: true,
        signingKey: { select: { status: true } },
      },
      orderBy: { expiryDate: 'desc' },
    });

    if (!candidate) return null;
    if (candidate.signingKey && candidate.signingKey.status === 'REVOKED') return null;
    if (candidate.startDate && now < new Date(candidate.startDate)) return null;

    const graceMs = Math.max(0, candidate.gracePeriodDays ?? 14) * 24 * 60 * 60 * 1000;
    const graceCutoff = new Date(new Date(candidate.expiryDate).getTime() + graceMs);
    if (now > graceCutoff) return null;

    return candidate;
  }

  /**
   * Unified Stage 1 Entitlement Precedence:
   *   1. Unexpired Administrative Override (SaasEntitlement)
   *   2. Active or Grace-Period Enterprise Licence (EnterpriseLicence / LicenceEntitlement)
   *   3. Active Subscription Plan (SaasSubscription -> SaasPlan)
   *   4. Default Free Community Tier Fallback
   */
  async checkFeatureAccess(organisationId: string, featureKey: string): Promise<boolean> {
    // 1. Check if there is an explicit entitlement override for the organization
    const entitlement = await this.prisma.saasEntitlement.findUnique({
      where: {
        organisationId_featureKey: {
          organisationId,
          featureKey,
        },
      },
    });

    if (entitlement && (!entitlement.expiresAt || entitlement.expiresAt >= new Date())) {
      if (entitlement.isOverride) {
        return entitlement.isEnabled;
      }
    }

    // 2. Check active / grace-period Enterprise Software Licence (Phase 22, Stage 8)
    const enterpriseLicence = await this.getValidEnterpriseLicence(organisationId);
    if (enterpriseLicence) {
      const licFeature = (enterpriseLicence.entitlements || []).find(
        (e: any) => e.featureKey === featureKey,
      );
      if (licFeature) {
        return Boolean(licFeature.isEnabled);
      }
    }

    // Fallback to non-override persisted entitlement if present and valid
    if (entitlement && (!entitlement.expiresAt || entitlement.expiresAt >= new Date())) {
      return entitlement.isEnabled;
    }

    // 3. Query the organization's active subscription and its plan
    const subscription = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: ['active', 'trial', 'grace_period'] },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!subscription || !subscription.plan) {
      // 4. Free tier fallback
      const freePlan = await this.prisma.saasPlan.findUnique({ where: { code: 'free' } });
      if (freePlan) {
        const features = (freePlan.features as string[]) || [];
        return features.includes(featureKey);
      }
      return false;
    }

    const planFeatures = (subscription.plan.features as string[]) || [];
    return planFeatures.includes(featureKey);
  }

  async getEntitlements(organisationId: string) {
    const [entitlements, activeSub, enterpriseLicence] = await Promise.all([
      this.prisma.saasEntitlement.findMany({
        where: { organisationId },
      }),
      this.prisma.saasSubscription.findFirst({
        where: { organisationId, status: { in: ['active', 'trial', 'grace_period'] } },
        include: { plan: true },
      }),
      this.getValidEnterpriseLicence(organisationId),
    ]);

    return {
      organisationId,
      activePlan: activeSub?.plan
        ? {
            id: activeSub.plan.id,
            name: activeSub.plan.name,
            code: activeSub.plan.code,
            tier: activeSub.plan.category,
            features: activeSub.plan.features,
            limits: activeSub.plan.limits,
          }
        : null,
      enterpriseLicence: enterpriseLicence
        ? {
            id: enterpriseLicence.id,
            licenceKey: enterpriseLicence.licenceKey,
            licenceType: enterpriseLicence.licenceType,
            status: enterpriseLicence.status,
            expiryDate: enterpriseLicence.expiryDate,
            maxSeats: enterpriseLicence.maxSeats,
            maxDeployments: enterpriseLicence.maxDeployments,
            maxMonthlyExecutions: enterpriseLicence.maxMonthlyExecutions?.toString(),
            maxConcurrency: enterpriseLicence.maxConcurrency,
            entitlements: (enterpriseLicence.entitlements || []).map((e: any) => ({
              featureKey: e.featureKey,
              isEnabled: e.isEnabled,
              quotaLimit: typeof e.quotaLimit === 'bigint' ? e.quotaLimit.toString() : e.quotaLimit,
            })),
          }
        : null,
      customOverrides: entitlements,
    };
  }

  async syncEntitlementsFromPlan(
    organisationId: string,
    planId: string,
    subscriptionId?: string,
  ): Promise<void> {
    const plan = await this.prisma.saasPlan.findUnique({ where: { id: planId } });
    if (!plan) return;

    const features = (plan.features as string[]) || [];

    for (const feature of features) {
      await this.prisma.saasEntitlement.upsert({
        where: {
          organisationId_featureKey: {
            organisationId,
            featureKey: feature,
          },
        },
        create: {
          organisationId,
          subscriptionId: subscriptionId || null,
          featureKey: feature,
          isEnabled: true,
          isOverride: false,
        },
        update: {
          subscriptionId: subscriptionId || null,
          isEnabled: true,
        },
      });
    }
  }

  async setAdminOverride(dto: AdminOverrideEntitlementDto) {
    return this.prisma.saasEntitlement.upsert({
      where: {
        organisationId_featureKey: {
          organisationId: dto.organisationId,
          featureKey: dto.featureKey,
        },
      },
      create: {
        organisationId: dto.organisationId,
        featureKey: dto.featureKey,
        isEnabled: dto.isEnabled,
        isOverride: true,
        overrideReason: dto.overrideReason,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
      update: {
        isEnabled: dto.isEnabled,
        isOverride: true,
        overrideReason: dto.overrideReason,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async getResourceLimit(organisationId: string, metric: string): Promise<number> {
    // 1. Check active / grace-period Enterprise Licence quotas first
    const enterpriseLicence = await this.getValidEnterpriseLicence(organisationId);
    if (enterpriseLicence) {
      const licFeatureLimit = (enterpriseLicence.entitlements || []).find(
        (e: any) => e.featureKey === metric && e.isEnabled && e.quotaLimit !== null && e.quotaLimit !== undefined,
      );
      if (licFeatureLimit) {
        return Number(licFeatureLimit.quotaLimit);
      }

      if (metric === 'seats' || metric === 'maxSeats') {
        return enterpriseLicence.maxSeats;
      }
      if (metric === 'executions' || metric === 'monthlyExecutions' || metric === 'maxMonthlyExecutions') {
        return Number(enterpriseLicence.maxMonthlyExecutions);
      }
      if (metric === 'concurrency' || metric === 'maxConcurrency') {
        return enterpriseLicence.maxConcurrency;
      }
      if (metric === 'deployments' || metric === 'maxDeployments') {
        return enterpriseLicence.maxDeployments;
      }
    }

    // 2. Subscription plan limit fallback
    const sub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['active', 'trial', 'grace_period'] } },
      include: { plan: true },
    });

    if (!sub || !sub.plan) {
      const freePlan = await this.prisma.saasPlan.findUnique({ where: { code: 'free' } });
      const limits = (freePlan?.limits as Record<string, any>) || {};
      return limits[metric] ?? 0;
    }

    const limits = (sub.plan.limits as Record<string, any>) || {};
    return limits[metric] ?? 0;
  }
}
