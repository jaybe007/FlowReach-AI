// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: UNIFIED CUSTOMER PORTAL AGGREGATION SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import { Injectable } from '@nestjs/common';
import {
  CustomerPortalOverviewResponse,
  USAGE_CRITICAL_THRESHOLD_PCT,
  USAGE_WARNING_THRESHOLD_PCT,
  UsageQuotaBarItem,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { SaasEntitlementService } from '../../billing/services/saas-entitlement.service';
import { CustomerCommercialSupportService } from './customer-commercial-support.service';

@Injectable()
export class CustomerPortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlementService: SaasEntitlementService,
    private readonly supportService: CustomerCommercialSupportService,
  ) {}

  async getUnifiedOverview(organisationId: string): Promise<CustomerPortalOverviewResponse> {
    const [
      subscription,
      enterpriseLicence,
      invoices,
      billingProfile,
      verifiedTaxCount,
      paymentMethods,
      usageSummary,
      slaPolicy,
      openTicketsCount,
    ] = await Promise.all([
      this.prisma.saasSubscription.findFirst({
        where: {
          organisationId,
          status: { notIn: ['CANCELLED', 'EXPIRED', 'TERMINATED', 'cancelled', 'expired'] },
        },
        include: {
          plan: true,
          addonAssignments: { where: { status: 'ACTIVE' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.enterpriseLicence.findFirst({
        where: { organisationId, status: { in: ['ACTIVE', 'GRACE_PERIOD'] } },
        include: {
          deployments: { where: { status: { in: ['ACTIVE', 'STALE'] } } },
        },
        orderBy: { expiryDate: 'desc' },
      }),
      this.prisma.saasInvoice.findMany({
        where: { organisationId, status: { notIn: ['VOIDED', 'voided'] } },
        select: {
          status: true,
          currency: true,
          dueDate: true,
          amountPaidMinorUnits: true,
          balanceDueMinorUnits: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.billingProfile.findUnique({ where: { organisationId } }),
      this.prisma.taxRegistration.count({
        where: { organisationId, status: 'VERIFIED' },
      }),
      this.prisma.customerPaymentMethod.findMany({
        where: { organisationId, status: 'ACTIVE' },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      }),
      this.getUsageAndQuotas(organisationId),
      this.supportService.resolveTenantSlaPolicy(organisationId),
      this.prisma.customerCommercialTicket.count({
        where: { organisationId, status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] } },
      }),
    ]);

    const now = new Date();
    let openInvoicesCount = 0;
    let overdueInvoicesCount = 0;
    let openBalanceMinor = BigInt(0);
    let totalPaidMinor = BigInt(0);
    const primaryCurrency = billingProfile?.currency || subscription?.currency || 'USD';

    for (const inv of invoices) {
      totalPaidMinor += BigInt(inv.amountPaidMinorUnits || 0);
      const balanceDue = BigInt(inv.balanceDueMinorUnits || 0);
      const statusLower = String(inv.status || '').toLowerCase();
      if (balanceDue > BigInt(0) && !['paid', 'voided', 'draft'].includes(statusLower)) {
        openInvoicesCount += 1;
        openBalanceMinor += balanceDue;
        if (inv.dueDate && new Date(inv.dueDate) < now) {
          overdueInvoicesCount += 1;
        }
      }
    }

    const defaultPm = paymentMethods.find((m) => m.isDefault) || paymentMethods[0] || null;

    return {
      organisationId,
      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status,
            billingInterval: subscription.billingCycle,
            currentPeriodStart: subscription.currentPeriodStart?.toISOString() ?? null,
            currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
            cancelAtPeriodEnd: Boolean(subscription.cancelAtPeriodEnd),
            plan: subscription.plan
              ? {
                  id: subscription.plan.id,
                  code: subscription.plan.code,
                  name: subscription.plan.name,
                  category: subscription.plan.category,
                  currency: subscription.plan.currency,
                  monthlyPrice: Number(subscription.plan.monthlyPrice || 0),
                  annualPrice: Number(subscription.plan.annualPrice || 0),
                }
              : null,
            activeAddonsCount: subscription.addonAssignments?.length || 0,
          }
        : null,
      enterpriseLicence: enterpriseLicence
        ? {
            id: enterpriseLicence.id,
            licenceKey: enterpriseLicence.licenceKey,
            licenceType: enterpriseLicence.licenceType,
            status: enterpriseLicence.status,
            expiryDate: enterpriseLicence.expiryDate.toISOString(),
            maxSeats: enterpriseLicence.maxSeats,
            maxDeployments: enterpriseLicence.maxDeployments,
            activeDeploymentsCount: enterpriseLicence.deployments?.length || 0,
            isOfflineVerificationAllowed: Boolean(enterpriseLicence.isOfflineVerificationAllowed),
          }
        : null,
      billingSummary: {
        currency: primaryCurrency,
        openInvoicesCount,
        overdueInvoicesCount,
        openBalanceMinorUnits: openBalanceMinor.toString(),
        totalPaidMinorUnits: totalPaidMinor.toString(),
        hasBillingProfile: Boolean(billingProfile),
        verifiedTaxRegistrationsCount: verifiedTaxCount,
      },
      paymentMethodSummary: {
        activeCount: paymentMethods.length,
        defaultMethod: defaultPm
          ? {
              id: defaultPm.id,
              provider: defaultPm.provider,
              methodType: defaultPm.methodType,
              label: defaultPm.label,
              brand: defaultPm.brand,
              last4: defaultPm.last4,
              expiryMonth: defaultPm.expiryMonth,
              expiryYear: defaultPm.expiryYear,
            }
          : null,
      },
      usageSummary,
      supportSlaSummary: {
        policy: slaPolicy,
        openTicketsCount,
      },
    };
  }

  async getUsageAndQuotas(organisationId: string): Promise<UsageQuotaBarItem[]> {
    const [
      workflowQuota,
      activeMembersCount,
      activeLicence,
      activeDeploymentsCount,
      subscription,
      execLimit,
      seatLimit,
      concurrencyLimit,
      deploymentLimit,
    ] = await Promise.all([
      this.prisma.enterpriseWorkflowQuota.findUnique({ where: { organisationId } }),
      this.prisma.organisationMember.count({
        where: { organisationId, status: 'active' },
      }),
      this.prisma.enterpriseLicence.findFirst({
        where: { organisationId, status: 'ACTIVE' },
        orderBy: { expiryDate: 'desc' },
      }),
      this.prisma.licenceDeployment.count({
        where: { organisationId, status: 'ACTIVE' },
      }),
      this.prisma.saasSubscription.findFirst({
        where: {
          organisationId,
          status: { in: ['ACTIVE', 'TRIALING', 'active', 'trial', 'grace_period'] },
        },
        select: { id: true },
      }),
      this.entitlementService.getResourceLimit(organisationId, 'executions'),
      this.entitlementService.getResourceLimit(organisationId, 'seats'),
      this.entitlementService.getResourceLimit(organisationId, 'concurrency'),
      this.entitlementService.getResourceLimit(organisationId, 'deployments'),
    ]);

    const source: 'ENTERPRISE_LICENCE' | 'SUBSCRIPTION_PLAN' | 'FREE_TIER' = activeLicence
      ? 'ENTERPRISE_LICENCE'
      : subscription
        ? 'SUBSCRIPTION_PLAN'
        : 'FREE_TIER';

    const buildBar = (
      metric: string,
      label: string,
      used: number,
      resolvedLimit: number,
      unit: string,
      fallbackLimit?: number,
    ): UsageQuotaBarItem => {
      const limit = resolvedLimit > 0 ? resolvedLimit : fallbackLimit ?? resolvedLimit;
      if (limit < 0) {
        return {
          metric,
          label,
          used,
          limit: -1,
          unit,
          percentage: 0,
          status: 'UNLIMITED',
          source,
        };
      }
      if (limit === 0) {
        return {
          metric,
          label,
          used,
          limit: 0,
          unit,
          percentage: used > 0 ? 100 : 0,
          status: used > 0 ? 'CRITICAL' : 'HEALTHY',
          source,
        };
      }
      const percentage = Math.min(100, Math.round((used / limit) * 1000) / 10);
      const status =
        percentage >= USAGE_CRITICAL_THRESHOLD_PCT
          ? 'CRITICAL'
          : percentage >= USAGE_WARNING_THRESHOLD_PCT
            ? 'WARNING'
            : 'HEALTHY';

      return { metric, label, used, limit, unit, percentage, status, source };
    };

    const bars: UsageQuotaBarItem[] = [
      buildBar(
        'monthly_executions',
        'Monthly Workflow Executions',
        workflowQuota?.executionsThisMonth ?? 0,
        execLimit,
        'runs',
        workflowQuota?.monthlyExecutionLimit ?? 10000,
      ),
      buildBar(
        'ai_tokens',
        'Monthly AI Tokens',
        workflowQuota?.aiTokensUsedMonthly ?? 0,
        workflowQuota?.aiTokensBudgetMonthly ?? 1000000,
        'tokens',
      ),
      buildBar('team_seats', 'Active Team Seats', activeMembersCount, seatLimit, 'seats', 5),
      buildBar(
        'max_concurrency',
        'Concurrent Workflow Runs',
        0,
        concurrencyLimit,
        'workers',
        workflowQuota?.maxConcurrentRuns ?? 25,
      ),
    ];

    if (activeLicence || deploymentLimit > 0) {
      bars.push(
        buildBar(
          'enterprise_deployments',
          'Licensed Cluster Nodes',
          activeDeploymentsCount,
          deploymentLimit,
          'nodes',
          activeLicence?.maxDeployments ?? 1,
        ),
      );
    }

    return bars;
  }

  async getPlanComparisonCatalog(organisationId: string) {
    const [plans, activeSub] = await Promise.all([
      this.prisma.saasPlan.findMany({
        where: { isPublic: true, isActive: true },
        include: { commercialPrices: { where: { status: 'ACTIVE' } } },
        orderBy: [{ sortOrder: 'asc' }, { monthlyPrice: 'asc' }],
      }),
      this.prisma.saasSubscription.findFirst({
        where: {
          organisationId,
          status: { in: ['ACTIVE', 'TRIALING', 'active', 'trial', 'grace_period'] },
        },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const currentSort = activeSub?.plan?.sortOrder ?? -1;
    const currentPrice = Number(activeSub?.plan?.monthlyPrice ?? 0);

    return {
      currentPlanId: activeSub?.planId ?? null,
      currentPlanCode: activeSub?.plan?.code ?? null,
      plans: plans.map((p) => {
        const monthlyPrice = Number(p.monthlyPrice || 0);
        let transitionType: 'CURRENT' | 'UPGRADE' | 'DOWNGRADE' | 'AVAILABLE' = 'AVAILABLE';
        if (activeSub?.planId === p.id) {
          transitionType = 'CURRENT';
        } else if (activeSub?.plan) {
          if (p.sortOrder > currentSort || monthlyPrice > currentPrice) {
            transitionType = 'UPGRADE';
          } else {
            transitionType = 'DOWNGRADE';
          }
        }

        return {
          id: p.id,
          code: p.code,
          name: p.name,
          description: p.description,
          category: p.category,
          currency: p.currency,
          monthlyPrice,
          quarterlyPrice: Number(p.quarterlyPrice || 0),
          annualPrice: Number(p.annualPrice || 0),
          trialDurationDays: p.trialDurationDays,
          supportLevel: p.supportLevel,
          features: p.features,
          limits: p.limits,
          transitionType,
          commercialPrices: (p.commercialPrices || []).map((cp) => ({
            ...cp,
            amountMinorUnits: cp.amountMinorUnits.toString(),
            amountDecimal: Number(cp.amountDecimal || 0),
          })),
        };
      }),
    };
  }

  async getAddonMarketplace(organisationId: string) {
    const [addons, activeSub] = await Promise.all([
      this.prisma.commercialAddon.findMany({
        where: { isPublic: true, status: 'ACTIVE' },
        include: { prices: { where: { status: 'ACTIVE' } } },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.saasSubscription.findFirst({
        where: {
          organisationId,
          status: { in: ['ACTIVE', 'TRIALING', 'active', 'trial'] },
        },
        include: { addonAssignments: { where: { status: 'ACTIVE' } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const activeMap = new Map<string, any>();
    for (const assign of activeSub?.addonAssignments || []) {
      activeMap.set(assign.addonId, assign);
    }

    return addons.map((addon) => {
      const assignment = activeMap.get(addon.id);
      return {
        id: addon.id,
        code: addon.code,
        name: addon.name,
        description: addon.description,
        category: addon.category,
        pricingType: addon.pricingType,
        unitName: addon.unitName,
        minQuantity: addon.minQuantity,
        maxQuantity: addon.maxQuantity,
        entitlementEffects: addon.entitlementEffects,
        prices: (addon.prices || []).map((pr) => ({
          ...pr,
          amountMinorUnits: pr.amountMinorUnits.toString(),
          amountDecimal: Number(pr.amountDecimal || 0),
        })),
        activeAssignment: assignment
          ? {
              id: assignment.id,
              quantity: assignment.quantity,
              status: assignment.status,
            }
          : null,
      };
    });
  }
}
