import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { TenantGuard } from './tenant.guard';
import { PrismaService } from '../../prisma/prisma.service';

describe('TenantGuard (Multi-Tenant Isolation)', () => {
  let guard: TenantGuard;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      organisationMember: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantGuard,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    guard = module.get<TenantGuard>(TenantGuard);
  });

  const createMockContext = (user: any, params: any = {}): ExecutionContext => {
    const request = {
      user,
      params,
      headers: {},
      query: {},
      body: {},
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it('should allow SuperAdmin to access any organisation (platform bypass)', async () => {
    const context = createMockContext(
      { id: 'admin-1', isSuperAdmin: true },
      { organisationId: 'target-org-123' },
    );

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow access if user is an active member of the target organisation', async () => {
    prisma.organisationMember.findUnique.mockResolvedValue({
      id: 'mem-1',
      organisationId: 'target-org-123',
      userId: 'user-1',
      status: 'active',
    });

    const context = createMockContext(
      { id: 'user-1', isSuperAdmin: false },
      { organisationId: 'target-org-123' },
    );

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should block cross-tenant access attempt when user does NOT belong to organisation', async () => {
    prisma.organisationMember.findUnique.mockResolvedValue(null);

    const context = createMockContext(
      { id: 'attacker-user', isSuperAdmin: false },
      { organisationId: 'victim-org-999' },
    );

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should block access if membership is suspended', async () => {
    prisma.organisationMember.findUnique.mockResolvedValue({
      id: 'mem-1',
      organisationId: 'target-org-123',
      userId: 'user-1',
      status: 'suspended',
    });

    const context = createMockContext(
      { id: 'user-1', isSuperAdmin: false },
      { organisationId: 'target-org-123' },
    );

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should block request when no organisation context is provided', async () => {
    const context = createMockContext(
      { id: 'user-1', isSuperAdmin: false },
      {},
    );

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should validate membership from X-Tenant-Id header', async () => {
    prisma.organisationMember.findUnique.mockResolvedValue({
      id: 'mem-2',
      organisationId: 'header-org-456',
      userId: 'user-1',
      status: 'active',
    });

    const request = {
      user: { id: 'user-1', isSuperAdmin: false },
      params: {},
      headers: { 'x-tenant-id': 'header-org-456' },
      query: {},
      body: {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect((request as any).organisationId).toBe('header-org-456');
  });

  it('should block forged X-Tenant-Id header when user is not a member', async () => {
    prisma.organisationMember.findUnique.mockResolvedValue(null);

    const request = {
      user: { id: 'user-attacker', isSuperAdmin: false },
      params: {},
      headers: { 'x-tenant-id': 'victim-org-999' },
      query: {},
      body: {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });
});
