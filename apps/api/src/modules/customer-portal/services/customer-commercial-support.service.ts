// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: CUSTOMER COMMERCIAL SUPPORT & SLA SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PORTAL_SLA_POLICIES, TenantSlaPolicy } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateCommercialTicketDto } from '../dto/customer-portal.dto';

@Injectable()
export class CustomerCommercialSupportService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveTenantSlaPolicy(organisationId: string): Promise<TenantSlaPolicy> {
    const now = new Date();
    const activeLicence = await this.prisma.enterpriseLicence.findFirst({
      where: { organisationId, status: 'ACTIVE' },
      orderBy: { expiryDate: 'desc' },
    });

    if (activeLicence) {
      const graceMs = Math.max(0, activeLicence.gracePeriodDays ?? 14) * 24 * 60 * 60 * 1000;
      const graceEnd = new Date(new Date(activeLicence.expiryDate).getTime() + graceMs);
      if (now <= graceEnd) {
        return PORTAL_SLA_POLICIES.ENTERPRISE;
      }
    }

    const sub = await this.prisma.saasSubscription.findFirst({
      where: {
        organisationId,
        status: { in: ['ACTIVE', 'TRIALING', 'active', 'trial', 'grace_period'] },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    const planCode = (sub?.plan?.code || sub?.plan?.category || '').toLowerCase();
    if (planCode.includes('enterprise')) return PORTAL_SLA_POLICIES.ENTERPRISE;
    if (planCode.includes('business')) return PORTAL_SLA_POLICIES.BUSINESS;
    if (planCode.includes('pro')) return PORTAL_SLA_POLICIES.PROFESSIONAL;
    return PORTAL_SLA_POLICIES.STANDARD;
  }

  async createTicket(
    organisationId: string,
    submittedByUserId: string,
    dto: CreateCommercialTicketDto,
  ) {
    const policy = await this.resolveTenantSlaPolicy(organisationId);
    const now = new Date();
    const slaDueAt = new Date(now.getTime() + policy.firstResponseHours * 60 * 60 * 1000);
    const year = now.getUTCFullYear();
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ticketNumber = `SUP-${year}-${suffix}`;

    return this.prisma.customerCommercialTicket.create({
      data: {
        ticketNumber,
        organisationId,
        submittedByUserId,
        category: dto.category || 'BILLING_ENQUIRY',
        priority: dto.priority || 'MEDIUM',
        status: 'OPEN',
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        slaTier: policy.tier,
        slaResponseHours: policy.firstResponseHours,
        slaDueAt,
      },
    });
  }

  async listTickets(organisationId: string, status?: string) {
    const where: any = { organisationId };
    if (status && status !== 'ALL') {
      where.status = status;
    }

    return this.prisma.customerCommercialTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async closeTicket(organisationId: string, ticketId: string) {
    const ticket = await this.prisma.customerCommercialTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException(`Commercial support ticket '${ticketId}' not found.`);
    }
    if (ticket.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to ticket owned by another organisation.');
    }

    return this.prisma.customerCommercialTicket.update({
      where: { id: ticketId },
      data: {
        status: 'CLOSED',
        resolvedAt: ticket.resolvedAt || new Date(),
      },
    });
  }
}
