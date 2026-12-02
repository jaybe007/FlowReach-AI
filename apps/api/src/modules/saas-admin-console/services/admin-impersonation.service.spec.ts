import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminImpersonationService } from './admin-impersonation.service';

describe('AdminImpersonationService — Time-Bounded Support Impersonation', () => {
  const createMockPrisma = () => ({
    organisation: { findUnique: jest.fn() },
    adminImpersonationSession: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  });

  it('rejects missing organisations and out-of-bounds TTL durations', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.organisation.findUnique.mockResolvedValueOnce(null);

    const service = new AdminImpersonationService(mockPrisma as any);
    await expect(
      service.startSession(
        { targetOrganisationId: 'missing-org', reason: 'Investigating invoice issue' },
        'admin-1',
      ),
    ).rejects.toThrow(NotFoundException);

    mockPrisma.organisation.findUnique.mockResolvedValueOnce({ id: 'org-1', name: 'Acme' });
    await expect(
      service.startSession(
        {
          targetOrganisationId: 'org-1',
          reason: 'Investigating invoice issue',
          ttlMinutes: 180, // exceeds MAX_TTL_MINUTES = 60
        },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('starts a READ_ONLY default session within TTL and ends active session cleanly', async () => {
    const mockPrisma = createMockPrisma();
    mockPrisma.organisation.findUnique.mockResolvedValue({ id: 'org-1', name: 'Acme', slug: 'acme' });
    mockPrisma.adminImpersonationSession.create.mockImplementation(async ({ data }: any) => ({
      id: 'imp-1',
      ...data,
    }));
    mockPrisma.adminImpersonationSession.findUnique.mockResolvedValue({
      id: 'imp-1',
      sessionCode: 'IMP-2026-123456',
      status: 'ACTIVE',
    });
    mockPrisma.adminImpersonationSession.update.mockResolvedValue({
      id: 'imp-1',
      sessionCode: 'IMP-2026-123456',
      status: 'ENDED',
    });

    const service = new AdminImpersonationService(mockPrisma as any);
    const started = await service.startSession(
      {
        targetOrganisationId: 'org-1',
        reason: 'Support ticket triage for VAT rate preview',
        ticketReference: 'SUP-2026-00AA11',
      },
      'super-admin-1',
      '192.168.1.5',
    );

    expect(started.sessionCode).toMatch(/^IMP-\d{4}-[A-F0-9]{6}$/);
    expect(started.accessMode).toBe('READ_ONLY');

    const ended = await service.endSession('imp-1', 'super-admin-1');
    expect(ended.status).toBe('ENDED');
  });
});
