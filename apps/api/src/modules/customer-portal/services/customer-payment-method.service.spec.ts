import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { CustomerPaymentMethodService } from './customer-payment-method.service';

describe('CustomerPaymentMethodService — PCI-Safe Tokenization & Default Management', () => {
  const createMockPrisma = () => ({
    customerPaymentMethod: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      create: jest.fn(),
      update: jest.fn(),
    },
  });

  it('rejects raw 16-digit PAN card numbers in providerMethodToken or label (PCI-DSS guard)', async () => {
    const mockPrisma = createMockPrisma();
    const service = new CustomerPaymentMethodService(mockPrisma as any);

    await expect(
      service.addPaymentMethod('org-1', {
        provider: 'STRIPE',
        providerMethodToken: '4111111111111111',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.addPaymentMethod('org-1', {
        provider: 'STRIPE',
        providerMethodToken: 'pm_1NabcValidToken',
        label: 'Card 4111-1111-1111-1111',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects expired cards and duplicate active tokens', async () => {
    const mockPrisma = createMockPrisma();
    const service = new CustomerPaymentMethodService(mockPrisma as any);

    await expect(
      service.addPaymentMethod('org-1', {
        provider: 'STRIPE',
        providerMethodToken: 'pm_1Nvalid',
        expiryMonth: 1,
        expiryYear: 2020,
      }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.customerPaymentMethod.findUnique.mockResolvedValueOnce({
      id: 'pm-existing',
      status: 'ACTIVE',
    });

    await expect(
      service.addPaymentMethod('org-1', {
        provider: 'PAYSTACK',
        providerMethodToken: 'AUTH_abc123456',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('automatically promotes next active method when removing the current default, and enforces tenant isolation', async () => {
    const mockPrisma = createMockPrisma();
    const service = new CustomerPaymentMethodService(mockPrisma as any);

    mockPrisma.customerPaymentMethod.findUnique.mockResolvedValueOnce({
      id: 'pm-other',
      organisationId: 'org-2',
      isDefault: false,
    });
    await expect(service.setDefaultPaymentMethod('org-1', 'pm-other')).rejects.toThrow(
      ForbiddenException,
    );

    mockPrisma.customerPaymentMethod.findUnique.mockResolvedValueOnce({
      id: 'pm-1',
      organisationId: 'org-1',
      isDefault: true,
      status: 'ACTIVE',
    });
    mockPrisma.customerPaymentMethod.update.mockResolvedValue({
      id: 'pm-1',
      status: 'REVOKED',
      isDefault: false,
    });
    mockPrisma.customerPaymentMethod.findFirst.mockResolvedValueOnce({
      id: 'pm-2',
      organisationId: 'org-1',
      status: 'ACTIVE',
    });

    await service.removePaymentMethod('org-1', 'pm-1');
    expect(mockPrisma.customerPaymentMethod.update).toHaveBeenCalledWith({
      where: { id: 'pm-2' },
      data: { isDefault: true },
    });
  });
});
