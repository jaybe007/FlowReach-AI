import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AdminOverrideEntitlementDto } from '../dto/billing.dto';

@Injectable()
export class SaasEntitlementService {
  private readonly logger = new Logger(SaasEntitlementService.name);

  constructor(private readonly prisma: PrismaService) {}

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

    if (entitlement) {
      if (entitlement.expiresAt && entitlement.expiresAt < new Date()) {
        // Override expired, fall back to active subscription
      } else {
        return entitlement.isEnabled;
      }
    }

    // 2. Query the organization's active subscription and its plan
    const subscription = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: ['active', 'trial', 'grace_period'] },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!subscription || !subscription.plan) {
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
    const entitlements = await this.prisma.saasEntitlement.findMany({
      where: { organisationId },
    });

    const activeSub = await this.prisma.saasSubscription.findFirst({
      where: { organisationId, status: { in: ['active', 'trial', 'grace_period'] } },
      include: { plan: true },
    });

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
