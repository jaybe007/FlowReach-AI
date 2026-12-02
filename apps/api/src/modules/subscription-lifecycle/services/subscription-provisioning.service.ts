// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 4: SUBSCRIPTION PROVISIONING ENGINE
// Owner: Cloud Current International Limited
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  PROVISIONING_STATUS,
  SUBSCRIPTION_DOMAIN_EVENTS,
} from '@flowreach/shared';

@Injectable()
export class SubscriptionProvisioningService {
  private readonly logger = new Logger(SubscriptionProvisioningService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Idempotently provisions a subscription into the entitlement and Phase 21 quota engines.
   */
  async provisionSubscription(
    subscriptionId: string,
    context?: { userId?: string; force?: boolean },
  ) {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { id: subscriptionId },
      include: {
        plan: true,
        addonAssignments: {
          where: { status: 'ACTIVE' },
          include: { addon: true },
        },
      },
    });

    if (!sub || !sub.plan) {
      throw new NotFoundException(`Subscription "${subscriptionId}" or plan not found.`);
    }

    const planVersion = sub.planVersionNumber || 1;
    const idempotencyKey = `prov_${sub.id}_${sub.planId}_v${planVersion}`;

    // 1. Idempotency Check: if already provisioned successfully for this plan version, skip duplicate execution
    const existingRecord = await this.prisma.subscriptionProvisioningRecord.findUnique({
      where: { idempotencyKey },
    });

    if (existingRecord && existingRecord.status === PROVISIONING_STATUS.SUCCESS && !context?.force) {
      this.logger.log(`Subscription ${sub.id} already provisioned for version ${planVersion}. Skipping.`);
      return {
        success: true,
        isIdempotentHit: true,
        record: existingRecord,
      };
    }

