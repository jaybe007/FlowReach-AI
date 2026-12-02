// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 10: SAAS ADMINISTRATION CONSOLE SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  SAAS_ADMIN_AUDIT_ACTIONS,
  SaasAdminExecutiveOverview,
  TenantQuotaAlertItem,
  USAGE_CRITICAL_THRESHOLD_PCT,
  USAGE_WARNING_THRESHOLD_PCT,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { ResolveCommercialTicketDto } from '../dto/saas-admin-console.dto';
import { SaasAdminAuditService } from './saas-admin-audit.service';

@Injectable()
export class SaasAdminConsoleService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly auditService?: SaasAdminAuditService,
  ) {}

  async getExecutiveOverview(): Promise<SaasAdminExecutiveOverview> {
    const now = new Date();
    const [
      totalOrganisations,
      activeSubscriptions,
      trialingSubscriptions,
      pastDueSubscriptions,
      suspendedSubscriptions,
      activeSubsList,
      invoices,
      activeEnterpriseLicences,
      activeLicenceDeployments,
      pendingApprovalsCount,
      openSupportTicketsCount,
      slaBreachedTicketsCount,
      activeImpersonationSessionsCount,
    ] = await Promise.all([
      this.prisma.organisation.count({ where: { deletedAt: null } }),
      this.prisma.saasSubscription.count({ where: { status: { in: ['ACTIVE', 'active'] } } }),
      this.prisma.saasSubscription.count({ where: { status: { in: ['TRIALING', 'trial'] } } }),
      this.prisma.saasSubscription.count({ where: { status: { in: ['PAST_DUE', 'past_due'] } } }),
      this.prisma.saasSubscription.count({ where: { status: { in: ['SUSPENDED', 'suspended'] } } }),
      this.prisma.saasSubscription.findMany({
        where: { status: { in: ['ACTIVE', 'active', 'TRIALING', 'trial'] } },
        select: { billingCycle: true, currentPrice: true },
        take: 1000,
      }),
      this.prisma.saasInvoice.findMany({
        where: { status: { notIn: ['VOIDED', 'voided'] } },
        select: { status: true, amountPaidMinorUnits: true, balanceDueMinorUnits: true },
        take: 2000,
      }),
      this.prisma.enterpriseLicence.count({ where: { status: 'ACTIVE' } }),
      this.prisma.licenceDeployment.count({ where: { status: 'ACTIVE' } }),
      this.prisma.makerCheckerApproval.count({ where: { status: 'PENDING' } }),
      this.prisma.customerCommercialTicket.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] } },
      }),
      this.prisma.customerCommercialTicket.count({
        where: {
          status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
          slaDueAt: { lt: now },
        },
      }),
      this.prisma.adminImpersonationSession.count({
        where: { status: 'ACTIVE', expiresAt: { gt: now } },
      }),
    ]);

    let estimatedMrrMinor = BigInt(0);
    for (const sub of activeSubsList) {
      const priceCents = BigInt(Math.round(Number(sub.currentPrice || 0) * 100));
      const cycle = String(sub.billingCycle || 'monthly').toLowerCase();
      if (cycle === 'annual' || cycle === 'yearly') {
        estimatedMrrMinor += priceCents / BigInt(12);
      } else if (cycle === 'quarterly') {
        estimatedMrrMinor += priceCents / BigInt(3);
      } else {
        estimatedMrrMinor += priceCents;
      }
    }

    let totalCollectedMinor = BigInt(0);
    let openReceivablesMinor = BigInt(0);
    for (const inv of invoices) {
      totalCollectedMinor += BigInt(inv.amountPaidMinorUnits || 0);
      const statusLower = String(inv.status || '').toLowerCase();
      if (!['paid', 'voided', 'draft'].includes(statusLower)) {
        openReceivablesMinor += BigInt(inv.balanceDueMinorUnits || 0);
      }
    }

    return {
      totalOrganisations,
      activeSubscriptions,
      trialingSubscriptions,
      pastDueSubscriptions,
      suspendedSubscriptions,
      estimatedMrrMinorUnits: estimatedMrrMinor.toString(),
      estimatedArrMinorUnits: (estimatedMrrMinor * BigInt(12)).toString(),
      totalCollectedMinorUnits: totalCollectedMinor.toString(),
      openReceivablesMinorUnits: openReceivablesMinor.toString(),
      activeEnterpriseLicences,
      activeLicenceDeployments,
      pendingApprovalsCount,
      openSupportTicketsCount,
      slaBreachedTicketsCount,
      activeImpersonationSessionsCount,
    };
  }

  async listCustomerDirectory(filters?: { search?: string; status?: string; limit?: number }) {
    const where: any = { deletedAt: null };
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
      ];
    }

    const take = Math.min(Math.max(Number(filters?.limit) || 50, 1), 200);
    const orgs = await this.prisma.organisation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        saasSubscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { plan: { select: { code: true, name: true } } },
        },
        enterpriseLicences: {
          where: { status: 'ACTIVE' },
          orderBy: { expiryDate: 'desc' },
          take: 1,
          select: { licenceKey: true, licenceType: true, expiryDate: true },
        },
        _count: {
          select: {
            members: true,
            saasInvoices: true,
            customerCommercialTickets: true,
          },
        },
      },
    });

    return orgs.map((org) => {
      const latestSub = org.saasSubscriptions?.[0] || null;
      const activeLic = org.enterpriseLicences?.[0] || null;
      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        countryCode: org.countryCode,
        currency: org.currency,
        status: org.status,
        createdAt: org.createdAt,
        currentPlan: latestSub?.plan?.name || 'Free / Unassigned',
        subscriptionStatus: latestSub?.status || 'NONE',
        enterpriseLicenceKey: activeLic?.licenceKey || null,
        enterpriseLicenceType: activeLic?.licenceType || null,
        membersCount: org._count?.members ?? 0,
        invoicesCount: org._count?.saasInvoices ?? 0,
        ticketsCount: org._count?.customerCommercialTickets ?? 0,
      };
    });
  }

  async getCustomer360(organisationId: string, adminUserId?: string, ipAddress?: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: {
        billingProfile: true,
        commercialProfile: true,
        enterpriseWorkflowQuota: true,
        saasSubscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 3,
          include: {
            plan: true,
            addonAssignments: { where: { status: 'ACTIVE' }, include: { addon: true } },
          },
        },
        enterpriseLicences: {
          orderBy: { createdAt: 'desc' },
          include: { deployments: true },
        },
        taxRegistrations: { orderBy: { createdAt: 'desc' } },
        saasInvoices: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            currency: true,
            totalMinorUnits: true,
            balanceDueMinorUnits: true,
            dueDate: true,
            issuedAt: true,
          },
        },
        customerCommercialTickets: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: { members: true, customerPaymentMethods: true },
        },
      },
    });

    if (!org) {
      throw new NotFoundException(`Organisation '${organisationId}' not found.`);
    }

    if (adminUserId) {
      await this.auditService?.record({
        organisationId: org.id,
        actorUserId: adminUserId,
        category: 'GOVERNANCE',
        action: SAAS_ADMIN_AUDIT_ACTIONS.CUSTOMER_360_VIEWED,
        targetEntityType: 'Organisation',
        targetEntityId: org.id,
        ipAddress,
        details: { organisationSlug: org.slug },
      });
    }

    return {
      ...org,
      saasInvoices: (org.saasInvoices || []).map((inv) => ({
        ...inv,
        totalMinorUnits: inv.totalMinorUnits.toString(),
        balanceDueMinorUnits: inv.balanceDueMinorUnits.toString(),
      })),
      enterpriseLicences: (org.enterpriseLicences || []).map((lic) => ({
        ...lic,
        maxMonthlyExecutions: lic.maxMonthlyExecutions.toString(),
        deployments: (lic.deployments || []).map((dep) => ({
          ...dep,
          monthlyExecutionsReported: dep.monthlyExecutionsReported.toString(),
        })),
      })),
    };
  }

  async getUsageObservability(minUsagePct = 0): Promise<TenantQuotaAlertItem[]> {
    const quotas = await this.prisma.enterpriseWorkflowQuota.findMany({
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    const items: TenantQuotaAlertItem[] = quotas.map((q) => {
      const execLimit = q.monthlyExecutionLimit || 0;
      const tokenLimit = q.aiTokensBudgetMonthly || 0;
      const executionPct =
        execLimit > 0 ? Math.round((q.executionsThisMonth / execLimit) * 1000) / 10 : 0;
      const aiTokensPct =
        tokenLimit > 0 ? Math.round((q.aiTokensUsedMonthly / tokenLimit) * 1000) / 10 : 0;

      const maxPct = Math.max(executionPct, aiTokensPct);
      const severity =
        maxPct >= USAGE_CRITICAL_THRESHOLD_PCT
          ? 'CRITICAL'
          : maxPct >= USAGE_WARNING_THRESHOLD_PCT
            ? 'WARNING'
            : 'HEALTHY';

      return {
        organisationId: q.organisationId,
        organisationName: q.organisation?.name || q.organisationId,
        organisationSlug: q.organisation?.slug || '',
        executionsUsed: q.executionsThisMonth,
        executionsLimit: execLimit,
        executionPct,
        aiTokensUsed: q.aiTokensUsedMonthly,
        aiTokensLimit: tokenLimit,
        aiTokensPct,
        severity,
      };
    });

    return items
      .filter((i) => Math.max(i.executionPct, i.aiTokensPct) >= minUsagePct)
      .sort(
        (a, b) =>
          Math.max(b.executionPct, b.aiTokensPct) - Math.max(a.executionPct, a.aiTokensPct),
      );
  }

  async listSupportQueue(status?: string, slaTier?: string) {
    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (slaTier && slaTier !== 'ALL') where.slaTier = slaTier;

    const now = new Date();
    const tickets = await this.prisma.customerCommercialTicket.findMany({
      where,
      orderBy: [{ slaDueAt: 'asc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    return tickets.map((t) => ({
      ...t,
      isSlaBreached:
        !['RESOLVED', 'CLOSED'].includes(t.status) && Boolean(t.slaDueAt) && t.slaDueAt < now,
    }));
  }

  async resolveSupportTicket(
    ticketId: string,
    dto: ResolveCommercialTicketDto,
    adminUserId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.customerCommercialTicket.findUnique({
      where: { id: ticketId },
    });
    if (!existing) {
      throw new NotFoundException(`Support ticket '${ticketId}' not found.`);
    }

    const nextStatus = dto.status || 'RESOLVED';
    const isResolved = ['RESOLVED', 'CLOSED'].includes(nextStatus) || dto.markResolvedNow === true;

    const updated = await this.prisma.customerCommercialTicket.update({
      where: { id: ticketId },
      data: {
        status: nextStatus,
        resolutionNotes: dto.resolutionNotes.trim(),
        resolvedAt: isResolved ? existing.resolvedAt || new Date() : existing.resolvedAt,
      },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.auditService?.record({
      organisationId: updated.organisationId,
      actorUserId: adminUserId,
      category: 'SUPPORT_OPS',
      action: SAAS_ADMIN_AUDIT_ACTIONS.SUPPORT_TICKET_RESOLVED,
      targetEntityType: 'CustomerCommercialTicket',
      targetEntityId: updated.id,
      ipAddress,
      details: {
        ticketNumber: updated.ticketNumber,
        status: updated.status,
      },
    });

    return updated;
  }
}
