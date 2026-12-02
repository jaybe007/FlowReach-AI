import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  CUSTOMER_VERIFICATION_STATUS,
  COMMERCIAL_EVENT_NAMES,
  IInitiateVerificationResponse,
} from '@flowreach/shared';

@Injectable()
export class CommercialVerificationService {
  private readonly logger = new Logger(CommercialVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Generates a cryptographically secure, expiring verification token (hashed at rest).
   */
  async initiateVerification(
    organisationId: string,
    userId?: string,
  ): Promise<IInitiateVerificationResponse> {
    const profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Commercial customer profile not found for organisation '${organisationId}'.`,
      );
    }

    if (profile.verificationStatus === CUSTOMER_VERIFICATION_STATUS.VERIFIED) {
      return {
        organisationId,
        verificationStatus: CUSTOMER_VERIFICATION_STATUS.VERIFIED,
        expiresAt: new Date(),
        message: 'Organisation is already verified.',
      };
    }

    // 1. Generate 32-byte cryptographically secure random token
    const rawToken = crypto.randomBytes(32).toString('hex');

    // 2. Compute SHA-256 hash for secure at-rest persistence
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // 3. Expiration window: 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.commercialCustomerProfile.update({
      where: { organisationId },
      data: {
        verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: expiresAt,
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialVerification',
      resourceId: profile.id,
      details: { expiresAt: expiresAt.toISOString() },
    });

    this.logger.log(
      `Initiated commercial verification for org '${organisationId}' (Expires: ${expiresAt.toISOString()})`,
    );

    return {
      organisationId,
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.IN_REVIEW,
      expiresAt,
      message: 'Verification token generated. Please submit the token to complete verification.',
      token: rawToken, // Provided to caller (e.g. sent via email in production or returned for testing)
    };
  }

  /**
   * Confirms a verification token using constant-time comparison, single-use invalidation, and expiration check.
   */
  async confirmVerification(
    organisationId: string,
    token: string,
    userId?: string,
  ) {
    const profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Commercial customer profile not found for organisation '${organisationId}'.`,
      );
    }

    if (!profile.verificationTokenHash || !profile.verificationTokenExpiresAt) {
      throw new BadRequestException('No pending verification request exists for this organisation.');
    }

    // Check expiration
    if (new Date() > profile.verificationTokenExpiresAt) {
      throw new BadRequestException('Verification token has expired. Please request a new token.');
    }

    // Hash the presented raw token
    const incomingHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    // Constant-time comparison preventing timing attacks
    const storedBuffer = Buffer.from(profile.verificationTokenHash, 'hex');
    const incomingBuffer = Buffer.from(incomingHash, 'hex');

    if (
      storedBuffer.length !== incomingBuffer.length ||
      !crypto.timingSafeEqual(storedBuffer, incomingBuffer)
    ) {
      throw new BadRequestException('Invalid verification token.');
    }

    // Update to VERIFIED and invalidate token (single-use)
    const updated = await this.prisma.commercialCustomerProfile.update({
      where: { organisationId },
      data: {
        verificationStatus: CUSTOMER_VERIFICATION_STATUS.VERIFIED,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
        verifiedAt: new Date(),
        verifiedByUserId: userId || null,
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialVerification',
      resourceId: profile.id,
      details: { verifiedAt: new Date().toISOString() },
    });

    this.logger.log(`Organisation '${organisationId}' successfully verified`);

    return {
      organisationId,
      verificationStatus: CUSTOMER_VERIFICATION_STATUS.VERIFIED,
      verifiedAt: updated.verifiedAt,
      message: 'Organisation commercial identity successfully verified.',
    };
  }

  /**
   * Revokes an existing verification (administrative action).
   */
  async revokeVerification(organisationId: string, reason: string, adminUserId?: string) {
    const profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      throw new NotFoundException(`Commercial customer profile not found for org '${organisationId}'.`);
    }

    const updated = await this.prisma.commercialCustomerProfile.update({
      where: { organisationId },
      data: {
        verificationStatus: CUSTOMER_VERIFICATION_STATUS.REJECTED,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
        metadata: {
          ...((profile.metadata as Record<string, any>) || {}),
          revocationReason: reason,
          revokedBy: adminUserId,
          revokedAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      },
    });

    return updated;
  }
}
