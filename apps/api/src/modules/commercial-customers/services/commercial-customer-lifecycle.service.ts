import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import {
  COMMERCIAL_LIFECYCLE_STATUS,
  VALID_LIFECYCLE_TRANSITIONS,
  COMMERCIAL_EVENT_NAMES,
  RoleCode,
} from '@flowreach/shared';
import {
  CreateCommercialProfileDto,
  UpdateCommercialProfileDto,
  TransitionLifecycleDto,
  TransferOwnershipDto,
} from '../dto/commercial-customer.dto';

@Injectable()
export class CommercialCustomerLifecycleService {
  private readonly logger = new Logger(CommercialCustomerLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Retrieves the Commercial Customer Profile for an organisation.
   */
  async getProfile(organisationId: string) {
    const profile = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      throw new NotFoundException(
        `Commercial customer profile not found for organisation '${organisationId}'.`,
      );
    }

    return profile;
  }

  /**
   * Creates a new Commercial Customer Profile for an organisation.
   */
  async createProfile(
    organisationId: string,
    dto: CreateCommercialProfileDto,
    userId?: string,
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });

    if (!org) {
      throw new NotFoundException(`Organisation '${organisationId}' not found.`);
    }

    const existing = await this.prisma.commercialCustomerProfile.findUnique({
      where: { organisationId },
    });

    if (existing) {
      throw new ConflictException(
        `Commercial customer profile already exists for organisation '${organisationId}'.`,
      );
    }

    const profile = await this.prisma.commercialCustomerProfile.create({
      data: {
        organisationId,
        companyLegalName: dto.companyLegalName,
        tradingName: dto.tradingName || null,
        businessRegistrationNumber: dto.businessRegistrationNumber || null,
        taxIdentificationNumber: dto.taxIdentificationNumber || null,
        vatNumber: dto.vatNumber || null,
        billingEmail: dto.billingEmail,
        billingContactName: dto.billingContactName,
        billingContactPhone: dto.billingContactPhone || null,
        billingAddressLine1: dto.billingAddressLine1,
        billingAddressLine2: dto.billingAddressLine2 || null,
        city: dto.city,
        state: dto.state || null,
        postalCode: dto.postalCode || null,
        countryCode: dto.countryCode || org.countryCode || 'NG',
        preferredCurrency: dto.preferredCurrency || org.currency || 'USD',
        preferredInvoiceLanguage: dto.preferredInvoiceLanguage || 'en',
        businessCategory: dto.businessCategory || null,
        customerClassification: dto.customerClassification || 'standard',
        lifecycleStatus: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
        onboardingStage: 5,
        verificationStatus: 'PENDING',
      },
    });

    // Record initial lifecycle audit
    await this.prisma.customerLifecycleAudit.create({
      data: {
        organisationId,
        actorUserId: userId || null,
        actorType: userId ? 'user' : 'system',
        fromState: null,
        toState: COMMERCIAL_LIFECYCLE_STATUS.ONBOARDING,
        triggerReason: 'Commercial customer profile registered during onboarding',
        metadata: { profileId: profile.id },
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialCustomerProfile',
      resourceId: profile.id,
      details: { companyLegalName: profile.companyLegalName },
    });

    return profile;
  }

  /**
   * Updates an existing Commercial Customer Profile.
   */
  async updateProfile(
    organisationId: string,
    dto: UpdateCommercialProfileDto,
    userId?: string,
  ) {
    const profile = await this.getProfile(organisationId);

    const updated = await this.prisma.commercialCustomerProfile.update({
      where: { organisationId },
      data: {
        ...dto,
        updatedAt: new Date(),
      },
    });

    await this.auditService.log({
      organisationId,
      userId,
      action: 'organisation.updated' as any,
      resource: 'CommercialCustomerProfile',
      resourceId: profile.id,
      details: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  /**
   * Deterministically transitions the commercial lifecycle state with validation.
   */
  async transitionState(
    organisationId: string,
    dto: TransitionLifecycleDto,
    actor?: {
      userId?: string;
      actorType?: string;
      ipAddress?: string;
      userAgent?: string;
    },
  ) {
    const profile = await this.getProfile(organisationId);
    const currentState = profile.lifecycleStatus;
    const targetState = dto.toState;

    if (currentState === targetState) {
      return profile;
    }

    const validNextStates = VALID_LIFECYCLE_TRANSITIONS[currentState] || [];
    if (!validNextStates.includes(targetState)) {
      throw new BadRequestException(
        `Invalid lifecycle transition from '${currentState}' to '${targetState}'. Permitted transitions: [${validNextStates.join(', ')}]`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updateData: any = {
        lifecycleStatus: targetState,
        updatedAt: new Date(),
      };

      if (targetState === COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED) {
        updateData.suspendedAt = new Date();
        updateData.suspensionReason = dto.triggerReason;
      } else if (
        currentState === COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED &&
        targetState === COMMERCIAL_LIFECYCLE_STATUS.ACTIVE
      ) {
        updateData.reactivatedAt = new Date();
      } else if (targetState === COMMERCIAL_LIFECYCLE_STATUS.DEACTIVATION_PENDING) {
        updateData.decommissionRequestedAt = new Date();
      } else if (targetState === COMMERCIAL_LIFECYCLE_STATUS.DECOMMISSIONED) {
        updateData.decommissionedAt = new Date();
      }

      const p = await tx.commercialCustomerProfile.update({
        where: { organisationId },
        data: updateData,
      });

      // Write immutable audit entry
      await tx.customerLifecycleAudit.create({
        data: {
          organisationId,
          actorUserId: actor?.userId || null,
          actorType: actor?.actorType || (actor?.userId ? 'user' : 'system'),
          fromState: currentState,
          toState: targetState,
          triggerReason: dto.triggerReason,
          metadata: dto.metadata || {},
          ipAddress: actor?.ipAddress || null,
          userAgent: actor?.userAgent || null,
        },
      });

      return p;
    });

    this.logger.log(
      `Transitioned organisation '${organisationId}' lifecycle: ${currentState} -> ${targetState} (Reason: ${dto.triggerReason})`,
    );

    return updated;
  }

  /**
   * Suspends an account safely, preserving subscriptions, invoices, and workflows.
   */
  async suspendAccount(organisationId: string, reason: string, actorId?: string) {
    return this.transitionState(
      organisationId,
      {
        toState: COMMERCIAL_LIFECYCLE_STATUS.SUSPENDED,
        triggerReason: reason,
        metadata: { initiatedBy: actorId },
      },
      { userId: actorId, actorType: actorId ? 'admin' : 'system' },
    );
  }

  /**
   * Reactivates a suspended account.
   */
  async reactivateAccount(organisationId: string, reason: string, actorId?: string) {
    return this.transitionState(
      organisationId,
      {
        toState: COMMERCIAL_LIFECYCLE_STATUS.ACTIVE,
        triggerReason: reason,
        metadata: { initiatedBy: actorId },
      },
      { userId: actorId, actorType: actorId ? 'admin' : 'system' },
    );
  }

  /**
   * Requests account decommissioning (safe pre-decommission phase).
   */
  async requestDecommission(organisationId: string, reason: string, actorId?: string) {
    return this.transitionState(
      organisationId,
      {
        toState: COMMERCIAL_LIFECYCLE_STATUS.DEACTIVATION_PENDING,
        triggerReason: reason,
        metadata: { initiatedBy: actorId },
      },
      { userId: actorId, actorType: actorId ? 'user' : 'system' },
    );
  }

  /**
   * Retrieves the immutable lifecycle transition history for an organisation.
   */
  async getLifecycleAuditHistory(organisationId: string) {
    return this.prisma.customerLifecycleAudit.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Transfers organisation ownership safely with explicit confirmation.
   */
  async transferOwnership(
    organisationId: string,
    currentOwnerId: string,
    dto: TransferOwnershipDto,
  ) {
    // 1. Verify current caller is indeed the active owner
    const ownerRole = await this.prisma.role.findFirst({
      where: { code: RoleCode.ORG_OWNER },
    });

    if (!ownerRole) {
      throw new BadRequestException('ORG_OWNER system role not configured.');
    }

    const currentOwnerAssignment = await this.prisma.userRole.findFirst({
      where: {
        organisationId,
        userId: currentOwnerId,
        roleId: ownerRole.id,
      },
    });

    if (!currentOwnerAssignment) {
      throw new ForbiddenException(
        'Only the current authorized Organisation Owner can initiate an ownership transfer.',
      );
    }

    // 2. Verify target user is an active member of this organisation
    const targetMember = await this.prisma.organisationMember.findFirst({
      where: {
        organisationId,
        userId: dto.newOwnerUserId,
        status: 'active',
      },
    });

    if (!targetMember) {
      throw new BadRequestException(
        `Target user '${dto.newOwnerUserId}' is not an active member of this organisation.`,
      );
    }

    // 3. Prevent transferring to self
    if (currentOwnerId === dto.newOwnerUserId) {
      throw new BadRequestException('Cannot transfer ownership to the current owner.');
    }

    // 4. Verify confirmation code (must match 'CONFIRM-TRANSFER')
    if (dto.confirmationCode !== 'CONFIRM-TRANSFER') {
      throw new BadRequestException(
        'Invalid confirmation code. Please enter CONFIRM-TRANSFER to authorize this permanent change.',
      );
    }

    // 5. Execute atomic role transfer
    await this.prisma.$transaction(async (tx) => {
      // Find or assign ORG_ADMIN role for previous owner so they remain admin
      let adminRole = await tx.role.findFirst({
        where: { code: RoleCode.ORG_ADMIN },
      });

      if (!adminRole) {
        adminRole = await tx.role.create({
          data: {
            name: 'Organisation Administrator',
            code: RoleCode.ORG_ADMIN,
            description: 'Administrative management access',
            isSystemRole: true,
          },
        });
      }

      // Reassign previous owner to ORG_ADMIN
      await tx.userRole.deleteMany({
        where: {
          organisationId,
          userId: currentOwnerId,
          roleId: ownerRole.id,
        },
      });

      await tx.userRole.create({
        data: {
          organisationId,
          userId: currentOwnerId,
          roleId: adminRole.id,
        },
      });

      // Remove existing roles for new owner and assign ORG_OWNER
      await tx.userRole.deleteMany({
        where: {
          organisationId,
          userId: dto.newOwnerUserId,
        },
      });

      await tx.userRole.create({
        data: {
          organisationId,
          userId: dto.newOwnerUserId,
          roleId: ownerRole.id,
        },
      });
    });

    await this.auditService.log({
      organisationId,
      userId: currentOwnerId,
      action: 'organisation.updated' as any,
      resource: 'Organisation',
      resourceId: organisationId,
      details: {
        previousOwnerId: currentOwnerId,
        newOwnerId: dto.newOwnerUserId,
        transferReason: dto.transferReason,
      },
    });

    this.logger.log(
      `Ownership of organisation '${organisationId}' transferred from '${currentOwnerId}' to '${dto.newOwnerUserId}'`,
    );

    return {
      organisationId,
      previousOwnerId: currentOwnerId,
      newOwnerId: dto.newOwnerUserId,
      transferredAt: new Date(),
      status: 'TRANSFERRED',
    };
  }
}
