// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 8: LICENCE ACTIVATION, HEARTBEAT & VERIFICATION
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import {
  EnterpriseLicenceStatus,
  LICENCE_AUDIT_ACTIONS,
  LicenceComplianceStatus,
  LicenceHeartbeatResult,
  LicenceVerificationResult,
  SignedLicenceBundle,
} from '@flowreach/shared';
import { PrismaService } from '../../../prisma/prisma.service';
import { ActivateDeploymentDto, SubmitHeartbeatDto } from '../dto/enterprise-licensing.dto';
import { LicenceCryptoService } from './licence-crypto.service';
import { LicenceAuditService } from './licence-audit.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class LicenceActivationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: LicenceCryptoService,
    @Optional() private readonly auditService?: LicenceAuditService,
  ) {}

  async verifyLicenceKey(
    licenceKey: string,
    expectedOrganisationId?: string,
    actorId?: string,
  ): Promise<LicenceVerificationResult> {
    const licence = await this.prisma.enterpriseLicence.findUnique({
      where: { licenceKey },
      include: { signingKey: true },
    });

    if (!licence) {
      return {
        valid: false,
        effectiveStatus: 'EXPIRED',
        complianceStatus: 'NON_COMPLIANT',
        signatureValid: false,
        payloadHashValid: false,
        signingKeyStatus: 'UNKNOWN',
        inGracePeriod: false,
        daysUntilExpiry: 0,
        graceDaysRemaining: 0,
        reasons: ['Licence key not found.'],
        licenceKey,
      };
    }

    if (expectedOrganisationId && licence.organisationId !== expectedOrganisationId) {
      throw new ForbiddenException('Access denied to verify a licence owned by another organisation.');
    }

    const { payloadHashValid, signatureValid } = this.cryptoService.verifySignatureOffline(
      licence.signedPayloadJson as Record<string, any>,
      licence.payloadHash,
      licence.digitalSignature,
      licence.signingKey.publicKeyPem,
    );

    const temporal = this.evaluateTemporalStatus(
      licence.status as EnterpriseLicenceStatus,
      licence.startDate,
      licence.expiryDate,
      licence.gracePeriodDays,
    );

    const reasons = [...temporal.reasons];
    if (!payloadHashValid) reasons.push('Signed licence payload SHA-256 hash mismatch (possible tampering).');
    if (!signatureValid) reasons.push('Ed25519 digital signature verification failed.');
    if (licence.signingKey.status === 'REVOKED') {
      reasons.push(`Signing key '${licence.signingKey.keyId}' has been revoked.`);
    }

    const valid =
      payloadHashValid &&
      signatureValid &&
      licence.signingKey.status !== 'REVOKED' &&
      (temporal.effectiveStatus === 'ACTIVE' || temporal.effectiveStatus === 'GRACE_PERIOD');

    const complianceStatus: LicenceComplianceStatus = !valid
      ? 'NON_COMPLIANT'
      : temporal.inGracePeriod
        ? 'GRACE_PERIOD'
        : 'COMPLIANT';

    await this.auditService?.record({
      licenceId: licence.id,
      organisationId: licence.organisationId,
      action: LICENCE_AUDIT_ACTIONS.VERIFICATION_CHECKED,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      details: { valid, effectiveStatus: temporal.effectiveStatus, complianceStatus },
    });

    return {
      valid,
      effectiveStatus: temporal.effectiveStatus,
      complianceStatus,
      signatureValid,
      payloadHashValid,
      signingKeyStatus: licence.signingKey.status as any,
      inGracePeriod: temporal.inGracePeriod,
      daysUntilExpiry: temporal.daysUntilExpiry,
      graceDaysRemaining: temporal.graceDaysRemaining,
      reasons,
      licenceKey: licence.licenceKey,
      organisationId: licence.organisationId,
    };
  }

  verifyOfflineBundle(
    bundle: SignedLicenceBundle,
    trustedPublicKeyPem?: string,
  ): LicenceVerificationResult {
    if (!bundle || !bundle.payload || !bundle.digitalSignature || !bundle.payloadHash) {
      return {
        valid: false,
        effectiveStatus: 'EXPIRED',
        complianceStatus: 'NON_COMPLIANT',
        signatureValid: false,
        payloadHashValid: false,
        signingKeyStatus: 'UNKNOWN',
        inGracePeriod: false,
        daysUntilExpiry: 0,
        graceDaysRemaining: 0,
        reasons: ['Malformed offline signed licence bundle.'],
        licenceKey: bundle?.licenceKey || 'UNKNOWN',
      };
    }

    const verificationKeyPem = trustedPublicKeyPem?.trim() || bundle.publicKeyPem;
    const { payloadHashValid, signatureValid } = this.cryptoService.verifySignatureOffline(
      bundle.payload,
      bundle.payloadHash,
      bundle.digitalSignature,
      verificationKeyPem,
    );

    const startDate = new Date(bundle.payload.startDate);
    const expiryDate = new Date(bundle.payload.expiryDate);
    const temporal = this.evaluateTemporalStatus(
      'ACTIVE',
      startDate,
      expiryDate,
      bundle.payload.gracePeriodDays ?? 14,
    );

    const reasons = [...temporal.reasons];
    if (!bundle.payload.isOfflineVerificationAllowed) {
      reasons.push('Offline verification is disabled for this licence.');
    }
    if (!payloadHashValid) reasons.push('Payload hash integrity check failed.');
    if (!signatureValid) reasons.push('Ed25519 signature invalid for supplied public key.');

    const valid =
      Boolean(bundle.payload.isOfflineVerificationAllowed) &&
      payloadHashValid &&
      signatureValid &&
      (temporal.effectiveStatus === 'ACTIVE' || temporal.effectiveStatus === 'GRACE_PERIOD');

    return {
      valid,
      effectiveStatus: temporal.effectiveStatus,
      complianceStatus: !valid
        ? 'NON_COMPLIANT'
        : temporal.inGracePeriod
          ? 'GRACE_PERIOD'
          : 'COMPLIANT',
      signatureValid,
      payloadHashValid,
      signingKeyStatus: 'ACTIVE',
      inGracePeriod: temporal.inGracePeriod,
      daysUntilExpiry: temporal.daysUntilExpiry,
      graceDaysRemaining: temporal.graceDaysRemaining,
      reasons,
      licenceKey: bundle.payload.licenceKey,
      organisationId: bundle.payload.organisationId,
    };
  }

  async activateDeployment(
    dto: ActivateDeploymentDto,
    expectedOrganisationId?: string,
    actorId?: string,
    ipAddress?: string,
  ) {
    const verification = await this.verifyLicenceKey(
      dto.licenceKey,
      expectedOrganisationId,
      actorId,
    );
    if (!verification.valid) {
      throw new BadRequestException(
        `Cannot activate deployment: ${verification.reasons.join(' ')}`,
      );
    }

    const licence = await this.prisma.enterpriseLicence.findUnique({
      where: { licenceKey: dto.licenceKey },
    });
    if (!licence) {
      throw new NotFoundException('Enterprise licence not found.');
    }

    if (!licence.authorizedEnvironments.includes(dto.environmentType)) {
      throw new ForbiddenException(
        `Environment '${dto.environmentType}' is not authorized by this licence (allowed: ${licence.authorizedEnvironments.join(', ')}).`,
      );
    }

    const fingerprint = this.cryptoService.computeNodeFingerprint({
      nodeFingerprint: dto.nodeFingerprint,
      hostname: dto.hostname,
      cpuCores: dto.cpuCores,
      macHash: dto.macHash,
      environmentType: dto.environmentType,
    });

    const existingDeployment = await this.prisma.licenceDeployment.findUnique({
      where: {
        licenceId_nodeFingerprint: {
          licenceId: licence.id,
          nodeFingerprint: fingerprint,
        },
      },
    });

    if (!existingDeployment || existingDeployment.status === 'DEACTIVATED') {
      const activeCount = await this.prisma.licenceDeployment.count({
        where: { licenceId: licence.id, status: { in: ['ACTIVE', 'STALE'] } },
      });
      if (activeCount >= licence.maxDeployments) {
        throw new ForbiddenException(
          `Maximum authorized deployments reached (${activeCount}/${licence.maxDeployments}). Deactivate an existing node before activating a new node.`,
        );
      }
    }

    const now = new Date();
    const deployment = await this.prisma.licenceDeployment.upsert({
      where: {
        licenceId_nodeFingerprint: {
          licenceId: licence.id,
          nodeFingerprint: fingerprint,
        },
      },
      create: {
        licenceId: licence.id,
        organisationId: licence.organisationId,
        deploymentName: dto.deploymentName,
        nodeFingerprint: fingerprint,
        environmentType: dto.environmentType,
        hostname: dto.hostname ?? null,
        ipAddress: ipAddress ?? null,
        appVersion: dto.appVersion ?? null,
        status: 'ACTIVE',
        activatedAt: now,
        lastHeartbeatAt: now,
      },
      update: {
        deploymentName: dto.deploymentName,
        environmentType: dto.environmentType,
        hostname: dto.hostname ?? existingDeployment?.hostname ?? null,
        ipAddress: ipAddress ?? existingDeployment?.ipAddress ?? null,
        appVersion: dto.appVersion ?? existingDeployment?.appVersion ?? null,
        status: 'ACTIVE',
        deactivatedAt: null,
        lastHeartbeatAt: now,
      },
    });

    await this.auditService?.record({
      licenceId: licence.id,
      organisationId: licence.organisationId,
      action: LICENCE_AUDIT_ACTIONS.DEPLOYMENT_ACTIVATED,
      actorType: actorId ? 'USER' : 'NODE',
      actorId,
      ipAddress,
      details: {
        deploymentId: deployment.id,
        deploymentName: deployment.deploymentName,
        nodeFingerprint: deployment.nodeFingerprint,
        environmentType: deployment.environmentType,
      },
    });

    return this.serializeDeployment(deployment);
  }

  async recordHeartbeat(
    dto: SubmitHeartbeatDto,
    ipAddress?: string,
    expectedOrganisationId?: string,
  ): Promise<LicenceHeartbeatResult> {
    const verification = await this.verifyLicenceKey(dto.licenceKey, expectedOrganisationId);

    const licence = await this.prisma.enterpriseLicence.findUnique({
      where: { licenceKey: dto.licenceKey },
    });
    if (!licence) {
      throw new NotFoundException(`Licence '${dto.licenceKey}' not found.`);
    }

    const deployment = await this.prisma.licenceDeployment.findUnique({
      where: {
        licenceId_nodeFingerprint: {
          licenceId: licence.id,
          nodeFingerprint: dto.nodeFingerprint,
        },
      },
    });
    if (!deployment) {
      throw new NotFoundException(
        `Deployment with fingerprint '${dto.nodeFingerprint}' is not registered under licence '${dto.licenceKey}'.`,
      );
    }
    if (deployment.status === 'DEACTIVATED' || deployment.status === 'BLOCKED') {
      throw new ForbiddenException(
        `Deployment is ${deployment.status} and cannot emit heartbeats.`,
      );
    }

    const seatsReported = dto.activeSeatsReported ?? deployment.activeSeatsReported;
    const executionsReported = BigInt(
      dto.monthlyExecutionsReported ?? deployment.monthlyExecutionsReported,
    );

    const seatsExceeded = seatsReported > licence.maxSeats;
    const executionsExceeded = executionsReported > licence.maxMonthlyExecutions;

    const warnings: string[] = [...verification.reasons];
    if (seatsExceeded) {
      warnings.push(`Reported seats (${seatsReported}) exceeds licensed max (${licence.maxSeats}).`);
    }
    if (executionsExceeded) {
      warnings.push(
        `Reported monthly executions (${executionsReported.toString()}) exceeds licensed max (${licence.maxMonthlyExecutions.toString()}).`,
      );
    }

    let complianceStatus: LicenceComplianceStatus = verification.complianceStatus;
    if (verification.valid && (seatsExceeded || executionsExceeded)) {
      complianceStatus = 'OVER_QUOTA';
    }

    await this.prisma.licenceDeployment.update({
      where: { id: deployment.id },
      data: {
        lastHeartbeatAt: new Date(),
        activeSeatsReported: seatsReported,
        monthlyExecutionsReported: executionsReported,
        appVersion: dto.appVersion ?? deployment.appVersion,
        ipAddress: ipAddress ?? deployment.ipAddress,
        heartbeatPayload: {
          ...(dto.telemetry || {}),
          complianceStatus,
          seatsExceeded,
          executionsExceeded,
          reportedAt: new Date().toISOString(),
        },
      },
    });

    await this.auditService?.record({
      licenceId: licence.id,
      organisationId: licence.organisationId,
      action: LICENCE_AUDIT_ACTIONS.HEARTBEAT_RECORDED,
      actorType: 'NODE',
      actorId: dto.nodeFingerprint,
      ipAddress,
      details: {
        complianceStatus,
        seatsReported,
        executionsReported: executionsReported.toString(),
      },
    });

    return {
      accepted: verification.valid,
      complianceStatus,
      effectiveLicenceStatus: verification.effectiveStatus,
      seatUsage: {
        reported: seatsReported,
        max: licence.maxSeats,
        exceeded: seatsExceeded,
      },
      executionUsage: {
        reported: executionsReported.toString(),
        max: licence.maxMonthlyExecutions.toString(),
        exceeded: executionsExceeded,
      },
      warnings,
      serverTime: new Date().toISOString(),
    };
  }

  async deactivateDeployment(
    deploymentId: string,
    expectedOrganisationId: string | null,
    actorId?: string,
    ipAddress?: string,
  ) {
    const deployment = await this.prisma.licenceDeployment.findUnique({
      where: { id: deploymentId },
    });
    if (!deployment) {
      throw new NotFoundException(`Deployment '${deploymentId}' not found.`);
    }
    if (expectedOrganisationId && deployment.organisationId !== expectedOrganisationId) {
      throw new ForbiddenException('Access denied to deployment owned by another organisation.');
    }

    const updated = await this.prisma.licenceDeployment.update({
      where: { id: deploymentId },
      data: {
        status: 'DEACTIVATED',
        deactivatedAt: new Date(),
      },
    });

    await this.auditService?.record({
      licenceId: updated.licenceId,
      organisationId: updated.organisationId,
      action: LICENCE_AUDIT_ACTIONS.DEPLOYMENT_DEACTIVATED,
      actorType: expectedOrganisationId ? 'USER' : 'ADMIN',
      actorId,
      ipAddress,
      details: {
        deploymentId: updated.id,
        nodeFingerprint: updated.nodeFingerprint,
      },
    });

    return this.serializeDeployment(updated);
  }

  async listDeployments(filters?: {
    organisationId?: string;
    licenceId?: string;
    status?: string;
  }) {
    const where: any = {};
    if (filters?.organisationId) where.organisationId = filters.organisationId;
    if (filters?.licenceId) where.licenceId = filters.licenceId;
    if (filters?.status) where.status = filters.status;

    const rows = await this.prisma.licenceDeployment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        licence: { select: { licenceKey: true, licenceType: true, status: true } },
        organisation: { select: { id: true, name: true, slug: true } },
      },
    });

    return rows.map((r) => this.serializeDeployment(r));
  }

  private evaluateTemporalStatus(
    storedStatus: EnterpriseLicenceStatus,
    startDate: Date,
    expiryDate: Date,
    gracePeriodDays: number,
  ): {
    effectiveStatus: EnterpriseLicenceStatus;
    inGracePeriod: boolean;
    daysUntilExpiry: number;
    graceDaysRemaining: number;
    reasons: string[];
  } {
    const now = new Date();
    const reasons: string[] = [];

    if (storedStatus === 'REVOKED') {
      return {
        effectiveStatus: 'REVOKED',
        inGracePeriod: false,
        daysUntilExpiry: 0,
        graceDaysRemaining: 0,
        reasons: ['Licence has been permanently revoked.'],
      };
    }

    if (storedStatus === 'SUSPENDED') {
      return {
        effectiveStatus: 'SUSPENDED',
        inGracePeriod: false,
        daysUntilExpiry: Math.max(0, Math.ceil((expiryDate.getTime() - now.getTime()) / MS_PER_DAY)),
        graceDaysRemaining: 0,
        reasons: ['Licence is currently suspended.'],
      };
    }

    if (now < startDate) {
      return {
        effectiveStatus: 'DRAFT',
        inGracePeriod: false,
        daysUntilExpiry: Math.ceil((expiryDate.getTime() - now.getTime()) / MS_PER_DAY),
        graceDaysRemaining: gracePeriodDays,
        reasons: ['Licence validity window has not started yet.'],
      };
    }

    if (now <= expiryDate) {
      return {
        effectiveStatus: 'ACTIVE',
        inGracePeriod: false,
        daysUntilExpiry: Math.ceil((expiryDate.getTime() - now.getTime()) / MS_PER_DAY),
        graceDaysRemaining: gracePeriodDays,
        reasons,
      };
    }

    const graceEnd = new Date(expiryDate.getTime() + Math.max(0, gracePeriodDays) * MS_PER_DAY);
    if (now <= graceEnd) {
      const graceDaysRemaining = Math.ceil((graceEnd.getTime() - now.getTime()) / MS_PER_DAY);
      reasons.push(`Licence expired on ${expiryDate.toISOString().slice(0, 10)}; operating in ${graceDaysRemaining}-day grace period.`);
      return {
        effectiveStatus: 'GRACE_PERIOD',
        inGracePeriod: true,
        daysUntilExpiry: 0,
        graceDaysRemaining,
        reasons,
      };
    }

    reasons.push(`Licence expired on ${expiryDate.toISOString().slice(0, 10)} and grace period has elapsed.`);
    return {
      effectiveStatus: 'EXPIRED',
      inGracePeriod: false,
      daysUntilExpiry: 0,
      graceDaysRemaining: 0,
      reasons,
    };
  }

  private serializeDeployment(d: any) {
    return {
      ...d,
      monthlyExecutionsReported:
        typeof d.monthlyExecutionsReported === 'bigint'
          ? d.monthlyExecutionsReported.toString()
          : d.monthlyExecutionsReported,
    };
  }
}
