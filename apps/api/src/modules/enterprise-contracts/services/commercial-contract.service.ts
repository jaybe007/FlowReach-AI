// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: COMMERCIAL CONTRACTS SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { EnterpriseContractsOverview } from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CountersignActivateContractDto,
  CreateCommercialContractDto,
  TerminateContractDto,
  UpdateMilestoneStatusDto,
} from '../dto/enterprise-contracts.dto';

function serializeContract(contract: any) {
  if (!contract) return contract;
  return {
    ...contract,
    totalContractValueMinorUnits:
      contract.totalContractValueMinorUnits?.toString?.() ??
      String(contract.totalContractValueMinorUnits || '0'),
    totalContractValueDecimal:
      contract.totalContractValueDecimal !== undefined
        ? Number(contract.totalContractValueDecimal)
        : 0,
    monthlyExecutionQuota:
      contract.monthlyExecutionQuota?.toString?.() ??
      String(contract.monthlyExecutionQuota || '0'),
    milestones: Array.isArray(contract.milestones)
      ? contract.milestones.map((m: any) => ({
          ...m,
          amountMinorUnits: m.amountMinorUnits?.toString?.() ?? String(m.amountMinorUnits || '0'),
          amountDecimal: m.amountDecimal !== undefined ? Number(m.amountDecimal) : 0,
        }))
      : undefined,
    provisioningOrders: Array.isArray(contract.provisioningOrders)
      ? contract.provisioningOrders.map((o: any) => ({
          ...o,
          monthlyExecutionQuotaAllocated:
            o.monthlyExecutionQuotaAllocated?.toString?.() ??
            String(o.monthlyExecutionQuotaAllocated || '0'),
        }))
      : undefined,
  };
}

@Injectable()
export class CommercialContractService {
  constructor(private readonly prisma: PrismaService) {}

