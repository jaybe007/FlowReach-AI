// ==============================================================================
// FLOWREACH AI — PHASE 22, STAGE 9: TOKENIZED PAYMENT METHOD SERVICE
// Owner: Cloud Current International Limited
// Tagline: Discover. Connect. Automate. Grow.
// ==============================================================================

import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { AddPaymentMethodDto } from '../dto/customer-portal.dto';

const RAW_PAN_DIGIT_RUN = /\b(?:\d[ -]*?){13,19}\b/;

@Injectable()
export class CustomerPaymentMethodService {
  constructor(private readonly prisma: PrismaService) {}

  async listPaymentMethods(organisationId: string) {
    return this.prisma.customerPaymentMethod.findMany({
      where: { organisationId, status: { not: 'REVOKED' } },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async addPaymentMethod(organisationId: string, dto: AddPaymentMethodDto) {
    // PCI-DSS guardrail: never accept raw 13-19 digit PANs in tokenized fields or labels
    if (
      RAW_PAN_DIGIT_RUN.test(dto.providerMethodToken || '') ||
      (dto.label && RAW_PAN_DIGIT_RUN.test(dto.label))
    ) {
      throw new BadRequestException(
        'Raw payment card numbers (PAN) are prohibited. Supply a gateway payment method token and optional last4 digits only.',
      );
    }

    if (dto.last4 && !/^\d{4}$/.test(dto.last4)) {
      throw new BadRequestException('last4 must contain exactly 4 numeric digits.');
    }

    if (dto.expiryMonth !== undefined || dto.expiryYear !== undefined) {
      const now = new Date();
      const currentYear = now.getUTCFullYear();
      const currentMonth = now.getUTCMonth() + 1;
      const expYear = dto.expiryYear ?? currentYear;
      const expMonth = dto.expiryMonth ?? 12;
      if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
        throw new BadRequestException('Cannot register an already expired payment method.');
      }
    }

    const existing = await this.prisma.customerPaymentMethod.findUnique({
      where: {
        organisationId_provider_providerMethodToken: {
          organisationId,
          provider: dto.provider,
          providerMethodToken: dto.providerMethodToken.trim(),
        },
      },
    });
    if (existing && existing.status !== 'REVOKED') {
      throw new ConflictException(
        `This ${dto.provider} payment method token is already registered for your organisation.`,
      );
    }

    const activeCount = await this.prisma.customerPaymentMethod.count({
      where: { organisationId, status: 'ACTIVE' },
    });
    const shouldBeDefault = dto.isDefault === true || activeCount === 0;

    if (shouldBeDefault) {
      await this.prisma.customerPaymentMethod.updateMany({
        where: { organisationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    if (existing && existing.status === 'REVOKED') {
      return this.prisma.customerPaymentMethod.update({
        where: { id: existing.id },
        data: {
          methodType: dto.methodType || 'CARD',
          providerCustomerId: dto.providerCustomerId ?? null,
          label: dto.label ?? null,
          brand: dto.brand ?? null,
          last4: dto.last4 ?? null,
          expiryMonth: dto.expiryMonth ?? null,
          expiryYear: dto.expiryYear ?? null,
          bankName: dto.bankName ?? null,
          accountHolderName: dto.accountHolderName ?? null,
          currency: (dto.currency || 'USD').toUpperCase(),
          isDefault: shouldBeDefault,
          status: 'ACTIVE',
          verifiedAt: new Date(),
        },
      });
    }

    return this.prisma.customerPaymentMethod.create({
      data: {
        organisationId,
        provider: dto.provider,
        methodType: dto.methodType || 'CARD',
        providerCustomerId: dto.providerCustomerId ?? null,
        providerMethodToken: dto.providerMethodToken.trim(),
        label: dto.label ?? null,
        brand: dto.brand ?? null,
        last4: dto.last4 ?? null,
        expiryMonth: dto.expiryMonth ?? null,
        expiryYear: dto.expiryYear ?? null,
        bankName: dto.bankName ?? null,
        accountHolderName: dto.accountHolderName ?? null,
        currency: (dto.currency || 'USD').toUpperCase(),
        isDefault: shouldBeDefault,
        status: 'ACTIVE',
        verifiedAt: new Date(),
      },
    });
  }

  async setDefaultPaymentMethod(organisationId: string, methodId: string) {
    const method = await this.prisma.customerPaymentMethod.findUnique({
      where: { id: methodId },
    });
    if (!method) {
      throw new NotFoundException(`Payment method '${methodId}' not found.`);
    }
    if (method.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to payment method owned by another organisation.');
    }
    if (method.status !== 'ACTIVE') {
      throw new BadRequestException('Only ACTIVE payment methods can be set as default.');
    }

    await this.prisma.customerPaymentMethod.updateMany({
      where: { organisationId, isDefault: true },
      data: { isDefault: false },
    });

    return this.prisma.customerPaymentMethod.update({
      where: { id: methodId },
      data: { isDefault: true },
    });
  }

  async removePaymentMethod(organisationId: string, methodId: string) {
    const method = await this.prisma.customerPaymentMethod.findUnique({
      where: { id: methodId },
    });
    if (!method) {
      throw new NotFoundException(`Payment method '${methodId}' not found.`);
    }
    if (method.organisationId !== organisationId) {
      throw new ForbiddenException('Access denied to payment method owned by another organisation.');
    }

    const updated = await this.prisma.customerPaymentMethod.update({
      where: { id: methodId },
      data: { status: 'REVOKED', isDefault: false },
    });

    if (method.isDefault) {
      const nextMethod = await this.prisma.customerPaymentMethod.findFirst({
        where: { organisationId, status: 'ACTIVE', id: { not: methodId } },
        orderBy: { createdAt: 'desc' },
      });
      if (nextMethod) {
        await this.prisma.customerPaymentMethod.update({
          where: { id: nextMethod.id },
          data: { isDefault: true },
        });
      }
    }

    return updated;
  }
}
