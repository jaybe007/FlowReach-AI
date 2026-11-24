import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { RevenueLeakageAlertDto, RevenueLeakageType } from '@flowreach/shared';

@Injectable()
export class RevenueLeakageService {
  private readonly logger = new Logger(RevenueLeakageService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Scan for revenue leakage across unbilled usage, unpaid invoices, and subscription discrepancies.
   * Strict Guardrail: Operates strictly as an evidence-based audit scanner.
   * Never automatically modifies billing records or initiates payment charges.
   */
  async scanRevenueLeakage(organisationId: string): Promise<RevenueLeakageAlertDto[]> {
    const alerts: RevenueLeakageAlertDto[] = [];

    // 1. Check for past-due or unpaid invoices
    const overdueInvoices = await this.prisma.saasInvoice.findMany({
      where: {
        organisationId,
        status: { in: ['past_due', 'issued'] },
        dueDate: { lt: new Date() },
      },
      take: 10,
    });

    for (const inv of overdueInvoices) {
      const existing = await this.prisma.revenueLeakageAlert.findFirst({
        where: {
          organisationId,
          leakageType: 'failed_payment',
          status: 'open',
          evidenceDetails: { path: ['invoiceNumber'], equals: inv.invoiceNumber },
        },
      });

      if (!existing) {
        const created = await this.prisma.revenueLeakageAlert.create({
          data: {
            organisationId,
            leakageType: 'failed_payment',
            severity: 'critical',
            estimatedAmountLost: inv.totalAmount,
            currency: inv.currency,
            description: `Past-due invoice ${inv.invoiceNumber} remains unpaid past due date (${inv.dueDate.toISOString().split('T')[0]}).`,
            evidenceDetails: {
              invoiceId: inv.id,
              invoiceNumber: inv.invoiceNumber,
              dueDate: inv.dueDate.toISOString(),
              totalAmount: Number(inv.totalAmount),
            },
            status: 'open',
          },
        });

        alerts.push(this.mapAlert(created));
      }
    }

    // 2. Check for active subscriptions with failed payment status
    const failedSubs = await this.prisma.saasSubscription.findMany({
      where: {
        organisationId,
        lastPaymentStatus: 'failed',
      },
      take: 10,
    });

    for (const sub of failedSubs) {
      const existing = await this.prisma.revenueLeakageAlert.findFirst({
        where: {
          organisationId,
          leakageType: 'unreconciled_invoice',
          status: 'open',
          evidenceDetails: { path: ['subscriptionId'], equals: sub.id },
        },
      });

      if (!existing) {
        const created = await this.prisma.revenueLeakageAlert.create({
          data: {
            organisationId,
            leakageType: 'unreconciled_invoice',
            severity: 'warning',
            estimatedAmountLost: sub.currentPrice,
            currency: sub.currency,
            description: `Subscription ${sub.id.substring(0, 8)} active despite recurring payment failure.`,
            evidenceDetails: {
              subscriptionId: sub.id,
              planId: sub.planId,
              currentPrice: Number(sub.currentPrice),
              lastPaymentDate: sub.lastPaymentDate?.toISOString() || null,
            },
            status: 'open',
          },
        });

        alerts.push(this.mapAlert(created));
      }
    }

    // Return all open alerts
    const allOpenAlerts = await this.prisma.revenueLeakageAlert.findMany({
      where: { organisationId, status: 'open' },
      orderBy: { createdAt: 'desc' },
    });

    return allOpenAlerts.map((a) => this.mapAlert(a));
  }

  /**
   * Remediate or dismiss a revenue leakage alert
   */
  async remediateAlert(
    organisationId: string,
    alertId: string,
    userId: string,
    status: 'remediated' | 'dismissed',
  ): Promise<{ success: boolean }> {
    await this.prisma.revenueLeakageAlert.updateMany({
      where: { id: alertId, organisationId },
      data: {
        status,
        remediatedAt: new Date(),
        remediatedByUserId: userId,
      },
    });

    return { success: true };
  }

  private mapAlert(a: any): RevenueLeakageAlertDto {
    return {
      id: a.id,
      organisationId: a.organisationId,
      leakageType: a.leakageType as RevenueLeakageType,
      severity: a.severity as any,
      estimatedAmountLost: Number(a.estimatedAmountLost),
      currency: a.currency,
      description: a.description,
      evidenceDetails: a.evidenceDetails as Record<string, any>,
      status: a.status as any,
      remediatedAt: a.remediatedAt ? a.remediatedAt.toISOString() : undefined,
      createdAt: a.createdAt.toISOString(),
    };
  }
}