  async createContract(dto: CreateCommercialContractDto, actorUserId?: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: dto.organisationId },
      select: { id: true, name: true },
    });
    if (!org) {
      throw new NotFoundException(`Organisation '${dto.organisationId}' not found.`);
    }

    const effectiveDate = new Date(dto.effectiveDate);
    const terminationDate = new Date(dto.terminationDate);
    if (Number.isNaN(effectiveDate.getTime()) || Number.isNaN(terminationDate.getTime())) {
      throw new BadRequestException('Invalid effectiveDate or terminationDate.');
    }
    if (terminationDate <= effectiveDate) {
      throw new BadRequestException('Contract terminationDate must be strictly after effectiveDate.');
    }

    const tcvMinor = BigInt(dto.totalContractValueMinorUnits);
    if (tcvMinor <= BigInt(0)) {
      throw new BadRequestException('totalContractValueMinorUnits must be greater than zero.');
    }

    const currency = (dto.currency || 'USD').trim().toUpperCase();
    let milestonesSum = BigInt(0);
    const milestonesInput = dto.milestones || [];
    for (const m of milestonesInput) {
      if (!Number.isSafeInteger(m.amountMinorUnits) || m.amountMinorUnits <= 0) {
        throw new BadRequestException(`Milestone '${m.title}' must have a positive amount.`);
      }
      milestonesSum += BigInt(m.amountMinorUnits);
    }

    if (milestonesSum > tcvMinor) {
      throw new BadRequestException(
        `Milestone sum (${milestonesSum.toString()}) cannot exceed totalContractValueMinorUnits (${tcvMinor.toString()}).`,
      );
    }

    const ym = `${effectiveDate.getUTCFullYear()}${String(
      effectiveDate.getUTCMonth() + 1,
    ).padStart(2, '0')}`;
    const contractNumber = `CTR-${ym}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const contract = await tx.commercialContract.create({
        data: {
          contractNumber,
          organisationId: org.id,
          contractType: dto.contractType,
          title: dto.title.trim(),
          status: 'DRAFT',
          purchaseOrderNumber: dto.purchaseOrderNumber?.trim() || null,
          effectiveDate,
          terminationDate,
          autoRenew: Boolean(dto.autoRenew),
          renewalNoticeDays: dto.renewalNoticeDays ?? 60,
          paymentTermsDays: dto.paymentTermsDays ?? 30,
          totalContractValueMinorUnits: tcvMinor,
          totalContractValueDecimal: Number((Number(tcvMinor) / 100).toFixed(2)),
          currency,
          deploymentTopology: dto.deploymentTopology || 'CLOUD_DEDICATED',
          slaUptimeTarget: dto.slaUptimeTarget || '99.95%',
          seatQuota: dto.seatQuota ?? 50,
          monthlyExecutionQuota: BigInt(dto.monthlyExecutionQuota ?? 500000),
          maxConcurrency: dto.maxConcurrency ?? 25,
          createdByUserId: actorUserId || null,
        },
      });

      for (const m of milestonesInput) {
        await tx.contractMilestoneSchedule.create({
          data: {
            contractId: contract.id,
            organisationId: org.id,
            milestoneNumber: m.milestoneNumber,
            title: m.title.trim(),
            dueDate: new Date(m.dueDate),
            amountMinorUnits: BigInt(m.amountMinorUnits),
            amountDecimal: Number((m.amountMinorUnits / 100).toFixed(2)),
            currency,
            status: 'SCHEDULED',
          },
        });
      }

      return tx.commercialContract.findUnique({
        where: { id: contract.id },
        include: {
          organisation: { select: { id: true, name: true, slug: true } },
          milestones: { orderBy: { milestoneNumber: 'asc' } },
        },
      });
    });

    return serializeContract(created);
  }

  async countersignAndActivate(
    contractId: string,
    dto: CountersignActivateContractDto,
    actorUserId: string,
  ) {
    const existing = await this.prisma.commercialContract.findUnique({
      where: { id: contractId },
    });
    if (!existing) {
      throw new NotFoundException(`Contract '${contractId}' not found.`);
    }

    if (!['DRAFT', 'PENDING_SIGNATURE'].includes(existing.status)) {
      throw new BadRequestException(
        `Cannot countersign contract '${existing.contractNumber}' in status '${existing.status}'.`,
      );
    }

    const now = new Date();
    const updated = await this.prisma.commercialContract.update({
      where: { id: contractId },
      data: {
        status: 'ACTIVE',
        signedByCustomerName: dto.signedByCustomerName.trim(),
        signedByCustomerEmail: dto.signedByCustomerEmail?.trim() || null,
        signedAt: existing.signedAt || now,
        countersignedByUserId: actorUserId,
        countersignedAt: now,
        pdfDocumentUrl: dto.pdfDocumentUrl?.trim() || existing.pdfDocumentUrl,
      },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        milestones: { orderBy: { milestoneNumber: 'asc' } },
      },
    });

    return serializeContract(updated);
  }

  async terminateContract(contractId: string, dto: TerminateContractDto) {
    const existing = await this.prisma.commercialContract.findUnique({
      where: { id: contractId },
    });
    if (!existing) {
      throw new NotFoundException(`Contract '${contractId}' not found.`);
    }
    if (existing.status === 'TERMINATED') {
      throw new BadRequestException(`Contract '${existing.contractNumber}' is already TERMINATED.`);
    }

    const prevTerms =
      existing.customTermsJson && typeof existing.customTermsJson === 'object'
        ? (existing.customTermsJson as Record<string, any>)
        : {};

    const updated = await this.prisma.commercialContract.update({
      where: { id: contractId },
      data: {
        status: 'TERMINATED',
        customTermsJson: {
          ...prevTerms,
          terminationReason: dto.terminationReason.trim(),
          terminatedAt: new Date().toISOString(),
        },
      },
    });

    return serializeContract(updated);
  }

  async updateMilestoneStatus(milestoneId: string, dto: UpdateMilestoneStatusDto) {
    const existing = await this.prisma.contractMilestoneSchedule.findUnique({
      where: { id: milestoneId },
    });
    if (!existing) {
      throw new NotFoundException(`Contract milestone '${milestoneId}' not found.`);
    }

    const now = new Date();
    const updated = await this.prisma.contractMilestoneSchedule.update({
      where: { id: milestoneId },
      data: {
        status: dto.status,
        invoiceId: dto.invoiceId || existing.invoiceId,
        invoicedAt: dto.status === 'INVOICED' ? existing.invoicedAt || now : existing.invoicedAt,
        paidAt: dto.status === 'PAID' ? existing.paidAt || now : existing.paidAt,
      },
    });

    return {
      ...updated,
      amountMinorUnits: updated.amountMinorUnits.toString(),
      amountDecimal: Number(updated.amountDecimal),
    };
  }

  async getOverview(currency = 'USD'): Promise<EnterpriseContractsOverview> {
    const cur = (currency || 'USD').trim().toUpperCase();
    const now = new Date();
    const in60d = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    const [
      contracts,
      milestones,
      pendingProvisioningOrdersCount,
      completedProvisioningOrdersCount,
    ] = await Promise.all([
      this.prisma.commercialContract.findMany({
        where: { currency: { equals: cur, mode: 'insensitive' } },
        select: {
          status: true,
          terminationDate: true,
          totalContractValueMinorUnits: true,
        },
        take: 2000,
      }),
      this.prisma.contractMilestoneSchedule.findMany({
        where: {
          currency: { equals: cur, mode: 'insensitive' },
          status: 'SCHEDULED',
        },
        select: { amountMinorUnits: true },
        take: 2000,
      }),
      this.prisma.enterpriseProvisioningOrder.count({
        where: { status: { in: ['PENDING', 'PROVISIONING'] } },
      }),
      this.prisma.enterpriseProvisioningOrder.count({
        where: { status: 'COMPLETED' },
      }),
    ]);

    let activeContractsCount = 0;
    let draftContractsCount = 0;
    let expiringWithin60DaysCount = 0;
    let totalActiveTcv = BigInt(0);
    let expiring60dTcv = BigInt(0);

    for (const c of contracts || []) {
      const tcv = BigInt(c.totalContractValueMinorUnits || 0);
      if (c.status === 'ACTIVE') {
        activeContractsCount += 1;
        totalActiveTcv += tcv;
        if (c.terminationDate && new Date(c.terminationDate) <= in60d) {
          expiringWithin60DaysCount += 1;
          expiring60dTcv += tcv;
        }
      } else if (c.status === 'DRAFT' || c.status === 'PENDING_SIGNATURE') {
        draftContractsCount += 1;
      }
    }

    let scheduledMilestonesMinor = BigInt(0);
    for (const m of milestones || []) {
      scheduledMilestonesMinor += BigInt(m.amountMinorUnits || 0);
    }

    return {
      currency: cur,
      calculatedAt: now.toISOString(),
      activeContractsCount,
      draftContractsCount,
      expiringWithin60DaysCount,
      pendingProvisioningOrdersCount,
      completedProvisioningOrdersCount,
      totalActiveTcvMinorUnits: totalActiveTcv.toString(),
      expiring60dTcvMinorUnits: expiring60dTcv.toString(),
      scheduledMilestonesMinorUnits: scheduledMilestonesMinor.toString(),
    };
  }

  async listContracts(filters?: { status?: string; organisationId?: string; limit?: number }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.organisationId) where.organisationId = filters.organisationId;

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    const rows = await this.prisma.commercialContract.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      take,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        milestones: { orderBy: { milestoneNumber: 'asc' } },
      },
    });
    return rows.map(serializeContract);
  }

  async listExpiringContracts(daysAhead = 60) {
    const clampedDays = Math.min(Math.max(Number(daysAhead) || 60, 1), 365);
    const cutoff = new Date(Date.now() + clampedDays * 24 * 60 * 60 * 1000);

    const rows = await this.prisma.commercialContract.findMany({
      where: {
        status: 'ACTIVE',
        terminationDate: { lte: cutoff },
      },
      orderBy: { terminationDate: 'asc' },
      take: 100,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });
    return rows.map(serializeContract);
  }

  async getContractById(id: string) {
    const row = await this.prisma.commercialContract.findUnique({
      where: { id },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        milestones: { orderBy: { milestoneNumber: 'asc' } },
        provisioningOrders: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!row) {
      throw new NotFoundException(`Contract '${id}' not found.`);
    }
    return serializeContract(row);
  }

  async listForOrganisation(organisationId: string) {
    const rows = await this.prisma.commercialContract.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
      include: {
        milestones: { orderBy: { milestoneNumber: 'asc' } },
      },
    });
    return rows.map(serializeContract);
  }
}
