// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 13: ENTERPRISE PROVISIONING ENGINE SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseLicenceService } from '../../enterprise-licensing/services/enterprise-licence.service';
import { CreateProvisioningOrderDto } from '../dto/enterprise-contracts.dto';

function serializeOrder(order: any) {
  if (!order) return order;
  return {
    ...order,
    monthlyExecutionQuotaAllocated:
      order.monthlyExecutionQuotaAllocated?.toString?.() ??
      String(order.monthlyExecutionQuotaAllocated || '0'),
  };
}

function mapTopologyToLicenceType(
  topology: string,
): 'CLOUD_DEDICATED' | 'PRIVATE_VPC' | 'ON_PREMISE' | 'HYBRID_CUSTOM' {
  if (topology === 'PRIVATE_VPC') return 'PRIVATE_VPC';
  if (topology === 'ON_PREMISE') return 'ON_PREMISE';
  if (topology === 'HYBRID') return 'HYBRID_CUSTOM';
  return 'CLOUD_DEDICATED';
}

@Injectable()
export class EnterpriseProvisioningService {
  private readonly logger = new Logger(EnterpriseProvisioningService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly licenceService?: EnterpriseLicenceService,
  ) {}

  async provisionContract(
    contractId: string,
    dto: CreateProvisioningOrderDto,
    actorUserId?: string,
  ) {
    const contract = await this.prisma.commercialContract.findUnique({
      where: { id: contractId },
      include: {
        organisation: { select: { id: true, name: true } },
      },
    });
    if (!contract) {
      throw new NotFoundException(`Contract '${contractId}' not found.`);
    }

    if (contract.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Contract '${contract.contractNumber}' must be ACTIVE before provisioning (current status: '${contract.status}').`,
      );
    }

    const existingCompleted = await this.prisma.enterpriseProvisioningOrder.findFirst({
      where: {
        contractId: contract.id,
        status: 'COMPLETED',
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existingCompleted) {
      return {
        alreadyProvisioned: true,
        order: serializeOrder(existingCompleted),
      };
    }

    const now = new Date();
    const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const orderCode = `PRV-${ym}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const targetRegion = dto.targetRegion?.trim() || 'us-east-1';
    const monthlyExecLimitInt = Number(contract.monthlyExecutionQuota);

    // 1. Provision EnterpriseWorkflowQuota for organisation
    await this.prisma.enterpriseWorkflowQuota.upsert({
      where: { organisationId: contract.organisationId },
      create: {
        organisationId: contract.organisationId,
        monthlyExecutionLimit: monthlyExecLimitInt,
        maxConcurrentRuns: contract.maxConcurrency,
        periodStart: contract.effectiveDate,
        periodEnd: contract.terminationDate,
      },
      update: {
        monthlyExecutionLimit: monthlyExecLimitInt,
        maxConcurrentRuns: contract.maxConcurrency,
        periodStart: contract.effectiveDate,
        periodEnd: contract.terminationDate,
      },
    });

    const checklist: Array<{ step: string; status: string; detail: string }> = [
      {
        step: 'WORKFLOW_QUOTA_PROVISIONING',
        status: 'COMPLETED',
        detail: `Allocated ${contract.monthlyExecutionQuota.toString()} monthly executions & ${contract.maxConcurrency} max concurrent runs.`,
      },
    ];

    // 2. Optionally issue cryptographically signed Ed25519 Enterprise Licence
    let issuedLicenceId: string | null = contract.enterpriseLicenceId || null;
    let licenceProvisioned = Boolean(issuedLicenceId);

    if (dto.issueEnterpriseLicence !== false && !issuedLicenceId && this.licenceService) {
      try {
        const licence = await this.licenceService.issueLicence(
          {
            organisationId: contract.organisationId,
            licenceType: mapTopologyToLicenceType(contract.deploymentTopology),
            customerLegalName: contract.organisation?.name || contract.title,
            contractReference: contract.contractNumber,
            startDate: contract.effectiveDate.toISOString(),
            expiryDate: contract.terminationDate.toISOString(),
            maxSeats: contract.seatQuota,
            maxMonthlyExecutions: monthlyExecLimitInt,
            maxConcurrency: contract.maxConcurrency,
          },
          actorUserId,
        );
        issuedLicenceId = licence.id;
        licenceProvisioned = true;
        checklist.push({
          step: 'ENTERPRISE_LICENCE_ISSUANCE',
          status: 'COMPLETED',
          detail: `Issued signed Ed25519 licence ${licence.licenceKey}.`,
        });
      } catch (err: any) {
        this.logger.warn(
          `Licence issuance deferred for contract ${contract.contractNumber}: ${err?.message}`,
        );
        checklist.push({
          step: 'ENTERPRISE_LICENCE_ISSUANCE',
          status: 'LICENCE_PENDING_SIGNING_KEY',
          detail: err?.message || 'Active Ed25519 signing key required before issuing licence.',
        });
      }
    } else if (!this.licenceService) {
      checklist.push({
        step: 'ENTERPRISE_LICENCE_ISSUANCE',
        status: 'SKIPPED',
        detail: 'EnterpriseLicenceService not attached in current context.',
      });
    }

    const order = await this.prisma.enterpriseProvisioningOrder.create({
      data: {
        orderCode,
        contractId: contract.id,
        organisationId: contract.organisationId,
        deploymentTopology: contract.deploymentTopology,
        targetRegion,
        status: 'COMPLETED',
        seatQuotaAllocated: contract.seatQuota,
        monthlyExecutionQuotaAllocated: contract.monthlyExecutionQuota,
        maxConcurrencyAllocated: contract.maxConcurrency,
        issuedLicenceId,
        quotaProvisioned: true,
        licenceProvisioned,
        checklistJson: checklist,
        executedByUserId: actorUserId || null,
        startedAt: now,
        completedAt: new Date(),
      },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        contract: { select: { id: true, contractNumber: true, title: true } },
      },
    });

    if (issuedLicenceId && !contract.enterpriseLicenceId) {
      await this.prisma.commercialContract.update({
        where: { id: contract.id },
        data: { enterpriseLicenceId: issuedLicenceId },
      });
    }

    return {
      alreadyProvisioned: false,
      order: serializeOrder(order),
    };
  }

  async listOrders(filters?: { status?: string; organisationId?: string; limit?: number }) {
    const where: any = {};
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters?.organisationId) where.organisationId = filters.organisationId;

    const take = Math.min(Math.max(Number(filters?.limit) || 100, 1), 250);
    const rows = await this.prisma.enterpriseProvisioningOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        contract: { select: { id: true, contractNumber: true, title: true } },
      },
    });
    return rows.map(serializeOrder);
  }
}
