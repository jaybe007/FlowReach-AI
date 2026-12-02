import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { MakerCheckerApprovalService } from './maker-checker-approval.service';

describe('MakerCheckerApprovalService — Four-Eyes Separation & Lifecycle', () => {
  const createMockPrisma = () => ({
    makerCheckerApproval: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
    },
    saasAdminAuditEvent: {
      create: jest.fn().mockResolvedValue({}),
    },
  });

  it('creates PENDING approval with BigInt serialization and enforces four-eyes separation on review', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.makerCheckerApproval.create.mockImplementation(async ({ data }: any) => ({
      id: 'mc-1',
      ...data,
      organisation: { id: 'org-1', name: 'Acme', slug: 'acme' },
    }));

    const service = new MakerCheckerApprovalService(mockPrisma as any);
    const created = await service.requestApproval(
      {
        actionType: 'REFUND_HIGH_VALUE',
        organisationId: 'org-1',
        targetEntityType: 'PaymentTransaction',
        targetEntityId: 'tx-99',
        amountMinorUnits: 75000,
        currency: 'usd',
        justification: 'Customer double-charged during retry window.',
      },
      'admin-maker',
      '10.0.0.1',
    );

    expect(created.referenceCode).toMatch(/^MC-\d{4}-[A-F0-9]{6}$/);
    expect(created.amountMinorUnits).toBe('75000');
    expect(() => JSON.stringify(created)).not.toThrow();

    // Same admin attempts to approve own request -> ForbiddenException
    mockPrisma.makerCheckerApproval.findUnique.mockResolvedValueOnce({
      id: 'mc-1',
      referenceCode: created.referenceCode,
      requestedByUserId: 'admin-maker',
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 86400000),
    });

    await expect(
      service.reviewApproval('mc-1', { decision: 'APPROVED' }, 'admin-maker'),
    ).rejects.toThrow(ForbiddenException);

    // Independent second checker approves cleanly
    mockPrisma.makerCheckerApproval.findUnique.mockResolvedValueOnce({
      id: 'mc-1',
      referenceCode: created.referenceCode,
      requestedByUserId: 'admin-maker',
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 86400000),
      amountMinorUnits: BigInt(75000),
    });
    mockPrisma.makerCheckerApproval.update.mockResolvedValueOnce({
      id: 'mc-1',
      referenceCode: created.referenceCode,
      status: 'APPROVED',
      reviewedByUserId: 'admin-checker',
      amountMinorUnits: BigInt(75000),
    });

    const reviewed = await service.reviewApproval(
      'mc-1',
      { decision: 'APPROVED', reviewNotes: 'Verified gateway ledger duplicate' },
      'admin-checker',
    );
    expect(reviewed.status).toBe('APPROVED');
    expect(reviewed.reviewedByUserId).toBe('admin-checker');
  });

  it('rejects expired approval requests and prevents execution before APPROVED state', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.makerCheckerApproval.findUnique.mockResolvedValueOnce({
      id: 'mc-exp',
      referenceCode: 'MC-2026-ABCDEF',
      requestedByUserId: 'admin-maker',
      status: 'PENDING',
      expiresAt: new Date(Date.now() - 10000),
    });

    const service = new MakerCheckerApprovalService(mockPrisma as any);
    await expect(
      service.reviewApproval('mc-exp', { decision: 'APPROVED' }, 'admin-checker'),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.makerCheckerApproval.findUnique.mockResolvedValueOnce({
      id: 'mc-pend',
      status: 'PENDING',
    });
    await expect(service.markExecuted('mc-pend', 'admin-checker')).rejects.toThrow(
      BadRequestException,
    );
  });
});
