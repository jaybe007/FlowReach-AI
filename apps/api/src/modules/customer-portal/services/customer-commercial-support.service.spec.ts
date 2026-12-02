import { ForbiddenException } from '@nestjs/common';
import { CustomerCommercialSupportService } from './customer-commercial-support.service';

describe('CustomerCommercialSupportService — Dynamic SLA Tier Resolution & Tenant Scoping', () => {
  const createMockPrisma = () => ({
    enterpriseLicence: { findFirst: jest.fn() },
    saasSubscription: { findFirst: jest.fn() },
    customerCommercialTicket: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  });

  it('resolves ENTERPRISE SLA (1h response) when valid EnterpriseLicence exists', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue({
      id: 'lic-1',
      expiryDate: new Date(Date.now() + 86400000),
      gracePeriodDays: 14,
    });

    const service = new CustomerCommercialSupportService(mockPrisma as any);
    const policy = await service.resolveTenantSlaPolicy('org-1');
    expect(policy.tier).toBe('ENTERPRISE');
    expect(policy.firstResponseHours).toBe(1);
    expect(policy.dedicatedAccountManager).toBe(true);
  });

  it('falls back through Business (4h), Professional (12h), and Standard (24h) SLA policies', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue(null);
    const service = new CustomerCommercialSupportService(mockPrisma as any);

    mockPrisma.saasSubscription.findFirst.mockResolvedValueOnce({ plan: { code: 'business' } });
    expect((await service.resolveTenantSlaPolicy('org-1')).firstResponseHours).toBe(4);

    mockPrisma.saasSubscription.findFirst.mockResolvedValueOnce({ plan: { code: 'professional' } });
    expect((await service.resolveTenantSlaPolicy('org-1')).firstResponseHours).toBe(12);

    mockPrisma.saasSubscription.findFirst.mockResolvedValueOnce(null);
    expect((await service.resolveTenantSlaPolicy('org-1')).firstResponseHours).toBe(24);
  });

  it('creates ticket with computed SLA due timestamp and prevents cross-tenant closing', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.enterpriseLicence.findFirst.mockResolvedValue(null);
    mockPrisma.saasSubscription.findFirst.mockResolvedValue({ plan: { code: 'business' } });
    mockPrisma.customerCommercialTicket.create.mockImplementation(async ({ data }: any) => ({
      id: 'tkt-1',
      ...data,
    }));

    const service = new CustomerCommercialSupportService(mockPrisma as any);
    const created = await service.createTicket('org-1', 'user-1', {
      category: 'LICENSING_ACTIVATION',
      priority: 'HIGH',
      subject: 'Need cluster node limit increase',
      description: 'Requesting temporary staging node quota increase for Q4 rollout.',
    });

    expect(created.ticketNumber).toMatch(/^SUP-\d{4}-[A-F0-9]{6}$/);
    expect(created.slaTier).toBe('BUSINESS');
    expect(created.slaResponseHours).toBe(4);

    mockPrisma.customerCommercialTicket.findUnique.mockResolvedValueOnce({
      id: 'tkt-other',
      organisationId: 'org-99',
    });
    await expect(service.closeTicket('org-1', 'tkt-other')).rejects.toThrow(ForbiddenException);
  });
});
