// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: ENTERPRISE LICENCE MANAGEMENT SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  PreconditionFailedException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import {
  CanonicalLicencePayload,
  EnterpriseLicenceType,
  LICENCE_AUDIT_ACTIONS,
  LICENCE_DEFAULTS,
  LICENCE_TIER_PRESETS,
  SignedLicenceBundle,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  IssueEnterpriseLicenceDto,
  LicenceEntitlementItemDto,
  RenewEnterpriseLicenceDto,
} from '../dto/enterprise-licensing.dto';
import { LicenceCryptoService } from './licence-crypto.service';
import { LicenceAuditService } from './licence-audit.service';

@Injectable()
export class EnterpriseLicenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: LicenceCryptoService,
    @Optional() private readonly auditService?: LicenceAuditService,
  ) {}

  async issueLicence(dto: IssueEnterpriseLicenceDto, actorId?: string) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: dto.organisationId },
    });
    if (!org) {
      throw new NotFoundException(`Organisation '${dto.organisationId}' not found.`);
    }

    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
    const expiryDate = new Date(dto.expiryDate);
    if (isNaN(startDate.getTime()) || isNaN(expiryDate.getTime())) {
      throw new BadRequestException('Invalid startDate or expiryDate format.');
    }
    if (expiryDate <= startDate) {
      throw new BadRequestException('Licence expiryDate must be strictly after startDate.');
    }

    const primaryKey = await this.cryptoService.getPrimaryActiveSigningKey();
    if (!primaryKey) {
      throw new PreconditionFailedException(
        'No active primary Ed25519 signing key is available. Generate an active signing key first.',
      );
    }

    const preset = LICENCE_TIER_PRESETS[dto.licenceType as EnterpriseLicenceType];
    const maxSeats = dto.maxSeats ?? preset.maxSeats;
    const maxDeployments = dto.maxDeployments ?? preset.maxDeployments;
    const maxMonthlyExecutions = BigInt(dto.maxMonthlyExecutions ?? preset.maxMonthlyExecutions);
    const maxConcurrency = dto.maxConcurrency ?? preset.maxConcurrency;
    const gracePeriodDays = dto.gracePeriodDays ?? preset.gracePeriodDays;
    const authorizedEnvironments =
      dto.authorizedEnvironments && dto.authorizedEnvironments.length > 0
        ? [...dto.authorizedEnvironments]
        : ['production', 'staging'];
    const isOfflineVerificationAllowed =
      dto.isOfflineVerificationAllowed ?? preset.isOfflineVerificationAllowed;

    const entitlementsInput: LicenceEntitlementItemDto[] =
      dto.entitlements && dto.entitlements.length > 0
        ? dto.entitlements
        : preset.defaultFeatures.map((featureKey) => ({
            featureKey,
            isEnabled: true,
            quotaLimit: null,
          }));

    const licenceKey = this.cryptoService.generateLicenceKeyString();

    const canonicalPayload = this.buildCanonicalPayload({
      licenceKey,
      organisationId: dto.organisationId,
      customerLegalName: dto.customerLegalName,
      licenceType: dto.licenceType,
      contractReference: dto.contractReference ?? null,
      startDate,
      expiryDate,
      gracePeriodDays,
      maxSeats,
      maxDeployments,
      maxMonthlyExecutions,
      maxConcurrency,
      authorizedEnvironments,
      isOfflineVerificationAllowed,
      entitlements: entitlementsInput.map((e) => ({
        featureKey: e.featureKey,
        isEnabled: e.isEnabled,
        quotaLimit: e.quotaLimit !== undefined && e.quotaLimit !== null ? BigInt(e.quotaLimit) : null,
      })),
    });

    const { payloadHash, digitalSignature } = this.cryptoService.signCanonicalPayload(
      canonicalPayload,
      primaryKey,
    );

    const created = await this.prisma.enterpriseLicence.create({
      data: {
        licenceKey,
        organisationId: dto.organisationId,
        signingKeyRecordId: primaryKey.id,
        signingKeyId: primaryKey.keyId,
        licenceType: dto.licenceType,
        status: 'ACTIVE',
        contractReference: dto.contractReference ?? null,
        customerLegalName: dto.customerLegalName,
        startDate,
        expiryDate,
        gracePeriodDays,
        maxSeats,
        maxDeployments,
        maxMonthlyExecutions,
        maxConcurrency,
        authorizedEnvironments,
        isOfflineVerificationAllowed,
        signedPayloadJson: canonicalPayload as any,
        payloadHash,
        digitalSignature,
        issuedByUserId: actorId ?? null,
        entitlements: {
          create: entitlementsInput.map((item) => ({
            featureKey: item.featureKey,
            isEnabled: item.isEnabled,
            quotaLimit:
              item.quotaLimit !== undefined && item.quotaLimit !== null
                ? BigInt(item.quotaLimit)
                : null,
          })),
        },
      },
      include: {
        entitlements: true,
        deployments: true,
        organisation: { select: { id: true, name: true, slug: true } },
        signingKey: { select: { keyId: true, algorithm: true, status: true } },
      },
    });

    await this.auditService?.record({
      licenceId: created.id,
      organisationId: created.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_ISSUED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: {
        licenceKey: created.licenceKey,
        licenceType: created.licenceType,
        signingKeyId: created.signingKeyId,
        expiryDate: created.expiryDate.toISOString(),
        payloadHash,
      },
    });

    return this.serializeLicence(created);
  }

  async listLicences(filters?: { organisationId?: string; status?: string; licenceType?: string }) {
    const where: any = {};
    if (filters?.organisationId) where.organisationId = filters.organisationId;
    if (filters?.status) where.status = filters.status;
    if (filters?.licenceType) where.licenceType = filters.licenceType;

    const licences = await this.prisma.enterpriseLicence.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        signingKey: { select: { keyId: true, status: true, algorithm: true } },
        entitlements: true,
        _count: { select: { deployments: true } },
      },
    });

    return licences.map((l) => this.serializeLicence(l));
  }

  async getLicenceById(licenceId: string, expectedOrganisationId?: string) {
    const licence = await this.prisma.enterpriseLicence.findUnique({
      where: { id: licenceId },
      include: {
        organisation: { select: { id: true, name: true, slug: true } },
        signingKey: { select: { keyId: true, status: true, algorithm: true, publicKeyPem: true } },
        entitlements: true,
        deployments: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!licence) {
      throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    }
    if (expectedOrganisationId && licence.organisationId !== expectedOrganisationId) {
      throw new ForbiddenException('Access denied to licence belonging to another organisation.');
    }
    return this.serializeLicence(licence);
  }

  async renewLicence(licenceId: string, dto: RenewEnterpriseLicenceDto, actorId?: string) {
    const existing = await this.prisma.enterpriseLicence.findUnique({
      where: { id: licenceId },
      include: { entitlements: true },
    });
    if (!existing) {
      throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    }
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Revoked enterprise licences cannot be renewed. Issue a new licence instead.');
    }

    const newExpiryDate = new Date(dto.newExpiryDate);
    if (isNaN(newExpiryDate.getTime()) || newExpiryDate <= existing.startDate) {
      throw new BadRequestException('newExpiryDate must be a valid future date after licence startDate.');
    }

    const signingKey = await this.cryptoService.getPrimaryActiveSigningKey();
    if (!signingKey) {
      throw new PreconditionFailedException('No active primary signing key available for licence re-signing.');
    }

    const maxSeats = dto.maxSeats ?? existing.maxSeats;
    const maxDeployments = dto.maxDeployments ?? existing.maxDeployments;
    const maxMonthlyExecutions =
      dto.maxMonthlyExecutions !== undefined
        ? BigInt(dto.maxMonthlyExecutions)
        : existing.maxMonthlyExecutions;
    const maxConcurrency = dto.maxConcurrency ?? existing.maxConcurrency;
    const gracePeriodDays = dto.gracePeriodDays ?? existing.gracePeriodDays;

    const canonicalPayload = this.buildCanonicalPayload({
      licenceKey: existing.licenceKey,
      organisationId: existing.organisationId,
      customerLegalName: existing.customerLegalName,
      licenceType: existing.licenceType as EnterpriseLicenceType,
      contractReference: existing.contractReference,
      startDate: existing.startDate,
      expiryDate: newExpiryDate,
      gracePeriodDays,
      maxSeats,
      maxDeployments,
      maxMonthlyExecutions,
      maxConcurrency,
      authorizedEnvironments: existing.authorizedEnvironments,
      isOfflineVerificationAllowed: existing.isOfflineVerificationAllowed,
      entitlements: existing.entitlements,
    });

    const { payloadHash, digitalSignature } = this.cryptoService.signCanonicalPayload(
      canonicalPayload,
      signingKey,
    );

    const updated = await this.prisma.enterpriseLicence.update({
      where: { id: existing.id },
      data: {
        expiryDate: newExpiryDate,
        gracePeriodDays,
        maxSeats,
        maxDeployments,
        maxMonthlyExecutions,
        maxConcurrency,
        status: existing.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
        signingKeyRecordId: signingKey.id,
        signingKeyId: signingKey.keyId,
        signedPayloadJson: canonicalPayload as any,
        payloadHash,
        digitalSignature,
      },
      include: { entitlements: true, deployments: true },
    });

    await this.auditService?.record({
      licenceId: updated.id,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_RENEWED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: {
        previousExpiry: existing.expiryDate.toISOString(),
        newExpiry: newExpiryDate.toISOString(),
        reason: dto.reason || null,
        payloadHash,
      },
    });

    return this.serializeLicence(updated);
  }

  async updateEntitlements(
    licenceId: string,
    entitlements: LicenceEntitlementItemDto[],
    actorId?: string,
  ) {
    const existing = await this.prisma.enterpriseLicence.findUnique({
      where: { id: licenceId },
    });
    if (!existing) {
      throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    }
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Cannot modify entitlements on a revoked licence.');
    }

    const signingKey = await this.cryptoService.getPrimaryActiveSigningKey();
    if (!signingKey) {
      throw new PreconditionFailedException('No active primary signing key available for re-signing.');
    }

    const normalizedEntitlements = entitlements.map((item) => ({
      featureKey: item.featureKey.trim(),
      isEnabled: item.isEnabled,
      quotaLimit:
        item.quotaLimit !== undefined && item.quotaLimit !== null ? BigInt(item.quotaLimit) : null,
    }));

    const canonicalPayload = this.buildCanonicalPayload({
      licenceKey: existing.licenceKey,
      organisationId: existing.organisationId,
      customerLegalName: existing.customerLegalName,
      licenceType: existing.licenceType as EnterpriseLicenceType,
      contractReference: existing.contractReference,
      startDate: existing.startDate,
      expiryDate: existing.expiryDate,
      gracePeriodDays: existing.gracePeriodDays,
      maxSeats: existing.maxSeats,
      maxDeployments: existing.maxDeployments,
      maxMonthlyExecutions: existing.maxMonthlyExecutions,
      maxConcurrency: existing.maxConcurrency,
      authorizedEnvironments: existing.authorizedEnvironments,
      isOfflineVerificationAllowed: existing.isOfflineVerificationAllowed,
      entitlements: normalizedEntitlements,
    });

    const { payloadHash, digitalSignature } = this.cryptoService.signCanonicalPayload(
      canonicalPayload,
      signingKey,
    );

    await this.prisma.licenceEntitlement.deleteMany({ where: { licenceId: existing.id } });
    if (normalizedEntitlements.length > 0) {
      await this.prisma.licenceEntitlement.createMany({
        data: normalizedEntitlements.map((e) => ({
          licenceId: existing.id,
          featureKey: e.featureKey,
          isEnabled: e.isEnabled,
          quotaLimit: e.quotaLimit,
        })),
      });
    }

    const updated = await this.prisma.enterpriseLicence.update({
      where: { id: existing.id },
      data: {
        signingKeyRecordId: signingKey.id,
        signingKeyId: signingKey.keyId,
        signedPayloadJson: canonicalPayload as any,
        payloadHash,
        digitalSignature,
      },
      include: { entitlements: true },
    });

    await this.auditService?.record({
      licenceId: updated.id,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_ENTITLEMENTS_UPDATED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { featureCount: normalizedEntitlements.length, payloadHash },
    });

    return this.serializeLicence(updated);
  }

  async suspendLicence(licenceId: string, reason: string, actorId?: string) {
    const existing = await this.prisma.enterpriseLicence.findUnique({ where: { id: licenceId } });
    if (!existing) throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Cannot suspend a permanently revoked licence.');
    }

    const updated = await this.prisma.enterpriseLicence.update({
      where: { id: licenceId },
      data: {
        status: 'SUSPENDED',
        suspendedAt: new Date(),
        suspensionReason: reason,
      },
    });

    await this.auditService?.record({
      licenceId: updated.id,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_SUSPENDED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { reason },
    });

    return this.serializeLicence(updated);
  }

  async reactivateLicence(licenceId: string, actorId?: string) {
    const existing = await this.prisma.enterpriseLicence.findUnique({ where: { id: licenceId } });
    if (!existing) throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Revoked licences are permanently terminated and cannot be reactivated.');
    }

    const updated = await this.prisma.enterpriseLicence.update({
      where: { id: licenceId },
      data: {
        status: 'ACTIVE',
        suspendedAt: null,
        suspensionReason: null,
      },
    });

    await this.auditService?.record({
      licenceId: updated.id,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_REACTIVATED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { previousStatus: existing.status },
    });

    return this.serializeLicence(updated);
  }

  async revokeLicence(licenceId: string, reason: string, actorId?: string) {
    const existing = await this.prisma.enterpriseLicence.findUnique({ where: { id: licenceId } });
    if (!existing) throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    if (existing.status === 'REVOKED') {
      throw new BadRequestException('Licence is already revoked.');
    }

    const updated = await this.prisma.enterpriseLicence.update({
      where: { id: licenceId },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        revocationReason: reason,
      },
    });

    await this.prisma.licenceDeployment.updateMany({
      where: { licenceId, status: { in: ['ACTIVE', 'STALE'] } },
      data: { status: 'BLOCKED', deactivatedAt: new Date() },
    });

    await this.auditService?.record({
      licenceId: updated.id,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_REVOKED,
      actorType: actorId ? 'ADMIN' : 'SYSTEM',
      actorId,
      details: { reason },
    });

    return this.serializeLicence(updated);
  }

  async exportOfflineBundle(
    licenceId: string,
    expectedOrganisationId?: string,
    actorId?: string,
  ): Promise<SignedLicenceBundle> {
    const licence = await this.prisma.enterpriseLicence.findUnique({
      where: { id: licenceId },
      include: { signingKey: true },
    });

    if (!licence) {
      throw new NotFoundException(`Enterprise licence '${licenceId}' not found.`);
    }
    if (expectedOrganisationId && licence.organisationId !== expectedOrganisationId) {
      throw new ForbiddenException('Access denied to licence bundle belonging to another organisation.');
    }
    if (expectedOrganisationId && !licence.isOfflineVerificationAllowed) {
      throw new ForbiddenException('Offline licence bundle export is not enabled for this licence tier.');
    }
    if (licence.status === 'REVOKED' || licence.signingKey.status === 'REVOKED') {
      throw new BadRequestException('Cannot export an offline bundle for a revoked licence or revoked signing key.');
    }

    const bundle: SignedLicenceBundle = {
      formatVersion: '1.0',
      exportedAt: new Date().toISOString(),
      licenceKey: licence.licenceKey,
      signingKeyId: licence.signingKey.keyId,
      algorithm: 'ED25519',
      publicKeyPem: licence.signingKey.publicKeyPem,
      payload: licence.signedPayloadJson as unknown as CanonicalLicencePayload,
      payloadHash: licence.payloadHash,
      digitalSignature: licence.digitalSignature,
    };

    await this.auditService?.record({
      licenceId: licence.id,
      organisationId: licence.organisationId,
      action: LICENCE_AUDIT_ACTIONS.LICENCE_BUNDLE_EXPORTED,
      actorType: expectedOrganisationId ? 'USER' : 'ADMIN',
      actorId,
      details: { signingKeyId: licence.signingKey.keyId },
    });

    return bundle;
  }

  async getAdminOverview() {
    const now = new Date();
    const soon = new Date(
      now.getTime() + LICENCE_DEFAULTS.EXPIRY_WARNING_DAYS * 24 * 60 * 60 * 1000,
    );

    const [
      totalLicences,
      activeLicences,
      suspendedLicences,
      revokedLicences,
      expiringWithin30Days,
      activeDeployments,
      activeSigningKeys,
    ] = await Promise.all([
      this.prisma.enterpriseLicence.count(),
      this.prisma.enterpriseLicence.count({ where: { status: 'ACTIVE' } }),
      this.prisma.enterpriseLicence.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.enterpriseLicence.count({ where: { status: 'REVOKED' } }),
      this.prisma.enterpriseLicence.count({
        where: { status: 'ACTIVE', expiryDate: { gte: now, lte: soon } },
      }),
      this.prisma.licenceDeployment.count({ where: { status: 'ACTIVE' } }),
      this.prisma.licenceSigningKey.count({ where: { status: 'ACTIVE' } }),
    ]);

    return {
      totalLicences,
      activeLicences,
      suspendedLicences,
      revokedLicences,
      expiringWithin30Days,
      activeDeployments,
      activeSigningKeys,
    };
  }

  buildCanonicalPayload(params: {
    licenceKey: string;
    organisationId: string;
    customerLegalName: string;
    licenceType: EnterpriseLicenceType;
    contractReference: string | null;
    startDate: Date;
    expiryDate: Date;
    gracePeriodDays: number;
    maxSeats: number;
    maxDeployments: number;
    maxMonthlyExecutions: bigint;
    maxConcurrency: number;
    authorizedEnvironments: string[];
    isOfflineVerificationAllowed: boolean;
    entitlements: Array<{ featureKey: string; isEnabled: boolean; quotaLimit: bigint | null }>;
  }): CanonicalLicencePayload {
    return {
      version: '1.0',
      licenceKey: params.licenceKey,
      organisationId: params.organisationId,
      customerLegalName: params.customerLegalName,
      licenceType: params.licenceType,
      contractReference: params.contractReference,
      startDate: params.startDate.toISOString(),
      expiryDate: params.expiryDate.toISOString(),
      gracePeriodDays: params.gracePeriodDays,
      maxSeats: params.maxSeats,
      maxDeployments: params.maxDeployments,
      maxMonthlyExecutions: params.maxMonthlyExecutions.toString(),
      maxConcurrency: params.maxConcurrency,
      authorizedEnvironments: [...params.authorizedEnvironments].sort(),
      isOfflineVerificationAllowed: params.isOfflineVerificationAllowed,
      entitlements: [...params.entitlements]
        .sort((a, b) => a.featureKey.localeCompare(b.featureKey))
        .map((e) => ({
          featureKey: e.featureKey,
          isEnabled: e.isEnabled,
          quotaLimit: e.quotaLimit !== null && e.quotaLimit !== undefined ? e.quotaLimit.toString() : null,
        })),
    };
  }

  serializeLicence(licence: any) {
    return {
      ...licence,
      maxMonthlyExecutions:
        typeof licence.maxMonthlyExecutions === 'bigint'
          ? licence.maxMonthlyExecutions.toString()
          : licence.maxMonthlyExecutions,
      entitlements: Array.isArray(licence.entitlements)
        ? licence.entitlements.map((e: any) => ({
            ...e,
            quotaLimit: typeof e.quotaLimit === 'bigint' ? e.quotaLimit.toString() : e.quotaLimit,
          }))
        : licence.entitlements,
      deployments: Array.isArray(licence.deployments)
        ? licence.deployments.map((d: any) => ({
            ...d,
            monthlyExecutionsReported:
              typeof d.monthlyExecutionsReported === 'bigint'
                ? d.monthlyExecutionsReported.toString()
                : d.monthlyExecutionsReported,
          }))
        : licence.deployments,
    };
  }
}
