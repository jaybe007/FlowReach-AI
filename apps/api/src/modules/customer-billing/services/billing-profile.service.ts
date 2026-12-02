// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 6: BILLING PROFILE & CONTACTS SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  UpdateBillingProfileDto,
  CreateBillingContactDto,
  UpdateBillingContactDto,
} from '../dto/customer-billing.dto';
import { BILLING_AUDIT_ACTION } from '@flowreach/shared';

@Injectable()
export class BillingProfileService {
  private readonly logger = new Logger(BillingProfileService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieves the customer billing profile for the given organisation.
   * If not yet created, seeds a default profile using the organisation's primary details.
   */
  async getProfile(organisationId: string) {
    let profile = await this.prisma.billingProfile.findUnique({
      where: { organisationId },
    });

    if (!profile) {
      const org = await this.prisma.organisation.findUnique({
        where: { id: organisationId },
        include: {
          members: {
            include: { user: true },
            take: 1,
          },
        },
      });

      if (!org) {
        throw new NotFoundException(`Organisation with ID ${organisationId} not found`);
      }

      const defaultEmail = org.members[0]?.user?.email || 'billing@customer.local';
      profile = await this.prisma.billingProfile.create({
        data: {
          organisationId,
          legalName: org.name,
          displayName: org.name,
          billingEmail: defaultEmail,
          country: 'US',
          currency: 'USD',
          metadata: {},
        },
      });
      this.logger.log(`Initialized default billing profile for org ${organisationId}`);
    }

    return profile;
  }

  /**
   * Upserts the organisation's billing profile.
   */
  async upsertProfile(
    organisationId: string,
    dto: UpdateBillingProfileDto,
    actorId?: string,
  ) {
    const org = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
    });
    if (!org) {
      throw new NotFoundException(`Organisation with ID ${organisationId} not found`);
    }

    const previousProfile = await this.prisma.billingProfile.findUnique({
      where: { organisationId },
    });

    const profile = await this.prisma.billingProfile.upsert({
      where: { organisationId },
      update: {
        legalName: dto.legalName,
        displayName: dto.displayName,
        billingEmail: dto.billingEmail,
        billingPhone: dto.billingPhone,
        addressLine1: dto.addressLine1,
        addressLine2: dto.addressLine2,
        city: dto.city,
        stateOrRegion: dto.stateOrRegion,
        postalCode: dto.postalCode,
        country: dto.country,
        taxId: dto.taxId,
        taxType: dto.taxType,
        purchaseOrderRef: dto.purchaseOrderRef,
        currency: dto.currency || 'USD',
        metadata: dto.metadata || {},
      },
      create: {
        organisationId,
        legalName: dto.legalName || org.name,
        displayName: dto.displayName || org.name,
        billingEmail: dto.billingEmail,
        billingPhone: dto.billingPhone,
        addressLine1: dto.addressLine1,
        addressLine2: dto.addressLine2,
        city: dto.city,
        stateOrRegion: dto.stateOrRegion,
        postalCode: dto.postalCode,
        country: dto.country,
        taxId: dto.taxId,
        taxType: dto.taxType,
        purchaseOrderRef: dto.purchaseOrderRef,
        currency: dto.currency || 'USD',
        metadata: dto.metadata || {},
      },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        action: BILLING_AUDIT_ACTION.PROFILE_UPDATED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: (previousProfile as any) || undefined,
        newState: (profile as any) || undefined,
        notes: `Billing profile updated for organisation ${org.name}`,
      },
    });

    return profile;
  }

  /**
   * Lists all designated billing contacts for an organisation.
   */
  async getContacts(organisationId: string) {
    return this.prisma.billingContact.findMany({
      where: { organisationId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
  }

  /**
   * Creates a new billing contact. If marked primary, resets primary flag on existing contacts.
   */
  async createContact(
    organisationId: string,
    dto: CreateBillingContactDto,
    actorId?: string,
  ) {
    if (dto.isPrimary) {
      await this.prisma.billingContact.updateMany({
        where: { organisationId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const contact = await this.prisma.billingContact.create({
      data: {
        organisationId,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        isPrimary: dto.isPrimary ?? false,
        roleOrTitle: dto.roleOrTitle,
        notificationTypes: dto.notificationTypes || ['invoice', 'receipt', 'payment_failed'],
      },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        action: BILLING_AUDIT_ACTION.CONTACT_CREATED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        newState: (contact as any) || undefined,
        notes: `Billing contact created: ${dto.name} (${dto.email})`,
      },
    });

    return contact;
  }

  /**
   * Updates an existing billing contact.
   */
  async updateContact(
    organisationId: string,
    contactId: string,
    dto: UpdateBillingContactDto,
    actorId?: string,
  ) {
    const existing = await this.prisma.billingContact.findFirst({
      where: { id: contactId, organisationId },
    });
    if (!existing) {
      throw new NotFoundException(`Billing contact ${contactId} not found for this organisation`);
    }

    if (dto.isPrimary) {
      await this.prisma.billingContact.updateMany({
        where: { organisationId, isPrimary: true, id: { not: contactId } },
        data: { isPrimary: false },
      });
    }

    const updated = await this.prisma.billingContact.update({
      where: { id: contactId },
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        isPrimary: dto.isPrimary,
        roleOrTitle: dto.roleOrTitle,
        notificationTypes: dto.notificationTypes,
      },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        action: BILLING_AUDIT_ACTION.CONTACT_UPDATED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: (existing as any) || undefined,
        newState: (updated as any) || undefined,
        notes: `Billing contact updated: ${contactId}`,
      },
    });

    return updated;
  }

  /**
   * Deletes a billing contact.
   */
  async deleteContact(organisationId: string, contactId: string, actorId?: string) {
    const existing = await this.prisma.billingContact.findFirst({
      where: { id: contactId, organisationId },
    });
    if (!existing) {
      throw new NotFoundException(`Billing contact ${contactId} not found for this organisation`);
    }

    await this.prisma.billingContact.delete({
      where: { id: contactId },
    });

    await this.prisma.billingAuditEvent.create({
      data: {
        organisationId,
        action: BILLING_AUDIT_ACTION.CONTACT_DELETED,
        actorId,
        actorType: actorId ? 'USER' : 'SYSTEM',
        previousState: (existing as any) || undefined,
        notes: `Billing contact deleted: ${contactId} (${existing.email})`,
      },
    });

    return { success: true, deletedContactId: contactId };
  }
}