    try {
      // 2. Resolve Base Plan Features & Limits
      const baseFeatures = (sub.plan.features as string[]) || [];
      const baseLimits = (sub.plan.limits as Record<string, any>) || {};

      // 3. Resolve and Aggregate Add-on Entitlement Effects
      const grantedAddonFeatures = new Set<string>();
      const aggregatedQuotas: Record<string, number> = {
        monthlyExecutionLimit: baseLimits.monthlyExecutionLimit || 10000,
        maxConcurrentRuns: baseLimits.maxConcurrentRuns || 25,
        aiTokensBudgetMonthly: baseLimits.aiTokensBudgetMonthly || 1000000,
        retentionDays: baseLimits.retentionDays || 14,
        maxUsers: baseLimits.maxUsers || 5,
        maxWorkflows: baseLimits.maxWorkflows || 10,
      };

      for (const assignment of sub.addonAssignments) {
        const effects = (assignment.addon.entitlementEffects as Record<string, any>) || {};
        if (Array.isArray(effects.grantedFeatures)) {
          effects.grantedFeatures.forEach((f: string) => grantedAddonFeatures.add(f));
        }
        if (effects.quotaIncrement && typeof effects.quotaIncrement === 'object') {
          for (const [metric, inc] of Object.entries(effects.quotaIncrement)) {
            if (typeof inc === 'number') {
              aggregatedQuotas[metric] = (aggregatedQuotas[metric] || 0) + inc * assignment.quantity;
            }
          }
        }
      }

      const allFeatures = Array.from(new Set([...baseFeatures, ...Array.from(grantedAddonFeatures)]));

      // 4. Atomic Execution: Update Entitlements and Phase 21 Workflow Quotas
      await this.prisma.$transaction(async (tx) => {
        // A. Synchronize SaasEntitlement records (Model 114)
        for (const feat of allFeatures) {
          await tx.saasEntitlement.upsert({
            where: {
              organisationId_featureKey: {
                organisationId: sub.organisationId,
                featureKey: feat,
              },
            },
            create: {
              organisationId: sub.organisationId,
              subscriptionId: sub.id,
              featureKey: feat,
              isEnabled: true,
              isOverride: false,
            },
            update: {
              subscriptionId: sub.id,
              isEnabled: true,
            },
          });
        }

        // B. Synchronize Phase 21 EnterpriseWorkflowQuota (Model 294)
        await tx.enterpriseWorkflowQuota.upsert({
          where: { organisationId: sub.organisationId },
          create: {
            organisationId: sub.organisationId,
            monthlyExecutionLimit: aggregatedQuotas.monthlyExecutionLimit,
            maxConcurrentRuns: aggregatedQuotas.maxConcurrentRuns,
            aiTokensBudgetMonthly: aggregatedQuotas.aiTokensBudgetMonthly,
            periodStart: sub.currentPeriodStart,
            periodEnd: sub.currentPeriodEnd,
          },
          update: {
            monthlyExecutionLimit: aggregatedQuotas.monthlyExecutionLimit,
            maxConcurrentRuns: aggregatedQuotas.maxConcurrentRuns,
            aiTokensBudgetMonthly: aggregatedQuotas.aiTokensBudgetMonthly,
            periodStart: sub.currentPeriodStart,
            periodEnd: sub.currentPeriodEnd,
          },
        });

        // C. Record Provisioning Audit Record (Model 346)
        await tx.subscriptionProvisioningRecord.upsert({
          where: { idempotencyKey },
          create: {
            subscriptionId: sub.id,
            organisationId: sub.organisationId,
            idempotencyKey,
            status: PROVISIONING_STATUS.SUCCESS,
            appliedPlanId: sub.planId,
            appliedVersion: planVersion,
            appliedQuotas: aggregatedQuotas as any,
            appliedFeatures: allFeatures as any,
            appliedAddonEffects: { addonCount: sub.addonAssignments.length },
          },
          update: {
            status: PROVISIONING_STATUS.SUCCESS,
            appliedQuotas: aggregatedQuotas as any,
            appliedFeatures: allFeatures as any,
            errorMessage: null,
            lastAttemptAt: new Date(),
          },
        });

        // D. Update Subscription provisioning status
        await tx.saasSubscription.update({
          where: { id: sub.id },
          data: {
            provisioningStatus: PROVISIONING_STATUS.SUCCESS,
            provisionedAt: new Date(),
          },
        });
      });

      await this.auditService.log({
        organisationId: sub.organisationId,
        userId: context?.userId,
        action: 'organisation.updated' as any,
        resource: 'SaasSubscription',
        resourceId: sub.id,
        details: {
          event: SUBSCRIPTION_DOMAIN_EVENTS.SUBSCRIPTION_PROVISIONED,
          planCode: sub.plan.code,
          version: planVersion,
          featuresCount: allFeatures.length,
          quotas: aggregatedQuotas,
        },
      });

      this.logger.log(`Subscription ${sub.id} successfully provisioned (v${planVersion}).`);

      return {
        success: true,
        isIdempotentHit: false,
        featuresCount: allFeatures.length,
        quotas: aggregatedQuotas,
      };
    } catch (err: any) {
      this.logger.error(`Provisioning failed for subscription ${sub.id}: ${err.message}`, err.stack);

      // Record failure in provisioning record
      await this.prisma.subscriptionProvisioningRecord.upsert({
        where: { idempotencyKey },
        create: {
          subscriptionId: sub.id,
          organisationId: sub.organisationId,
          idempotencyKey,
          status: PROVISIONING_STATUS.FAILED,
          appliedPlanId: sub.planId,
          appliedVersion: planVersion,
          errorMessage: err.message,
        },
        update: {
          status: PROVISIONING_STATUS.FAILED,
          errorMessage: err.message,
          retryCount: { increment: 1 },
          lastAttemptAt: new Date(),
        },
      });

      await this.prisma.saasSubscription.update({
        where: { id: sub.id },
        data: { provisioningStatus: PROVISIONING_STATUS.FAILED },
      });

      throw new InternalServerErrorException(`Subscription provisioning failed: ${err.message}`);
    }
  }
}
