import { Injectable, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class EnterpriseEntitlementService {
  private readonly logger = new Logger(EnterpriseEntitlementService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Check if an organisation is entitled to a specific feature flag
   */
  async checkFeatureEntitlement(organisationId: string, featureKey: string): Promise<boolean> {
    // 1. Check if organisation belongs to an enterprise group (highest privilege)
    const hierarchy = await this.prisma.organisationHierarchy.findUnique({
      where: { childOrgId: organisationId },
      include: { enterpriseGroup: true },
    });

    if (hierarchy && hierarchy.enterpriseGroup.status === 'active') {
      // Enterprise groups inherit all enterprise features
      return true;
    }

    // 2. Check White-Label privileges
    if (featureKey === 'custom_domains' || featureKey === 'white_label_branding') {
      const whiteLabel = await this.prisma.whiteLabelAccount.findUnique({
        where: { organisationId },
      });
      if (whiteLabel && whiteLabel.status === 'active') {
        return true;
      }
    }

    // 3. Fallback to standard tier permissions
    const standardFeatures: Record<string, string[]> = {
      FREE: ['crm_basic', 'email_basic'],
      STARTER: ['crm_basic', 'email_basic', 'telegram_bot'],
      PROFESSIONAL: ['crm_basic', 'email_basic', 'telegram_bot', 'ai_agents', 'api_access'],
      BUSINESS: ['crm_basic', 'email_basic', 'telegram_bot', 'ai_agents', 'api_access', 'custom_domains', 'multi_currency'],
      ENTERPRISE: [
        'crm_basic',
        'email_basic',
        'telegram_bot',
        'ai_agents',
        'api_access',
        'custom_domains',
        'multi_currency',
        'white_label_branding',
        'unlimited_subsidiaries',
        'predictive_analytics',
      ],
    };

    // Assume business tier for active verified organisations
    return (standardFeatures['BUSINESS'] || []).includes(featureKey);
  }

  /**
   * Enforce feature gate server-side (throws ForbiddenException if not entitled)
   */
  async enforceFeatureGate(organisationId: string, featureKey: string): Promise<void> {
    const isEntitled = await this.checkFeatureEntitlement(organisationId, featureKey);
    if (!isEntitled) {
      throw new ForbiddenException(
        `Organisation '${organisationId}' is not entitled to access enterprise capability '${featureKey}'. Upgrade subscription.`,
      );
    }
  }

  /**
   * Verify and enforce seat quotas
   */
  async verifyUserSeatQuota(organisationId: string): Promise<{ activeUsers: number; maxSeats: number; remaining: number }> {
    const activeUsers = await this.prisma.organisationMember.count({
      where: {
        organisationId,
        status: 'active',
      },
    });

    // Check White-Label / Enterprise limits
    const whiteLabel = await this.prisma.whiteLabelAccount.findUnique({
      where: { organisationId },
    });

    const maxSeats = whiteLabel ? 100 : 25; // Base tier limit
    const remaining = Math.max(0, maxSeats - activeUsers);

    if (activeUsers >= maxSeats) {
      throw new ForbiddenException(
        `Seat limit reached (${activeUsers}/${maxSeats}). Contact administrator to add more seats.`,
      );
    }

    return { activeUsers, maxSeats, remaining };
  }
}
